import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Gamepad2,
  Lock,
  MessageSquare,
  Moon,
  MoreVertical,
  Search,
  Send,
  SkipForward,
  Sticker,
  Sun,
  X,
} from 'lucide-react';
import type {
  ActiveGameState,
  ChatEndReason,
  ChatMessage,
  ChatSessionSummary,
  GameType,
  Language,
  PromptCategory,
  RpsChoice,
  ServerStats,
} from '../../shared/types.ts';
import type { ChatPhase } from '../hooks/useChatSocket.ts';
import { getCopy } from '../i18n/translations.ts';
import { isSupabaseConfigured } from '../config/supabase.ts';
import { DEFAULT_EMOJIS, GIFS, GIF_MAP, STICKERS, STICKER_MAP } from '../data/stickers.ts';
import { CircularFlag } from '../lib/countryFlags.tsx';
import { GamePickerGrid } from './GamePickerGrid.tsx';
import { MiniGamesPanel } from './MiniGamesPanel.tsx';
import { EndedIllustration, SearchingIllustration } from './MinimalIllustrations.tsx';
import { ChatConnectionHeader } from './ChatConnectionHeader.tsx';

interface ChatWorkspaceProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  connected: boolean;
  phase: ChatPhase;
  country: string;
  nearest: boolean;
  stats: ServerStats;
  partnerCountry: string;
  partnerDistanceKm: number | null;
  e2eeActive: boolean;
  e2eeSafetyCode: string | null;
  messages: ChatMessage[];
  partnerTyping: boolean;
  activeGame: ActiveGameState | null;
  blockedReason: string | null;
  endReason: ChatEndReason | null;
  sessionSummary: ChatSessionSummary | null;
  queueInviteCode?: string;
  darkMode: boolean;
  onToggleDark: () => void;
  onBackHome: () => void;
  onRequeue: () => void;
  onLeaveQueue: () => void;
  onSendMessage: (text: string) => void;
  onSendSticker: (stickerId: string) => void;
  onSendGif: (gifId: string) => void;
  onSendTyping: (isTyping: boolean) => void;
  onSendPrompt: (category: PromptCategory) => void;
  onStartGame: (gameType: GameType) => void;
  onTicTacToeMove: (index: number) => void;
  onConnect4Move: (col: number) => void;
  onRpsMove: (choice: RpsChoice) => void;
  onRematchGame: () => void;
  onCloseGame: () => void;
  onSkipChat: () => void;
  onClearBlocked: () => void;
  onClearSessionSummary: () => void;
}

interface TypingTextProps {
  text: string;
}

function TypingText({ text }: TypingTextProps) {
  const [count, setCount] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(text.length);
      setDeleting(false);
      return;
    }
    setCount(0);
    setDeleting(false);
  }, [text]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let delay = deleting ? 32 : 65;

    if (!deleting && count >= text.length) {
      delay = 1400;
    } else if (deleting && count <= 0) {
      delay = 320;
    }

    const timer = window.setTimeout(() => {
      if (!deleting) {
        if (count < text.length) {
          setCount((prev) => prev + 1);
        } else {
          setDeleting(true);
        }
      } else if (count > 0) {
        setCount((prev) => prev - 1);
      } else {
        setDeleting(false);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [count, deleting, text]);

  return (
    <span className="relative inline-block max-w-full pr-1.5" aria-hidden="true">
      <span className="invisible select-none">{text}</span>
      <span className="absolute inset-0 text-left">
        {text.slice(0, count)}
        <span className="inline-block w-[2px] h-[0.95em] align-[-0.1em] ml-0.5 bg-[#2563EB] dark:bg-[#60A5FA] animate-cursor-blink" />
      </span>
    </span>
  );
}

interface SessionSummaryCardProps {
  summary: ChatSessionSummary;
  lang: Language;
  onDismiss?: () => void;
}

function SessionSummaryCard({ summary, lang, onDismiss }: SessionSummaryCardProps) {
  const c = getCopy(lang).chat;
  const s = c.summary;

  const reasonDotClass =
    summary.reason === 'reported'
      ? 'bg-[#EF4444]'
      : summary.reason === 'disconnected'
        ? 'bg-[#64748B]'
        : 'bg-[#F59E0B]';

  const distanceText =
    summary.partnerDistanceKm !== null
      ? summary.partnerDistanceKm === 0
        ? c.sameCountry
        : c.approxKm(summary.partnerDistanceKm)
      : null;

  return (
    <div
      role="region"
      aria-label={s.title}
      className="w-full max-w-sm mx-auto rounded-2xl bg-white/85 dark:bg-[#16181F]/90 backdrop-blur-md p-4 text-left shadow-sm ring-1 ring-black/[0.06] dark:ring-white/[0.08]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 bg-[#14171D] ring-1 ring-black/10 dark:ring-white/15">
            {summary.partnerCountry && <CircularFlag country={summary.partnerCountry} />}
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#666662] dark:text-[#A1A1AA]">
              {s.title}
            </p>
            <p className="text-xs font-semibold text-[#111111] dark:text-[#F3F3F1] truncate">
              {summary.partnerCountry || s.unknownCountry}
              {distanceText && (
                <span className="font-normal text-[#666662] dark:text-[#A1A1AA]">
                  {' '}· {distanceText}
                </span>
              )}
            </p>
          </div>
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label={s.dismiss}
            className="p-1.5 -mr-1 -mt-1 rounded-xl text-[#666662] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F3F3F1] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <p className="mt-2.5 text-xs font-medium text-[#444440] dark:text-[#D4D4D8] flex items-center gap-2">
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${reasonDotClass}`} aria-hidden="true" />
        <span>{s.reasons[summary.reason]}</span>
      </p>

      <div
        className={`mt-3 grid gap-2 ${
          summary.gamesPlayed > 0 ? 'grid-cols-3' : 'grid-cols-2'
        }`}
      >
        <div className="rounded-xl bg-[#E5E8EF]/65 dark:bg-[#0F0F0F]/80 px-3 py-2 min-w-0">
          <div className="flex items-center gap-1 text-[10px] font-medium text-[#666662] dark:text-[#A1A1AA]">
            <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{s.durationLabel}</span>
          </div>
          <p className="mt-0.5 text-sm font-bold tabular-nums text-[#111111] dark:text-[#F3F3F1]">
            {s.formatDuration(summary.durationSeconds)}
          </p>
        </div>

        <div className="rounded-xl bg-[#E5E8EF]/65 dark:bg-[#0F0F0F]/80 px-3 py-2 min-w-0">
          <div className="flex items-center gap-1 text-[10px] font-medium text-[#666662] dark:text-[#A1A1AA]">
            <MessageSquare className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{s.messagesLabel}</span>
          </div>
          <p className="mt-0.5 text-sm font-bold tabular-nums text-[#111111] dark:text-[#F3F3F1]">
            {summary.totalMessages}
          </p>
          <p className="text-[10px] text-[#666662] dark:text-[#A1A1AA] truncate">
            {s.sentReceived(summary.myMessages, summary.partnerMessages)}
          </p>
        </div>

        {summary.gamesPlayed > 0 && (
          <div className="rounded-xl bg-[#E5E8EF]/65 dark:bg-[#0F0F0F]/80 px-3 py-2 min-w-0">
            <div className="flex items-center gap-1 text-[10px] font-medium text-[#666662] dark:text-[#A1A1AA]">
              <Gamepad2 className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{s.gamesLabel}</span>
            </div>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-[#111111] dark:text-[#F3F3F1]">
              {summary.gamesPlayed}
            </p>
          </div>
        )}
      </div>

      <p className="mt-3 pt-2.5 border-t border-black/[0.06] dark:border-white/[0.08] text-center text-[11px] font-mono tracking-wide text-[#666662] dark:text-[#A1A1AA]">
        unseen.web.id
      </p>
    </div>
  );
}

export function ChatWorkspace({
  lang,
  onChangeLang,
  connected,
  phase,
  country,
  nearest,
  stats,
  partnerCountry,
  partnerDistanceKm,
  e2eeActive,
  e2eeSafetyCode,
  messages,
  partnerTyping,
  activeGame,
  blockedReason,
  endReason,
  sessionSummary,
  queueInviteCode,
  darkMode,
  onToggleDark,
  onBackHome,
  onRequeue,
  onLeaveQueue,
  onSendMessage,
  onSendSticker,
  onSendGif,
  onSendTyping,
  onSendPrompt,
  onStartGame,
  onTicTacToeMove,
  onConnect4Move,
  onRpsMove,
  onRematchGame,
  onCloseGame,
  onSkipChat,
  onClearBlocked,
  onClearSessionSummary,
}: ChatWorkspaceProps) {
  const copy = getCopy(lang);
  const c = copy.chat;

  const [inputText, setInputText] = useState('');
  const [showTray, setShowTray] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [pickerTab, setPickerTab] = useState<'sticker' | 'emoji' | 'gif'>('sticker');
  const [gifQuery, setGifQuery] = useState('');
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showOfflineNotice, setShowOfflineNotice] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [waitSeconds, setWaitSeconds] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (connected) {
      setShowOfflineNotice(false);
      return;
    }
    if (!isSupabaseConfigured()) {
      setShowOfflineNotice(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowOfflineNotice(true);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [connected]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partnerTyping, phase]);

  useEffect(() => {
    const vv = window.visualViewport;
    const root = document.documentElement;

    const syncViewport = () => {
      if (vv) {
        root.style.setProperty('--vv-height', `${Math.round(vv.height)}px`);
        root.style.setProperty('--vv-top', `${Math.round(vv.offsetTop)}px`);
      } else {
        root.style.setProperty('--vv-height', `${window.innerHeight}px`);
        root.style.setProperty('--vv-top', '0px');
      }
      if (window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
      messagesEndRef.current?.scrollIntoView({ block: 'end' });
    };

    syncViewport();
    vv?.addEventListener('resize', syncViewport);
    vv?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);

    return () => {
      vv?.removeEventListener('resize', syncViewport);
      vv?.removeEventListener('scroll', syncViewport);
      window.removeEventListener('resize', syncViewport);
      root.style.removeProperty('--vv-height');
      root.style.removeProperty('--vv-top');
    };
  }, []);

  useEffect(() => {
    setShowMobileMenu(false);
    setCopiedInvite(false);
    if (phase === 'matched') {
      setInputText('');
      inputRef.current?.focus();
    } else {
      setShowTray(false);
      setShowStickers(false);
      setGifQuery('');
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== 'queued') {
      setWaitSeconds(0);
      return;
    }
    setWaitSeconds(0);
    const interval = window.setInterval(() => {
      setWaitSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase, queueInviteCode]);

  useEffect(() => {
    if (!showMobileMenu) return;
    const handleOutside = (e: PointerEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setShowMobileMenu(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [showMobileMenu]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showMobileMenu) {
        setShowMobileMenu(false);
        return;
      }
      if (e.key === 'Escape' && phase === 'matched') {
        onSkipChat();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, showMobileMenu, onSkipChat]);

  const handleInputChange = (value: string) => {
    setInputText(value);
    if (blockedReason) onClearBlocked();
    onSendTyping(value.trim().length > 0);
    if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = window.setTimeout(() => {
      onSendTyping(false);
    }, 1500);
  };

  const handleInsertEmoji = (emoji: string) => {
    const input = inputRef.current;
    const start = input?.selectionStart ?? inputText.length;
    const end = input?.selectionEnd ?? inputText.length;
    const nextValue = inputText.slice(0, start) + emoji + inputText.slice(end);
    if (nextValue.length > 1000) return;

    handleInputChange(nextValue);
    window.requestAnimationFrame(() => {
      if (inputRef.current) {
        const caret = start + emoji.length;
        inputRef.current.focus({ preventScroll: true });
        inputRef.current.setSelectionRange(caret, caret);
      }
    });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase !== 'matched' || !inputText.trim()) return;
    onSendMessage(inputText);
    setInputText('');
    setShowStickers(false);
    onSendTyping(false);
  };

  return (
    <div className="fixed inset-x-0 top-[var(--vv-top,0px)] h-[var(--vv-height,100dvh)] flex flex-col overflow-hidden bg-[#E5E8EF] dark:bg-[#0F0F0F] text-[#111111] dark:text-[#F3F3F1]">
      {/* Borderless Minimalist Top Bar */}
      <header className="relative z-30 shrink-0 min-h-[56px] sm:h-16 bg-[#E5E8EF]/90 dark:bg-[#0F0F0F]/90 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex-1 min-w-0 flex items-center gap-1.5 sm:gap-3 overflow-hidden">
          <button
            type="button"
            onClick={onBackHome}
            aria-label={c.backHome}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#666662] dark:text-[#A1A1AA] hover:bg-white/65 dark:hover:bg-[#1A1A1A] hover:text-[#111111] dark:hover:text-[#F3F3F1] transition-colors shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0 flex-1 flex items-center">
            <span className="font-display font-bold text-sm sm:text-base tracking-tight inline-flex items-center gap-1.5 min-w-0">
              <img
                src={`${(import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')}logo.png`}
                alt=""
                aria-hidden="true"
                className="w-5 h-5 sm:w-[22px] sm:h-[22px] object-contain shrink-0 select-none drop-shadow-[0_1px_1px_rgba(15,23,42,0.16)] dark:drop-shadow-none"
              />
              <span className="truncate">{copy.brand}</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {phase === 'matched' && (
            <button
              type="button"
              onClick={onSkipChat}
              className="min-h-[40px] px-3 sm:px-4 py-1.5 text-xs font-semibold rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>{c.skip}</span>
            </button>
          )}

          {/* Desktop Secondary Controls */}
          <div className="hidden md:flex items-center gap-2">

            <div
              className="flex items-center gap-0.5 p-1 bg-white/70 dark:bg-[#1A1A1A] rounded-xl shrink-0"
              role="group"
              aria-label="Language selector"
            >
              <button
                type="button"
                onClick={() => onChangeLang('id')}
                aria-pressed={lang === 'id'}
                className={`min-h-[30px] px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
                  lang === 'id'
                    ? 'bg-white dark:bg-[#0F0F0F] text-[#111111] dark:text-[#F3F3F1] shadow-xs'
                    : 'text-[#666662] dark:text-[#A1A1AA]'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                aria-pressed={lang === 'en'}
                className={`min-h-[30px] px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'bg-white dark:bg-[#0F0F0F] text-[#111111] dark:text-[#F3F3F1] shadow-xs'
                    : 'text-[#666662] dark:text-[#A1A1AA]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleDark}
              aria-label={darkMode ? copy.landing.light : copy.landing.dark}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#666662] dark:text-[#A1A1AA] hover:bg-white/65 dark:hover:bg-[#1A1A1A] hover:text-[#111111] dark:hover:text-[#F3F3F1] transition-colors shrink-0 cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          {/* Mobile Overflow Menu */}
          <div className="md:hidden relative" ref={mobileMenuRef}>
            <button
              type="button"
              onClick={() => setShowMobileMenu((v) => !v)}
              aria-label={lang === 'en' ? 'More options' : 'Opsi lainnya'}
              aria-expanded={showMobileMenu}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#666662] dark:text-[#A1A1AA] hover:bg-white/65 dark:hover:bg-[#1A1A1A] hover:text-[#111111] dark:hover:text-[#F3F3F1] transition-colors shrink-0 cursor-pointer"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {showMobileMenu && (
              <div className="absolute right-0 top-12 w-48 bg-white dark:bg-[#1A1A1A] rounded-2xl shadow-xl shadow-black/10 dark:shadow-black/50 p-2 space-y-1.5 z-50">
                <div
                  className="grid grid-cols-2 gap-1 p-1 bg-[#F0F0EC] dark:bg-[#0F0F0F] rounded-xl"
                  role="group"
                  aria-label="Language selector"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onChangeLang('id');
                      setShowMobileMenu(false);
                    }}
                    aria-pressed={lang === 'id'}
                    className={`min-h-[34px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      lang === 'id'
                        ? 'bg-white dark:bg-[#262626] text-[#111111] dark:text-[#F3F3F1] shadow-xs'
                        : 'text-[#666662] dark:text-[#A1A1AA]'
                    }`}
                  >
                    ID
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeLang('en');
                      setShowMobileMenu(false);
                    }}
                    aria-pressed={lang === 'en'}
                    className={`min-h-[34px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      lang === 'en'
                        ? 'bg-white dark:bg-[#262626] text-[#111111] dark:text-[#F3F3F1] shadow-xs'
                        : 'text-[#666662] dark:text-[#A1A1AA]'
                    }`}
                  >
                    EN
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onToggleDark();
                    setShowMobileMenu(false);
                  }}
                  className="w-full min-h-[40px] px-3 rounded-xl hover:bg-[#F0F0EC] dark:hover:bg-[#262626] text-xs font-medium text-[#111111] dark:text-[#F3F3F1] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  <span>{darkMode ? copy.landing.light : copy.landing.dark}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Chat Canvas (Active Immediately on Start) */}
      <div className="flex-1 min-h-0 max-w-6xl w-full mx-auto px-2 sm:px-6 pt-1 sm:pt-2 pb-0 grid grid-cols-1 grid-rows-[minmax(0,1fr)] lg:grid-cols-12 gap-5">
        <div
          className={`${
            activeGame ? 'lg:col-span-7' : 'lg:col-span-12 max-w-3xl mx-auto w-full'
          } flex flex-col min-h-0 h-full`}
        >
          <ChatConnectionHeader
            phase={phase}
            myCountry={country}
            partnerCountry={partnerCountry}
          />

          {activeGame && (
            <div className="lg:hidden shrink-0 px-1.5 sm:px-2 pt-1 pb-1.5 max-h-[64%] overflow-y-auto no-scrollbar">
              <MiniGamesPanel
                lang={lang}
                game={activeGame}
                disabled={phase !== 'matched'}
                onTicTacToeMove={onTicTacToeMove}
                onConnect4Move={onConnect4Move}
                onRpsMove={onRpsMove}
                onRematch={onRematchGame}
                onClose={onCloseGame}
              />
            </div>
          )}

          {phase === 'queued' ? (
            /* Animated Searching Background Directly Inside Chat */
            <div className="relative flex-1 min-h-0 flex flex-col items-center overflow-y-auto no-scrollbar px-4 py-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden flex items-center justify-center"
              >
                <span className="absolute w-40 h-40 sm:w-48 sm:h-48 rounded-full border border-[#111111]/12 dark:border-[#F3F3F1]/12 animate-search-ripple" />
                <span
                  className="absolute w-52 h-52 sm:w-64 sm:h-64 rounded-full border border-[#2563EB]/20 dark:border-[#60A5FA]/20 animate-search-ripple"
                  style={{ animationDelay: '0.9s' }}
                />
                <span
                  className="absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full border border-[#111111]/10 dark:border-[#F3F3F1]/10 animate-search-ripple"
                  style={{ animationDelay: '1.8s' }}
                />
              </div>

              <div className="relative z-10 w-full max-w-sm text-center space-y-5 my-auto">
                <SearchingIllustration />

                <div className="space-y-2">
                  <h2
                    aria-label={queueInviteCode ? c.waitingInviteTitle : c.waitingQueueTitle}
                    className="font-display text-lg sm:text-xl font-bold"
                  >
                    <TypingText text={queueInviteCode ? c.waitingInviteTitle : c.waitingQueueTitle} />
                  </h2>

                  <p className="text-xs sm:text-sm text-[#666662] dark:text-[#A1A1AA] leading-relaxed">
                    {queueInviteCode
                      ? c.waitingInviteDesc
                      : !nearest || waitSeconds >= 3
                        ? c.waitingGlobalDesc
                        : c.waitingQueueDesc(country, nearest)}
                  </p>
                </div>

                {sessionSummary && (
                  <SessionSummaryCard
                    summary={sessionSummary}
                    lang={lang}
                    onDismiss={onClearSessionSummary}
                  />
                )}

                {queueInviteCode && typeof window !== 'undefined' && (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(queueInviteCode)}`;
                        navigator.clipboard?.writeText(url).then(() => {
                          setCopiedInvite(true);
                          window.setTimeout(() => setCopiedInvite(false), 2000);
                        }).catch(() => {});
                      }}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-white/85 dark:bg-[#1A1A1A] hover:bg-white dark:hover:bg-[#262626] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedInvite ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedInvite ? c.copiedLink : c.copyLink}</span>
                    </button>
                    <a
                      href={`${window.location.pathname}?room=${encodeURIComponent(queueInviteCode)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0F0F0F] hover:opacity-90 text-xs font-semibold inline-flex items-center gap-1.5 transition-opacity"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{c.openSecondTab}</span>
                    </a>
                  </div>
                )}

                {!connected && showOfflineNotice && (
                  <p className="text-xs text-[#DC2626] dark:text-[#F87171] leading-relaxed">
                    {!isSupabaseConfigured()
                      ? lang === 'en'
                        ? 'Supabase Realtime is not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect.'
                        : 'Supabase Realtime belum dikonfigurasi. Pasang variabel VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY untuk terhubung.'
                      : c.wsConnecting}
                  </p>
                )}
              </div>
            </div>
          ) : (
            /* Borderless Message Stream (anchored from bottom) */
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-2 sm:px-4 py-4 sm:py-5 flex flex-col">
              <div className="mt-auto space-y-3.5">
              {messages.map((msg) => {
                if (msg.kind === 'prompt') {
                  return (
                    <div
                      key={msg.id}
                      className="mx-auto max-w-lg my-3 px-5 py-4 rounded-2xl bg-white/90 dark:bg-[#1A1A1A] text-center space-y-1.5"
                    >
                      <p className="text-[11px] font-mono text-[#2563EB] dark:text-[#60A5FA]">
                        {msg.promptCategory ? c.promptLabels[msg.promptCategory] : ''}
                      </p>
                      <p className="text-sm sm:text-base font-medium leading-snug">{msg.text}</p>
                    </div>
                  );
                }

                if (msg.kind === 'e2ee') {
                  return (
                    <div
                      key={msg.id}
                      className="flex items-center justify-center gap-1.5 text-center text-[11px] text-[#666662] dark:text-[#A1A1AA] py-1"
                    >
                      <Lock className="w-3 h-3 text-[#16A34A] dark:text-[#4ADE80] shrink-0" aria-hidden="true" />
                      <span>{msg.text}</span>
                    </div>
                  );
                }

                if (msg.sender === 'system') {
                  return (
                    <p
                      key={msg.id}
                      className="text-center text-xs text-[#666662] dark:text-[#A1A1AA] py-1"
                    >
                      {msg.text}
                    </p>
                  );
                }

                const isMe = msg.sender === 'me';

                if (msg.kind === 'sticker' && msg.stickerId && STICKER_MAP[msg.stickerId]) {
                  const sticker = STICKER_MAP[msg.stickerId];
                  const label = lang === 'en' ? sticker.labelEn : sticker.labelId;
                  return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className="p-1">
                        <img
                          src={sticker.src}
                          alt={label}
                          referrerPolicy="no-referrer"
                          className="w-28 h-28 sm:w-32 sm:h-32 object-contain select-none"
                        />
                      </div>
                    </div>
                  );
                }

                if (msg.kind === 'gif' && msg.gifId && GIF_MAP[msg.gifId]) {
                  const gif = GIF_MAP[msg.gifId];
                  const label = lang === 'en' ? gif.labelEn : gif.labelId;
                  return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className="p-1">
                        <img
                          src={gif.src}
                          alt={label}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-28 h-28 sm:w-32 sm:h-32 object-contain select-none rounded-2xl"
                        />
                      </div>
                    </div>
                  );
                }

                const showTranslation =
                  !isMe &&
                  Boolean(msg.translatedText) &&
                  msg.translatedText!.trim().toLowerCase() !== msg.text.trim().toLowerCase();

                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[82%] sm:max-w-[75%] px-4 py-2.5 text-sm leading-relaxed break-words ${
                        isMe
                          ? 'bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0F0F0F] rounded-2xl rounded-br-sm'
                          : 'bg-white dark:bg-[#1A1A1A] text-[#111111] dark:text-[#F3F3F1] rounded-2xl rounded-bl-sm'
                      }`}
                    >
                      <p>{msg.text}</p>
                      {showTranslation && (
                        <p className="mt-1.5 pt-1.5 border-t border-black/[0.08] dark:border-white/[0.1] text-xs leading-relaxed text-[#666662] dark:text-[#A1A1AA]">
                          {msg.translatedText}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}

              {partnerTyping && phase === 'matched' && (
                <div className="flex justify-start">
                  <div className="px-3.5 py-2 rounded-2xl rounded-bl-sm bg-white dark:bg-[#1A1A1A] text-xs text-[#666662] dark:text-[#A1A1AA]">
                    {c.typing}
                  </div>
                </div>
              )}

              {phase === 'ended' && (
                <div className="py-6 text-center space-y-4">
                  <EndedIllustration />
                  <div className="space-y-1">
                    <p className="font-display text-base font-semibold">
                      {endReason === 'self_skipped'
                        ? c.endedSelf
                        : endReason === 'disconnected'
                          ? c.endedDisconnected
                          : endReason === 'reported'
                            ? c.summary.reasons.reported
                            : c.endedSkipped}
                    </p>
                    <p className="text-xs text-[#666662] dark:text-[#A1A1AA]">{c.ephemeralNote}</p>
                  </div>
                  {sessionSummary && (
                    <SessionSummaryCard summary={sessionSummary} lang={lang} />
                  )}
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={onRequeue}
                      className="min-h-[44px] px-6 py-2 text-sm font-semibold bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0F0F0F] hover:opacity-90 rounded-2xl transition-opacity whitespace-nowrap cursor-pointer"
                    >
                      {c.findNew}
                    </button>
                    <button
                      type="button"
                      onClick={onBackHome}
                      className="min-h-[44px] px-5 py-2 text-sm font-medium bg-white/85 dark:bg-[#1A1A1A] hover:bg-white dark:hover:bg-[#262626] rounded-2xl transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {c.returnHome}
                    </button>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
              </div>
            </div>
          )}

          {blockedReason && phase === 'matched' && (
            <div className="mx-2 sm:mx-4 mb-2 px-3.5 py-2.5 rounded-xl bg-[#DC2626]/10 text-xs text-[#B91C1C] dark:text-[#FCA5A5] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{blockedReason}</span>
              </div>
              <button
                type="button"
                onClick={onClearBlocked}
                aria-label="Close"
                className="p-1 hover:opacity-75 shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {phase === 'matched' && (showTray || showStickers) && (
            <div className="pb-1 sm:pb-2">
              {showTray && (
                <GamePickerGrid
                  lang={lang}
                  onStartGame={(gt) => {
                    onStartGame(gt);
                    setShowTray(false);
                  }}
                  onSendPrompt={(cat) => {
                    onSendPrompt(cat);
                    setShowTray(false);
                  }}
                />
              )}

              {showStickers && (
                <div className="mx-2 sm:mx-4 mb-2 px-3 sm:px-4 py-3 rounded-2xl bg-white/85 dark:bg-[#1A1A1A]">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div
                      className="flex items-center gap-1 p-1 bg-[#E5E8EF]/75 dark:bg-[#0F0F0F] rounded-xl"
                      role="tablist"
                      aria-label={c.stickerPickerTitle}
                    >
                      {(['sticker', 'emoji', 'gif'] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          role="tab"
                          aria-selected={pickerTab === tab}
                          onClick={() => setPickerTab(tab)}
                          className={`min-h-[30px] px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                            pickerTab === tab
                              ? 'bg-white dark:bg-[#262626] text-[#111111] dark:text-[#F3F3F1] shadow-xs'
                              : 'text-[#666662] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F3F3F1]'
                          }`}
                        >
                          {c.mediaTabs[tab]}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setShowStickers(false);
                        setGifQuery('');
                      }}
                      aria-label="Close stickers"
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl text-[#666662] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F3F3F1] hover:bg-[#E5E8EF]/70 dark:hover:bg-[#262626] transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {pickerTab === 'sticker' && (
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-56 overflow-y-auto no-scrollbar">
                      {STICKERS.map((st) => {
                        const label = lang === 'en' ? st.labelEn : st.labelId;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              onSendSticker(st.id);
                              setShowStickers(false);
                            }}
                            title={label}
                            aria-label={label}
                            className="p-1.5 rounded-xl bg-[#E5E8EF]/65 dark:bg-[#0F0F0F] hover:bg-[#E5E8EF] dark:hover:bg-[#262626] transition-transform active:scale-95 flex items-center justify-center aspect-square cursor-pointer"
                          >
                            <img
                              src={st.src}
                              alt={label}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain select-none"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {pickerTab === 'emoji' && (
                    <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5 max-h-56 overflow-y-auto no-scrollbar">
                      {DEFAULT_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => handleInsertEmoji(emoji)}
                          aria-label={emoji}
                          className="min-h-[42px] rounded-xl bg-[#E5E8EF]/55 dark:bg-[#0F0F0F] hover:bg-[#E5E8EF] dark:hover:bg-[#262626] transition-transform active:scale-90 flex items-center justify-center text-xl sm:text-2xl leading-none select-none cursor-pointer"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}

                  {pickerTab === 'gif' && (
                    <div className="space-y-2">
                      <div className="relative flex items-center">
                        <Search className="w-3.5 h-3.5 text-[#666662] dark:text-[#A1A1AA] absolute left-3 pointer-events-none" />
                        <input
                          type="text"
                          value={gifQuery}
                          onChange={(e) => setGifQuery(e.target.value)}
                          placeholder={c.gifSearchPlaceholder}
                          className="w-full min-h-[36px] pl-8 pr-8 py-1.5 text-xs bg-[#E5E8EF]/70 dark:bg-[#0F0F0F] rounded-xl text-[#111111] dark:text-[#F3F3F1] placeholder:text-[#7D7D77] dark:placeholder:text-[#737373] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                        {gifQuery && (
                          <button
                            type="button"
                            onClick={() => setGifQuery('')}
                            aria-label="Clear GIF search"
                            className="absolute right-2 p-1 text-[#666662] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F3F3F1] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {(() => {
                        const q = gifQuery.trim().toLowerCase();
                        const filteredGifs = q
                          ? GIFS.filter(
                              (g) =>
                                g.labelId.toLowerCase().includes(q) ||
                                g.labelEn.toLowerCase().includes(q) ||
                                g.keywords.toLowerCase().includes(q),
                            )
                          : GIFS;

                        if (filteredGifs.length === 0) {
                          return (
                            <p className="py-8 text-center text-xs text-[#666662] dark:text-[#A1A1AA]">
                              {c.gifEmpty}
                            </p>
                          );
                        }

                        return (
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-h-48 overflow-y-auto no-scrollbar">
                            {filteredGifs.map((gif) => {
                              const label = lang === 'en' ? gif.labelEn : gif.labelId;
                              return (
                                <button
                                  key={gif.id}
                                  type="button"
                                  onClick={() => {
                                    onSendGif(gif.id);
                                    setShowStickers(false);
                                    setGifQuery('');
                                  }}
                                  title={label}
                                  aria-label={label}
                                  className="p-2 rounded-xl bg-[#E5E8EF]/65 dark:bg-[#0F0F0F] hover:bg-[#E5E8EF] dark:hover:bg-[#262626] transition-transform active:scale-95 flex flex-col items-center justify-center gap-1 aspect-square cursor-pointer"
                                >
                                  <img
                                    src={gif.src}
                                    alt={label}
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                    className="w-12 h-12 sm:w-14 sm:h-14 object-contain select-none"
                                  />
                                  <span className="text-[10px] font-medium text-[#666662] dark:text-[#A1A1AA] truncate max-w-full">
                                    {label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {activeGame && (
          <div className="hidden lg:block lg:col-span-5 py-3">
            <MiniGamesPanel
              lang={lang}
              game={activeGame}
              disabled={phase !== 'matched'}
              onTicTacToeMove={onTicTacToeMove}
              onConnect4Move={onConnect4Move}
              onRpsMove={onRpsMove}
              onRematch={onRematchGame}
              onClose={onCloseGame}
            />
          </div>
        )}
      </div>

      {/* Borderless Minimal Chat Composer Footer */}
      {(phase === 'matched' || phase === 'queued') && (
        <footer className="relative z-20 shrink-0 w-full">
          <div className="max-w-6xl mx-auto px-2 sm:px-6 pt-1 pb-2.5 sm:pb-3.5">
            <div className={activeGame ? 'lg:w-[calc(58.333%-10px)]' : 'max-w-3xl mx-auto w-full'}>
              <form onSubmit={handleSend} className="px-1 sm:px-2 flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  disabled={phase !== 'matched'}
                  onClick={() => {
                    setShowTray((v) => !v);
                    setShowStickers(false);
                  }}
                  aria-label="Toggle games tray"
                  aria-expanded={showTray}
                  className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl transition-colors shrink-0 disabled:opacity-40 ${
                    showTray
                      ? 'bg-[#2563EB]/15 text-[#2563EB] dark:text-[#60A5FA] cursor-pointer'
                      : 'bg-white/80 dark:bg-[#1A1A1A] text-[#666662] dark:text-[#A1A1AA] hover:bg-white dark:hover:bg-[#262626] hover:text-[#111111] dark:hover:text-[#F3F3F1] cursor-pointer disabled:cursor-default'
                  }`}
                >
                  <Gamepad2 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  disabled={phase !== 'matched'}
                  onClick={() => {
                    setShowStickers((v) => !v);
                    setShowTray(false);
                  }}
                  aria-label={c.stickersButton}
                  aria-expanded={showStickers}
                  className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl transition-colors shrink-0 disabled:opacity-40 ${
                    showStickers
                      ? 'bg-[#2563EB]/15 text-[#2563EB] dark:text-[#60A5FA] cursor-pointer'
                      : 'bg-white/80 dark:bg-[#1A1A1A] text-[#666662] dark:text-[#A1A1AA] hover:bg-white dark:hover:bg-[#262626] hover:text-[#111111] dark:hover:text-[#F3F3F1] cursor-pointer disabled:cursor-default'
                  }`}
                >
                  <Sticker className="w-4 h-4" />
                </button>

                <input
                  ref={inputRef}
                  type="text"
                  disabled={phase !== 'matched'}
                  value={inputText}
                  onChange={(e) => handleInputChange(e.target.value)}
                  onFocus={() => {
                    window.setTimeout(() => {
                      messagesEndRef.current?.scrollIntoView({ block: 'end' });
                    }, 150);
                  }}
                  maxLength={1000}
                  placeholder={phase === 'matched' ? c.inputPlaceholder : c.searchingPlaceholder}
                  className="flex-1 min-w-0 min-h-[44px] px-4 py-2.5 text-base sm:text-sm bg-white/85 dark:bg-[#1A1A1A] rounded-2xl text-[#111111] dark:text-[#F3F3F1] placeholder:text-[#7D7D77] dark:placeholder:text-[#737373] focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:opacity-55"
                />

                <button
                  type="submit"
                  disabled={phase !== 'matched' || !inputText.trim()}
                  aria-label={c.send}
                  className="min-h-[44px] min-w-[44px] px-3.5 sm:px-5 py-2.5 bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0F0F0F] hover:opacity-90 disabled:opacity-30 text-sm font-medium rounded-2xl transition-opacity inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{c.send}</span>
                </button>
              </form>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
