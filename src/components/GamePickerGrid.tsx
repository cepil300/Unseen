import type { GameType, Language, PromptCategory } from '../../shared/types.ts';
import { getCopy } from '../i18n/translations.ts';

interface GamePickerGridProps {
  lang: Language;
  onStartGame: (gameType: GameType) => void;
  onSendPrompt: (category: PromptCategory) => void;
}

export function GamePickerGrid({ lang, onStartGame, onSendPrompt }: GamePickerGridProps) {
  const tray = getCopy(lang).chat.tray;

  return (
    <div className="px-3 sm:px-4 py-3 bg-[#FAFAFA] dark:bg-[#0B0B0B]">
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {/* Tic-Tac-Toe Monochrome Line Illustration */}
        <button
          type="button"
          onClick={() => onStartGame('tictactoe')}
          aria-label={tray.tictactoe}
          title={tray.tictactoe}
          className="group p-2.5 rounded-2xl bg-[#F1F1EE] dark:bg-[#161614] hover:bg-[#E7E7E3] dark:hover:bg-[#1F1F1C] text-[#111111] dark:text-[#F3F3F1] transition-colors flex flex-col items-center gap-1.5 cursor-pointer"
        >
          <svg viewBox="0 0 64 48" className="w-full h-11" aria-hidden="true">
            <line x1="24" y1="6" x2="24" y2="42" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.75" strokeLinecap="round" />
            <line x1="40" y1="6" x2="40" y2="42" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.75" strokeLinecap="round" />
            <line x1="10" y1="18" x2="54" y2="18" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.75" strokeLinecap="round" />
            <line x1="10" y1="30" x2="54" y2="30" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.75" strokeLinecap="round" />
            <path d="M13 9 L19 15 M19 9 L13 15" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M29 21 L35 27 M35 21 L29 27" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M45 33 L51 39 M51 33 L45 39" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
            <circle cx="48" cy="12" r="3.5" fill="none" className="stroke-[#2563EB] dark:stroke-[#60A5FA]" strokeWidth="2.1" />
            <circle cx="16" cy="36" r="3.5" fill="none" className="stroke-[#2563EB] dark:stroke-[#60A5FA]" strokeWidth="2.1" />
          </svg>
          <span className="text-[11px] font-medium truncate max-w-full">{tray.tictactoe}</span>
        </button>

        {/* Connect 4 Monochrome Line Illustration */}
        <button
          type="button"
          onClick={() => onStartGame('connect4')}
          aria-label={tray.connect4}
          title={tray.connect4}
          className="group p-2.5 rounded-2xl bg-[#F1F1EE] dark:bg-[#161614] hover:bg-[#E7E7E3] dark:hover:bg-[#1F1F1C] text-[#111111] dark:text-[#F3F3F1] transition-colors flex flex-col items-center gap-1.5 cursor-pointer"
        >
          <svg viewBox="0 0 64 48" className="w-full h-11" aria-hidden="true">
            <rect x="8" y="6" width="48" height="36" rx="6" fill="none" stroke="currentColor" strokeOpacity="0.24" strokeWidth="1.6" />
            <circle cx="17" cy="14" r="3.4" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.4" fill="none" />
            <circle cx="27" cy="14" r="3.4" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.4" fill="none" />
            <circle cx="37" cy="14" r="3.6" fill="currentColor" />
            <circle cx="47" cy="14" r="3.4" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.4" fill="none" />
            <circle cx="17" cy="24" r="3.4" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.4" fill="none" />
            <circle cx="27" cy="24" r="3.6" fill="currentColor" />
            <circle cx="37" cy="24" r="3.6" className="fill-[#2563EB] dark:fill-[#60A5FA]" />
            <circle cx="47" cy="24" r="3.4" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.4" fill="none" />
            <circle cx="17" cy="34" r="3.6" fill="currentColor" />
            <circle cx="27" cy="34" r="3.6" className="fill-[#2563EB] dark:fill-[#60A5FA]" />
            <circle cx="37" cy="34" r="3.6" className="fill-[#2563EB] dark:fill-[#60A5FA]" />
            <circle cx="47" cy="34" r="3.6" fill="currentColor" />
          </svg>
          <span className="text-[11px] font-medium truncate max-w-full">{tray.connect4}</span>
        </button>

        {/* Rock Paper Scissors Monochrome Line Illustration */}
        <button
          type="button"
          onClick={() => onStartGame('rps')}
          aria-label={tray.rps}
          title={tray.rps}
          className="group p-2.5 rounded-2xl bg-[#F1F1EE] dark:bg-[#161614] hover:bg-[#E7E7E3] dark:hover:bg-[#1F1F1C] text-[#111111] dark:text-[#F3F3F1] transition-colors flex flex-col items-center gap-1.5 cursor-pointer"
        >
          <svg viewBox="0 0 64 48" className="w-full h-11" aria-hidden="true">
            <circle cx="20" cy="29" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.9" />
            <path d="M16 29 Q20 24.5 24 29" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            <rect x="26" y="7" width="13" height="16" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.9" />
            <line x1="29.5" y1="12" x2="35.5" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="29.5" y1="16" x2="35.5" y2="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="41" cy="35" r="3" fill="none" className="stroke-[#2563EB] dark:stroke-[#60A5FA]" strokeWidth="1.9" />
            <circle cx="49" cy="35" r="3" fill="none" className="stroke-[#2563EB] dark:stroke-[#60A5FA]" strokeWidth="1.9" />
            <path d="M42.5 32.5 L49 21 M47.5 32.5 L41 21" className="stroke-[#2563EB] dark:stroke-[#60A5FA]" strokeWidth="1.9" strokeLinecap="round" />
          </svg>
          <span className="text-[11px] font-medium truncate max-w-full">
            {lang === 'en' ? 'RPS' : 'Suit'}
          </span>
        </button>

        {/* Icebreaker Question Monochrome Line Illustration */}
        <button
          type="button"
          onClick={() => onSendPrompt('icebreaker')}
          aria-label={tray.icebreaker}
          title={tray.icebreaker}
          className="group p-2.5 rounded-2xl bg-[#F1F1EE] dark:bg-[#161614] hover:bg-[#E7E7E3] dark:hover:bg-[#1F1F1C] text-[#111111] dark:text-[#F3F3F1] transition-colors flex flex-col items-center gap-1.5 cursor-pointer"
        >
          <svg viewBox="0 0 64 48" className="w-full h-11" aria-hidden="true">
            <rect x="13" y="8" width="38" height="26" rx="7" fill="none" stroke="currentColor" strokeWidth="1.9" />
            <path d="M23 34 L18 41 L29 34" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
            <path d="M29 17.5 C29 15 31 13.5 33 13.5 C35 13.5 36.5 14.8 36.5 16.5 C36.5 18.5 33 19.2 33 21.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="33" cy="25.8" r="1.6" className="fill-[#2563EB] dark:fill-[#60A5FA]" />
          </svg>
          <span className="text-[11px] font-medium truncate max-w-full">{tray.icebreaker}</span>
        </button>

        {/* Would You Rather Monochrome Line Illustration */}
        <button
          type="button"
          onClick={() => onSendPrompt('would_you_rather')}
          aria-label={tray.wyr}
          title={tray.wyr}
          className="group p-2.5 rounded-2xl bg-[#F1F1EE] dark:bg-[#161614] hover:bg-[#E7E7E3] dark:hover:bg-[#1F1F1C] text-[#111111] dark:text-[#F3F3F1] transition-colors flex flex-col items-center gap-1.5 cursor-pointer"
        >
          <svg viewBox="0 0 64 48" className="w-full h-11" aria-hidden="true">
            <rect x="8" y="10" width="21" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="1.9" />
            <rect x="35" y="10" width="21" height="28" rx="4" fill="none" className="stroke-[#2563EB] dark:stroke-[#60A5FA]" strokeWidth="1.9" />
            <text x="18.5" y="28" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">
              A
            </text>
            <text x="45.5" y="28" textAnchor="middle" fontSize="12" fontWeight="700" className="fill-[#2563EB] dark:fill-[#60A5FA]">
              B
            </text>
          </svg>
          <span className="text-[11px] font-medium truncate max-w-full">
            {lang === 'en' ? 'WYR' : 'Pilih'}
          </span>
        </button>

        {/* Hot Takes Monochrome Line Illustration */}
        <button
          type="button"
          onClick={() => onSendPrompt('hot_takes')}
          aria-label={tray.hotTakes}
          title={tray.hotTakes}
          className="group p-2.5 rounded-2xl bg-[#F1F1EE] dark:bg-[#161614] hover:bg-[#E7E7E3] dark:hover:bg-[#1F1F1C] text-[#111111] dark:text-[#F3F3F1] transition-colors flex flex-col items-center gap-1.5 cursor-pointer"
        >
          <svg viewBox="0 0 64 48" className="w-full h-11" aria-hidden="true">
            <path
              d="M33 7 C37 14 45 18 45 27 C45 35 39 41 32 41 C25 41 19 35 19 27 C19 21 23 16 26 14 C25 19 28 21 30 20 C29 14 31 10 33 7 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <path
              d="M32 24 C35 27 36 30 35 33 C34 36 30 36 29 33 C28 30 30 27 32 24 Z"
              className="fill-[#2563EB] dark:fill-[#60A5FA]"
            />
          </svg>
          <span className="text-[11px] font-medium truncate max-w-full">{tray.hotTakes}</span>
        </button>
      </div>
    </div>
  );
}
