import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ActiveGameState,
  ChatMessage,
  ClientEvent,
  GameType,
  GeoCoords,
  Language,
  MoodPreference,
  PromptCategory,
  RpsChoice,
  ServerEvent,
  ServerStats,
  SocialSwapStatus,
} from '../../shared/types.ts';
import { getWebSocketUrl } from '../config/endpoints.ts';

export type ChatPhase = 'idle' | 'queued' | 'matched' | 'ended';

const BROWSER_ID_KEY = 'duaasing_browser_id';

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

export function useChatSocket(initialCountry: string, lang: Language) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const countryRef = useRef(initialCountry);
  countryRef.current = initialCountry;
  const langRef = useRef(lang);
  langRef.current = lang;
  const lastSearchRef = useRef<{
    country: string;
    mood: MoodPreference;
    nearest?: boolean;
    coords?: GeoCoords;
  }>({ country: initialCountry, mood: 'any' });

  const [connected, setConnected] = useState(false);
  const [phase, setPhase] = useState<ChatPhase>('idle');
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
  const [socialsState, setSocialsState] = useState<SocialSwapStatus>({
    unlocked: false,
    totalMessages: 0,
    requiredMessages: 6,
    mySubmitted: false,
    partnerRequested: false,
    revealed: false,
  });
  const [blockedReason, setBlockedReason] = useState<string | null>(null);
  const [endReason, setEndReason] = useState<'skipped' | 'disconnected' | 'reported' | 'self_skipped' | null>(null);
  const [banInfo, setBanInfo] = useState<{ until: number; reason: string } | null>(null);
  const [queueInviteCode, setQueueInviteCode] = useState<string | undefined>(undefined);

  const sendEvent = useCallback((event: ClientEvent) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(event));
    }
  }, []);

  useEffect(() => {
    let unmounted = false;
    const browserId = getOrCreateBrowserId();

    const connect = () => {
      if (unmounted) return;
      const wsUrl = getWebSocketUrl();
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmounted) {
          ws.close();
          return;
        }
        setConnected(true);
        ws.send(
          JSON.stringify({
            type: 'register',
            payload: { browserId, country: countryRef.current, lang: langRef.current },
          } satisfies ClientEvent),
        );
      };

      ws.onmessage = (evt) => {
        let data: ServerEvent;
        try {
          data = JSON.parse(String(evt.data)) as ServerEvent;
        } catch {
          return;
        }

        switch (data.type) {
          case 'stats':
            setStats(data.payload);
            break;
          case 'queued':
            setPhase('queued');
            setQueueInviteCode(data.payload.inviteCode);
            setEndReason(null);
            setBlockedReason(null);
            setActiveGame(null);
            setPartnerTyping(false);
            break;
          case 'queue_cancelled':
            setPhase('idle');
            setQueueInviteCode(undefined);
            break;
          case 'matched':
            setPhase('matched');
            setPartnerCountry(data.payload.partnerCountry);
            setPartnerMood(data.payload.partnerMood);
            setPartnerDistanceKm(data.payload.partnerDistanceKm ?? null);
            setEndReason(null);
            setBlockedReason(null);
            setActiveGame(null);
            setPartnerTyping(false);
            setMessages([
              {
                id: crypto.randomUUID(),
                sender: 'system',
                text: data.payload.openingPrompt.text,
                timestamp: Date.now(),
                kind: 'prompt',
                promptCategory: data.payload.openingPrompt.category,
              },
            ]);
            break;
          case 'message':
            setMessages((prev) => {
              if (prev.some((m) => m.id === data.payload.id)) return prev;
              return [...prev, data.payload];
            });
            if (data.payload.sender === 'stranger') {
              setPartnerTyping(false);
            }
            setBlockedReason(null);
            break;
          case 'message_blocked':
            setBlockedReason(data.payload.reason);
            break;
          case 'typing':
            setPartnerTyping(data.payload.isTyping);
            break;
          case 'game_state':
            setActiveGame(data.payload.game);
            break;
          case 'socials_state':
            setSocialsState(data.payload);
            break;
          case 'partner_left': {
            const params = lastSearchRef.current;
            setPhase('queued');
            setQueueInviteCode(undefined);
            setPartnerTyping(false);
            setActiveGame(null);
            setMessages([]);
            setBlockedReason(null);
            setEndReason(data.payload.reason);
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(
                JSON.stringify({
                  type: 'join_queue',
                  payload: {
                    country: params.country || countryRef.current,
                    mood: params.mood || 'any',
                    lang: langRef.current,
                    nearest: params.nearest,
                    coords: params.coords,
                  },
                } satisfies ClientEvent),
              );
            }
            break;
          }
          case 'banned':
            setBanInfo(data.payload);
            setPhase('idle');
            break;
          default:
            break;
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!unmounted) {
          reconnectTimerRef.current = window.setTimeout(connect, 1800);
        }
      };
    };

    connect();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  useEffect(() => {
    sendEvent({ type: 'set_lang', payload: { lang } });
  }, [lang, sendEvent]);

  const joinQueue = useCallback(
    (
      country: string,
      mood: MoodPreference,
      inviteCode?: string,
      nearest?: boolean,
      coords?: GeoCoords,
    ) => {
      lastSearchRef.current = { country, mood, nearest, coords };
      setPhase('queued');
      setQueueInviteCode(inviteCode);
      setMessages([]);
      setActiveGame(null);
      setPartnerTyping(false);
      setEndReason(null);
      setBlockedReason(null);
      setPartnerDistanceKm(null);
      setSocialsState({
        unlocked: false,
        totalMessages: 0,
        requiredMessages: 6,
        mySubmitted: false,
        partnerRequested: false,
        revealed: false,
      });
      sendEvent({
        type: 'join_queue',
        payload: {
          country,
          mood,
          inviteCode,
          lang: langRef.current,
          nearest,
          coords,
        },
      });
    },
    [sendEvent],
  );

  const leaveQueue = useCallback(() => {
    sendEvent({ type: 'leave_queue' });
    setPhase('idle');
  }, [sendEvent]);

  const sendMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setBlockedReason(null);
      sendEvent({ type: 'send_message', payload: { text: trimmed } });
    },
    [sendEvent],
  );

  const sendSticker = useCallback(
    (stickerId: string) => {
      setBlockedReason(null);
      sendEvent({ type: 'send_sticker', payload: { stickerId } });
    },
    [sendEvent],
  );

  const sendTyping = useCallback(
    (isTyping: boolean) => {
      sendEvent({ type: 'typing', payload: { isTyping } });
    },
    [sendEvent],
  );

  const sendPrompt = useCallback(
    (category: PromptCategory) => {
      sendEvent({ type: 'send_prompt', payload: { category } });
    },
    [sendEvent],
  );

  const startGame = useCallback(
    (gameType: GameType) => {
      sendEvent({ type: 'start_game', payload: { gameType } });
    },
    [sendEvent],
  );

  const makeTicTacToeMove = useCallback(
    (index: number) => {
      sendEvent({ type: 'game_move', payload: { gameType: 'tictactoe', index } });
    },
    [sendEvent],
  );

  const makeConnect4Move = useCallback(
    (col: number) => {
      sendEvent({ type: 'game_move', payload: { gameType: 'connect4', col } });
    },
    [sendEvent],
  );

  const makeRpsMove = useCallback(
    (choice: RpsChoice) => {
      sendEvent({ type: 'game_move', payload: { gameType: 'rps', choice } });
    },
    [sendEvent],
  );

  const rematchGame = useCallback(() => {
    sendEvent({ type: 'game_rematch' });
  }, [sendEvent]);

  const closeGame = useCallback(() => {
    sendEvent({ type: 'close_game' });
  }, [sendEvent]);

  const submitSocial = useCallback(
    (platform: string, handle: string) => {
      sendEvent({ type: 'submit_social', payload: { platform, handle } });
    },
    [sendEvent],
  );

  const skipChat = useCallback(() => {
    const params = lastSearchRef.current;
    sendEvent({ type: 'skip_chat' });
    setPhase('queued');
    setQueueInviteCode(undefined);
    setMessages([]);
    setActiveGame(null);
    setPartnerTyping(false);
    setBlockedReason(null);
    setPartnerDistanceKm(null);
    setEndReason('self_skipped');
    sendEvent({
      type: 'join_queue',
      payload: {
        country: params.country || countryRef.current,
        mood: params.mood || 'any',
        lang: langRef.current,
        nearest: params.nearest,
        coords: params.coords,
      },
    });
  }, [sendEvent]);

  const reportPartner = useCallback(
    (reason: string) => {
      const params = lastSearchRef.current;
      sendEvent({ type: 'report_partner', payload: { reason } });
      setPhase('queued');
      setQueueInviteCode(undefined);
      setMessages([]);
      setActiveGame(null);
      setPartnerTyping(false);
      setBlockedReason(null);
      setPartnerDistanceKm(null);
      setEndReason('reported');
      sendEvent({
        type: 'join_queue',
        payload: {
          country: params.country || countryRef.current,
          mood: params.mood || 'any',
          lang: langRef.current,
          nearest: params.nearest,
          coords: params.coords,
        },
      });
    },
    [sendEvent],
  );

  const resetToIdle = useCallback(() => {
    if (phase === 'queued') {
      sendEvent({ type: 'leave_queue' });
    } else if (phase === 'matched') {
      sendEvent({ type: 'skip_chat' });
    }
    setPhase('idle');
    setMessages([]);
    setActiveGame(null);
    setBlockedReason(null);
    setEndReason(null);
  }, [phase, sendEvent]);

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
