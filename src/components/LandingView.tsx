import { useState } from 'react';
import { ArrowRight, Languages, MapPin, Moon, Sun, X } from 'lucide-react';
import type { Language, ServerStats } from '../../shared/types.ts';
import { getCopy } from '../i18n/translations.ts';
import { HeroChatIllustration } from './MinimalIllustrations.tsx';

interface LandingViewProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  connected: boolean;
  stats: ServerStats;
  nearest: boolean;
  onToggleNearest: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
  onStartChat: () => void;
  onCreateInviteRoom: () => void;
}

type InfoTab = 'cara-kerja' | 'mini-game' | 'keamanan' | 'privasi';

export function LandingView({
  lang,
  onChangeLang,
  connected,
  stats,
  nearest,
  onToggleNearest,
  darkMode,
  onToggleDark,
  onStartChat,
  onCreateInviteRoom,
}: LandingViewProps) {
  const [activeInfo, setActiveInfo] = useState<InfoTab | null>(null);
  const copy = getCopy(lang);
  const infoTabs = copy.landing.infoTabs;

  return (
    <div className="min-h-[100dvh] flex flex-col justify-between overflow-x-hidden bg-[#FAFAFA] dark:bg-[#0B0B0B] text-[#111111] dark:text-[#F3F3F1]">
      {/* Clean 3-Zone Top Bar with Language Selector in Top Right Corner */}
      <header className="w-full max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-[#111111] dark:text-[#F3F3F1] whitespace-nowrap shrink-0"
        >
          {copy.brand}
        </a>

        <nav className="hidden md:flex items-center gap-6 text-xs sm:text-sm font-medium text-[#666662] dark:text-[#969690]">
          {(
            [
              ['cara-kerja', copy.nav.howItWorks],
              ['mini-game', copy.nav.miniGames],
              ['keamanan', copy.nav.safety],
              ['privasi', copy.nav.privacy],
            ] as Array<[InfoTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveInfo(id)}
              className="hover:text-[#111111] dark:hover:text-[#F3F3F1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Top Right Corner: Borderless Language Switcher */}
        <div
          className="flex items-center gap-1 p-1 bg-[#F0F0EC] dark:bg-[#171715] rounded-xl shrink-0"
          role="group"
          aria-label="Language selector"
        >
          <Languages className="w-3.5 h-3.5 text-[#666662] dark:text-[#969690] ml-1.5 mr-0.5 hidden sm:block" />
          <button
            type="button"
            onClick={() => onChangeLang('id')}
            aria-pressed={lang === 'id'}
            className={`min-h-[32px] px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              lang === 'id'
                ? 'bg-white dark:bg-[#0B0B0B] text-[#111111] dark:text-[#F3F3F1] shadow-xs'
                : 'text-[#666662] dark:text-[#969690] hover:text-[#111111] dark:hover:text-[#F3F3F1]'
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
                ? 'bg-white dark:bg-[#0B0B0B] text-[#111111] dark:text-[#F3F3F1] shadow-xs'
                : 'text-[#666662] dark:text-[#969690] hover:text-[#111111] dark:hover:text-[#F3F3F1]'
            }`}
          >
            EN
          </button>
        </div>
      </header>

      {/* Single-Viewport Borderless Centerpiece */}
      <main
        id="top"
        className="flex-1 flex flex-col items-center justify-center px-5 sm:px-8 py-8"
      >
        <div className="w-full max-w-lg text-center space-y-7">
          <HeroChatIllustration />

          <h1
            className="font-display font-bold tracking-tight leading-[1.08]"
            style={{
              fontSize: 'clamp(2.1rem, 4.2vw, 3.25rem)',
              textWrap: 'balance',
            }}
          >
            {copy.landing.headlineTop}
            <br />
            {copy.landing.headlineBottom}
          </h1>

          <p
            className="max-w-md mx-auto text-sm sm:text-base text-[#666662] dark:text-[#969690] leading-relaxed"
            style={{ textWrap: 'balance' }}
          >
            {copy.landing.subtitle}
          </p>

          {/* Borderless Action Controls: Primary Start Chat Button */}
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={onStartChat}
                className="w-full sm:w-auto min-w-[220px] min-h-[52px] px-9 py-3.5 bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0B0B0B] hover:opacity-90 text-sm font-semibold rounded-2xl transition-opacity inline-flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer"
              >
                <span>{copy.landing.startChat}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {connected && (
                <p className="text-xs font-mono text-[#666662] dark:text-[#969690]">
                  {stats.onlineCount} {copy.landing.online}
                  {stats.queueCount > 0 &&
                    ` · ${stats.queueCount} ${lang === 'en' ? 'searching' : 'mencari'}`}
                  {stats.activeChats > 0 &&
                    ` · ${stats.activeChats} ${copy.landing.activeChats}`}
                </p>
              )}
            </div>

            {/* Nearest Toggle & Test Room Row (No Borders) */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 pt-0.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={nearest}
                  onClick={onToggleNearest}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-2.5 shrink-0 transition-colors cursor-pointer ${
                    nearest
                      ? 'bg-[#2563EB]/10 text-[#2563EB] dark:text-[#60A5FA]'
                      : 'bg-[#F0F0EC] dark:bg-[#161614] text-[#666662] dark:text-[#969690] hover:text-[#111111] dark:hover:text-[#F3F3F1]'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{copy.landing.nearestLabel}</span>
                  <span
                    aria-hidden="true"
                    className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                      nearest ? 'bg-[#2563EB] justify-end' : 'bg-[#D2D2CC] dark:bg-[#2E2E2A] justify-start'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={onCreateInviteRoom}
                className="text-xs text-[#666662] dark:text-[#969690] hover:text-[#111111] dark:hover:text-[#F3F3F1] underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copy.landing.createTestRoom}
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Quiet Single-Line Footer */}
      <footer className="w-full max-w-5xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-4 text-xs text-[#666662] dark:text-[#969690]">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setActiveInfo('cara-kerja')}
            className="md:hidden hover:text-[#111111] dark:hover:text-[#F3F3F1] transition-colors cursor-pointer"
          >
            {copy.nav.howItWorks}
          </button>
          <button
            type="button"
            onClick={() => setActiveInfo('keamanan')}
            className="md:hidden hover:text-[#111111] dark:hover:text-[#F3F3F1] transition-colors cursor-pointer"
          >
            {copy.nav.safety}
          </button>
          <span className="hidden md:inline">{copy.landing.footerNote}</span>
        </div>

        <button
          type="button"
          onClick={onToggleDark}
          aria-label={darkMode ? copy.landing.light : copy.landing.dark}
          className="min-h-[36px] px-3 py-1 rounded-xl hover:bg-[#F0F0EC] dark:hover:bg-[#171715] text-[#111111] dark:text-[#F3F3F1] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{darkMode ? copy.landing.light : copy.landing.dark}</span>
        </button>
      </footer>

      {/* Borderless Floating Info Sheet Modal */}
      {activeInfo && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveInfo(null)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-[#141412] rounded-3xl p-6 sm:p-7 space-y-5 shadow-2xl shadow-black/15 dark:shadow-black/50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold">{infoTabs[activeInfo].title}</h2>
                <p className="text-xs text-[#666662] dark:text-[#969690] mt-1">
                  {infoTabs[activeInfo].subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveInfo(null)}
                aria-label="Close"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl hover:bg-[#F0F0EC] dark:hover:bg-[#1E1E1B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 p-1 bg-[#F0F0EC] dark:bg-[#0B0B0B] rounded-xl overflow-x-auto no-scrollbar">
              {(['cara-kerja', 'mini-game', 'keamanan', 'privasi'] as InfoTab[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveInfo(id)}
                  className={`flex-1 min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    activeInfo === id
                      ? 'bg-white dark:bg-[#1E1E1B] text-[#111111] dark:text-[#F3F3F1] shadow-xs'
                      : 'text-[#666662] dark:text-[#969690] hover:text-[#111111] dark:hover:text-[#F3F3F1]'
                  }`}
                >
                  {infoTabs[id].tabLabel}
                </button>
              ))}
            </div>

            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
              {infoTabs[activeInfo].points.map((pt) => (
                <div key={pt.heading} className="py-3.5 first:pt-1 last:pb-1 space-y-1">
                  <h3 className="text-sm font-semibold">{pt.heading}</h3>
                  <p className="text-xs text-[#666662] dark:text-[#969690] leading-relaxed">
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
