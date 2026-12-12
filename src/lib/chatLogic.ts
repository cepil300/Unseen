import type { GeoCoords, Language, PromptCategory } from '../../shared/types.ts';

export const SAFE_FILTER_MESSAGE_LIMIT = 5;

export const VALID_STICKER_IDS = new Set([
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

export const VALID_GIF_IDS = new Set([
  'gif_joy',
  'gif_rofl',
  'gif_heart_eyes',
  'gif_hearts',
  'gif_sob',
  'gif_scream',
  'gif_mindblown',
  'gif_thinking',
  'gif_cool',
  'gif_party',
  'gif_clap',
  'gif_thumbsup',
  'gif_fire',
  'gif_heart',
  'gif_broken',
  'gif_confetti',
  'gif_100',
  'gif_raise',
  'gif_skull',
  'gif_ghost',
  'gif_sleep',
  'gif_rage',
  'gif_melt',
  'gif_salute',
]);

export const PROMPTS: Record<PromptCategory, Record<Language, string[]>> = {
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

export const COUNTRY_COORDS: Record<string, GeoCoords> = {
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

export function mapCountryCodeToDisplay(code: string, fallbackName?: string): string {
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

export function getFallbackCoords(country: string): GeoCoords {
  return COUNTRY_COORDS[country] ?? { lat: -6.2088, lng: 106.8456 };
}

export function haversineKm(a: GeoCoords, b: GeoCoords): number {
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

export function computeDistanceKm(
  aCountry: string,
  aCoords: GeoCoords | undefined,
  bCountry: string,
  bCoords: GeoCoords | undefined,
): number | null {
  if (aCoords && bCoords && aCountry !== bCountry) {
    return Math.max(1, Math.round(haversineKm(aCoords, bCoords)));
  }
  if (aCoords && bCoords) {
    return Math.max(1, Math.round(haversineKm(aCoords, bCoords)));
  }
  if (aCountry === bCountry) {
    return null;
  }
  return Math.max(1, Math.round(haversineKm(getFallbackCoords(aCountry), getFallbackCoords(bCountry))));
}

export function symmetricPairScore(idA: string, idB: string): number {
  const key = idA < idB ? `${idA}:${idB}` : `${idB}:${idA}`;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function pickRandomPromptIndex(category: PromptCategory): number {
  const list = PROMPTS[category].id;
  return Math.floor(Math.random() * list.length);
}

export function getPromptByIndex(category: PromptCategory, index: number, lang: Language): string {
  const list = PROMPTS[category][lang];
  return list[((index % list.length) + list.length) % list.length];
}

export function containsBlockedContactInfo(text: string, lang: Language): string | null {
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

export function checkTicTacToeWinner(board: Array<'X' | 'O' | null>): 'X' | 'O' | 'draw' | null {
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

export function checkConnect4Winner(grid: Array<Array<'R' | 'Y' | null>>): 'R' | 'Y' | 'draw' | null {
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

export async function resolveClientGeo(): Promise<{ country: string; coords?: GeoCoords }> {
  // 1. Try local /api/geo if served with a Node server (e.g. AI Studio dev)
  try {
    const res = await fetch('/api/geo', { signal: AbortSignal.timeout(1200) });
    if (res.ok) {
      const data = (await res.json()) as { country?: string; coords?: GeoCoords };
      if (data.country) {
        return { country: data.country, coords: data.coords };
      }
    }
  } catch {
    // Ignore on static hosting (GitHub Pages)
  }

  // 2. Direct client-side IP geolocation (works on static hosting without backend)
  try {
    const res = await fetch('https://ipwho.is/', { signal: AbortSignal.timeout(2000) });
    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        country?: string;
        country_code?: string;
        latitude?: number;
        longitude?: number;
      };
      if (data.success !== false && data.country_code) {
        const country = mapCountryCodeToDisplay(data.country_code, data.country);
        const coords =
          typeof data.latitude === 'number' && typeof data.longitude === 'number'
            ? { lat: data.latitude, lng: data.longitude }
            : COUNTRY_COORDS[country];
        return { country, coords };
      }
    }
  } catch {
    // Fallback
  }

  try {
    const res = await fetch('https://get.geojs.io/v1/ip/geo.json', { signal: AbortSignal.timeout(2000) });
    if (res.ok) {
      const data = (await res.json()) as {
        country?: string;
        country_code?: string;
        latitude?: string;
        longitude?: string;
      };
      if (data.country_code) {
        const country = mapCountryCodeToDisplay(data.country_code, data.country);
        const lat = Number(data.latitude);
        const lng = Number(data.longitude);
        const coords = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : COUNTRY_COORDS[country];
        return { country, coords };
      }
    }
  } catch {
    // Fallback
  }

  const navLang = (typeof navigator !== 'undefined' ? navigator.language : 'id').toLowerCase();
  if (navLang.startsWith('ms')) return { country: 'Malaysia', coords: COUNTRY_COORDS.Malaysia };
  if (navLang.startsWith('ja')) return { country: 'Jepang', coords: COUNTRY_COORDS.Jepang };
  if (navLang.startsWith('ko')) return { country: 'Korea Selatan', coords: COUNTRY_COORDS['Korea Selatan'] };
  if (navLang.includes('en-sg')) return { country: 'Singapura', coords: COUNTRY_COORDS.Singapura };
  if (navLang.includes('en-au')) return { country: 'Australia', coords: COUNTRY_COORDS.Australia };
  if (navLang.includes('en-gb')) return { country: 'Inggris', coords: COUNTRY_COORDS.Inggris };
  return { country: 'Indonesia', coords: COUNTRY_COORDS.Indonesia };
}
