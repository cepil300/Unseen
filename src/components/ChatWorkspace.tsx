import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Flag,
  Gamepad2,
  Moon,
  MoreVertical,
  Send,
  SkipForward,
  Sticker,
  Sun,
  X,
} from 'lucide-react';
import type {
  ActiveGameState,
  ChatMessage,
  GameType,
  Language,
  PromptCategory,
  RpsChoice,
  ServerStats,
} from '../../shared/types.ts';
import type { ChatPhase } from '../hooks/useChatSocket.ts';
import { getCopy } from '../i18n/translations.ts';
import { isSupabaseConfigured } from '../config/supabase.ts';
import { STICKERS, STICKER_MAP } from '../data/stickers.ts';
import { GamePickerGrid } from './GamePickerGrid.tsx';
import { MiniGamesPanel } from './MiniGamesPanel.tsx';
import { EndedIllustration, SearchingIllustration } from './MinimalIllustrations.tsx';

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
  messages: ChatMessage[];
  partnerTyping: boolean;
  activeGame: ActiveGameState | null;
  blockedReason: string | null;
  endReason: 'skipped' | 'disconnected' | 'reported' | 'self_skipped' | null;
  queueInviteCode?: string;
  darkMode: boolean;
  onToggleDark: () => void;
  onBackHome: () => void;
  onRequeue: () => void;
  onCreateInviteRoom: () => void;
  onLeaveQueue: () => void;
  onSendMessage: (text: string) => void;
  onSendSticker: (stickerId: string) => void;
  onSendTyping: (isTyping: boolean) => void;
  onSendPrompt: (category: PromptCategory) => void;
  onStartGame: (gameType: GameType) => void;
  onTicTacToeMove: (index: number) => void;
  onConnect4Move: (col: number) => void;
  onRpsMove: (choice: RpsChoice) => void;
  onRematchGame: () => void;
  onCloseGame: () => void;
  onSkipChat: () => void;
  onReportPartner: (reason: string) => void;
  onClearBlocked: () => void;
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
  messages,
  partnerTyping,
  activeGame,
  blockedReason,
  endReason,
  queueInviteCode,
  darkMode,
  onToggleDark,
  onBackHome,
  onRequeue,
  onCreateInviteRoom,
  onLeaveQueue,
  onSendMessage,
  onSendSticker,
  onSendTyping,
  onSendPrompt,
  onStartGame,
  onTicTacToeMove,
  onConnect4Move,
  onRpsMove,
  onRematchGame,
  onCloseGame,
  onSkipChat,
  onReportPartner,
  onClearBlocked,
}: ChatWorkspaceProps) {
  const copy = getCopy(lang);
  const c = copy.chat;

  const [inputText, setInputText] = useState('');
  const [showTray, setShowTray] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState<string>(c.reportModal.reasons[0]);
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
    setReportReason(c.reportModal.reasons[0]);
  }, [lang, c.reportModal.reasons]);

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
      if (e.key === 'Escape' && phase === 'matched' && !showReportModal) {
        onSkipChat();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, showReportModal, showMobileMenu, onSkipChat]);

  const handleInputChange = (value: string) => {
    setInputText(value);
    if (blockedReason) onClearBlocked();
    onSendTyping(value.trim().length > 0);
    if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = window.setTimeout(() => {
      onSendTyping(false);
    }, 1500);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase !== 'matched' || !inputText.trim()) return;
    onSendMessage(inputText);
    setInputText('');
    onSendTyping(false);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onReportPartner(reportReason);
    setShowReportModal(false);
  };

  return (
    <div className="fixed inset-x-0 top-[var(--vv-top,0px)] h-[var(--vv-height,100dvh)] flex flex-col overflow-hidden bg-[#FAFAFA] dark:bg-[#0B0B0B] text-[#111111] dark:text-[#F3F3F1]">
      {/* Borderless Minimalist Top Bar */}
      <header className="relative z-30 shrink-0 min-h-[56px] sm:h-16 bg-[#FAFAFA]/90 dark:bg-[#0B0B0B]/90 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex-1 min-w-0 flex items-center gap-1.5 sm:gap-3 overflow-hidden">
          <button
            type="button"
            onClick={onBackHome}
            aria-label={c.backHome}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#666662] dark:text-[#969690] hover:bg-[#F0F0EC] dark:hover:bg-[#161614] hover:text-[#111111] dark:hover:text-[#F3F3F1] transition-colors shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:gap-2">
            <span className="font-display font-bold text-sm sm:text-base tracking-tight truncate">
              {copy.brand}
            </span>
            {phase === 'matched' && (
              <span className="text-[11px] sm:text-xs text-[#666662] dark:text-[#969690] truncate leading-tight">
                <span className="hidden sm:inline" aria-hidden="true">
                  ·{' '}
                </span>
                {partnerCountry}
                <span aria-hidden="true"> · </span>
                {partnerDistanceKm !== null ? c.approxKm(partnerDistanceKm) : c.sameCountry}
              </span>
            )}
            {phase === 'queued' && (
              <span className="text-[11px] sm:text-xs text-[#666662] dark:text-[#969690] truncate leading-tight">
                <span className="hidden sm:inline" aria-hidden="true">
                  ·{' '}
                </span>
                {c.searchingHeader}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {phase === 'matched' && (
            <button
              type="button"
              onClick={onSkipChat}
              className="min-h-[40px] px-3 sm:px-4 py-1.5 text-xs font-semibold rounded-xl bg-[#F0F0EC] dark:bg-[#161614] text-[#111111] dark:text-[#F3F3F1] hover:bg-[#E5E5DF] dark:hover:bg-[#22221F] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>{c.skip}</span>
            </button>
          )}

          {/* Desktop Secondary Controls */}
          <div className="hidden md:flex items-center gap-2">
            {phase === 'matched' && (
              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                aria-label={c.report}
                className="min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-xl text-[#666662] dark:text-[#969690] hover:bg-[#F0F0EC] dark:hover:bg-[#161614] hover:text-[#DC2626] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{c.report}</span>
              </button>
            )}

            <div
              className="flex items-center gap-0.5 p-1 bg-[#F0F0EC] dark:bg-[#161614] rounded-xl shrink-0"
              role="group"
              aria-label="Language selector"
            >
              <button
                type="button"
                onClick={() => onChangeLang('id')}
                aria-pressed={lang === 'id'}
                className={`min-h-[30px] px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
                  lang === 'id'
                    ? 'bg-white dark:bg-[#0B0B0B] text-[#111111] dark:text-[#F3F3F1] shadow-xs'
                    : 'text-[#666662] dark:text-[#969690]'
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
                    ? 'bg-white dark:bg-[#0B0B0B] text-[#111111] dark:text-[#F3F3F1] shadow-xs'
                    : 'text-[#666662] dark:text-[#969690]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleDark}
              aria-label={darkMode ? copy.landing.light : copy.landing.dark}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#666662] dark:text-[#969690] hover:bg-[#F0F0EC] dark:hover:bg-[#161614] hover:text-[#111111] dark:hover:text-[#F3F3F1] transition-colors shrink-0 cursor-pointer"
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
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#666662] dark:text-[#969690] hover:bg-[#F0F0EC] dark:hover:bg-[#161614] hover:text-[#111111] dark:hover:text-[#F3F3F1] transition-colors shrink-0 cursor-pointer"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {showMobileMenu && (
              <div className="absolute right-0 top-12 w-48 bg-white dark:bg-[#141412] rounded-2xl shadow-xl shadow-black/10 dark:shadow-black/50 p-2 space-y-1.5 z-50">
                <div
                  className="grid grid-cols-2 gap-1 p-1 bg-[#F0F0EC] dark:bg-[#0B0B0B] rounded-xl"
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
                        ? 'bg-white dark:bg-[#1E1E1B] text-[#111111] dark:text-[#F3F3F1] shadow-xs'
                        : 'text-[#666662] dark:text-[#969690]'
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
                        ? 'bg-white dark:bg-[#1E1E1B] text-[#111111] dark:text-[#F3F3F1] shadow-xs'
                        : 'text-[#666662] dark:text-[#969690]'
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
                  className="w-full min-h-[40px] px-3 rounded-xl hover:bg-[#F0F0EC] dark:hover:bg-[#1E1E1B] text-xs font-medium text-[#111111] dark:text-[#F3F3F1] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  <span>{darkMode ? copy.landing.light : copy.landing.dark}</span>
                </button>

                {phase === 'matched' && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMobileMenu(false);
                      setShowReportModal(true);
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl hover:bg-[#DC2626]/10 text-xs font-medium text-[#DC2626] dark:text-[#F87171] flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Flag className="w-4 h-4" />
                    <span>{c.report}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Chat Canvas (Active Immediately on Start) */}
      <div className="flex-1 min-h-0 max-w-6xl w-full mx-auto px-2 sm:px-6 py-1 sm:py-2 grid grid-cols-1 grid-rows-[minmax(0,1fr)] lg:grid-cols-12 gap-5">
        <div
          className={`${
            activeGame ? 'lg:col-span-7' : 'lg:col-span-12 max-w-3xl mx-auto w-full'
          } flex flex-col min-h-0 h-full`}
        >
          {activeGame && (
            <div className="lg:hidden px-2 py-2 max-h-[48dvh] overflow-y-auto">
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
            <div className="relative flex-1 min-h-0 flex flex-col items-center justify-center overflow-hidden px-4 py-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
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

              <div className="relative z-10 w-full max-w-sm text-center space-y-5">
                <SearchingIllustration />

                <div className="space-y-2">
                  <h2
                    aria-label={queueInviteCode ? c.waitingInviteTitle : c.waitingQueueTitle}
                    className="font-display text-lg sm:text-xl font-bold"
                  >
                    <TypingText text={queueInviteCode ? c.waitingInviteTitle : c.waitingQueueTitle} />
                  </h2>

                  <p className="text-xs sm:text-sm text-[#666662] dark:text-[#969690] leading-relaxed">
                    {queueInviteCode
                      ? c.waitingInviteDesc
                      : waitSeconds >= 3
                        ? lang === 'en'
                          ? 'Expanding search across all regions to connect you with anyone online.'
                          : 'Memperluas pencarian ke semua wilayah agar langsung terhubung dengan yang sedang online.'
                        : c.waitingQueueDesc(country, nearest)}
                  </p>
                </div>

                {connected && (
                  <p className="text-xs font-mono text-[#666662] dark:text-[#969690]">
                    {c.queueStatus(stats.onlineCount, stats.queueCount)}
                  </p>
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
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#F0F0EC] dark:bg-[#161614] hover:bg-[#E5E5DF] dark:hover:bg-[#22221F] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedInvite ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedInvite ? c.copiedLink : c.copyLink}</span>
                    </button>
                    <a
                      href={`${window.location.pathname}?room=${encodeURIComponent(queueInviteCode)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0B0B0B] hover:opacity-90 text-xs font-semibold inline-flex items-center gap-1.5 transition-opacity"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{c.openSecondTab}</span>
                    </a>
                  </div>
                )}

                {!queueInviteCode && connected && stats.queueCount <= 1 && waitSeconds >= 5 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs text-[#666662] dark:text-[#969690]">
                      {lang === 'en'
                        ? 'No one else is searching right now. You can keep waiting or open a 2-tab invite link.'
                        : 'Belum ada pengguna lain di antrean saat ini. Tetap tunggu di sini atau buat tautan uji 2 tab.'}
                    </p>
                    <button
                      type="button"
                      onClick={onCreateInviteRoom}
                      className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline underline-offset-4 cursor-pointer"
                    >
                      {copy.landing.createTestRoom}
                    </button>
                  </div>
                )}

                <div>
                  <button
                    type="button"
                    onClick={onLeaveQueue}
                    className="min-h-[38px] px-4 py-1.5 text-xs font-medium rounded-xl text-[#666662] dark:text-[#969690] hover:bg-[#F0F0EC] dark:hover:bg-[#161614] hover:text-[#111111] dark:hover:text-[#F3F3F1] transition-colors cursor-pointer"
                  >
                    {c.cancelSearch}
                  </button>
                </div>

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
            /* Borderless Message Stream */
            <div className="flex-1 min-h-0 overflow-y-auto px-2 sm:px-4 py-4 sm:py-5 space-y-3.5">
              {messages.map((msg) => {
                if (msg.kind === 'prompt') {
                  return (
                    <div
                      key={msg.id}
                      className="mx-auto max-w-lg my-3 px-5 py-4 rounded-2xl bg-[#F2F2EF] dark:bg-[#141412] text-center space-y-1.5"
                    >
                      <p className="text-[11px] font-mono text-[#2563EB] dark:text-[#60A5FA]">
                        {msg.promptCategory ? c.promptLabels[msg.promptCategory] : ''}
                      </p>
                      <p className="text-sm sm:text-base font-medium leading-snug">{msg.text}</p>
                    </div>
                  );
                }

                if (msg.sender === 'system') {
                  return (
                    <p
                      key={msg.id}
                      className="text-center text-xs text-[#666662] dark:text-[#969690] py-1"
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

                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[82%] sm:max-w-[75%] px-4 py-2.5 text-sm leading-relaxed break-words ${
                        isMe
                          ? 'bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0B0B0B] rounded-2xl rounded-br-sm'
                          : 'bg-[#EEEEEC] dark:bg-[#171715] text-[#111111] dark:text-[#F3F3F1] rounded-2xl rounded-bl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}

              {partnerTyping && phase === 'matched' && (
                <div className="flex justify-start">
                  <div className="px-3.5 py-2 rounded-2xl rounded-bl-sm bg-[#EEEEEC] dark:bg-[#171715] text-xs text-[#666662] dark:text-[#969690]">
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
                          : c.endedSkipped}
                    </p>
                    <p className="text-xs text-[#666662] dark:text-[#969690]">{c.ephemeralNote}</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={onRequeue}
                      className="min-h-[44px] px-6 py-2 text-sm font-semibold bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0B0B0B] hover:opacity-90 rounded-2xl transition-opacity whitespace-nowrap cursor-pointer"
                    >
                      {c.findNew}
                    </button>
                    <button
                      type="button"
                      onClick={onBackHome}
                      className="min-h-[44px] px-5 py-2 text-sm font-medium bg-[#F0F0EC] dark:bg-[#161614] hover:bg-[#E5E5DF] dark:hover:bg-[#1F1F1C] rounded-2xl transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {c.returnHome}
                    </button>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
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

          {(phase === 'matched' || phase === 'queued') && (
            <div className="pb-2 sm:pb-3">
              {phase === 'matched' && showTray && (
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

              {phase === 'matched' && showStickers && (
                <div className="mx-2 sm:mx-4 mb-2 px-3 sm:px-4 py-3 rounded-2xl bg-[#F2F2EF] dark:bg-[#141412]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[#666662] dark:text-[#969690]">
                      {c.stickerPickerTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowStickers(false)}
                      aria-label="Close stickers"
                      className="p-1 text-[#666662] hover:text-[#111111] dark:hover:text-[#F3F3F1] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-56 overflow-y-auto">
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
                          className="p-1.5 rounded-xl bg-[#FAFAFA] dark:bg-[#0B0B0B] hover:bg-white dark:hover:bg-[#1E1E1B] transition-transform active:scale-95 flex items-center justify-center aspect-square cursor-pointer"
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
                </div>
              )}

              <form onSubmit={handleSend} className="px-2 sm:px-4 pt-1 flex items-center gap-1.5 sm:gap-2">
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
                      ? 'bg-[#2563EB]/12 text-[#2563EB] dark:text-[#60A5FA] cursor-pointer'
                      : 'bg-[#F0F0EC] dark:bg-[#161614] text-[#666662] dark:text-[#969690] hover:text-[#111111] dark:hover:text-[#F3F3F1] cursor-pointer disabled:cursor-default'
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
                      ? 'bg-[#2563EB]/12 text-[#2563EB] dark:text-[#60A5FA] cursor-pointer'
                      : 'bg-[#F0F0EC] dark:bg-[#161614] text-[#666662] dark:text-[#969690] hover:text-[#111111] dark:hover:text-[#F3F3F1] cursor-pointer disabled:cursor-default'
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
                  className="flex-1 min-w-0 min-h-[44px] px-4 py-2.5 text-base sm:text-sm bg-[#F0F0EC] dark:bg-[#161614] rounded-2xl text-[#111111] dark:text-[#F3F3F1] placeholder:text-[#7D7D77] focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:opacity-50"
                />

                <button
                  type="submit"
                  disabled={phase !== 'matched' || !inputText.trim()}
                  aria-label={c.send}
                  className="min-h-[44px] min-w-[44px] px-3.5 sm:px-5 py-2.5 bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0B0B0B] hover:opacity-90 disabled:opacity-30 text-sm font-medium rounded-2xl transition-opacity inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{c.send}</span>
                </button>
              </form>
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

      {/* Borderless Modal: Report */}
      {showReportModal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
        >
          <div className="w-full max-w-md bg-white dark:bg-[#141412] rounded-3xl p-6 space-y-5 shadow-2xl shadow-black/15 dark:shadow-black/50">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="report-modal-title" className="font-display text-lg font-bold">
                  {c.reportModal.title}
                </h3>
                <p className="text-xs text-[#666662] dark:text-[#969690] mt-1">
                  {c.reportModal.desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                aria-label="Close"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl hover:bg-[#F0F0EC] dark:hover:bg-[#1E1E1B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleReportSubmit} className="space-y-4">
              <div className="space-y-1.5">
                {c.reportModal.reasons.map((reason) => (
                  <label
                    key={reason}
                    className={`flex items-center gap-3 p-3 rounded-xl text-sm cursor-pointer transition-colors ${
                      reportReason === reason
                        ? 'bg-[#DC2626]/10 text-[#111111] dark:text-[#F3F3F1] font-medium'
                        : 'bg-[#F5F5F2] dark:bg-[#1B1B18] hover:bg-[#ECECE7] dark:hover:bg-[#232320]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="reportReason"
                      value={reason}
                      checked={reportReason === reason}
                      onChange={() => setReportReason(reason)}
                      className="accent-[#DC2626]"
                    />
                    <span>{reason}</span>
                  </label>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="min-h-[44px] px-4 py-2 text-sm font-medium text-[#666662] dark:text-[#969690] cursor-pointer"
                >
                  {c.reportModal.cancel}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 text-sm font-semibold bg-[#DC2626] hover:bg-[#B91C1C] text-white rounded-xl transition-colors cursor-pointer"
                >
                  {c.reportModal.submit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
