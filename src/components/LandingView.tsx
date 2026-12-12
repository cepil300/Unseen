import { useEffect, useState } from 'react';
import { ArrowRight, Languages, MapPin, Moon, Sun, X } from 'lucide-react';
import type { Language } from '../../shared/types.ts';
import { getCopy } from '../i18n/translations.ts';
import { UnseenLogo } from './UnseenLogo.tsx';

interface LandingViewProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  nearest: boolean;
  onToggleNearest: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
  onlineCount?: number;
  onStartChat: () => void;
}

type InfoTab = 'cara-kerja' | 'mini-game' | 'keamanan' | 'privasi';

export function LandingView({
  lang,
  onChangeLang,
  nearest,
  onToggleNearest,
  darkMode,
  onToggleDark,
  onlineCount = 0,
  onStartChat,
}: LandingViewProps) {
  const [activeInfo, setActiveInfo] = useState<InfoTab | null>(null);
  const [fakeOnlineBase, setFakeOnlineBase] = useState<number>(
    () => 1120 + Math.floor(Math.random() * 260),
  );
  const copy = getCopy(lang);
  const infoTabs = copy.landing.infoTabs;

  useEffect(() => {
    const interval = window.setInterval(() => {
      setFakeOnlineBase((prev) => {
        const delta = Math.floor(Math.random() * 17) - 8;
        const next = prev + delta;
        return Math.min(1500, Math.max(1000, next));
      });
    }, 2800);
    return () => window.clearInterval(interval);
  }, []);

  const displayedOnline = Math.max(1000, fakeOnlineBase + Math.max(0, onlineCount - 1));

  return (
    <div className="min-h-[100dvh] flex flex-col justify-between overflow-x-hidden bg-[#FAFAFA] dark:bg-[#0F0F0F] text-[#111111] dark:text-[#F3F3F1]">
      {/* Clean 3-Zone Top Bar with Online Counter on Left and Language Selector on Right */}
      <header className="w-full max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#111111]/85 dark:text-[#F3F3F1]/85 whitespace-nowrap shrink-0 select-none">
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full bg-[#22C55E] shrink-0 shadow-[0_0_6px_rgba(34,197,94,0.65)]"
          />
          <span className="font-mono font-semibold tabular-nums">
            {displayedOnline.toLocaleString('en-US')}
          </span>
          <span className="text-[#666662] dark:text-[#A1A1AA]">Online</span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-xs sm:text-sm font-medium text-[#666662] dark:text-[#A1A1AA]">
          <button
            type="button"
            onClick={() => setActiveInfo('cara-kerja')}
            className="hover:text-[#111111] dark:hover:text-[#F3F3F1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copy.nav.howItWorks}
          </button>
        </nav>

        {/* Top Right Corner: Borderless Language Switcher */}
        <div
          className="flex items-center gap-1 p-1 bg-[#F0F0EC] dark:bg-[#1A1A1A] rounded-xl shrink-0"
          role="group"
          aria-label="Language selector"
        >
          <Languages className="w-3.5 h-3.5 text-[#666662] dark:text-[#A1A1AA] ml-1.5 mr-0.5 hidden sm:block" />
          <button
            type="button"
            onClick={() => onChangeLang('id')}
            aria-pressed={lang === 'id'}
            className={`min-h-[32px] px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              lang === 'id'
                ? 'bg-white dark:bg-[#0F0F0F] text-[#111111] dark:text-[#F3F3F1] shadow-xs'
                : 'text-[#666662] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F3F3F1]'
            }`}
          >
            ID
          </button>
          <button
            type="button"
            onClick={() => onChangeLang('en')}
            aria-pressed={lang === 'en'}
            className={`min-h-[32px] px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              lang === 'en'
                ? 'bg-white dark:bg-[#0F0F0F] text-[#111111] dark:text-[#F3F3F1] shadow-xs'
                : 'text-[#666662] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F3F3F1]'
            }`}
          >
            EN
          </button>
        </div>
      </header>

      {/* Single-Viewport Borderless Centerpiece */}
      <main
        id="top"
        className="flex-1 flex flex-col items-center px-5 sm:px-8 pt-4 pb-8"
      >
        <div className="flex-1 max-h-8 sm:max-h-14 min-h-2" aria-hidden="true" />

        <div className="w-full max-w-lg text-center flex flex-col items-center">
          <UnseenLogo variant="full" size="lg" className="mb-10 sm:mb-14" />

          <h1 className="sr-only">
            {copy.landing.headlineTop} {copy.landing.headlineBottom}
          </h1>

          <p
            className="max-w-md mx-auto text-sm sm:text-base text-[#666662] dark:text-[#A1A1AA] leading-relaxed mb-7"
            style={{ textWrap: 'balance' }}
          >
            {copy.landing.subtitle}
          </p>

          {/* Borderless Action Controls: Primary Start Chat Button */}
          <div className="w-full space-y-4">
            <div className="flex flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={onStartChat}
                className="w-full sm:w-auto min-w-[220px] min-h-[52px] px-9 py-3.5 bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0F0F0F] hover:opacity-90 text-sm font-semibold rounded-2xl transition-opacity inline-flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer"
              >
                <span>{copy.landing.startChat}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Nearest Toggle (Centered) */}
            <div className="flex items-center justify-center pt-0.5">
              <button
                type="button"
                role="switch"
                aria-checked={nearest}
                onClick={onToggleNearest}
                className={`min-h-[36px] px-2 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-2 shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer ${
                  nearest
                    ? 'text-[#2563EB] dark:text-[#60A5FA]'
                    : 'text-[#666662] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F3F3F1]'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>{copy.landing.nearestLabel}</span>
                <span
                  aria-hidden="true"
                  className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                    nearest ? 'bg-[#2563EB] justify-end' : 'bg-[#D2D2CC] dark:bg-[#333333] justify-start'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex-[1.5] min-h-6" aria-hidden="true" />
      </main>

      {/* Clean Minimal Footer */}
      <footer className="w-full max-w-5xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-4 text-xs text-[#666662] dark:text-[#A1A1AA]">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setActiveInfo('cara-kerja')}
            className="md:hidden hover:text-[#111111] dark:hover:text-[#F3F3F1] transition-colors cursor-pointer"
          >
            {copy.nav.howItWorks}
          </button>
          <span className="hidden md:inline">{copy.landing.footerNote}</span>
        </div>

        <button
          type="button"
          onClick={onToggleDark}
          aria-label={darkMode ? copy.landing.light : copy.landing.dark}
          className="min-h-[36px] px-3 py-1 rounded-xl hover:bg-[#F0F0EC] dark:hover:bg-[#1A1A1A] text-[#111111] dark:text-[#F3F3F1] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{darkMode ? copy.landing.light : copy.landing.dark}</span>
        </button>
      </footer>

      {/* Borderless Floating Info Sheet Modal */}
      {activeInfo && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveInfo(null)}
        >
          <div
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto no-scrollbar bg-white dark:bg-[#1A1A1A] rounded-3xl p-5 sm:p-7 space-y-4 sm:space-y-5 shadow-2xl shadow-black/15 dark:shadow-black/50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-lg sm:text-xl font-bold leading-snug">
                  {infoTabs[activeInfo].title}
                </h2>
                <p className="text-xs text-[#666662] dark:text-[#A1A1AA] mt-1">
                  {infoTabs[activeInfo].subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveInfo(null)}
                aria-label="Close"
                className="min-h-[36px] min-w-[36px] shrink-0 flex items-center justify-center rounded-xl hover:bg-[#F0F0EC] dark:hover:bg-[#262626] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-[#F0F0EC] dark:bg-[#0F0F0F] rounded-xl">
              {(['cara-kerja', 'mini-game', 'keamanan', 'privasi'] as InfoTab[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveInfo(id)}
                  className={`min-h-[36px] sm:min-h-[34px] px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer ${
                    activeInfo === id
                      ? 'bg-white dark:bg-[#262626] text-[#111111] dark:text-[#F3F3F1] shadow-xs'
                      : 'text-[#666662] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F3F3F1]'
                  }`}
                >
                  {infoTabs[id].tabLabel}
                </button>
              ))}
            </div>

            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
              {infoTabs[activeInfo].points.map((pt) => (
                <div key={pt.heading} className="py-3.5 first:pt-1 last:pb-1 space-y-1">
                  <h3 className="text-sm font-semibold">{pt.heading}</h3>
                  <p className="text-xs text-[#666662] dark:text-[#A1A1AA] leading-relaxed">
                    {pt.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
