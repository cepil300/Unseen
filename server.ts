import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  createBotSession,
  deleteBotSession,
  generateBotReply,
  hasServerAiApiKey,
  translateTexts,
  type BotHistoryItem,
} from './server/botService.ts';
import type {
  ActiveGameState,
  ClientEvent,
  GameType,
  GeoCoords,
  Language,
  MoodPreference,
  PromptCategory,
  RpsChoice,
  ServerEvent,
  SocialSwapStatus,
} from './shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const REQUIRED_MESSAGES_FOR_SOCIALS = 6;
const SAFE_FILTER_MESSAGE_LIMIT = 5;
const VALID_STICKER_IDS = new Set([
  'excited',
  'pouting',
  'crying',
  'shocked',
  'sleepy',
  'snacking',
  'heart_eyes',
  'derp',
  'confused',
  'smug',
  'panicked',
  'melted',
]);

const PROMPTS: Record<PromptCategory, Record<Language, string[]>> = {
  icebreaker: {
    id: [
      'Hal kecil apa minggu ini yang diam-diam bikin kamu tersenyum?',
      'Kalau besok kamu dapat libur dadakan tanpa agenda, jam 10 pagi kamu lagi ngapain?',
      'Lagu atau album apa yang paling sering kamu putar ulang bulan ini?',
      'Makanan tengah malam paling enak versi kamu yang tidak pernah gagal?',
      'Keterampilan random apa yang pengen banget kamu kuasai tahun ini?',
      'Kota atau tempat mana yang ingin kamu kunjungi lagi untuk pertama kalinya?',
      'Kebiasaan kecil apa yang paling menggambarkan diri kamu saat lagi santai?',
    ],
    en: [
      'What small thing made you quietly smile this week?',
      'If tomorrow turned into an unexpected day off with zero plans, what are you doing at 10 AM?',
      'Which song or album have you replayed the most this month?',
      'What is your undefeated late-night comfort food?',
      'What random skill would you love to learn this year?',
      'Which city or place would you visit again as if for the first time?',
      'What tiny habit best describes you when you are unwinding?',
    ],
  },
  would_you_rather: {
    id: [
      'Lebih pilih bisa ngobrol dengan semua hewan atau menguasai semua bahasa manusia?',
      'Lebih pilih hidup tanpa musik selamanya atau tanpa film/serial selamanya?',
      'Lebih pilih tahu kapan kamu akan sukses besar atau di usia berapa kamu akan pensiun tenang?',
      'Lebih pilih selalu bangun jam 5 pagi dengan energi penuh atau begadang tapi bebas rasa kantuk?',
      'Lebih pilih liburan spontan tanpa rencana atau itinerary detail dari jauh-jauh hari?',
      'Lebih pilih kopi gratis seumur hidup atau tiket pesawat diskon 50% seumur hidup?',
    ],
    en: [
      'Would you rather talk to all animals or speak every human language fluently?',
      'Would you rather live without music forever or without movies and shows forever?',
      'Would you rather always wake up at 5 AM energized or stay up late without ever feeling sleepy?',
      'Would you rather take spontaneous unplanned trips or follow a detailed itinerary?',
      'Would you rather get free coffee for life or 50% off all flights for life?',
      'Would you rather explore the deep ocean or outer space safely?',
    ],
  },
  hot_takes: {
    id: [
      'Nonton film di bioskop sendirian itu jauh lebih nikmat daripada rame-rame.',
      'Bubur ayam diaduk vs tidak diaduk: sebenarnya yang tidak diaduk lebih menjaga tekstur.',
      'Chat suara lebih dari 1 menit sebaiknya langsung dijadikan telepon saja.',
      'Cuaca mendung dan hujan jauh lebih produktif daripada hari cerah terik.',
      'Nostalgia sering bikin kita melebih-lebihkan kualitas game dan film masa kecil.',
      'Sarapan itu sebenarnya boleh makan menu makan malam tanpa merasa bersalah.',
    ],
    en: [
      'Going to the movie theater alone is way better than going in a big group.',
      'Voice notes longer than a minute should just be a quick phone call.',
      'Overcast rainy days are far more productive than bright sunny days.',
      'Nostalgia makes us overrate the games and movies we grew up with.',
      'Dinner leftovers make a better breakfast than traditional breakfast foods.',
      'Sitting in comfortable silence with someone is underrated.',
    ],
  },
};

const ISO_TO_COUNTRY_NAME: Record<string, string> = {
  ID: 'Indonesia',
  MY: 'Malaysia',
  SG: 'Singapura',
  JP: 'Jepang',
  KR: 'Korea Selatan',
  AU: 'Australia',
  US: 'Amerika Serikat',
  GB: 'Inggris',
  NL: 'Belanda',
  DE: 'Jerman',
};

const COUNTRY_COORDS: Record<string, GeoCoords> = {
  Indonesia: { lat: -6.2088, lng: 106.8456 },
  Malaysia: { lat: 3.139, lng: 101.6869 },
  Singapura: { lat: 1.3521, lng: 103.8198 },
  Jepang: { lat: 35.6762, lng: 139.6503 },
  'Korea Selatan': { lat: 37.5665, lng: 126.978 },
  Australia: { lat: -33.8688, lng: 151.2093 },
  'Amerika Serikat': { lat: 37.0902, lng: -95.7129 },
  Inggris: { lat: 51.5072, lng: -0.1276 },
  Belanda: { lat: 52.3676, lng: 4.9041 },
  Jerman: { lat: 52.52, lng: 13.405 },
  'Global / Lainnya': { lat: 0, lng: 0 },
};

interface IpGeoResult {
  country: string;
  countryCode: string;
  coords?: GeoCoords;
}

const ipGeoCache = new Map<string, { value: IpGeoResult; expiresAt: number }>();

function mapCountryCodeToDisplay(code: string, fallbackName?: string): string {
  const upper = code.trim().toUpperCase();
  if (ISO_TO_COUNTRY_NAME[upper]) return ISO_TO_COUNTRY_NAME[upper];
  if (fallbackName && fallbackName.trim()) return fallbackName.trim();
  try {
    const display = new Intl.DisplayNames(['id'], { type: 'region' }).of(upper);
    if (display && display !== upper) return display;
  } catch {
    // Ignore Intl errors
  }
  return 'Global / Lainnya';
}

function normalizeIpAddress(raw: string): string {
  const trimmed = raw.trim().replace(/^::ffff:/i, '');
  const bracketedIpv6 = trimmed.match(/^\[([^\]]+)\](?::\d+)?$/);
  if (bracketedIpv6) return bracketedIpv6[1];
  const ipv4WithPort = trimmed.match(/^(\d+\.\d+\.\d+\.\d+):\d+$/);
  if (ipv4WithPort) return ipv4WithPort[1];
  return trimmed;
}

function extractClientIp(req: http.IncomingMessage): string {
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) return normalizeIpAddress(cfIp);

  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return normalizeIpAddress(first);
  }

  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return normalizeIpAddress(realIp);
  }

  return normalizeIpAddress(req.socket?.remoteAddress || '');
}

function isPrivateOrLoopbackIp(ip: string): boolean {
  if (!ip) return true;
  if (ip === '::1' || ip === '127.0.0.1' || ip === '0.0.0.0') return true;
  if (/^10\./.test(ip) || /^192\.168\./.test(ip) || /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) {
    return true;
  }
  if (/^(fc|fd|fe80):/i.test(ip)) return true;
  return false;
}

function fallbackCountryFromAcceptLanguage(req: http.IncomingMessage): IpGeoResult {
  const acceptLang = String(req.headers['accept-language'] || '').toLowerCase();
  if (acceptLang.startsWith('id')) return { country: 'Indonesia', countryCode: 'ID', coords: COUNTRY_COORDS.Indonesia };
  if (acceptLang.startsWith('ms')) return { country: 'Malaysia', countryCode: 'MY', coords: COUNTRY_COORDS.Malaysia };
  if (acceptLang.startsWith('ja')) return { country: 'Jepang', countryCode: 'JP', coords: COUNTRY_COORDS.Jepang };
  if (acceptLang.startsWith('ko')) return { country: 'Korea Selatan', countryCode: 'KR', coords: COUNTRY_COORDS['Korea Selatan'] };
  if (acceptLang.includes('en-sg')) return { country: 'Singapura', countryCode: 'SG', coords: COUNTRY_COORDS.Singapura };
  if (acceptLang.includes('en-au')) return { country: 'Australia', countryCode: 'AU', coords: COUNTRY_COORDS.Australia };
  if (acceptLang.includes('en-gb')) return { country: 'Inggris', countryCode: 'GB', coords: COUNTRY_COORDS.Inggris };
  return { country: 'Indonesia', countryCode: 'ID', coords: COUNTRY_COORDS.Indonesia };
}

async function resolveIpGeo(req: http.IncomingMessage): Promise<IpGeoResult> {
  // 1. Check proxy-injected country headers (Cloudflare, Cloud Run / App Engine, etc.)
  const headerCode = [
    req.headers['cf-ipcountry'],
    req.headers['x-appengine-country'],
    req.headers['x-vercel-ip-country'],
    req.headers['x-country-code'],
  ].find((v) => typeof v === 'string' && /^[A-Za-z]{2}$/.test(v.trim()));

  if (typeof headerCode === 'string') {
    const code = headerCode.trim().toUpperCase();
    if (code !== 'XX' && code !== 'ZZ' && code !== 'T1') {
      const country = mapCountryCodeToDisplay(code);
      return {
        country,
        countryCode: code,
        coords: COUNTRY_COORDS[country],
      };
    }
  }

  // 2. Check cached IP lookup
  const ip = extractClientIp(req);
  const publicIp = isPrivateOrLoopbackIp(ip) ? '' : ip;
  const cacheKey = publicIp || '__self__';
  const cached = ipGeoCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  // 3. Query public IP geolocation services with tight timeouts
  try {
    const url = publicIp ? `https://ipwho.is/${encodeURIComponent(publicIp)}` : 'https://ipwho.is/';
    const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
    if (response.ok) {
      const data = (await response.json()) as {
        success?: boolean;
        country?: string;
        country_code?: string;
        latitude?: number;
        longitude?: number;
      };
      if (data.success !== false && data.country_code) {
        const code = data.country_code.toUpperCase();
        const country = mapCountryCodeToDisplay(code, data.country);
        const coords =
          typeof data.latitude === 'number' && typeof data.longitude === 'number'
            ? { lat: data.latitude, lng: data.longitude }
            : COUNTRY_COORDS[country];
        const result: IpGeoResult = { country, countryCode: code, coords };
        if (ipGeoCache.size > 5000) ipGeoCache.clear();
        ipGeoCache.set(cacheKey, { value: result, expiresAt: Date.now() + 1000 * 60 * 60 });
        return result;
      }
    }
  } catch {
    // Try secondary geo provider
  }

  try {
    const geoJsUrl = publicIp
      ? `https://get.geojs.io/v1/ip/geo/${encodeURIComponent(publicIp)}.json`
      : 'https://get.geojs.io/v1/ip/geo.json';
    const response = await fetch(geoJsUrl, { signal: AbortSignal.timeout(1500) });
    if (response.ok) {
      const data = (await response.json()) as {
        country?: string;
        country_code?: string;
        latitude?: string;
        longitude?: string;
      };
      if (data.country_code) {
        const code = data.country_code.toUpperCase();
        const country = mapCountryCodeToDisplay(code, data.country);
        const lat = Number(data.latitude);
        const lng = Number(data.longitude);
        const coords =
          Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : COUNTRY_COORDS[country];
        const result: IpGeoResult = { country, countryCode: code, coords };
        if (ipGeoCache.size > 5000) ipGeoCache.clear();
        ipGeoCache.set(cacheKey, { value: result, expiresAt: Date.now() + 1000 * 60 * 60 });
        return result;
      }
    }
  } catch {
    // Graceful fallback if offline or external lookup times out
  }

  return fallbackCountryFromAcceptLanguage(req);
}

function getSessionCoords(s: ClientSession): GeoCoords {
  if (s.coords) return s.coords;
  if (s.ipCoords) return s.ipCoords;
  return COUNTRY_COORDS[s.country] ?? { lat: -6.2088, lng: 106.8456 };
}

function haversineKm(a: GeoCoords, b: GeoCoords): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function computeDistanceKm(a: ClientSession, b: ClientSession): number | null {
  const coordsA = a.coords ?? a.ipCoords;
  const coordsB = b.coords ?? b.ipCoords;
  if (coordsA && coordsB && a.country !== b.country) {
    return Math.max(1, Math.round(haversineKm(coordsA, coordsB)));
  }
  if (a.coords && b.coords) {
    return Math.max(1, Math.round(haversineKm(a.coords, b.coords)));
  }
  if (a.country === b.country) {
    return null;
  }
  return Math.max(1, Math.round(haversineKm(getSessionCoords(a), getSessionCoords(b))));
}

interface ClientSession {
  connectionId: string;
  browserId: string;
  ws: WebSocket;
  country: string;
  ipDetectedCountry?: string;
  ipCoords?: GeoCoords;
  lang: Language;
  mood: MoodPreference;
  nearest: boolean;
  coords?: GeoCoords;
  inviteCode?: string;
  queuedAt?: number;
  queueSeq: number;
  roomId?: string;
  lastPartnerBrowserId?: string;
  lastEndedAt?: number;
}

interface InternalTicTacToe {
  type: 'tictactoe';
  board: Array<'X' | 'O' | null>;
  playerX: string; // connectionId
  playerO: string; // connectionId
  currentTurn: 'X' | 'O';
  winner: 'X' | 'O' | 'draw' | null;
}

interface InternalConnect4 {
  type: 'connect4';
  grid: Array<Array<'R' | 'Y' | null>>;
  playerR: string;
  playerY: string;
  currentTurn: 'R' | 'Y';
  winner: 'R' | 'Y' | 'draw' | null;
  lastMove: { row: number; col: number } | null;
}

interface InternalRps {
  type: 'rps';
  round: number;
  scores: Record<string, number>;
  choices: Record<string, RpsChoice | null>;
  lastResult: {
    choices: Record<string, RpsChoice>;
    winnerConnId: string | 'draw';
  } | null;
  matchWinnerConnId: string | null;
}

type InternalGame = InternalTicTacToe | InternalConnect4 | InternalRps;

interface Room {
  id: string;
  participants: [string, string]; // connectionIds
  messageCounts: Record<string, number>;
  totalMessages: number;
  socials: Record<string, string>; // connectionId -> formatted handle
  socialsRevealed: boolean;
  game: InternalGame | null;
  createdAt: number;
}

const clients = new Map<string, ClientSession>();
const queue: string[] = []; // connectionIds
const rooms = new Map<string, Room>();
const bannedBrowsers = new Map<string, { until: number; reason: string }>();

function sendToClient(client: ClientSession | undefined, event: ServerEvent): void {
  if (!client || client.ws.readyState !== WebSocket.OPEN) return;
  client.ws.send(JSON.stringify(event));
}

function broadcastStats(): void {
  const payload = {
    onlineCount: clients.size,
    queueCount: queue.length,
    activeChats: rooms.size,
  };
  const data = JSON.stringify({ type: 'stats', payload } satisfies ServerEvent);
  for (const client of clients.values()) {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(data);
    }
  }
}

function pickRandomPromptIndex(category: PromptCategory): number {
  const list = PROMPTS[category].id;
  return Math.floor(Math.random() * list.length);
}

function getPromptByIndex(category: PromptCategory, index: number, lang: Language): string {
  const list = PROMPTS[category][lang];
  return list[index % list.length];
}

function containsBlockedContactInfo(text: string, lang: Language): string | null {
  const lower = text.toLowerCase();
  if (/(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|xyz|id|co\.id|me|gg|io|ly|app|tv)\b)/i.test(lower)) {
    return lang === 'en'
      ? 'External links are blocked in the first 5 messages to prevent spam.'
      : 'Tautan eksternal tidak diizinkan pada 5 pesan pertama demi mencegah spam.';
  }
  if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(lower)) {
    return lang === 'en'
      ? 'Email addresses are blocked in the first 5 messages to prevent spam.'
      : 'Alamat email tidak diizinkan pada 5 pesan pertama demi mencegah spam.';
  }
  if (/(^|\s)@[a-z0-9_.]{2,}/i.test(text)) {
    return lang === 'en'
      ? '@handles are paused in the first 5 messages.'
      : 'Username (@handle) tidak diizinkan pada 5 pesan pertama.';
  }
  const digitsOnly = text.replace(/[\s\-().+]/g, '');
  if (/\d{8,}/.test(digitsOnly)) {
    return lang === 'en'
      ? 'Phone numbers or long digit strings are blocked in the first 5 messages.'
      : 'Nomor telepon atau kontak angka panjang diblokir di 5 pesan pertama.';
  }
  return null;
}

function removeFromQueue(connectionId: string): void {
  const idx = queue.indexOf(connectionId);
  if (idx !== -1) {
    queue.splice(idx, 1);
  }
}

function getPartnerConnectionId(room: Room, connectionId: string): string {
  return room.participants[0] === connectionId ? room.participants[1] : room.participants[0];
}

function serializeGameForClient(game: InternalGame | null, connId: string): ActiveGameState | null {
  if (!game) return null;
  if (game.type === 'tictactoe') {
    return {
      type: 'tictactoe',
      board: [...game.board],
      mySymbol: game.playerX === connId ? 'X' : 'O',
      currentTurn: game.currentTurn,
      winner: game.winner,
    };
  }
  if (game.type === 'connect4') {
    return {
      type: 'connect4',
      grid: game.grid.map((row) => [...row]),
      myColor: game.playerR === connId ? 'R' : 'Y',
      currentTurn: game.currentTurn,
      winner: game.winner,
      lastMove: game.lastMove,
    };
  }
  const partnerId = Object.keys(game.scores).find((id) => id !== connId) || '';
  let lastRoundResult: {
    myChoice: RpsChoice;
    partnerChoice: RpsChoice;
    outcome: 'win' | 'lose' | 'draw';
  } | null = null;
  if (game.lastResult) {
    const myChoice = game.lastResult.choices[connId];
    const partnerChoice = game.lastResult.choices[partnerId];
    if (myChoice && partnerChoice) {
      const outcome =
        game.lastResult.winnerConnId === 'draw'
          ? 'draw'
          : game.lastResult.winnerConnId === connId
            ? 'win'
            : 'lose';
      lastRoundResult = { myChoice, partnerChoice, outcome };
    }
  }
  return {
    type: 'rps',
    round: game.round,
    myScore: game.scores[connId] ?? 0,
    partnerScore: game.scores[partnerId] ?? 0,
    myChoice: game.choices[connId] ?? null,
    partnerSubmitted: Boolean(game.choices[partnerId]),
    lastRoundResult,
    matchWinner:
      game.matchWinnerConnId === null
        ? null
        : game.matchWinnerConnId === connId
          ? 'me'
          : 'partner',
  };
}

function broadcastGameState(room: Room): void {
  for (const connId of room.participants) {
    const client = clients.get(connId);
    sendToClient(client, {
      type: 'game_state',
      payload: { game: serializeGameForClient(room.game, connId) },
    });
  }
}

function buildSocialSwapStatus(room: Room, connId: string): SocialSwapStatus {
  const partnerId = getPartnerConnectionId(room, connId);
  const unlocked = room.totalMessages >= REQUIRED_MESSAGES_FOR_SOCIALS;
  const myHandle = room.socials[connId];
  const partnerHandle = room.socials[partnerId];
  return {
    unlocked,
    totalMessages: room.totalMessages,
    requiredMessages: REQUIRED_MESSAGES_FOR_SOCIALS,
    mySubmitted: Boolean(myHandle),
    partnerRequested: Boolean(partnerHandle) && !room.socialsRevealed,
    revealed: room.socialsRevealed,
    myHandle: room.socialsRevealed ? myHandle : myHandle,
    partnerHandle: room.socialsRevealed ? partnerHandle : undefined,
  };
}

function broadcastSocialState(room: Room): void {
  for (const connId of room.participants) {
    sendToClient(clients.get(connId), {
      type: 'socials_state',
      payload: buildSocialSwapStatus(room, connId),
    });
  }
}

function checkTicTacToeWinner(board: Array<'X' | 'O' | null>): 'X' | 'O' | 'draw' | null {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  for (const [a, b, c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  if (board.every((cell) => cell !== null)) return 'draw';
  return null;
}

function checkConnect4Winner(grid: Array<Array<'R' | 'Y' | null>>): 'R' | 'Y' | 'draw' | null {
  const rows = 6;
  const cols = 7;
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      if (!cell) continue;
      for (const [dr, dc] of dirs) {
        let count = 1;
        for (let step = 1; step < 4; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === cell) {
            count++;
          } else {
            break;
          }
        }
        if (count === 4) return cell;
      }
    }
  }
  if (grid[0].every((cell) => cell !== null)) return 'draw';
  return null;
}

function createInitialGame(gameType: GameType, participants: [string, string]): InternalGame {
  const swap = Math.random() < 0.5;
  const first = swap ? participants[1] : participants[0];
  const second = swap ? participants[0] : participants[1];

  if (gameType === 'tictactoe') {
    return {
      type: 'tictactoe',
      board: Array(9).fill(null),
      playerX: first,
      playerO: second,
      currentTurn: 'X',
      winner: null,
    };
  }
  if (gameType === 'connect4') {
    return {
      type: 'connect4',
      grid: Array.from({ length: 6 }, () => Array<'R' | 'Y' | null>(7).fill(null)),
      playerR: first,
      playerY: second,
      currentTurn: 'R',
      winner: null,
      lastMove: null,
    };
  }
  return {
    type: 'rps',
    round: 1,
    scores: { [participants[0]]: 0, [participants[1]]: 0 },
    choices: { [participants[0]]: null, [participants[1]]: null },
    lastResult: null,
    matchWinnerConnId: null,
  };
}

function pairClients(a: ClientSession, b: ClientSession): void {
  removeFromQueue(a.connectionId);
  removeFromQueue(b.connectionId);
  a.queuedAt = undefined;
  b.queuedAt = undefined;

  const roomId = crypto.randomUUID();
  const room: Room = {
    id: roomId,
    participants: [a.connectionId, b.connectionId],
    messageCounts: { [a.connectionId]: 0, [b.connectionId]: 0 },
    totalMessages: 0,
    socials: {},
    socialsRevealed: false,
    game: null,
    createdAt: Date.now(),
  };

  rooms.set(roomId, room);
  a.roomId = roomId;
  b.roomId = roomId;

  const promptIdx = pickRandomPromptIndex('icebreaker');
  const partnerDistanceKm = computeDistanceKm(a, b);

  sendToClient(a, {
    type: 'matched',
    payload: {
      roomId,
      partnerCountry: b.country,
      partnerMood: b.mood,
      partnerDistanceKm,
      openingPrompt: {
        category: 'icebreaker',
        text: getPromptByIndex('icebreaker', promptIdx, a.lang),
      },
    },
  });

  sendToClient(b, {
    type: 'matched',
    payload: {
      roomId,
      partnerCountry: a.country,
      partnerMood: a.mood,
      partnerDistanceKm,
      openingPrompt: {
        category: 'icebreaker',
        text: getPromptByIndex('icebreaker', promptIdx, b.lang),
      },
    },
  });

  broadcastSocialState(room);
  broadcastStats();
}

function tryMatchQueue(): void {
  // Purge any disconnected or stale sessions from the queue
  for (let i = queue.length - 1; i >= 0; i--) {
    const c = clients.get(queue[i]);
    if (!c || c.ws.readyState !== WebSocket.OPEN) {
      queue.splice(i, 1);
    }
  }

  if (queue.length < 2) return;

  // 1. Match inviteCode pairs first (case-insensitive)
  for (let i = 0; i < queue.length; i++) {
    const c1 = clients.get(queue[i]);
    if (!c1 || !c1.inviteCode) continue;
    const code1 = c1.inviteCode.trim().toUpperCase();
    for (let j = i + 1; j < queue.length; j++) {
      const c2 = clients.get(queue[j]);
      if (c2 && c2.inviteCode && c2.inviteCode.trim().toUpperCase() === code1) {
        pairClients(c1, c2);
        tryMatchQueue();
        return;
      }
    }
  }

  // 2. Match public queue clients (not holding an inviteCode)
  const publicClients = queue
    .map((id) => clients.get(id))
    .filter((c): c is ClientSession => Boolean(c && !c.inviteCode));

  if (publicClients.length < 2) return;

  const now = Date.now();
  // Default: random worldwide match; when nearest is enabled, prioritize local & nearest first with 3s fallback
  let bestPair: { a: ClientSession; b: ClientSession; tieBreaker: number; priority: number } | null = null;

  for (let i = 0; i < publicClients.length; i++) {
    const c1 = publicClients[i];
    for (let j = i + 1; j < publicClients.length; j++) {
      const c2 = publicClients[j];

      // Avoid immediately pairing two users who just ended/skipped a session with each other
      const recentlyEndedTogether =
        (c1.lastPartnerBrowserId === c2.browserId || c2.lastPartnerBrowserId === c1.browserId) &&
        now - Math.max(c1.lastEndedAt ?? 0, c2.lastEndedAt ?? 0) < 3500;
      if (recentlyEndedTogether) {
        continue;
      }

      const sameCountry = c1.country === c2.country;
      const dist = haversineKm(getSessionCoords(c1), getSessionCoords(c2));
      const eitherNearest = c1.nearest || c2.nearest;
      const oldestWait = Math.max(now - (c1.queuedAt || now), now - (c2.queuedAt || now));

      if (eitherNearest) {
        // Hold cross-country or very far matches briefly (3s) so local & nearest users pair first
        if (!sameCountry && oldestWait < 3000) {
          continue;
        }
        if (sameCountry && dist > 2500 && oldestWait < 3000) {
          continue;
        }
      }

      const priority = eitherNearest ? (sameCountry ? 0 : 2) : 1;
      const tieBreaker = eitherNearest ? dist : Math.random();
      if (
        !bestPair ||
        priority < bestPair.priority ||
        (priority === bestPair.priority && tieBreaker < bestPair.tieBreaker)
      ) {
        bestPair = { a: c1, b: c2, tieBreaker, priority };
      }
    }
  }

  if (bestPair) {
    pairClients(bestPair.a, bestPair.b);
    tryMatchQueue();
  }
}

function endRoom(
  roomId: string,
  initiatorConnId: string,
  reason: 'skipped' | 'disconnected' | 'reported',
): void {
  const room = rooms.get(roomId);
  if (!room) return;
  rooms.delete(roomId);

  const now = Date.now();
  const [p0, p1] = room.participants;
  const c0 = clients.get(p0);
  const c1 = clients.get(p1);
  if (c0) {
    c0.lastPartnerBrowserId = c1?.browserId;
    c0.lastEndedAt = now;
  }
  if (c1) {
    c1.lastPartnerBrowserId = c0?.browserId;
    c1.lastEndedAt = now;
  }

  for (const connId of room.participants) {
    const client = clients.get(connId);
    if (client) {
      client.roomId = undefined;
      if (connId !== initiatorConnId) {
        sendToClient(client, {
          type: 'partner_left',
          payload: { reason },
        });
      }
    }
  }
  broadcastStats();
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.use('/api', (_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'authorization, x-client-info, apikey, content-type',
    );
    if (_req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      onlineCount: clients.size,
      queueCount: queue.length,
      activeChats: rooms.size,
    });
  });

  app.get('/api/geo', async (req, res) => {
    const geo = await resolveIpGeo(req);
    res.json(geo);
  });

  app.post('/api/bot/start', (req, res) => {
    if (!hasServerAiApiKey()) {
      console.warn('[bot] GROQ_API_KEY / GEMINI_API_KEY is not set in server environment.');
      res.status(503).json({
        error: 'Chat partner service unavailable (missing GROQ_API_KEY or GEMINI_API_KEY).',
      });
      return;
    }
    const body = (req.body || {}) as {
      userCountry?: unknown;
      userCoords?: unknown;
      userLang?: unknown;
    };
    const userCountry = typeof body.userCountry === 'string' && body.userCountry.trim()
      ? body.userCountry.trim()
      : 'Indonesia';
    const userLang = body.userLang === 'en' ? 'en' : 'id';
    const rawCoords = body.userCoords as { lat?: unknown; lng?: unknown } | undefined;
    const userCoords =
      rawCoords && typeof rawCoords.lat === 'number' && typeof rawCoords.lng === 'number'
        ? { lat: rawCoords.lat, lng: rawCoords.lng }
        : undefined;

    const session = createBotSession(userCountry, userCoords, userLang);
    res.json(session);
  });

  app.post('/api/bot/reply', async (req, res) => {
    try {
      const body = (req.body || {}) as {
        sessionId?: unknown;
        history?: unknown;
        eventNote?: unknown;
        userLang?: unknown;
      };
      if (typeof body.sessionId !== 'string' || !body.sessionId.trim()) {
        res.status(400).json({ error: 'Missing sessionId' });
        return;
      }
      const history: BotHistoryItem[] = Array.isArray(body.history)
        ? body.history
            .filter((item): item is BotHistoryItem => Boolean(item && typeof item === 'object'))
            .map((item) => ({
              sender: item.sender === 'me' || item.sender === 'stranger' ? item.sender : 'system',
              text: typeof item.text === 'string' ? item.text.slice(0, 1000) : '',
              kind: typeof item.kind === 'string' ? item.kind : undefined,
              stickerId: typeof item.stickerId === 'string' ? item.stickerId : undefined,
            }))
        : [];

      const eventNote = typeof body.eventNote === 'string' ? body.eventNote.slice(0, 300) : undefined;
      const userLang = body.userLang === 'en' ? 'en' : 'id';
      const reply = await generateBotReply(body.sessionId.trim(), history, eventNote, userLang);
      res.json(reply);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate reply';
      const isQuota =
        message.includes('429') ||
        message.includes('RESOURCE_EXHAUSTED') ||
        message.includes('rate_limit');
      const status = isQuota ? 429 : message.includes('not found') ? 404 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/translate', async (req, res) => {
    try {
      if (!hasServerAiApiKey()) {
        res.json({ translations: [] });
        return;
      }
      const body = (req.body || {}) as { texts?: unknown; targetLang?: unknown };
      const texts = Array.isArray(body.texts)
        ? body.texts.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        : [];
      const targetLang = body.targetLang === 'en' ? 'en' : 'id';
      if (texts.length === 0) {
        res.json({ translations: [] });
        return;
      }
      const translations = await translateTexts(texts, targetLang);
      res.json({ translations });
    } catch {
      res.json({ translations: [] });
    }
  });

  app.post('/api/bot/end', (req, res) => {
    const body = (req.body || {}) as { sessionId?: unknown };
    if (typeof body.sessionId === 'string' && body.sessionId.trim()) {
      deleteBotSession(body.sessionId.trim());
    }
    res.json({ ok: true });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const connectionId = crypto.randomUUID();
    const session: ClientSession = {
      connectionId,
      browserId: connectionId,
      ws,
      country: 'Indonesia',
      lang: 'id',
      mood: 'any',
      nearest: false,
      queueSeq: 0,
    };
    clients.set(connectionId, session);
    broadcastStats();

    const geoPromise = resolveIpGeo(req)
      .then((geo) => {
        session.ipDetectedCountry = geo.country;
        session.country = geo.country;
        session.ipCoords = geo.coords;
      })
      .catch(() => {
        // Ignore IP geo failure
      });

    ws.on('message', async (raw) => {
      let event: ClientEvent;
      try {
        event = JSON.parse(String(raw)) as ClientEvent;
      } catch {
        return;
      }

      if (event.type === 'ping') {
        sendToClient(session, { type: 'pong' });
        return;
      }

      if (event.type === 'register') {
        await Promise.race([geoPromise, new Promise((resolve) => setTimeout(resolve, 800))]);
        if (ws.readyState !== WebSocket.OPEN || !clients.has(connectionId)) return;
        session.browserId = event.payload.browserId || connectionId;
        session.country = session.ipDetectedCountry || event.payload.country || 'Indonesia';
        if (event.payload.lang === 'en' || event.payload.lang === 'id') {
          session.lang = event.payload.lang;
        }
        const ban = bannedBrowsers.get(session.browserId);
        if (ban && ban.until > Date.now()) {
          sendToClient(session, { type: 'banned', payload: ban });
        } else if (ban) {
          bannedBrowsers.delete(session.browserId);
        }
        return;
      }

      if (event.type === 'set_lang') {
        if (event.payload.lang === 'en' || event.payload.lang === 'id') {
          session.lang = event.payload.lang;
        }
        return;
      }

      const ban = bannedBrowsers.get(session.browserId);
      if (ban && ban.until > Date.now()) {
        sendToClient(session, { type: 'banned', payload: ban });
        return;
      }

      if (event.type === 'join_queue') {
        session.queueSeq += 1;
        const mySeq = session.queueSeq;
        await Promise.race([geoPromise, new Promise((resolve) => setTimeout(resolve, 800))]);
        if (
          ws.readyState !== WebSocket.OPEN ||
          !clients.has(connectionId) ||
          session.queueSeq !== mySeq
        ) {
          return;
        }
        if (session.roomId) {
          endRoom(session.roomId, session.connectionId, 'skipped');
        }
        removeFromQueue(session.connectionId);
        session.country = session.ipDetectedCountry || event.payload.country || session.country;
        if (event.payload.lang === 'en' || event.payload.lang === 'id') {
          session.lang = event.payload.lang;
        }
        session.mood = event.payload.mood || 'any';
        session.nearest = Boolean(event.payload.nearest);
        session.coords =
          event.payload.coords &&
          typeof event.payload.coords.lat === 'number' &&
          typeof event.payload.coords.lng === 'number'
            ? event.payload.coords
            : session.ipCoords;
        session.inviteCode = event.payload.inviteCode?.trim() || undefined;
        session.queuedAt = Date.now();
        queue.push(session.connectionId);

        sendToClient(session, {
          type: 'queued',
          payload: { position: queue.length, inviteCode: session.inviteCode },
        });
        broadcastStats();
        tryMatchQueue();
        return;
      }

      if (event.type === 'leave_queue') {
        session.queueSeq += 1;
        removeFromQueue(session.connectionId);
        session.queuedAt = undefined;
        session.inviteCode = undefined;
        sendToClient(session, { type: 'queue_cancelled' });
        broadcastStats();
        return;
      }

      if (!session.roomId) return;
      const room = rooms.get(session.roomId);
      if (!room) return;
      const partnerId = getPartnerConnectionId(room, session.connectionId);
      const partner = clients.get(partnerId);

      if (event.type === 'typing') {
        sendToClient(partner, {
          type: 'typing',
          payload: { isTyping: Boolean(event.payload.isTyping) },
        });
        return;
      }

      if (event.type === 'send_message') {
        const text = event.payload.text.trim();
        if (!text || text.length > 1000) return;

        const senderCount = room.messageCounts[session.connectionId] ?? 0;
        if (senderCount < SAFE_FILTER_MESSAGE_LIMIT) {
          const blockedReason = containsBlockedContactInfo(text, session.lang);
          if (blockedReason) {
            sendToClient(session, {
              type: 'message_blocked',
              payload: { reason: blockedReason },
            });
            return;
          }
        }

        room.messageCounts[session.connectionId] = senderCount + 1;
        room.totalMessages += 1;

        const msgId = crypto.randomUUID();
        const timestamp = Date.now();

        sendToClient(session, {
          type: 'message',
          payload: { id: msgId, sender: 'me', text, timestamp, kind: 'text' },
        });
        sendToClient(partner, {
          type: 'message',
          payload: { id: msgId, sender: 'stranger', text, timestamp, kind: 'text' },
        });
        broadcastSocialState(room);
        return;
      }

      if (event.type === 'send_sticker') {
        const stickerId = event.payload.stickerId;
        if (!VALID_STICKER_IDS.has(stickerId)) return;

        room.messageCounts[session.connectionId] =
          (room.messageCounts[session.connectionId] ?? 0) + 1;
        room.totalMessages += 1;

        const msgId = crypto.randomUUID();
        const timestamp = Date.now();

        sendToClient(session, {
          type: 'message',
          payload: { id: msgId, sender: 'me', text: stickerId, timestamp, kind: 'sticker', stickerId },
        });
        sendToClient(partner, {
          type: 'message',
          payload: {
            id: msgId,
            sender: 'stranger',
            text: stickerId,
            timestamp,
            kind: 'sticker',
            stickerId,
          },
        });
        broadcastSocialState(room);
        return;
      }

      if (event.type === 'send_prompt') {
        const category = event.payload.category;
        const promptIdx = pickRandomPromptIndex(category);
        const msgId = crypto.randomUUID();
        const timestamp = Date.now();
        for (const cid of room.participants) {
          const target = clients.get(cid);
          if (!target) continue;
          sendToClient(target, {
            type: 'message',
            payload: {
              id: msgId,
              sender: 'system',
              text: getPromptByIndex(category, promptIdx, target.lang),
              timestamp,
              kind: 'prompt',
              promptCategory: category,
            },
          });
        }
        return;
      }

      if (event.type === 'start_game') {
        room.game = createInitialGame(event.payload.gameType, room.participants);
        const labels: Record<Language, Record<GameType, string>> = {
          id: {
            tictactoe: 'Tic-Tac-Toe',
            connect4: 'Connect 4',
            rps: 'Batu Gunting Kertas',
          },
          en: {
            tictactoe: 'Tic-Tac-Toe',
            connect4: 'Connect 4',
            rps: 'Rock Paper Scissors',
          },
        };
        const msgId = crypto.randomUUID();
        const ts = Date.now();
        for (const cid of room.participants) {
          const target = clients.get(cid);
          if (!target) continue;
          const label = labels[target.lang][event.payload.gameType];
          const text =
            target.lang === 'en' ? `${label} started.` : `Permainan ${label} dimulai.`;
          sendToClient(target, {
            type: 'message',
            payload: { id: msgId, sender: 'system', text, timestamp: ts },
          });
        }
        broadcastGameState(room);
        return;
      }

      if (event.type === 'close_game') {
        room.game = null;
        broadcastGameState(room);
        return;
      }

      if (event.type === 'game_rematch') {
        if (!room.game) return;
        room.game = createInitialGame(room.game.type, room.participants);
        broadcastGameState(room);
        return;
      }

      if (event.type === 'game_move') {
        if (!room.game) return;
        if (room.game.type === 'tictactoe' && event.payload.gameType === 'tictactoe') {
          const g = room.game;
          if (g.winner) return;
          const idx = event.payload.index;
          if (typeof idx !== 'number' || idx < 0 || idx > 8 || g.board[idx] !== null) return;
          const playerSymbol = g.playerX === session.connectionId ? 'X' : 'O';
          if (playerSymbol !== g.currentTurn) return;
          g.board[idx] = playerSymbol;
          g.winner = checkTicTacToeWinner(g.board);
          g.currentTurn = g.currentTurn === 'X' ? 'O' : 'X';
          broadcastGameState(room);
        } else if (room.game.type === 'connect4' && event.payload.gameType === 'connect4') {
          const g = room.game;
          if (g.winner) return;
          const col = event.payload.col;
          if (typeof col !== 'number' || col < 0 || col > 6) return;
          const playerColor = g.playerR === session.connectionId ? 'R' : 'Y';
          if (playerColor !== g.currentTurn) return;
          let targetRow = -1;
          for (let r = 5; r >= 0; r--) {
            if (g.grid[r][col] === null) {
              targetRow = r;
              break;
            }
          }
          if (targetRow === -1) return;
          g.grid[targetRow][col] = playerColor;
          g.lastMove = { row: targetRow, col };
          g.winner = checkConnect4Winner(g.grid);
          g.currentTurn = g.currentTurn === 'R' ? 'Y' : 'R';
          broadcastGameState(room);
        } else if (room.game.type === 'rps' && event.payload.gameType === 'rps') {
          const g = room.game;
          if (g.matchWinnerConnId) return;
          const choice = event.payload.choice;
          if (!choice || !['rock', 'paper', 'scissors'].includes(choice)) return;
          g.choices[session.connectionId] = choice;

          const p0 = room.participants[0];
          const p1 = room.participants[1];
          const c0 = g.choices[p0];
          const c1 = g.choices[p1];

          if (c0 && c1) {
            let winnerConnId: string | 'draw' = 'draw';
            if (c0 !== c1) {
              const p0Wins =
                (c0 === 'rock' && c1 === 'scissors') ||
                (c0 === 'paper' && c1 === 'rock') ||
                (c0 === 'scissors' && c1 === 'paper');
              winnerConnId = p0Wins ? p0 : p1;
              g.scores[winnerConnId] += 1;
            }
            g.lastResult = {
              choices: { [p0]: c0, [p1]: c1 },
              winnerConnId,
            };
            if (g.scores[p0] >= 2) g.matchWinnerConnId = p0;
            else if (g.scores[p1] >= 2) g.matchWinnerConnId = p1;
            else g.round += 1;

            g.choices[p0] = null;
            g.choices[p1] = null;
          }
          broadcastGameState(room);
        }
        return;
      }

      if (event.type === 'submit_social') {
        if (room.totalMessages < REQUIRED_MESSAGES_FOR_SOCIALS) return;
        const platform = event.payload.platform.trim();
        const handle = event.payload.handle.trim();
        if (!platform || !handle || handle.length > 60) return;

        room.socials[session.connectionId] = `${platform}: ${handle}`;
        const p0 = room.participants[0];
        const p1 = room.participants[1];
        if (room.socials[p0] && room.socials[p1] && !room.socialsRevealed) {
          room.socialsRevealed = true;
          const revealTimestamp = Date.now();
          for (const cid of room.participants) {
            const other = getPartnerConnectionId(room, cid);
            sendToClient(clients.get(cid), {
              type: 'message',
              payload: {
                id: crypto.randomUUID(),
                sender: 'system',
                text: 'Kedua pihak sepakat bertukar akun sosial media.',
                timestamp: revealTimestamp,
                kind: 'socials_reveal',
                socialsData: {
                  mySocial: room.socials[cid],
                  partnerSocial: room.socials[other],
                },
              },
            });
          }
        }
        broadcastSocialState(room);
        return;
      }

      if (event.type === 'skip_chat') {
        endRoom(room.id, session.connectionId, 'skipped');
        return;
      }

      if (event.type === 'report_partner') {
        const partnerSession = clients.get(partnerId);
        if (partnerSession) {
          const until = Date.now() + 1000 * 60 * 30; // 30-minute cooldown ban
          const banRecord = {
            until,
            reason: `Laporan diterima (${event.payload.reason}). Akses chat ditangguhkan sementara.`,
          };
          bannedBrowsers.set(partnerSession.browserId, banRecord);
          sendToClient(partnerSession, { type: 'banned', payload: banRecord });
        }
        endRoom(room.id, session.connectionId, 'reported');
      }
    });

    ws.on('close', () => {
      session.queueSeq += 1;
      removeFromQueue(connectionId);
      if (session.roomId) {
        endRoom(session.roomId, connectionId, 'disconnected');
      }
      clients.delete(connectionId);
      broadcastStats();
    });
  });

  // Periodic queue sweep for mood fallback
  setInterval(() => {
    tryMatchQueue();
  }, 1500);

  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Unseen server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
