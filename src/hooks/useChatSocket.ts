import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type {
  ActiveGameState,
  ChatMessage,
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
import { getSupabaseClient } from '../config/supabase.ts';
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
  VALID_GIF_IDS,
  VALID_STICKER_IDS,
} from '../lib/chatLogic.ts';

export type ChatPhase = 'idle' | 'queued' | 'matched' | 'ended';

const BROWSER_ID_KEY = 'duaasing_browser_id';
const BAN_KEY = 'duaasing_ban';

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
}

interface ActiveRoomInfo {
  roomId: string;
  partnerSessionId: string;
  partnerBrowserId: string;
  partnerCountry: string;
  partnerCoords?: GeoCoords;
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
  const [endReason, setEndReason] = useState<
    'skipped' | 'disconnected' | 'reported' | 'self_skipped' | null
  >(null);
  const [banInfo, setBanInfo] = useState<{ until: number; reason: string } | null>(() => loadSavedBan());
  const [queueInviteCode, setQueueInviteCode] = useState<string | undefined>(undefined);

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
  const activeRoomRef = useRef<ActiveRoomInfo | null>(null);
  const mySentCountRef = useRef<number>(0);
  const rpsRef = useRef<InternalRpsTracker | null>(null);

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

  const cleanupRoomChannel = useCallback(() => {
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
    rpsRef.current = null;
  }, []);

  const requeueAfterPartnerLeft = useCallback(
    (reason: 'skipped' | 'disconnected' | 'reported') => {
      const prevRoom = activeRoomRef.current;
      if (prevRoom) {
        lastPartnerRef.current = {
          browserId: prevRoom.partnerBrowserId,
          endedAt: Date.now(),
        };
      }
      cleanupRoomChannel();
      pendingOfferRef.current = null;

      searchParamsRef.current = {
        ...searchParamsRef.current,
        inviteCode: undefined,
        queuedAt: Date.now(),
      };
      phaseRef.current = 'queued';
      setPhase('queued');
      setQueueInviteCode(undefined);
      setPartnerTyping(false);
      setActiveGame(null);
      setMessages([]);
      setBlockedReason(null);
      setPartnerDistanceKm(null);
      setEndReason(reason);
      mySentCountRef.current = 0;

      trackLobbyPresence('queued');
    },
    [cleanupRoomChannel, trackLobbyPresence],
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
    ) => {
      const supabase = getSupabaseClient();
      if (!supabase) return;

      cleanupRoomChannel();
      pendingOfferRef.current = null;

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
      mySentCountRef.current = 0;

      phaseRef.current = 'matched';
      setPhase('matched');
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
      setMessages([
        {
          id: crypto.randomUUID(),
          sender: 'system',
          text: getPromptByIndex(openingPrompt.category, openingPrompt.index, langRef.current),
          timestamp: Date.now(),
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

      roomCh.on('broadcast', { event: 'chat_message' }, ({ payload }) => {
        if (!isCurrentRoom()) return;
        partnerEverJoined = true;
        const msg = payload as ChatMessage;
        if (!msg || !msg.id) return;
        setMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, { ...msg, sender: 'stranger' }];
        });
        setPartnerTyping(false);
        setBlockedReason(null);
      });

      roomCh.on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (!isCurrentRoom()) return;
        partnerEverJoined = true;
        const data = payload as { isTyping?: boolean };
        setPartnerTyping(Boolean(data?.isTyping));
      });

      roomCh.on('broadcast', { event: 'prompt' }, ({ payload }) => {
        if (!isCurrentRoom()) return;
        partnerEverJoined = true;
        const data = payload as {
          id: string;
          category: PromptCategory;
          promptIndex: number;
          timestamp: number;
        };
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

      roomCh.on('broadcast', { event: 'game_start' }, ({ payload }) => {
        if (!isCurrentRoom()) return;
        partnerEverJoined = true;
        const data = payload as {
          gameType: GameType;
          starterSessionId: string;
          messageId?: string;
          timestamp?: number;
        };
        if (!data?.gameType) return;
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

      roomCh.on('broadcast', { event: 'game_move' }, ({ payload }) => {
        if (!isCurrentRoom()) return;
        partnerEverJoined = true;
        const data = payload as {
          gameType: GameType;
          index?: number;
          col?: number;
          choice?: RpsChoice;
          round?: number;
        };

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

      roomCh.on('broadcast', { event: 'game_close' }, () => {
        if (!isCurrentRoom()) return;
        rpsRef.current = null;
        setActiveGame(null);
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
    [cleanupRoomChannel, requeueAfterPartnerLeft, trackLobbyPresence],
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
    if (!lobbyCh || phaseRef.current !== 'queued' || activeRoomRef.current) return;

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
      let bestScore: { priority: number; dist: number; sessionId: string } | null = null;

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

        if (!sameCountry && oldestWait < 3000) continue;
        if (sameCountry && eitherNearest && dist > 2500 && oldestWait < 3000) continue;

        const priority = sameCountry ? (eitherNearest ? 0 : 1) : 2;
        if (
          !bestScore ||
          priority < bestScore.priority ||
          (priority === bestScore.priority && dist < bestScore.dist) ||
          (priority === bestScore.priority && dist === bestScore.dist && peer.sessionId < bestScore.sessionId)
        ) {
          bestScore = { priority, dist, sessionId: peer.sessionId };
          bestCandidate = peer;
        }
      }
    }

    if (!bestCandidate) return;

    // Strict initiator election: lexicographically smaller sessionId sends the offer
    if (sessionIdRef.current < bestCandidate.sessionId) {
      const roomId = crypto.randomUUID();
      const promptCategory: PromptCategory = 'icebreaker';
      const promptIndex = pickRandomPromptIndex(promptCategory);

      pendingOfferRef.current = {
        roomId,
        targetSessionId: bestCandidate.sessionId,
        promptCategory,
        promptIndex,
        expiresAt: now + 2500,
      };

      lobbyCh
        .send({
          type: 'broadcast',
          event: 'match_offer',
          payload: {
            roomId,
            fromSessionId: sessionIdRef.current,
            toSessionId: bestCandidate.sessionId,
            browserId: browserIdRef.current,
            country: myCountry,
            mood: mySearch.mood || 'any',
            coords: myCoords,
            inviteCode: myInvite || undefined,
            promptCategory,
            promptIndex,
          },
        })
        .catch(() => {
          pendingOfferRef.current = null;
        });
    }
  }, []);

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
      };
      if (!offer || offer.toSessionId !== sessionIdRef.current) return;

      const myInvite = searchParamsRef.current.inviteCode?.trim().toUpperCase();
      const offerInvite = offer.inviteCode?.trim().toUpperCase();
      const inviteMatches = myInvite ? offerInvite === myInvite : !offerInvite;

      if (
        phaseRef.current !== 'queued' ||
        activeRoomRef.current ||
        pendingOfferRef.current ||
        !inviteMatches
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

      // Accept the offer and enter the room immediately
      lobbyCh
        .send({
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
          },
        })
        .catch(() => {});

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
      );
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
      };
      if (!accept || accept.toSessionId !== sessionIdRef.current) return;
      const pending = pendingOfferRef.current;
      if (!pending || pending.roomId !== accept.roomId) return;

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
      );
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
      cleanupRoomChannel();
      lobbyChannelRef.current = null;
      supabase.removeChannel(lobbyCh).catch(() => {});
    };
  }, [cleanupRoomChannel, enterRoom, trackLobbyPresence]);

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

      if (activeRoomRef.current && roomChannelRef.current) {
        roomChannelRef.current
          .send({
            type: 'broadcast',
            event: 'leave_room',
            payload: { reason: 'skipped' },
          })
          .catch(() => {});
      }
      cleanupRoomChannel();
      pendingOfferRef.current = null;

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
    },
    [cleanupRoomChannel, trackLobbyPresence],
  );

  const leaveQueue = useCallback(() => {
    pendingOfferRef.current = null;
    searchParamsRef.current.inviteCode = undefined;
    searchParamsRef.current.queuedAt = undefined;
    phaseRef.current = 'idle';
    setPhase('idle');
    setQueueInviteCode(undefined);
    trackLobbyPresence('idle');
  }, [trackLobbyPresence]);

  const sendMessage = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > 1000 || !roomChannelRef.current || phaseRef.current !== 'matched') {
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
    setBlockedReason(null);

    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      sender: 'me',
      text: trimmed,
      timestamp: Date.now(),
      kind: 'text',
    };

    setMessages((prev) => [...prev, msg]);
    roomChannelRef.current
      .send({
        type: 'broadcast',
        event: 'chat_message',
        payload: msg,
      })
      .catch(() => {});
  }, []);

  const sendSticker = useCallback((stickerId: string) => {
    if (!VALID_STICKER_IDS.has(stickerId) || !roomChannelRef.current || phaseRef.current !== 'matched') {
      return;
    }

    mySentCountRef.current += 1;
    setBlockedReason(null);

    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      sender: 'me',
      text: stickerId,
      timestamp: Date.now(),
      kind: 'sticker',
      stickerId,
    };

    setMessages((prev) => [...prev, msg]);
    roomChannelRef.current
      .send({
        type: 'broadcast',
        event: 'chat_message',
        payload: msg,
      })
      .catch(() => {});
  }, []);

  const sendGif = useCallback((gifId: string) => {
    if (!VALID_GIF_IDS.has(gifId) || !roomChannelRef.current || phaseRef.current !== 'matched') {
      return;
    }

    mySentCountRef.current += 1;
    setBlockedReason(null);

    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      sender: 'me',
      text: gifId,
      timestamp: Date.now(),
      kind: 'gif',
      gifId,
    };

    setMessages((prev) => [...prev, msg]);
    roomChannelRef.current
      .send({
        type: 'broadcast',
        event: 'chat_message',
        payload: msg,
      })
      .catch(() => {});
  }, []);

  const sendTyping = useCallback((isTyping: boolean) => {
    if (!roomChannelRef.current || phaseRef.current !== 'matched') return;
    roomChannelRef.current
      .send({
        type: 'broadcast',
        event: 'typing',
        payload: { isTyping },
      })
      .catch(() => {});
  }, []);

  const sendPrompt = useCallback((category: PromptCategory) => {
    if (!roomChannelRef.current || phaseRef.current !== 'matched') return;
    const promptIndex = pickRandomPromptIndex(category);
    const id = crypto.randomUUID();
    const timestamp = Date.now();

    setMessages((prev) => [
      ...prev,
      {
        id,
        sender: 'system',
        text: getPromptByIndex(category, promptIndex, langRef.current),
        timestamp,
        kind: 'prompt',
        promptCategory: category,
      },
    ]);

    roomChannelRef.current
      .send({
        type: 'broadcast',
        event: 'prompt',
        payload: { id, category, promptIndex, timestamp },
      })
      .catch(() => {});
  }, []);

  const startOrResetGame = useCallback((gameType: GameType, announce: boolean) => {
    const room = activeRoomRef.current;
    const roomCh = roomChannelRef.current;
    if (!room || !roomCh || phaseRef.current !== 'matched') return;

    const starterSessionId =
      Math.random() < 0.5 ? sessionIdRef.current : room.partnerSessionId;
    const starterIsMe = starterSessionId === sessionIdRef.current;

    if (gameType === 'tictactoe') {
      rpsRef.current = null;
      setActiveGame({
        type: 'tictactoe',
        board: Array(9).fill(null),
        mySymbol: starterIsMe ? 'X' : 'O',
        currentTurn: 'X',
        winner: null,
      });
    } else if (gameType === 'connect4') {
      rpsRef.current = null;
      setActiveGame({
        type: 'connect4',
        grid: Array.from({ length: 6 }, () => Array<'R' | 'Y' | null>(7).fill(null)),
        myColor: starterIsMe ? 'R' : 'Y',
        currentTurn: 'R',
        winner: null,
        lastMove: null,
      });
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

    roomCh
      .send({
        type: 'broadcast',
        event: 'game_start',
        payload: { gameType, starterSessionId, messageId, timestamp },
      })
      .catch(() => {});
  }, []);

  const startGame = useCallback(
    (gameType: GameType) => {
      startOrResetGame(gameType, true);
    },
    [startOrResetGame],
  );

  const makeTicTacToeMove = useCallback((index: number) => {
    const g = activeGameRef.current;
    if (!g || g.type !== 'tictactoe' || g.winner || g.currentTurn !== g.mySymbol) return;
    if (index < 0 || index > 8 || g.board[index] !== null) return;

    const nextBoard = [...g.board];
    nextBoard[index] = g.mySymbol;
    setActiveGame({
      ...g,
      board: nextBoard,
      winner: checkTicTacToeWinner(nextBoard),
      currentTurn: g.mySymbol === 'X' ? 'O' : 'X',
    });

    roomChannelRef.current
      ?.send({
        type: 'broadcast',
        event: 'game_move',
        payload: { gameType: 'tictactoe', index },
      })
      .catch(() => {});
  }, []);

  const makeConnect4Move = useCallback((col: number) => {
    const g = activeGameRef.current;
    if (!g || g.type !== 'connect4' || g.winner || g.currentTurn !== g.myColor) return;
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
    setActiveGame({
      ...g,
      grid: nextGrid,
      lastMove: { row: targetRow, col },
      winner: checkConnect4Winner(nextGrid),
      currentTurn: g.myColor === 'R' ? 'Y' : 'R',
    });

    roomChannelRef.current
      ?.send({
        type: 'broadcast',
        event: 'game_move',
        payload: { gameType: 'connect4', col },
      })
      .catch(() => {});
  }, []);

  const makeRpsMove = useCallback((choice: RpsChoice) => {
    const tracker = rpsRef.current;
    if (!tracker || tracker.matchWinner) return;
    const currentRound = tracker.round;
    tracker.myChoice = choice;

    roomChannelRef.current
      ?.send({
        type: 'broadcast',
        event: 'game_move',
        payload: { gameType: 'rps', choice, round: currentRound },
      })
      .catch(() => {});

    resolveRpsRoundIfReady(tracker);
  }, []);

  const rematchGame = useCallback(() => {
    const g = activeGameRef.current;
    if (!g) return;
    startOrResetGame(g.type, false);
  }, [startOrResetGame]);

  const closeGame = useCallback(() => {
    rpsRef.current = null;
    setActiveGame(null);
    roomChannelRef.current
      ?.send({
        type: 'broadcast',
        event: 'game_close',
        payload: {},
      })
      .catch(() => {});
  }, []);

  const submitSocial = useCallback((_platform: string, _handle: string) => {
    // Handled locally if enabled
  }, []);

  const skipChat = useCallback(() => {
    const room = activeRoomRef.current;
    if (room) {
      lastPartnerRef.current = {
        browserId: room.partnerBrowserId,
        endedAt: Date.now(),
      };
    }
    roomChannelRef.current
      ?.send({
        type: 'broadcast',
        event: 'leave_room',
        payload: { reason: 'skipped' },
      })
      .catch(() => {});

    cleanupRoomChannel();
    pendingOfferRef.current = null;
    searchParamsRef.current = {
      ...searchParamsRef.current,
      inviteCode: undefined,
      queuedAt: Date.now(),
    };

    phaseRef.current = 'queued';
    setPhase('queued');
    setQueueInviteCode(undefined);
    setMessages([]);
    setActiveGame(null);
    setPartnerTyping(false);
    setBlockedReason(null);
    setPartnerDistanceKm(null);
    setEndReason('self_skipped');
    mySentCountRef.current = 0;

    trackLobbyPresence('queued');
    window.setTimeout(() => attemptMatchRef.current(), 80);
  }, [cleanupRoomChannel, trackLobbyPresence]);

  const reportPartner = useCallback(
    (reason: string) => {
      const room = activeRoomRef.current;
      if (room) {
        lastPartnerRef.current = {
          browserId: room.partnerBrowserId,
          endedAt: Date.now(),
        };
      }
      const banRecord = {
        until: Date.now() + 1000 * 60 * 30,
        reason: `Laporan diterima (${reason}). Akses chat ditangguhkan sementara.`,
      };

      roomChannelRef.current
        ?.send({
          type: 'broadcast',
          event: 'leave_room',
          payload: { reason: 'reported', banRecord },
        })
        .catch(() => {});

      cleanupRoomChannel();
      pendingOfferRef.current = null;
      searchParamsRef.current = {
        ...searchParamsRef.current,
        inviteCode: undefined,
        queuedAt: Date.now(),
      };

      phaseRef.current = 'queued';
      setPhase('queued');
      setQueueInviteCode(undefined);
      setMessages([]);
      setActiveGame(null);
      setPartnerTyping(false);
      setBlockedReason(null);
      setPartnerDistanceKm(null);
      setEndReason('reported');
      mySentCountRef.current = 0;

      trackLobbyPresence('queued');
      window.setTimeout(() => attemptMatchRef.current(), 80);
    },
    [cleanupRoomChannel, trackLobbyPresence],
  );

  const resetToIdle = useCallback(() => {
    if (phaseRef.current === 'matched' && roomChannelRef.current) {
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
    cleanupRoomChannel();
    pendingOfferRef.current = null;
    searchParamsRef.current.inviteCode = undefined;
    searchParamsRef.current.queuedAt = undefined;
    phaseRef.current = 'idle';
    setPhase('idle');
    setQueueInviteCode(undefined);
    setMessages([]);
    setActiveGame(null);
    setBlockedReason(null);
    setEndReason(null);
    mySentCountRef.current = 0;
    trackLobbyPresence('idle');
  }, [cleanupRoomChannel, trackLobbyPresence]);

  return {
    connected,
    phase,
    stats,
    partnerCountry,
    partnerMood,
    partnerDistanceKm,
    messages,
    partnerTyping,
    activeGame,
    socialsState,
    blockedReason,
    endReason,
    banInfo,
    queueInviteCode,
    clearBlockedReason: () => setBlockedReason(null),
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
