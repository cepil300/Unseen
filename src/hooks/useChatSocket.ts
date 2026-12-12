import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type {
  ActiveGameState,
  ChatEndReason,
  ChatMessage,
  ChatSessionSummary,
  Connect4State,
  GameType,
  GeoCoords,
  Language,
  MoodPreference,
  PromptCategory,
  RpsChoice,
  RpsState,
  ServerStats,
  SocialSwapStatus,
  TicTacToeState,
} from '../../shared/types.ts';
import { getSupabaseClient, SUPABASE_ANON_KEY } from '../config/supabase.ts';
import {
  checkConnect4Winner,
  checkTicTacToeWinner,
  computeDistanceKm,
  containsBlockedContactInfo,
  getFallbackCoords,
  getPromptByIndex,
  haversineKm,
  pickRandomPromptIndex,
  SAFE_FILTER_MESSAGE_LIMIT,
  symmetricPairScore,
  VALID_GIF_IDS,
  VALID_STICKER_IDS,
} from '../lib/chatLogic.ts';
import { getCopy } from '../i18n/translations.ts';
import {
  decryptPayload,
  deriveRoomAesKey,
  deriveSafetyCode,
  encryptPayload,
  generateEcdhKeyPair,
  isE2eeSupported,
  isEncryptedEnvelope,
  type EphemeralKeyPair,
} from '../lib/e2ee.ts';

export type ChatPhase = 'idle' | 'queued' | 'matched' | 'ended';

const BROWSER_ID_KEY = 'duaasing_browser_id';
const BAN_KEY = 'duaasing_ban';
const DEFAULT_BOT_API_URL = 'https://ngnwneaxymxyrtiftyjk.supabase.co/functions/v1/groq-bot';
const BOT_API_BASE = (import.meta.env.VITE_BOT_API_URL || DEFAULT_BOT_API_URL)
  .trim()
  .replace(/\/+$/, '');
const botApiUrl = (path: string) => `${BOT_API_BASE}${path}`;
const BOT_SUPABASE_ANON_KEY = (
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  SUPABASE_ANON_KEY ||
  ''
)
  .trim()
  .replace(/^['"]|['"]$/g, '');

function getBotApiHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (BOT_SUPABASE_ANON_KEY) {
    headers.Authorization = `Bearer ${BOT_SUPABASE_ANON_KEY}`;
    headers.apikey = BOT_SUPABASE_ANON_KEY;
  }
  return headers;
}

interface LobbyPresence {
  sessionId: string;
  browserId: string;
  status: 'idle' | 'queued' | 'chatting';
  country: string;
  lang: Language;
  mood: MoodPreference;
  nearest: boolean;
  coords?: GeoCoords;
  inviteCode?: string;
  queuedAt?: number;
  lastPartnerBrowserId?: string;
  lastEndedAt?: number;
}

interface PendingOffer {
  roomId: string;
  targetSessionId: string;
  promptCategory: PromptCategory;
  promptIndex: number;
  expiresAt: number;
  keyPair: EphemeralKeyPair;
}

interface ActiveRoomInfo {
  roomId: string;
  partnerSessionId: string;
  partnerBrowserId: string;
  partnerCountry: string;
  partnerCoords?: GeoCoords;
  isBot?: boolean;
  botSessionId?: string;
  botSessionState?: unknown;
}

interface ActiveSessionTracker {
  roomId: string;
  startedAt: number;
  partnerCountry: string;
  partnerDistanceKm: number | null;
  myCount: number;
  partnerCount: number;
  seenPartnerIds: Set<string>;
  gamesCount: number;
}

interface InternalRpsTracker {
  round: number;
  myScore: number;
  partnerScore: number;
  myChoice: RpsChoice | null;
  partnerChoice: RpsChoice | null;
  lastRoundResult: RpsState['lastRoundResult'];
  matchWinner: 'me' | 'partner' | null;
}

function getOrCreateBrowserId(): string {
  try {
    const existing = localStorage.getItem(BROWSER_ID_KEY);
    if (existing) return existing;
    const generated = crypto.randomUUID();
    localStorage.setItem(BROWSER_ID_KEY, generated);
    return generated;
  } catch {
    return crypto.randomUUID();
  }
}

function loadSavedBan(): { until: number; reason: string } | null {
  try {
    const raw = localStorage.getItem(BAN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { until?: number; reason?: string };
    if (parsed && typeof parsed.until === 'number' && parsed.until > Date.now() && parsed.reason) {
      return { until: parsed.until, reason: parsed.reason };
    }
    localStorage.removeItem(BAN_KEY);
  } catch {
    // Ignore storage errors
  }
  return null;
}

function saveBan(record: { until: number; reason: string }): void {
  try {
    localStorage.setItem(BAN_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage errors
  }
}

function generateLocalSafetyCode(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join('');
  return `${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}

function pickBotTicTacToeMove(board: Array<'X' | 'O' | null>, botSymbol: 'X' | 'O'): number | null {
  const humanSymbol = botSymbol === 'X' ? 'O' : 'X';
  const empty = board
    .map((cell, idx) => (cell === null ? idx : -1))
    .filter((idx) => idx !== -1);
  if (empty.length === 0) return null;

  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = botSymbol;
    if (checkTicTacToeWinner(copy) === botSymbol) return idx;
  }

  if (Math.random() < 0.85) {
    for (const idx of empty) {
      const copy = [...board];
      copy[idx] = humanSymbol;
      if (checkTicTacToeWinner(copy) === humanSymbol) return idx;
    }
  }

  if (board[4] === null && Math.random() < 0.7) return 4;
  const corners = [0, 2, 6, 8].filter((idx) => board[idx] === null);
  if (corners.length > 0 && Math.random() < 0.75) {
    return corners[Math.floor(Math.random() * corners.length)];
  }
  return empty[Math.floor(Math.random() * empty.length)];
}

function pickBotConnect4Col(grid: Array<Array<'R' | 'Y' | null>>, botColor: 'R' | 'Y'): number | null {
  const humanColor = botColor === 'R' ? 'Y' : 'R';
  const validCols: number[] = [];
  for (let c = 0; c < 7; c++) {
    if (grid[0][c] === null) validCols.push(c);
  }
  if (validCols.length === 0) return null;

  const dropRow = (col: number) => {
    for (let r = 5; r >= 0; r--) {
      if (grid[r][col] === null) return r;
    }
    return -1;
  };

  for (const c of validCols) {
    const r = dropRow(c);
    const copy = grid.map((row) => [...row]);
    copy[r][c] = botColor;
    if (checkConnect4Winner(copy) === botColor) return c;
  }

  if (Math.random() < 0.85) {
    for (const c of validCols) {
      const r = dropRow(c);
      const copy = grid.map((row) => [...row]);
      copy[r][c] = humanColor;
      if (checkConnect4Winner(copy) === humanColor) return c;
    }
  }

  const centerPreferred = [3, 2, 4, 1, 5, 0, 6].filter((c) => validCols.includes(c));
  if (centerPreferred.length > 0 && Math.random() < 0.7) {
    return centerPreferred[Math.floor(Math.random() * Math.min(3, centerPreferred.length))];
  }
  return validCols[Math.floor(Math.random() * validCols.length)];
}

export function useChatSocket(initialCountry: string, lang: Language) {
  const sessionIdRef = useRef<string>(crypto.randomUUID());
  const browserIdRef = useRef<string>(getOrCreateBrowserId());
  const lobbyChannelRef = useRef<RealtimeChannel | null>(null);
  const roomChannelRef = useRef<RealtimeChannel | null>(null);

  const countryRef = useRef(initialCountry);
  countryRef.current = initialCountry;
  const langRef = useRef(lang);
  langRef.current = lang;

  const [connected, setConnected] = useState(false);
  const [phase, setPhase] = useState<ChatPhase>('idle');
  const phaseRef = useRef<ChatPhase>('idle');
  phaseRef.current = phase;

  const [stats, setStats] = useState<ServerStats>({
    onlineCount: 0,
    queueCount: 0,
    activeChats: 0,
  });
  const [partnerCountry, setPartnerCountry] = useState<string>('');
  const [partnerMood, setPartnerMood] = useState<MoodPreference>('any');
  const [partnerDistanceKm, setPartnerDistanceKm] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const messagesRef = useRef<ChatMessage[]>([]);
  messagesRef.current = messages;
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [activeGame, setActiveGame] = useState<ActiveGameState | null>(null);
  const activeGameRef = useRef<ActiveGameState | null>(null);
  activeGameRef.current = activeGame;

  const [socialsState, setSocialsState] = useState<SocialSwapStatus>({
    unlocked: false,
    totalMessages: 0,
    requiredMessages: 6,
    mySubmitted: false,
    partnerRequested: false,
    revealed: false,
  });
  const [blockedReason, setBlockedReason] = useState<string | null>(null);
  const [endReason, setEndReason] = useState<ChatEndReason | null>(null);
  const [sessionSummary, setSessionSummary] = useState<ChatSessionSummary | null>(null);
  const [banInfo, setBanInfo] = useState<{ until: number; reason: string } | null>(() => loadSavedBan());
  const [queueInviteCode, setQueueInviteCode] = useState<string | undefined>(undefined);
  const [e2eeActive, setE2eeActive] = useState(false);
  const [e2eeSafetyCode, setE2eeSafetyCode] = useState<string | null>(null);

  const searchParamsRef = useRef<{
    country: string;
    mood: MoodPreference;
    inviteCode?: string;
    nearest?: boolean;
    coords?: GeoCoords;
    queuedAt?: number;
  }>({ country: initialCountry, mood: 'any' });

  const lastPartnerRef = useRef<{ browserId?: string; endedAt?: number }>({});
  const pendingOfferRef = useRef<PendingOffer | null>(null);
  const offerCreatingRef = useRef<boolean>(false);
  const acceptingOfferRef = useRef<string | null>(null);
  const nextKeyPairPromiseRef = useRef<Promise<EphemeralKeyPair> | null>(null);
  const roomKeyRef = useRef<{ roomId: string; key: CryptoKey } | null>(null);
  const sendChainRef = useRef<Promise<void>>(Promise.resolve());
  const recvChainRef = useRef<Promise<void>>(Promise.resolve());
  const activeRoomRef = useRef<ActiveRoomInfo | null>(null);
  const sessionTrackerRef = useRef<ActiveSessionTracker | null>(null);
  const mySentCountRef = useRef<number>(0);
  const rpsRef = useRef<InternalRpsTracker | null>(null);
  const botFallbackTimerRef = useRef<number | null>(null);
  const botDebounceTimerRef = useRef<number | null>(null);
  const botGameTimerRef = useRef<number | null>(null);
  const botInactivityTimerRef = useRef<number | null>(null);
  const botIdleNudgedRef = useRef<boolean>(false);
  const scheduleBotReplyRef = useRef<
    ((
      botSessionId: string,
      roomId: string,
      eventNote?: string,
      immediate?: boolean,
      skipOnError?: boolean,
    ) => void) | null
  >(null);
  const botTypingTimersRef = useRef<number[]>([]);
  const botAbortRef = useRef<AbortController | null>(null);
  const userTypingRef = useRef<boolean>(false);

  const finalizeSessionSummary = useCallback((reason: ChatEndReason) => {
    const tracker = sessionTrackerRef.current;
    if (!tracker) return;
    const endedAt = Date.now();
    const durationSeconds = Math.max(0, Math.round((endedAt - tracker.startedAt) / 1000));
    setSessionSummary({
      id: `${tracker.roomId}-${endedAt}`,
      reason,
      partnerCountry: tracker.partnerCountry,
      partnerDistanceKm: tracker.partnerDistanceKm,
      durationSeconds,
      myMessages: tracker.myCount,
      partnerMessages: tracker.partnerCount,
      totalMessages: tracker.myCount + tracker.partnerCount,
      gamesPlayed: tracker.gamesCount,
      endedAt,
    });
    sessionTrackerRef.current = null;
  }, []);

  const prewarmKeyPair = useCallback(() => {
    if (!isE2eeSupported()) return;
    if (!nextKeyPairPromiseRef.current) {
      nextKeyPairPromiseRef.current = generateEcdhKeyPair().catch((err) => {
        nextKeyPairPromiseRef.current = null;
        throw err;
      });
    }
  }, []);

  const acquireKeyPair = useCallback(async (): Promise<EphemeralKeyPair> => {
    const existing = nextKeyPairPromiseRef.current;
    nextKeyPairPromiseRef.current = null;
    const kp = existing ? await existing : await generateEcdhKeyPair();
    prewarmKeyPair();
    return kp;
  }, [prewarmKeyPair]);

  const broadcastEncrypted = useCallback(
    (
      roomCh: RealtimeChannel | null,
      roomId: string | undefined,
      event: string,
      payloadData: unknown,
    ) => {
      const keyEntry = roomKeyRef.current;
      if (!roomCh || !roomId || !keyEntry || keyEntry.roomId !== roomId) return;
      const aesKey = keyEntry.key;
      sendChainRef.current = sendChainRef.current
        .then(async () => {
          if (roomChannelRef.current !== roomCh || roomKeyRef.current?.roomId !== roomId) return;
          const envelope = await encryptPayload(aesKey, payloadData, roomId);
          await roomCh.send({
            type: 'broadcast',
            event,
            payload: { e2ee: envelope },
          });
        })
        .catch(() => {
          // Ignore transient broadcast/encryption errors
        });
    },
    [],
  );

  const buildLobbyPresence = useCallback(
    (statusOverride?: 'idle' | 'queued' | 'chatting'): LobbyPresence => {
      const status =
        statusOverride ??
        (phaseRef.current === 'queued'
          ? 'queued'
          : phaseRef.current === 'matched'
            ? 'chatting'
            : 'idle');
      const sp = searchParamsRef.current;
      return {
        sessionId: sessionIdRef.current,
        browserId: browserIdRef.current,
        status,
        country: sp.country || countryRef.current,
        lang: langRef.current,
        mood: sp.mood || 'any',
        nearest: Boolean(sp.nearest),
        coords: sp.coords,
        inviteCode: status === 'queued' ? sp.inviteCode : undefined,
        queuedAt: status === 'queued' ? sp.queuedAt : undefined,
        lastPartnerBrowserId: lastPartnerRef.current.browserId,
        lastEndedAt: lastPartnerRef.current.endedAt,
      };
    },
    [],
  );

  const trackLobbyPresence = useCallback(
    (statusOverride?: 'idle' | 'queued' | 'chatting') => {
      const ch = lobbyChannelRef.current;
      if (!ch) return;
      ch.track(buildLobbyPresence(statusOverride)).catch(() => {
        // Ignore transient track errors
      });
    },
    [buildLobbyPresence],
  );

  const clearBotFallbackTimer = useCallback(() => {
    if (botFallbackTimerRef.current !== null) {
      window.clearTimeout(botFallbackTimerRef.current);
      botFallbackTimerRef.current = null;
    }
  }, []);

  const clearBotInactivityTimer = useCallback(() => {
    if (botInactivityTimerRef.current !== null) {
      window.clearTimeout(botInactivityTimerRef.current);
      botInactivityTimerRef.current = null;
    }
  }, []);

  const clearBotActivityTimers = useCallback(() => {
    clearBotInactivityTimer();
    if (botDebounceTimerRef.current !== null) {
      window.clearTimeout(botDebounceTimerRef.current);
      botDebounceTimerRef.current = null;
    }
    if (botGameTimerRef.current !== null) {
      window.clearTimeout(botGameTimerRef.current);
      botGameTimerRef.current = null;
    }
    for (const tid of botTypingTimersRef.current) {
      window.clearTimeout(tid);
    }
    botTypingTimersRef.current = [];
    if (botAbortRef.current) {
      botAbortRef.current.abort();
      botAbortRef.current = null;
    }
  }, [clearBotInactivityTimer]);

  const cleanupRoomChannel = useCallback(() => {
    clearBotActivityTimers();
    const prevRoom = activeRoomRef.current;
    if (prevRoom?.isBot && prevRoom.botSessionId) {
      fetch(botApiUrl('/api/bot/end'), {
        method: 'POST',
        headers: getBotApiHeaders(),
        body: JSON.stringify({ sessionId: prevRoom.botSessionId }),
      }).catch(() => {});
    }
    const supabase = getSupabaseClient();
    const roomCh = roomChannelRef.current;
    if (roomCh && supabase) {
      roomChannelRef.current = null;
      supabase.removeChannel(roomCh).catch(() => {
        // Ignore remove errors
      });
    } else {
      roomChannelRef.current = null;
    }
    activeRoomRef.current = null;
    roomKeyRef.current = null;
    rpsRef.current = null;
    setE2eeActive(false);
    setE2eeSafetyCode(null);
  }, [clearBotActivityTimers]);

  const requeueAfterPartnerLeft = useCallback(
    (reason: 'skipped' | 'disconnected' | 'reported') => {
      const prevRoom = activeRoomRef.current;
      if (prevRoom) {
        lastPartnerRef.current = {
          browserId: prevRoom.partnerBrowserId,
          endedAt: Date.now(),
        };
      }
      finalizeSessionSummary(reason);
      cleanupRoomChannel();
      pendingOfferRef.current = null;
      acceptingOfferRef.current = null;
      offerCreatingRef.current = false;

      searchParamsRef.current = {
        ...searchParamsRef.current,
        inviteCode: undefined,
        queuedAt: undefined,
      };
      phaseRef.current = 'ended';
      setPhase('ended');
      setQueueInviteCode(undefined);
      setPartnerTyping(false);
      setActiveGame(null);
      setBlockedReason(null);
      setEndReason(reason);
      mySentCountRef.current = 0;

      prewarmKeyPair();
      trackLobbyPresence('idle');
    },
    [cleanupRoomChannel, finalizeSessionSummary, prewarmKeyPair, trackLobbyPresence],
  );

  const enterRoom = useCallback(
    (
      roomId: string,
      partner: {
        sessionId: string;
        browserId: string;
        country: string;
        mood: MoodPreference;
        coords?: GeoCoords;
      },
      openingPrompt: { category: PromptCategory; index: number },
      e2ee: { sharedKey: CryptoKey; safetyCode: string },
    ) => {
      const supabase = getSupabaseClient();
      if (!supabase) return;

      clearBotFallbackTimer();
      cleanupRoomChannel();
      pendingOfferRef.current = null;
      acceptingOfferRef.current = null;
      offerCreatingRef.current = false;

      const myCountry = searchParamsRef.current.country || countryRef.current;
      const myCoords = searchParamsRef.current.coords;
      const distanceKm = computeDistanceKm(myCountry, myCoords, partner.country, partner.coords);

      activeRoomRef.current = {
        roomId,
        partnerSessionId: partner.sessionId,
        partnerBrowserId: partner.browserId,
        partnerCountry: partner.country,
        partnerCoords: partner.coords,
      };
      sessionTrackerRef.current = {
        roomId,
        startedAt: Date.now(),
        partnerCountry: partner.country,
        partnerDistanceKm: distanceKm,
        myCount: 0,
        partnerCount: 0,
        seenPartnerIds: new Set<string>(),
        gamesCount: 0,
      };
      roomKeyRef.current = { roomId, key: e2ee.sharedKey };
      sendChainRef.current = Promise.resolve();
      recvChainRef.current = Promise.resolve();
      mySentCountRef.current = 0;

      phaseRef.current = 'matched';
      setPhase('matched');
      setSessionSummary(null);
      setE2eeActive(true);
      setE2eeSafetyCode(e2ee.safetyCode);
      setQueueInviteCode(undefined);
      setPartnerCountry(partner.country);
      setPartnerMood(partner.mood || 'any');
      setPartnerDistanceKm(distanceKm);
      setEndReason(null);
      setBlockedReason(null);
      setActiveGame(null);
      setPartnerTyping(false);
      setSocialsState({
        unlocked: false,
        totalMessages: 0,
        requiredMessages: 6,
        mySubmitted: false,
        partnerRequested: false,
        revealed: false,
      });
      const nowTs = Date.now();
      setMessages([
        {
          id: `e2ee-${roomId}`,
          sender: 'system',
          text: getCopy(langRef.current).chat.e2eeNotice(e2ee.safetyCode),
          timestamp: nowTs,
          kind: 'e2ee',
        },
        {
          id: crypto.randomUUID(),
          sender: 'system',
          text: getPromptByIndex(openingPrompt.category, openingPrompt.index, langRef.current),
          timestamp: nowTs + 1,
          kind: 'prompt',
          promptCategory: openingPrompt.category,
        },
      ]);

      trackLobbyPresence('chatting');

      let partnerEverJoined = false;
      let roomActive = true;
      const joinedAt = Date.now();

      const roomCh = supabase.channel(`unseen:room:${roomId}`, {
        config: {
          presence: { key: sessionIdRef.current },
          broadcast: { self: false },
        },
      });
      roomChannelRef.current = roomCh;

      const isCurrentRoom = () =>
        roomActive &&
        roomChannelRef.current === roomCh &&
        activeRoomRef.current?.roomId === roomId;

      roomCh.on('presence', { event: 'sync' }, () => {
        if (!isCurrentRoom()) return;
        const state = roomCh.presenceState<{ sessionId?: string }>();
        const hasPartner = Object.keys(state).some((key) => key === partner.sessionId);
        if (hasPartner) {
          partnerEverJoined = true;
        }
      });

      roomCh.on('presence', { event: 'join' }, ({ key }) => {
        if (!isCurrentRoom()) return;
        if (key === partner.sessionId) {
          partnerEverJoined = true;
        }
      });

      roomCh.on('presence', { event: 'leave' }, ({ key }) => {
        if (!isCurrentRoom()) return;
        if (key === partner.sessionId && partnerEverJoined) {
          roomActive = false;
          requeueAfterPartnerLeft('disconnected');
        }
      });

      const decryptRoomEvent = <T,>(
        payload: unknown,
        onDecrypted: (data: T) => void,
      ) => {
        if (!isCurrentRoom()) return;
        const envelope = (payload as { e2ee?: unknown } | null)?.e2ee;
        if (!isEncryptedEnvelope(envelope)) return;
        const aesKey = e2ee.sharedKey;
        recvChainRef.current = recvChainRef.current
          .then(async () => {
            if (!isCurrentRoom()) return;
            const decrypted = await decryptPayload<T>(aesKey, envelope, roomId);
            if (!decrypted || !isCurrentRoom()) return;
            onDecrypted(decrypted);
          })
          .catch(() => {
            // Drop malformed or tampered encrypted payloads
          });
      };

      roomCh.on('broadcast', { event: 'chat_message' }, ({ payload }) => {
        decryptRoomEvent<ChatMessage>(payload, (msg) => {
          partnerEverJoined = true;
          if (!msg || !msg.id) return;
          const tracker = sessionTrackerRef.current;
          if (tracker && tracker.roomId === roomId && !tracker.seenPartnerIds.has(msg.id)) {
            tracker.seenPartnerIds.add(msg.id);
            tracker.partnerCount += 1;
          }
          setMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) return prev;
            return [...prev, { ...msg, sender: 'stranger' }];
          });
          setPartnerTyping(false);
          setBlockedReason(null);
        });
      });

      roomCh.on('broadcast', { event: 'typing' }, ({ payload }) => {
        decryptRoomEvent<{ isTyping?: boolean }>(payload, (data) => {
          partnerEverJoined = true;
          setPartnerTyping(Boolean(data?.isTyping));
        });
      });

      roomCh.on('broadcast', { event: 'prompt' }, ({ payload }) => {
        decryptRoomEvent<{
          id: string;
          category: PromptCategory;
          promptIndex: number;
          timestamp: number;
        }>(payload, (data) => {
          partnerEverJoined = true;
          if (!data?.id) return;
          setMessages((prev) => {
            if (prev.some((m) => m.id === data.id)) return prev;
            return [
              ...prev,
              {
                id: data.id,
                sender: 'system',
                text: getPromptByIndex(data.category, data.promptIndex, langRef.current),
                timestamp: data.timestamp || Date.now(),
                kind: 'prompt',
                promptCategory: data.category,
              },
            ];
          });
        });
      });

      roomCh.on('broadcast', { event: 'game_start' }, ({ payload }) => {
        decryptRoomEvent<{
          gameType: GameType;
          starterSessionId: string;
          messageId?: string;
          timestamp?: number;
        }>(payload, (data) => {
          partnerEverJoined = true;
          if (!data?.gameType) return;
          if (sessionTrackerRef.current?.roomId === roomId) {
            sessionTrackerRef.current.gamesCount += 1;
          }
          const starterIsMe = data.starterSessionId === sessionIdRef.current;

          if (data.gameType === 'tictactoe') {
            const g: TicTacToeState = {
              type: 'tictactoe',
              board: Array(9).fill(null),
              mySymbol: starterIsMe ? 'X' : 'O',
              currentTurn: 'X',
              winner: null,
            };
            rpsRef.current = null;
            setActiveGame(g);
          } else if (data.gameType === 'connect4') {
            const g: Connect4State = {
              type: 'connect4',
              grid: Array.from({ length: 6 }, () => Array<'R' | 'Y' | null>(7).fill(null)),
              myColor: starterIsMe ? 'R' : 'Y',
              currentTurn: 'R',
              winner: null,
              lastMove: null,
            };
            rpsRef.current = null;
            setActiveGame(g);
          } else if (data.gameType === 'rps') {
            const tracker: InternalRpsTracker = {
              round: 1,
              myScore: 0,
              partnerScore: 0,
              myChoice: null,
              partnerChoice: null,
              lastRoundResult: null,
              matchWinner: null,
            };
            rpsRef.current = tracker;
            setActiveGame({
              type: 'rps',
              round: 1,
              myScore: 0,
              partnerScore: 0,
              myChoice: null,
              partnerSubmitted: false,
              lastRoundResult: null,
              matchWinner: null,
            });
          }

          if (data.messageId) {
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
            const label = labels[langRef.current][data.gameType];
            const text =
              langRef.current === 'en' ? `${label} started.` : `Permainan ${label} dimulai.`;
            setMessages((prev) => {
              if (prev.some((m) => m.id === data.messageId)) return prev;
              return [
                ...prev,
                {
                  id: data.messageId!,
                  sender: 'system',
                  text,
                  timestamp: data.timestamp || Date.now(),
                },
              ];
            });
          }
        });
      });

      roomCh.on('broadcast', { event: 'game_move' }, ({ payload }) => {
        decryptRoomEvent<{
          gameType: GameType;
          index?: number;
          col?: number;
          choice?: RpsChoice;
          round?: number;
        }>(payload, (data) => {
          partnerEverJoined = true;

          if (data.gameType === 'tictactoe' && typeof data.index === 'number') {
            setActiveGame((prev) => {
              if (!prev || prev.type !== 'tictactoe' || prev.winner) return prev;
              const partnerSymbol = prev.mySymbol === 'X' ? 'O' : 'X';
              if (prev.currentTurn !== partnerSymbol || prev.board[data.index!] !== null) return prev;
              const nextBoard = [...prev.board];
              nextBoard[data.index!] = partnerSymbol;
              return {
                ...prev,
                board: nextBoard,
                winner: checkTicTacToeWinner(nextBoard),
                currentTurn: prev.mySymbol,
              };
            });
          } else if (data.gameType === 'connect4' && typeof data.col === 'number') {
            setActiveGame((prev) => {
              if (!prev || prev.type !== 'connect4' || prev.winner) return prev;
              const partnerColor = prev.myColor === 'R' ? 'Y' : 'R';
              if (prev.currentTurn !== partnerColor) return prev;
              const nextGrid = prev.grid.map((row) => [...row]);
              let targetRow = -1;
              for (let r = 5; r >= 0; r--) {
                if (nextGrid[r][data.col!] === null) {
                  targetRow = r;
                  break;
                }
              }
              if (targetRow === -1) return prev;
              nextGrid[targetRow][data.col!] = partnerColor;
              return {
                ...prev,
                grid: nextGrid,
                lastMove: { row: targetRow, col: data.col! },
                winner: checkConnect4Winner(nextGrid),
                currentTurn: prev.myColor,
              };
            });
          } else if (data.gameType === 'rps' && data.choice) {
            const tracker = rpsRef.current;
            if (!tracker || tracker.matchWinner) return;
            if (typeof data.round === 'number' && data.round !== tracker.round) return;
            tracker.partnerChoice = data.choice;
            resolveRpsRoundIfReady(tracker);
          }
        });
      });

      roomCh.on('broadcast', { event: 'game_close' }, ({ payload }) => {
        decryptRoomEvent<Record<string, unknown>>(payload, () => {
          rpsRef.current = null;
          setActiveGame(null);
        });
      });

      roomCh.on('broadcast', { event: 'leave_room' }, ({ payload }) => {
        if (!isCurrentRoom()) return;
        roomActive = false;
        const data = payload as {
          reason?: 'skipped' | 'disconnected' | 'reported';
          banRecord?: { until: number; reason: string };
        };
        if (data?.reason === 'reported' && data.banRecord) {
          saveBan(data.banRecord);
          setBanInfo(data.banRecord);
          sessionTrackerRef.current = null;
          setSessionSummary(null);
          cleanupRoomChannel();
          pendingOfferRef.current = null;
          phaseRef.current = 'idle';
          setPhase('idle');
          trackLobbyPresence('idle');
          return;
        }
        requeueAfterPartnerLeft(data?.reason || 'skipped');
      });

      roomCh.subscribe((status) => {
        if (!isCurrentRoom()) return;
        if (status === 'SUBSCRIBED') {
          roomCh.track({ sessionId: sessionIdRef.current }).catch(() => {
            // Ignore track errors
          });
          // Guard against partner failing to appear in room after handshake
          window.setTimeout(() => {
            if (!isCurrentRoom()) return;
            if (!partnerEverJoined && Date.now() - joinedAt >= 6500) {
              roomActive = false;
              requeueAfterPartnerLeft('disconnected');
            }
          }, 7000);
        }
      });
    },
    [clearBotFallbackTimer, cleanupRoomChannel, requeueAfterPartnerLeft, trackLobbyPresence],
  );

  const resetBotInactivityTimer = useCallback(
    (roomId: string) => {
      clearBotInactivityTimer();
      const idleMs = 10000 + Math.floor(Math.random() * 5001); // 10 - 15 seconds

      const scheduleIdleCheck = (delayMs: number, typingGraceLeft: number) => {
        botInactivityTimerRef.current = window.setTimeout(() => {
          botInactivityTimerRef.current = null;
          if (
            phaseRef.current !== 'matched' ||
            activeRoomRef.current?.roomId !== roomId ||
            !activeRoomRef.current?.isBot
          ) {
            return;
          }
          // Wait if bot is still composing/delivering a reply
          if (botDebounceTimerRef.current !== null || botAbortRef.current !== null) {
            return;
          }
          if (userTypingRef.current && typingGraceLeft > 0) {
            scheduleIdleCheck(4000, typingGraceLeft - 1);
            return;
          }

          const botSessionId = activeRoomRef.current?.botSessionId;
          // ~55% chance to check in once if not yet nudged; ~45% (or after nudge) directly skip
          if (!botIdleNudgedRef.current && botSessionId && Math.random() < 0.55) {
            botIdleNudgedRef.current = true;
            const noMessagesYet =
              mySentCountRef.current === 0 && (sessionTrackerRef.current?.partnerCount ?? 0) === 0;
            const isIndoPartner = activeRoomRef.current?.partnerCountry === 'Indonesia';
            const idleNote = isIndoPartner
              ? noMessagesYet
                ? 'You both matched and waited ~12 seconds in silence without Stranger saying anything. Send 1 super short natural check-in in casual Indonesian (e.g. "haloo?", "p", "woi kok diem") OR set shouldLeave=true if impatient. Keep it 2-8 words max.'
                : 'Stranger went quiet and has not replied for ~12 seconds. Either ask briefly in casual Indonesian (e.g. "haloo? kok ilang", "sibuk ya?", "woi masih disitu?") OR set shouldLeave=true if annoyed or bored. Keep it 2-10 words max.'
              : noMessagesYet
                ? 'You both matched and waited ~12 seconds in silence without Stranger saying anything. Send 1 super short natural check-in strictly in your persona native/English language, NEVER Indonesian (e.g. "hey u there?", "hello?", "yo?") OR set shouldLeave=true if impatient. Keep it 2-8 words max.'
                : 'Stranger went quiet and has not replied for ~12 seconds. Either ask briefly strictly in your persona native/English language, NEVER Indonesian (e.g. "u there?", "hello?", "busy?") OR set shouldLeave=true if annoyed or bored. Keep it 2-10 words max.';
            scheduleBotReplyRef.current?.(botSessionId, roomId, idleNote, true, true);
            return;
          }

          requeueAfterPartnerLeft('skipped');
        }, delayMs);
      };

      scheduleIdleCheck(idleMs, 2);
    },
    [clearBotInactivityTimer, requeueAfterPartnerLeft],
  );

  const deliverBotSequence = useCallback(
    (
      roomId: string,
      bubbles: Array<{ text: string; translatedText?: string }>,
      stickerId?: string,
      shouldLeave?: boolean,
      _emotion?: { mood?: string; energy?: number },
      isReplyToUser = true,
    ) => {
      clearBotInactivityTimer();
      setPartnerTyping(false);

      const isCurrentBotRoom = () =>
        phaseRef.current === 'matched' &&
        activeRoomRef.current?.roomId === roomId &&
        Boolean(activeRoomRef.current?.isBot);

      // Deliver strictly ONE bubble per bot reply
      const singleBubble = bubbles.find((b) => b.text.trim().length > 0);

      // Hold 1.5s - 3.0s before showing typing indicator (simulates reading the user's message)
      const readingDelayMs = isReplyToUser
        ? 1500 + Math.floor(Math.random() * 1501)
        : 300 + Math.floor(Math.random() * 250);

      let cursorMs = 0;

      if (singleBubble) {
        const cleanText = singleBubble.text.trim();
        const msPerChar = 45 + Math.floor(Math.random() * 21); // 45-65 ms per char
        const typingDuration = Math.min(6000, Math.max(2000, cleanText.length * msPerChar));
        const startTypingAt = readingDelayMs;
        const deliverAt = startTypingAt + typingDuration;

        const tStart = window.setTimeout(() => {
          if (!isCurrentBotRoom()) return;
          setPartnerTyping(true);
        }, startTypingAt);

        const tSend = window.setTimeout(() => {
          if (!isCurrentBotRoom()) return;
          setPartnerTyping(false);
          const msgId = crypto.randomUUID();
          if (sessionTrackerRef.current?.roomId === roomId) {
            sessionTrackerRef.current.partnerCount += 1;
          }
          setMessages((prev) => [
            ...prev,
            {
              id: msgId,
              sender: 'stranger',
              text: cleanText,
              timestamp: Date.now(),
              kind: 'text',
            },
          ]);
        }, deliverAt);

        botTypingTimersRef.current.push(tStart, tSend);
        cursorMs = deliverAt;
      } else if (stickerId && VALID_STICKER_IDS.has(stickerId)) {
        const stickerAt = readingDelayMs + 600;
        const tSticker = window.setTimeout(() => {
          if (!isCurrentBotRoom()) return;
          setPartnerTyping(false);
          if (sessionTrackerRef.current?.roomId === roomId) {
            sessionTrackerRef.current.partnerCount += 1;
          }
          setMessages((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              sender: 'stranger',
              text: stickerId,
              timestamp: Date.now(),
              kind: 'sticker',
              stickerId,
            },
          ]);
        }, stickerAt);
        botTypingTimersRef.current.push(tSticker);
        cursorMs = stickerAt;
      } else if (shouldLeave) {
        cursorMs = readingDelayMs;
      }

      if (shouldLeave) {
        const leaveAt = cursorMs + 1100;
        const tLeave = window.setTimeout(() => {
          if (!isCurrentBotRoom()) return;
          requeueAfterPartnerLeft('skipped');
        }, leaveAt);
        botTypingTimersRef.current.push(tLeave);
      } else {
        const tDone = window.setTimeout(() => {
          if (!isCurrentBotRoom()) return;
          resetBotInactivityTimer(roomId);
        }, cursorMs + 50);
        botTypingTimersRef.current.push(tDone);
      }
    },
    [clearBotInactivityTimer, requeueAfterPartnerLeft, resetBotInactivityTimer],
  );

  const scheduleBotReply = useCallback(
    (
      botSessionId: string,
      roomId: string,
      eventNote?: string,
      immediate = false,
      skipOnError = false,
    ) => {
      clearBotInactivityTimer();
      if (botDebounceTimerRef.current !== null) {
        window.clearTimeout(botDebounceTimerRef.current);
        botDebounceTimerRef.current = null;
      }

      const runRequest = async (retriedTyping = false, rateLimitRetriesLeft = 2) => {
        if (
          phaseRef.current !== 'matched' ||
          activeRoomRef.current?.roomId !== roomId ||
          activeRoomRef.current?.botSessionId !== botSessionId
        ) {
          return;
        }

        if (userTypingRef.current && !retriedTyping && !immediate) {
          botDebounceTimerRef.current = window.setTimeout(() => {
            void runRequest(true, rateLimitRetriesLeft);
          }, 550);
          return;
        }

        if (botAbortRef.current) {
          botAbortRef.current.abort();
        }
        const controller = new AbortController();
        botAbortRef.current = controller;

        try {
          const res = await fetch(botApiUrl('/api/bot/reply'), {
            method: 'POST',
            headers: getBotApiHeaders(),
            signal: controller.signal,
            body: JSON.stringify({
              sessionId: botSessionId,
              sessionState: activeRoomRef.current?.botSessionState,
              userLang: langRef.current,
              history: messagesRef.current
                .filter((m) => m.kind !== 'e2ee' && m.kind !== 'prompt')
                .slice(-8)
                .map((m) => ({
                  sender: m.sender,
                  text: m.text,
                  kind: m.kind,
                  stickerId: m.stickerId,
                })),
              eventNote,
            }),
          });

          if (!res.ok) {
            if (res.status === 429 && !skipOnError) {
              if (rateLimitRetriesLeft > 0) {
                setPartnerTyping(false);
                setBlockedReason(null);
                botDebounceTimerRef.current = window.setTimeout(() => {
                  botDebounceTimerRef.current = null;
                  void runRequest(true, rateLimitRetriesLeft - 1);
                }, 2000);
                return;
              }
              setPartnerTyping(false);
              setBlockedReason(
                langRef.current === 'en'
                  ? 'Your partner is taking a moment to think, try sending a message again...'
                  : 'Lawan bicara sedang berpikir sebentar...',
              );
              resetBotInactivityTimer(roomId);
              return;
            }
            setPartnerTyping(false);
            if (skipOnError) {
              requeueAfterPartnerLeft('skipped');
            } else {
              resetBotInactivityTimer(roomId);
            }
            return;
          }
          const data = (await res.json()) as {
            bubbles?: Array<{ text: string; translatedText?: string }>;
            messages?: string[];
            stickerId?: string;
            shouldLeave?: boolean;
            emotion?: { mood?: string; energy?: number };
            sessionState?: unknown;
          };

          if (
            phaseRef.current !== 'matched' ||
            activeRoomRef.current?.roomId !== roomId ||
            activeRoomRef.current?.botSessionId !== botSessionId
          ) {
            return;
          }

          setBlockedReason(null);
          if (data.sessionState !== undefined && activeRoomRef.current) {
            activeRoomRef.current.botSessionState = data.sessionState;
          }

          const rawBubbles = Array.isArray(data.bubbles)
            ? data.bubbles
            : Array.isArray(data.messages)
              ? data.messages.map((text) => ({ text }))
              : [];
          const replyBubbles = rawBubbles
            .filter((b) => typeof b?.text === 'string' && b.text.trim().length > 0)
            .slice(0, 1);

          if (replyBubbles.length > 0 || data.stickerId || data.shouldLeave) {
            deliverBotSequence(
              roomId,
              replyBubbles,
              data.stickerId,
              data.shouldLeave,
              data.emotion,
              !skipOnError,
            );
          } else {
            setPartnerTyping(false);
            if (skipOnError) {
              requeueAfterPartnerLeft('skipped');
            } else {
              resetBotInactivityTimer(roomId);
            }
          }
        } catch {
          setPartnerTyping(false);
          if (
            phaseRef.current === 'matched' &&
            activeRoomRef.current?.roomId === roomId &&
            activeRoomRef.current?.isBot
          ) {
            if (skipOnError) {
              requeueAfterPartnerLeft('skipped');
            } else {
              resetBotInactivityTimer(roomId);
            }
          }
        } finally {
          if (botAbortRef.current === controller) {
            botAbortRef.current = null;
          }
        }
      };

      const delayMs = immediate ? 150 : 200 + Math.floor(Math.random() * 200);
      botDebounceTimerRef.current = window.setTimeout(() => {
        botDebounceTimerRef.current = null;
        void runRequest(false);
      }, delayMs);
    },
    [clearBotInactivityTimer, deliverBotSequence, requeueAfterPartnerLeft, resetBotInactivityTimer],
  );

  scheduleBotReplyRef.current = scheduleBotReply;

  const scheduleBotGameMove = useCallback(
    (roomId: string, game: ActiveGameState) => {
      if (botGameTimerRef.current !== null) {
        window.clearTimeout(botGameTimerRef.current);
        botGameTimerRef.current = null;
      }

      const isCurrentBotRoom = () =>
        phaseRef.current === 'matched' &&
        activeRoomRef.current?.roomId === roomId &&
        Boolean(activeRoomRef.current?.isBot);

      if (game.type === 'tictactoe') {
        const botSymbol = game.mySymbol === 'X' ? 'O' : 'X';
        if (game.winner || game.currentTurn !== botSymbol) return;

        botGameTimerRef.current = window.setTimeout(() => {
          botGameTimerRef.current = null;
          if (!isCurrentBotRoom()) return;
          const prev = activeGameRef.current;
          if (!prev || prev.type !== 'tictactoe' || prev.winner || prev.currentTurn !== botSymbol) {
            return;
          }
          const idx = pickBotTicTacToeMove(prev.board, botSymbol);
          if (idx === null) return;
          const nextBoard = [...prev.board];
          nextBoard[idx] = botSymbol;
          const winner = checkTicTacToeWinner(nextBoard);
          setActiveGame({
            ...prev,
            board: nextBoard,
            winner,
            currentTurn: prev.mySymbol,
          });
          const botSessionId = activeRoomRef.current?.botSessionId;
          if (winner && botSessionId && Math.random() < 0.7) {
            const outcomeNote =
              winner === 'draw'
                ? 'You just tied a Tic-Tac-Toe game (draw).'
                : winner === botSymbol
                  ? 'You just WON the Tic-Tac-Toe game! Tease or celebrate briefly in 1 short bubble.'
                  : 'You just LOST the Tic-Tac-Toe game.';
            scheduleBotReply(botSessionId, roomId, outcomeNote);
          }
        }, 700 + Math.floor(Math.random() * 700));
      } else if (game.type === 'connect4') {
        const botColor = game.myColor === 'R' ? 'Y' : 'R';
        if (game.winner || game.currentTurn !== botColor) return;

        botGameTimerRef.current = window.setTimeout(() => {
          botGameTimerRef.current = null;
          if (!isCurrentBotRoom()) return;
          const prev = activeGameRef.current;
          if (!prev || prev.type !== 'connect4' || prev.winner || prev.currentTurn !== botColor) {
            return;
          }
          const col = pickBotConnect4Col(prev.grid, botColor);
          if (col === null) return;
          const nextGrid = prev.grid.map((row) => [...row]);
          let targetRow = -1;
          for (let r = 5; r >= 0; r--) {
            if (nextGrid[r][col] === null) {
              targetRow = r;
              break;
            }
          }
          if (targetRow === -1) return;
          nextGrid[targetRow][col] = botColor;
          const winner = checkConnect4Winner(nextGrid);
          setActiveGame({
            ...prev,
            grid: nextGrid,
            lastMove: { row: targetRow, col },
            winner,
            currentTurn: prev.myColor,
          });
          const botSessionId = activeRoomRef.current?.botSessionId;
          if (winner && botSessionId && Math.random() < 0.7) {
            const outcomeNote =
              winner === 'draw'
                ? 'You just tied a Connect 4 game (draw).'
                : winner === botColor
                  ? 'You just WON Connect 4! React playfully in 1 short bubble.'
                  : 'You just LOST Connect 4.';
            scheduleBotReply(botSessionId, roomId, outcomeNote);
          }
        }, 800 + Math.floor(Math.random() * 750));
      }
    },
    [scheduleBotReply],
  );

  const enterBotRoom = useCallback(
    (botData: {
      sessionId: string;
      partnerCountry: string;
      partnerDistanceKm: number | null;
      partnerCoords: GeoCoords;
      initialOpener: { text: string; translatedText?: string } | null;
      sessionState?: unknown;
    }) => {
      clearBotFallbackTimer();
      cleanupRoomChannel();
      pendingOfferRef.current = null;
      acceptingOfferRef.current = null;
      offerCreatingRef.current = false;

      const roomId = crypto.randomUUID();
      const safetyCode = generateLocalSafetyCode();
      const promptCategory: PromptCategory = 'icebreaker';
      const promptIndex = pickRandomPromptIndex(promptCategory);

      activeRoomRef.current = {
        roomId,
        partnerSessionId: `peer-${botData.sessionId}`,
        partnerBrowserId: `peer-${botData.sessionId}`,
        partnerCountry: botData.partnerCountry,
        partnerCoords: botData.partnerCoords,
        isBot: true,
        botSessionId: botData.sessionId,
        botSessionState: botData.sessionState,
      };
      sessionTrackerRef.current = {
        roomId,
        startedAt: Date.now(),
        partnerCountry: botData.partnerCountry,
        partnerDistanceKm: botData.partnerDistanceKm,
        myCount: 0,
        partnerCount: 0,
        seenPartnerIds: new Set<string>(),
        gamesCount: 0,
      };
      mySentCountRef.current = 0;
      userTypingRef.current = false;
      botIdleNudgedRef.current = false;

      phaseRef.current = 'matched';
      setPhase('matched');
      setSessionSummary(null);
      setE2eeActive(true);
      setE2eeSafetyCode(safetyCode);
      setQueueInviteCode(undefined);
      setPartnerCountry(botData.partnerCountry);
      setPartnerMood('any');
      setPartnerDistanceKm(botData.partnerDistanceKm);
      setEndReason(null);
      setBlockedReason(null);
      setActiveGame(null);
      setPartnerTyping(false);
      setSocialsState({
        unlocked: false,
        totalMessages: 0,
        requiredMessages: 6,
        mySubmitted: false,
        partnerRequested: false,
        revealed: false,
      });

      const nowTs = Date.now();
      setMessages([
        {
          id: `e2ee-${roomId}`,
          sender: 'system',
          text: getCopy(langRef.current).chat.e2eeNotice(safetyCode),
          timestamp: nowTs,
          kind: 'e2ee',
        },
        {
          id: crypto.randomUUID(),
          sender: 'system',
          text: getPromptByIndex(promptCategory, promptIndex, langRef.current),
          timestamp: nowTs + 1,
          kind: 'prompt',
          promptCategory,
        },
      ]);

      trackLobbyPresence('chatting');

      if (botData.initialOpener) {
        const delayBeforeOpener = 800 + Math.floor(Math.random() * 1400);
        const openerBubble = botData.initialOpener;
        const tOpener = window.setTimeout(() => {
          if (
            phaseRef.current !== 'matched' ||
            activeRoomRef.current?.roomId !== roomId ||
            mySentCountRef.current > 0
          ) {
            return;
          }
          deliverBotSequence(roomId, [openerBubble], undefined, undefined, undefined, false);
        }, delayBeforeOpener);
        botTypingTimersRef.current.push(tOpener);
      } else {
        resetBotInactivityTimer(roomId);
      }
    },
    [
      cleanupRoomChannel,
      clearBotFallbackTimer,
      deliverBotSequence,
      resetBotInactivityTimer,
      trackLobbyPresence,
    ],
  );

  const resolveRpsRoundIfReady = (tracker: InternalRpsTracker) => {
    if (tracker.myChoice && tracker.partnerChoice) {
      const myC = tracker.myChoice;
      const theirC = tracker.partnerChoice;
      let outcome: 'win' | 'lose' | 'draw' = 'draw';
      if (myC !== theirC) {
        const iWin =
          (myC === 'rock' && theirC === 'scissors') ||
          (myC === 'paper' && theirC === 'rock') ||
          (myC === 'scissors' && theirC === 'paper');
        outcome = iWin ? 'win' : 'lose';
        if (iWin) tracker.myScore += 1;
        else tracker.partnerScore += 1;
      }
      tracker.lastRoundResult = {
        myChoice: myC,
        partnerChoice: theirC,
        outcome,
      };
      if (tracker.myScore >= 2) tracker.matchWinner = 'me';
      else if (tracker.partnerScore >= 2) tracker.matchWinner = 'partner';
      else tracker.round += 1;

      tracker.myChoice = null;
      tracker.partnerChoice = null;
    }

    setActiveGame({
      type: 'rps',
      round: tracker.round,
      myScore: tracker.myScore,
      partnerScore: tracker.partnerScore,
      myChoice: tracker.myChoice,
      partnerSubmitted: Boolean(tracker.partnerChoice),
      lastRoundResult: tracker.lastRoundResult,
      matchWinner: tracker.matchWinner,
    });
  };

  const attemptMatch = useCallback(() => {
    const lobbyCh = lobbyChannelRef.current;
    if (
      !lobbyCh ||
      phaseRef.current !== 'queued' ||
      activeRoomRef.current ||
      offerCreatingRef.current ||
      acceptingOfferRef.current ||
      !isE2eeSupported()
    ) {
      return;
    }

    const now = Date.now();
    if (pendingOfferRef.current) {
      if (now < pendingOfferRef.current.expiresAt) {
        return;
      }
      pendingOfferRef.current = null;
    }

    const state = lobbyCh.presenceState<LobbyPresence>();
    const queuedPeers: LobbyPresence[] = [];

    for (const entries of Object.values(state)) {
      for (const entry of entries) {
        if (entry && entry.sessionId && entry.sessionId !== sessionIdRef.current && entry.status === 'queued') {
          queuedPeers.push(entry);
        }
      }
    }

    if (queuedPeers.length === 0) return;

    const mySearch = searchParamsRef.current;
    const myCountry = mySearch.country || countryRef.current;
    const myCoords = mySearch.coords;
    const myQueuedAt = mySearch.queuedAt || now;
    const myNearest = Boolean(mySearch.nearest);
    const myInvite = mySearch.inviteCode?.trim().toUpperCase();

    let bestCandidate: LobbyPresence | null = null;

    if (myInvite) {
      for (const peer of queuedPeers) {
        if (peer.inviteCode && peer.inviteCode.trim().toUpperCase() === myInvite) {
          bestCandidate = peer;
          break;
        }
      }
    } else {
      let bestScore: { priority: number; tieBreaker: number; sessionId: string } | null = null;

      for (const peer of queuedPeers) {
        if (peer.inviteCode) continue;

        const recentlyEndedTogether =
          (lastPartnerRef.current.browserId === peer.browserId ||
            peer.lastPartnerBrowserId === browserIdRef.current) &&
          now - Math.max(lastPartnerRef.current.endedAt ?? 0, peer.lastEndedAt ?? 0) < 3500;
        if (recentlyEndedTogether) continue;

        const sameCountry = myCountry === peer.country;
        const c1 = myCoords ?? getFallbackCoords(myCountry);
        const c2 = peer.coords ?? getFallbackCoords(peer.country);
        const dist = haversineKm(c1, c2);
        const eitherNearest = myNearest || peer.nearest;
        const oldestWait = Math.max(now - myQueuedAt, now - (peer.queuedAt || now));

        if (eitherNearest) {
          // Prioritize local & nearest first when Nearest is enabled, then fall back globally after 3s
          if (!sameCountry && oldestWait < 3000) continue;
          if (sameCountry && dist > 2500 && oldestWait < 3000) continue;
        }

        const priority = eitherNearest ? (sameCountry ? 0 : 2) : 1;
        const tieBreaker = eitherNearest
          ? dist
          : symmetricPairScore(sessionIdRef.current, peer.sessionId);

        if (
          !bestScore ||
          priority < bestScore.priority ||
          (priority === bestScore.priority && tieBreaker < bestScore.tieBreaker) ||
          (priority === bestScore.priority &&
            tieBreaker === bestScore.tieBreaker &&
            peer.sessionId < bestScore.sessionId)
        ) {
          bestScore = { priority, tieBreaker, sessionId: peer.sessionId };
          bestCandidate = peer;
        }
      }
    }

    if (!bestCandidate) return;

    // Strict initiator election: lexicographically smaller sessionId sends the offer
    if (sessionIdRef.current < bestCandidate.sessionId) {
      const targetCandidate = bestCandidate;
      offerCreatingRef.current = true;

      void (async () => {
        try {
          const myKeys = await acquireKeyPair();
          if (
            phaseRef.current !== 'queued' ||
            activeRoomRef.current ||
            pendingOfferRef.current ||
            acceptingOfferRef.current ||
            lobbyChannelRef.current !== lobbyCh
          ) {
            return;
          }

          const roomId = crypto.randomUUID();
          const promptCategory: PromptCategory = 'icebreaker';
          const promptIndex = pickRandomPromptIndex(promptCategory);

          pendingOfferRef.current = {
            roomId,
            targetSessionId: targetCandidate.sessionId,
            promptCategory,
            promptIndex,
            expiresAt: Date.now() + 2500,
            keyPair: myKeys,
          };

          await lobbyCh.send({
            type: 'broadcast',
            event: 'match_offer',
            payload: {
              roomId,
              fromSessionId: sessionIdRef.current,
              toSessionId: targetCandidate.sessionId,
              browserId: browserIdRef.current,
              country: myCountry,
              mood: mySearch.mood || 'any',
              coords: myCoords,
              inviteCode: myInvite || undefined,
              promptCategory,
              promptIndex,
              ecdhPublicKey: myKeys.publicJwk,
            },
          });
        } catch {
          pendingOfferRef.current = null;
        } finally {
          offerCreatingRef.current = false;
        }
      })();
    }
  }, [acquireKeyPair]);

  const attemptMatchRef = useRef(attemptMatch);
  attemptMatchRef.current = attemptMatch;

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setConnected(false);
      return;
    }

    let unmounted = false;
    const lobbyCh = supabase.channel('unseen:lobby', {
      config: {
        presence: { key: sessionIdRef.current },
        broadcast: { self: false },
      },
    });
    lobbyChannelRef.current = lobbyCh;

    const syncStatsFromPresence = () => {
      const state = lobbyCh.presenceState<LobbyPresence>();
      const seen = new Set<string>();
      let queueCount = 0;
      let chattingCount = 0;

      for (const [key, entries] of Object.entries(state)) {
        const entry = entries[0];
        const sid = entry?.sessionId || key;
        if (seen.has(sid)) continue;
        seen.add(sid);
        if (entry?.status === 'queued') queueCount += 1;
        else if (entry?.status === 'chatting') chattingCount += 1;
      }

      setStats({
        onlineCount: seen.size,
        queueCount,
        activeChats: Math.floor(chattingCount / 2),
      });
    };

    lobbyCh.on('presence', { event: 'sync' }, () => {
      if (unmounted) return;
      syncStatsFromPresence();
      attemptMatchRef.current();
    });

    lobbyCh.on('presence', { event: 'join' }, () => {
      if (unmounted) return;
      syncStatsFromPresence();
      attemptMatchRef.current();
    });

    lobbyCh.on('presence', { event: 'leave' }, () => {
      if (unmounted) return;
      syncStatsFromPresence();
    });

    lobbyCh.on('broadcast', { event: 'match_offer' }, ({ payload }) => {
      if (unmounted) return;
      const offer = payload as {
        roomId: string;
        fromSessionId: string;
        toSessionId: string;
        browserId: string;
        country: string;
        mood: MoodPreference;
        coords?: GeoCoords;
        inviteCode?: string;
        promptCategory: PromptCategory;
        promptIndex: number;
        ecdhPublicKey?: JsonWebKey;
      };
      if (!offer || offer.toSessionId !== sessionIdRef.current) return;

      const myInvite = searchParamsRef.current.inviteCode?.trim().toUpperCase();
      const offerInvite = offer.inviteCode?.trim().toUpperCase();
      const inviteMatches = myInvite ? offerInvite === myInvite : !offerInvite;

      if (
        phaseRef.current !== 'queued' ||
        activeRoomRef.current ||
        pendingOfferRef.current ||
        acceptingOfferRef.current ||
        !inviteMatches ||
        !offer.ecdhPublicKey ||
        !isE2eeSupported()
      ) {
        lobbyCh
          .send({
            type: 'broadcast',
            event: 'match_decline',
            payload: {
              roomId: offer.roomId,
              fromSessionId: sessionIdRef.current,
              toSessionId: offer.fromSessionId,
            },
          })
          .catch(() => {});
        return;
      }

      acceptingOfferRef.current = offer.roomId;

      void (async () => {
        try {
          const myKeys = await acquireKeyPair();
          const sharedKey = await deriveRoomAesKey(
            myKeys.keyPair.privateKey,
            offer.ecdhPublicKey!,
            offer.roomId,
          );
          const safetyCode = await deriveSafetyCode(
            myKeys.publicJwk,
            offer.ecdhPublicKey!,
            offer.roomId,
          );

          if (
            unmounted ||
            phaseRef.current !== 'queued' ||
            activeRoomRef.current ||
            acceptingOfferRef.current !== offer.roomId
          ) {
            lobbyCh
              .send({
                type: 'broadcast',
                event: 'match_decline',
                payload: {
                  roomId: offer.roomId,
                  fromSessionId: sessionIdRef.current,
                  toSessionId: offer.fromSessionId,
                },
              })
              .catch(() => {});
            return;
          }

          await lobbyCh.send({
            type: 'broadcast',
            event: 'match_accept',
            payload: {
              roomId: offer.roomId,
              fromSessionId: sessionIdRef.current,
              toSessionId: offer.fromSessionId,
              browserId: browserIdRef.current,
              country: searchParamsRef.current.country || countryRef.current,
              mood: searchParamsRef.current.mood || 'any',
              coords: searchParamsRef.current.coords,
              ecdhPublicKey: myKeys.publicJwk,
            },
          });

          enterRoom(
            offer.roomId,
            {
              sessionId: offer.fromSessionId,
              browserId: offer.browserId,
              country: offer.country,
              mood: offer.mood,
              coords: offer.coords,
            },
            { category: offer.promptCategory, index: offer.promptIndex },
            { sharedKey, safetyCode },
          );
        } catch {
          lobbyCh
            .send({
              type: 'broadcast',
              event: 'match_decline',
              payload: {
                roomId: offer.roomId,
                fromSessionId: sessionIdRef.current,
                toSessionId: offer.fromSessionId,
              },
            })
            .catch(() => {});
        } finally {
          if (acceptingOfferRef.current === offer.roomId) {
            acceptingOfferRef.current = null;
          }
        }
      })();
    });

    lobbyCh.on('broadcast', { event: 'match_accept' }, ({ payload }) => {
      if (unmounted) return;
      const accept = payload as {
        roomId: string;
        fromSessionId: string;
        toSessionId: string;
        browserId: string;
        country: string;
        mood: MoodPreference;
        coords?: GeoCoords;
        ecdhPublicKey?: JsonWebKey;
      };
      if (!accept || accept.toSessionId !== sessionIdRef.current) return;
      const pending = pendingOfferRef.current;
      if (!pending || pending.roomId !== accept.roomId) return;
      pendingOfferRef.current = null;

      if (!accept.ecdhPublicKey) return;
      acceptingOfferRef.current = accept.roomId;

      void (async () => {
        try {
          const sharedKey = await deriveRoomAesKey(
            pending.keyPair.keyPair.privateKey,
            accept.ecdhPublicKey!,
            accept.roomId,
          );
          const safetyCode = await deriveSafetyCode(
            pending.keyPair.publicJwk,
            accept.ecdhPublicKey!,
            accept.roomId,
          );

          if (
            unmounted ||
            phaseRef.current !== 'queued' ||
            activeRoomRef.current ||
            acceptingOfferRef.current !== accept.roomId
          ) {
            return;
          }

          enterRoom(
            accept.roomId,
            {
              sessionId: accept.fromSessionId,
              browserId: accept.browserId,
              country: accept.country,
              mood: accept.mood,
              coords: accept.coords,
            },
            { category: pending.promptCategory, index: pending.promptIndex },
            { sharedKey, safetyCode },
          );
        } catch {
          // Ignore invalid partner key and continue matching
        } finally {
          if (acceptingOfferRef.current === accept.roomId) {
            acceptingOfferRef.current = null;
          }
        }
      })();
    });

    lobbyCh.on('broadcast', { event: 'match_decline' }, ({ payload }) => {
      if (unmounted) return;
      const decline = payload as { roomId: string; toSessionId: string };
      if (!decline || decline.toSessionId !== sessionIdRef.current) return;
      if (pendingOfferRef.current?.roomId === decline.roomId) {
        pendingOfferRef.current = null;
        attemptMatchRef.current();
      }
    });

    lobbyCh.subscribe((status) => {
      if (unmounted) return;
      if (status === 'SUBSCRIBED') {
        setConnected(true);
        trackLobbyPresence();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        setConnected(false);
      }
    });

    const matchSweep = window.setInterval(() => {
      if (phaseRef.current === 'queued') {
        attemptMatchRef.current();
      }
    }, 1500);

    return () => {
      unmounted = true;
      window.clearInterval(matchSweep);
      clearBotFallbackTimer();
      cleanupRoomChannel();
      lobbyChannelRef.current = null;
      supabase.removeChannel(lobbyCh).catch(() => {});
    };
  }, [cleanupRoomChannel, clearBotFallbackTimer, enterRoom, trackLobbyPresence]);

  // Keep lobby presence updated when detected country or language changes
  useEffect(() => {
    if (connected) {
      trackLobbyPresence();
    }
  }, [initialCountry, lang, connected, trackLobbyPresence]);

  const joinQueue = useCallback(
    (
      country: string,
      mood: MoodPreference,
      inviteCode?: string,
      nearest?: boolean,
      coords?: GeoCoords,
    ) => {
      const activeBan = loadSavedBan();
      if (activeBan) {
        setBanInfo(activeBan);
        return;
      }

      clearBotFallbackTimer();
      if (activeRoomRef.current && roomChannelRef.current && !activeRoomRef.current.isBot) {
        roomChannelRef.current
          .send({
            type: 'broadcast',
            event: 'leave_room',
            payload: { reason: 'skipped' },
          })
          .catch(() => {});
      }
      sessionTrackerRef.current = null;
      cleanupRoomChannel();
      pendingOfferRef.current = null;
      acceptingOfferRef.current = null;
      offerCreatingRef.current = false;
      prewarmKeyPair();

      const cleanInvite = inviteCode?.trim() || undefined;
      searchParamsRef.current = {
        country,
        mood,
        inviteCode: cleanInvite,
        nearest,
        coords,
        queuedAt: Date.now(),
      };

      phaseRef.current = 'queued';
      setPhase('queued');
      setSessionSummary(null);
      setQueueInviteCode(cleanInvite);
      setMessages([]);
      setActiveGame(null);
      setPartnerTyping(false);
      setEndReason(null);
      setBlockedReason(null);
      setPartnerDistanceKm(null);
      mySentCountRef.current = 0;
      setSocialsState({
        unlocked: false,
        totalMessages: 0,
        requiredMessages: 6,
        mySubmitted: false,
        partnerRequested: false,
        revealed: false,
      });

      trackLobbyPresence('queued');
      window.setTimeout(() => attemptMatchRef.current(), 80);

      if (!cleanInvite) {
        const waitMs = 6500 + Math.floor(Math.random() * 2500);
        botFallbackTimerRef.current = window.setTimeout(() => {
          botFallbackTimerRef.current = null;
          if (
            phaseRef.current !== 'queued' ||
            activeRoomRef.current ||
            pendingOfferRef.current ||
            acceptingOfferRef.current
          ) {
            return;
          }

          void (async () => {
            try {
              const res = await fetch(botApiUrl('/api/bot/start'), {
                method: 'POST',
                headers: getBotApiHeaders(),
                body: JSON.stringify({
                  userCountry: searchParamsRef.current.country || countryRef.current,
                  userCoords: searchParamsRef.current.coords,
                  userLang: langRef.current,
                }),
              });
              if (!res.ok) return;
              const botData = (await res.json()) as {
                sessionId: string;
                partnerCountry: string;
                partnerDistanceKm: number | null;
                partnerCoords: GeoCoords;
                initialOpener: { text: string; translatedText?: string } | null;
                sessionState?: unknown;
              };
              if (
                phaseRef.current !== 'queued' ||
                activeRoomRef.current ||
                pendingOfferRef.current ||
                acceptingOfferRef.current
              ) {
                fetch(botApiUrl('/api/bot/end'), {
                  method: 'POST',
                  headers: getBotApiHeaders(),
                  body: JSON.stringify({ sessionId: botData.sessionId }),
                }).catch(() => {});
                return;
              }
              enterBotRoom(botData);
            } catch {
              // Keep waiting in queue if backend unavailable
            }
          })();
        }, waitMs);
      }
    },
    [cleanupRoomChannel, clearBotFallbackTimer, enterBotRoom, prewarmKeyPair, trackLobbyPresence],
  );

  const leaveQueue = useCallback(() => {
    clearBotFallbackTimer();
    sessionTrackerRef.current = null;
    pendingOfferRef.current = null;
    acceptingOfferRef.current = null;
    offerCreatingRef.current = false;
    searchParamsRef.current.inviteCode = undefined;
    searchParamsRef.current.queuedAt = undefined;
    phaseRef.current = 'idle';
    setPhase('idle');
    setSessionSummary(null);
    setQueueInviteCode(undefined);
    trackLobbyPresence('idle');
  }, [clearBotFallbackTimer, trackLobbyPresence]);

  const sendMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      const room = activeRoomRef.current;
      const roomCh = roomChannelRef.current;
      if (!trimmed || trimmed.length > 1000 || !room || (!roomCh && !room.isBot) || phaseRef.current !== 'matched') {
        return;
      }

      if (mySentCountRef.current < SAFE_FILTER_MESSAGE_LIMIT) {
        const blocked = containsBlockedContactInfo(trimmed, langRef.current);
        if (blocked) {
          setBlockedReason(blocked);
          return;
        }
      }

      mySentCountRef.current += 1;
      if (sessionTrackerRef.current?.roomId === room.roomId) {
        sessionTrackerRef.current.myCount += 1;
      }
      setBlockedReason(null);

      const msg: ChatMessage = {
        id: crypto.randomUUID(),
        sender: 'me',
        text: trimmed,
        timestamp: Date.now(),
        kind: 'text',
      };

      userTypingRef.current = false;
      botIdleNudgedRef.current = false;
      setMessages((prev) => [...prev, msg]);
      if (room.isBot && room.botSessionId) {
        scheduleBotReply(room.botSessionId, room.roomId);
      } else {
        broadcastEncrypted(roomCh, room.roomId, 'chat_message', msg);
      }
    },
    [broadcastEncrypted, scheduleBotReply],
  );

  const sendSticker = useCallback(
    (stickerId: string) => {
      const room = activeRoomRef.current;
      const roomCh = roomChannelRef.current;
      if (!VALID_STICKER_IDS.has(stickerId) || !room || (!roomCh && !room.isBot) || phaseRef.current !== 'matched') {
        return;
      }

      mySentCountRef.current += 1;
      if (sessionTrackerRef.current?.roomId === room.roomId) {
        sessionTrackerRef.current.myCount += 1;
      }
      setBlockedReason(null);

      const msg: ChatMessage = {
        id: crypto.randomUUID(),
        sender: 'me',
        text: stickerId,
        timestamp: Date.now(),
        kind: 'sticker',
        stickerId,
      };

      botIdleNudgedRef.current = false;
      setMessages((prev) => [...prev, msg]);
      if (room.isBot && room.botSessionId) {
        scheduleBotReply(room.botSessionId, room.roomId);
      } else {
        broadcastEncrypted(roomCh, room.roomId, 'chat_message', msg);
      }
    },
    [broadcastEncrypted, scheduleBotReply],
  );

  const sendGif = useCallback(
    (gifId: string) => {
      const room = activeRoomRef.current;
      const roomCh = roomChannelRef.current;
      if (!VALID_GIF_IDS.has(gifId) || !room || (!roomCh && !room.isBot) || phaseRef.current !== 'matched') {
        return;
      }

      mySentCountRef.current += 1;
      if (sessionTrackerRef.current?.roomId === room.roomId) {
        sessionTrackerRef.current.myCount += 1;
      }
      setBlockedReason(null);

      const msg: ChatMessage = {
        id: crypto.randomUUID(),
        sender: 'me',
        text: gifId,
        timestamp: Date.now(),
        kind: 'gif',
        gifId,
      };

      botIdleNudgedRef.current = false;
      setMessages((prev) => [...prev, msg]);
      if (room.isBot && room.botSessionId) {
        scheduleBotReply(room.botSessionId, room.roomId);
      } else {
        broadcastEncrypted(roomCh, room.roomId, 'chat_message', msg);
      }
    },
    [broadcastEncrypted, scheduleBotReply],
  );

  const sendTyping = useCallback(
    (isTyping: boolean) => {
      const room = activeRoomRef.current;
      const roomCh = roomChannelRef.current;
      userTypingRef.current = isTyping;
      if (!room || phaseRef.current !== 'matched') return;
      if (room.isBot) {
        if (isTyping && botInactivityTimerRef.current !== null) {
          resetBotInactivityTimer(room.roomId);
        }
        return;
      }
      if (!roomCh) return;
      broadcastEncrypted(roomCh, room.roomId, 'typing', { isTyping });
    },
    [broadcastEncrypted, resetBotInactivityTimer],
  );

  const sendPrompt = useCallback(
    (category: PromptCategory) => {
      const room = activeRoomRef.current;
      const roomCh = roomChannelRef.current;
      if (!room || (!roomCh && !room.isBot) || phaseRef.current !== 'matched') return;
      const promptIndex = pickRandomPromptIndex(category);
      const id = crypto.randomUUID();
      const timestamp = Date.now();
      const promptText = getPromptByIndex(category, promptIndex, langRef.current);

      setMessages((prev) => [
        ...prev,
        {
          id,
          sender: 'system',
          text: promptText,
          timestamp,
          kind: 'prompt',
          promptCategory: category,
        },
      ]);

      if (room.isBot && room.botSessionId) {
        scheduleBotReply(
          room.botSessionId,
          room.roomId,
          `Stranger just sent an icebreaker/topic card: "${promptText}". React or answer it casually.`,
        );
      } else {
        broadcastEncrypted(roomCh, room.roomId, 'prompt', { id, category, promptIndex, timestamp });
      }
    },
    [broadcastEncrypted, scheduleBotReply],
  );

  const startOrResetGame = useCallback(
    (gameType: GameType, announce: boolean) => {
      const room = activeRoomRef.current;
      const roomCh = roomChannelRef.current;
      if (!room || (!roomCh && !room.isBot) || phaseRef.current !== 'matched') return;

      const starterSessionId =
        Math.random() < 0.5 ? sessionIdRef.current : room.partnerSessionId;
      const starterIsMe = starterSessionId === sessionIdRef.current;

      let createdGame: ActiveGameState;
      if (gameType === 'tictactoe') {
        rpsRef.current = null;
        createdGame = {
          type: 'tictactoe',
          board: Array(9).fill(null),
          mySymbol: starterIsMe ? 'X' : 'O',
          currentTurn: 'X',
          winner: null,
        };
      } else if (gameType === 'connect4') {
        rpsRef.current = null;
        createdGame = {
          type: 'connect4',
          grid: Array.from({ length: 6 }, () => Array<'R' | 'Y' | null>(7).fill(null)),
          myColor: starterIsMe ? 'R' : 'Y',
          currentTurn: 'R',
          winner: null,
          lastMove: null,
        };
      } else {
        rpsRef.current = {
          round: 1,
          myScore: 0,
          partnerScore: 0,
          myChoice: null,
          partnerChoice: null,
          lastRoundResult: null,
          matchWinner: null,
        };
        createdGame = {
          type: 'rps',
          round: 1,
          myScore: 0,
          partnerScore: 0,
          myChoice: null,
          partnerSubmitted: false,
          lastRoundResult: null,
          matchWinner: null,
        };
      }
      setActiveGame(createdGame);

      if (sessionTrackerRef.current?.roomId === room.roomId) {
        sessionTrackerRef.current.gamesCount += 1;
      }

      let messageId: string | undefined;
      const timestamp = Date.now();
      if (announce) {
        messageId = crypto.randomUUID();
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
        const label = labels[langRef.current][gameType];
        const text =
          langRef.current === 'en' ? `${label} started.` : `Permainan ${label} dimulai.`;
        setMessages((prev) => [...prev, { id: messageId!, sender: 'system', text, timestamp }]);
      }

      if (room.isBot) {
        resetBotInactivityTimer(room.roomId);
        scheduleBotGameMove(room.roomId, createdGame);
      } else {
        broadcastEncrypted(roomCh, room.roomId, 'game_start', {
          gameType,
          starterSessionId,
          messageId,
          timestamp,
        });
      }
    },
    [broadcastEncrypted, resetBotInactivityTimer, scheduleBotGameMove],
  );

  const startGame = useCallback(
    (gameType: GameType) => {
      startOrResetGame(gameType, true);
    },
    [startOrResetGame],
  );

  const makeTicTacToeMove = useCallback(
    (index: number) => {
      const g = activeGameRef.current;
      const room = activeRoomRef.current;
      if (!g || g.type !== 'tictactoe' || g.winner || g.currentTurn !== g.mySymbol || !room) return;
      if (index < 0 || index > 8 || g.board[index] !== null) return;

      const nextBoard = [...g.board];
      nextBoard[index] = g.mySymbol;
      const nextState: TicTacToeState = {
        ...g,
        board: nextBoard,
        winner: checkTicTacToeWinner(nextBoard),
        currentTurn: g.mySymbol === 'X' ? 'O' : 'X',
      };
      setActiveGame(nextState);

      if (room.isBot) {
        resetBotInactivityTimer(room.roomId);
        if (!nextState.winner) {
          scheduleBotGameMove(room.roomId, nextState);
        } else if (room.botSessionId && Math.random() < 0.7) {
          const outcomeNote =
            nextState.winner === 'draw'
              ? 'You just tied a Tic-Tac-Toe game (draw).'
              : nextState.winner === nextState.mySymbol
                ? 'The stranger just BEAT you in Tic-Tac-Toe! React playfully or slightly salty in 1 short bubble.'
                : 'You just WON Tic-Tac-Toe!';
          scheduleBotReply(room.botSessionId, room.roomId, outcomeNote);
        }
      } else {
        broadcastEncrypted(roomChannelRef.current, room.roomId, 'game_move', {
          gameType: 'tictactoe',
          index,
        });
      }
    },
    [broadcastEncrypted, resetBotInactivityTimer, scheduleBotGameMove, scheduleBotReply],
  );

  const makeConnect4Move = useCallback(
    (col: number) => {
      const g = activeGameRef.current;
      const room = activeRoomRef.current;
      if (!g || g.type !== 'connect4' || g.winner || g.currentTurn !== g.myColor || !room) return;
      if (col < 0 || col > 6) return;

      const nextGrid = g.grid.map((row) => [...row]);
      let targetRow = -1;
      for (let r = 5; r >= 0; r--) {
        if (nextGrid[r][col] === null) {
          targetRow = r;
          break;
        }
      }
      if (targetRow === -1) return;

      nextGrid[targetRow][col] = g.myColor;
      const nextState: Connect4State = {
        ...g,
        grid: nextGrid,
        lastMove: { row: targetRow, col },
        winner: checkConnect4Winner(nextGrid),
        currentTurn: g.myColor === 'R' ? 'Y' : 'R',
      };
      setActiveGame(nextState);

      if (room.isBot) {
        resetBotInactivityTimer(room.roomId);
        if (!nextState.winner) {
          scheduleBotGameMove(room.roomId, nextState);
        } else if (room.botSessionId && Math.random() < 0.7) {
          const outcomeNote =
            nextState.winner === 'draw'
              ? 'You just tied a Connect 4 game (draw).'
              : nextState.winner === nextState.myColor
                ? 'The stranger just BEAT you in Connect 4! React with genuine emotion in 1 short bubble.'
                : 'You just WON Connect 4!';
          scheduleBotReply(room.botSessionId, room.roomId, outcomeNote);
        }
      } else {
        broadcastEncrypted(roomChannelRef.current, room.roomId, 'game_move', {
          gameType: 'connect4',
          col,
        });
      }
    },
    [broadcastEncrypted, resetBotInactivityTimer, scheduleBotGameMove, scheduleBotReply],
  );

  const makeRpsMove = useCallback(
    (choice: RpsChoice) => {
      const tracker = rpsRef.current;
      const room = activeRoomRef.current;
      if (!tracker || tracker.matchWinner || !room) return;
      const currentRound = tracker.round;
      tracker.myChoice = choice;

      if (room.isBot) {
        resetBotInactivityTimer(room.roomId);
        resolveRpsRoundIfReady(tracker);
        if (!tracker.partnerChoice && !tracker.matchWinner) {
          if (botGameTimerRef.current !== null) {
            window.clearTimeout(botGameTimerRef.current);
          }
          const roomId = room.roomId;
          const botSessionId = room.botSessionId;
          botGameTimerRef.current = window.setTimeout(() => {
            botGameTimerRef.current = null;
            if (
              phaseRef.current !== 'matched' ||
              activeRoomRef.current?.roomId !== roomId ||
              rpsRef.current !== tracker ||
              tracker.round !== currentRound ||
              tracker.matchWinner
            ) {
              return;
            }
            const choices: RpsChoice[] = ['rock', 'paper', 'scissors'];
            tracker.partnerChoice = choices[Math.floor(Math.random() * choices.length)];
            resolveRpsRoundIfReady(tracker);
            if (tracker.matchWinner && botSessionId && Math.random() < 0.75) {
              const outcomeNote =
                tracker.matchWinner === 'partner'
                  ? 'You just WON Rock Paper Scissors best-of-3! React playfully in 1 short bubble.'
                  : 'The stranger just BEAT you in Rock Paper Scissors best-of-3! React in 1 short bubble.';
              scheduleBotReply(botSessionId, roomId, outcomeNote);
            }
          }, 650 + Math.floor(Math.random() * 650));
        }
      } else {
        broadcastEncrypted(roomChannelRef.current, room.roomId, 'game_move', {
          gameType: 'rps',
          choice,
          round: currentRound,
        });

        resolveRpsRoundIfReady(tracker);
      }
    },
    [broadcastEncrypted, resetBotInactivityTimer, scheduleBotReply],
  );

  const rematchGame = useCallback(() => {
    const g = activeGameRef.current;
    if (!g) return;
    startOrResetGame(g.type, false);
  }, [startOrResetGame]);

  const closeGame = useCallback(() => {
    const room = activeRoomRef.current;
    rpsRef.current = null;
    setActiveGame(null);
    if (botGameTimerRef.current !== null) {
      window.clearTimeout(botGameTimerRef.current);
      botGameTimerRef.current = null;
    }
    if (room && !room.isBot) {
      broadcastEncrypted(roomChannelRef.current, room.roomId, 'game_close', {});
    }
  }, [broadcastEncrypted]);

  const submitSocial = useCallback((_platform: string, _handle: string) => {
    // Handled locally if enabled
  }, []);

  const skipChat = useCallback(() => {
    clearBotFallbackTimer();
    const room = activeRoomRef.current;
    if (room) {
      lastPartnerRef.current = {
        browserId: room.partnerBrowserId,
        endedAt: Date.now(),
      };
    }
    finalizeSessionSummary('self_skipped');
    if (room && !room.isBot) {
      roomChannelRef.current
        ?.send({
          type: 'broadcast',
          event: 'leave_room',
          payload: { reason: 'skipped' },
        })
        .catch(() => {});
    }

    cleanupRoomChannel();
    pendingOfferRef.current = null;
    acceptingOfferRef.current = null;
    offerCreatingRef.current = false;
    prewarmKeyPair();
    searchParamsRef.current = {
      ...searchParamsRef.current,
      inviteCode: undefined,
      queuedAt: undefined,
    };

    phaseRef.current = 'ended';
    setPhase('ended');
    setQueueInviteCode(undefined);
    setActiveGame(null);
    setPartnerTyping(false);
    setBlockedReason(null);
    setEndReason('self_skipped');
    mySentCountRef.current = 0;

    trackLobbyPresence('idle');
  }, [cleanupRoomChannel, clearBotFallbackTimer, finalizeSessionSummary, prewarmKeyPair, trackLobbyPresence]);

  const reportPartner = useCallback(
    (reason: string) => {
      clearBotFallbackTimer();
      const room = activeRoomRef.current;
      if (room) {
        lastPartnerRef.current = {
          browserId: room.partnerBrowserId,
          endedAt: Date.now(),
        };
      }
      finalizeSessionSummary('reported');
      const banRecord = {
        until: Date.now() + 1000 * 60 * 30,
        reason: `Laporan diterima (${reason}). Akses chat ditangguhkan sementara.`,
      };

      if (room && !room.isBot) {
        roomChannelRef.current
          ?.send({
            type: 'broadcast',
            event: 'leave_room',
            payload: { reason: 'reported', banRecord },
          })
          .catch(() => {});
      }

      cleanupRoomChannel();
      pendingOfferRef.current = null;
      acceptingOfferRef.current = null;
      offerCreatingRef.current = false;
      prewarmKeyPair();
      searchParamsRef.current = {
        ...searchParamsRef.current,
        inviteCode: undefined,
        queuedAt: undefined,
      };

      phaseRef.current = 'ended';
      setPhase('ended');
      setQueueInviteCode(undefined);
      setActiveGame(null);
      setPartnerTyping(false);
      setBlockedReason(null);
      setEndReason('reported');
      mySentCountRef.current = 0;

      trackLobbyPresence('idle');
    },
    [cleanupRoomChannel, clearBotFallbackTimer, finalizeSessionSummary, prewarmKeyPair, trackLobbyPresence],
  );

  const resetToIdle = useCallback(() => {
    clearBotFallbackTimer();
    if (phaseRef.current === 'matched' && roomChannelRef.current && !activeRoomRef.current?.isBot) {
      const room = activeRoomRef.current;
      if (room) {
        lastPartnerRef.current = {
          browserId: room.partnerBrowserId,
          endedAt: Date.now(),
        };
      }
      roomChannelRef.current
        .send({
          type: 'broadcast',
          event: 'leave_room',
          payload: { reason: 'skipped' },
        })
        .catch(() => {});
    }
    sessionTrackerRef.current = null;
    cleanupRoomChannel();
    pendingOfferRef.current = null;
    acceptingOfferRef.current = null;
    offerCreatingRef.current = false;
    searchParamsRef.current.inviteCode = undefined;
    searchParamsRef.current.queuedAt = undefined;
    phaseRef.current = 'idle';
    setPhase('idle');
    setSessionSummary(null);
    setQueueInviteCode(undefined);
    setMessages([]);
    setActiveGame(null);
    setBlockedReason(null);
    setEndReason(null);
    mySentCountRef.current = 0;
    trackLobbyPresence('idle');
  }, [cleanupRoomChannel, clearBotFallbackTimer, trackLobbyPresence]);

  const clearSessionSummary = useCallback(() => {
    setSessionSummary(null);
  }, []);

  return {
    connected,
    phase,
    stats,
    partnerCountry,
    partnerMood,
    partnerDistanceKm,
    e2eeActive,
    e2eeSafetyCode,
    messages,
    partnerTyping,
    activeGame,
    socialsState,
    blockedReason,
    endReason,
    sessionSummary,
    banInfo,
    queueInviteCode,
    clearBlockedReason: () => setBlockedReason(null),
    clearSessionSummary,
    joinQueue,
    leaveQueue,
    sendMessage,
    sendSticker,
    sendGif,
    sendTyping,
    sendPrompt,
    startGame,
    makeTicTacToeMove,
    makeConnect4Move,
    makeRpsMove,
    rematchGame,
    closeGame,
    submitSocial,
    skipChat,
    reportPartner,
    resetToIdle,
  };
}
