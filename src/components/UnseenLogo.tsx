interface UnseenLogoProps {
  variant?: 'full' | 'icon';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const ICON_SIZES = {
  sm: 'w-7 h-7 sm:w-8 sm:h-8',
  md: 'w-14 h-14 sm:w-16 sm:h-16',
  lg: 'w-20 h-20 sm:w-24 sm:h-24',
} as const;

export function UnseenLogo({
  variant = 'full',
  size = variant === 'icon' ? 'sm' : 'lg',
  className = '',
}: UnseenLogoProps) {
  const iconSvg = (
    <div
      className={`inline-flex items-center justify-center transition-transform duration-300 ease-out group-hover:scale-105 ${ICON_SIZES[size]}`}
    >
      <div className="w-full h-full animate-unseen-float transition-[filter] duration-300 group-hover:[filter:drop-shadow(0_0_16px_rgba(0,229,255,0.95))]">
        <svg
          viewBox="0 0 120 118"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="w-full h-full overflow-visible animate-unseen-glow"
        >
          {/* Main U-notched speech bubble with rounded line-art & lower-left pointed tail */}
          <path
            d="M 41 20 Q 41 16 37 16 L 34 16 Q 20 16 20 30 L 20 74 Q 20 88 33 88 L 33 103 L 54 88 L 86 88 Q 100 88 100 74 L 100 30 Q 100 16 86 16 L 83 16 Q 79 16 79 20 L 79 53 C 79 60.5 74 64 68.5 64 C 63.5 64 62 59.5 60 59.5 C 58 59.5 56.5 64 51.5 64 C 46 64 41 60.5 41 53 Z"
            stroke="#00E5FF"
            strokeWidth="5.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Domino mask top brow line inside the U cutout */}
          <line
            x1="41"
            y1="42"
            x2="79"
            y2="42"
            stroke="#00E5FF"
            strokeWidth="4.4"
            strokeLinecap="round"
          />

          {/* Left curved eye line (blinks & peeks smoothly) */}
          <path
            d="M 46.5 52 Q 51 55.5 55.5 52"
            stroke="#00E5FF"
            strokeWidth="3.3"
            strokeLinecap="round"
            className="animate-unseen-eye"
          />

          {/* Right curved eye line (blinks & peeks smoothly) */}
          <path
            d="M 64.5 52 Q 69 55.5 73.5 52"
            stroke="#00E5FF"
            strokeWidth="3.3"
            strokeLinecap="round"
            className="animate-unseen-eye"
          />
        </svg>
      </div>
    </div>
  );

  if (variant === 'icon') {
    return (
      <span className={`group inline-flex items-center justify-center shrink-0 select-none ${className}`}>
        {iconSvg}
      </span>
    );
  }

  return (
    <div
      className={`group inline-flex flex-col items-center justify-center select-none ${className}`}
      role="img"
      aria-label="UNSEEN — Anonymous Chat"
    >
      {iconSvg}

      <div className="mt-2.5 sm:mt-3 flex flex-col items-center text-center leading-none">
        <span className="font-sans font-bold tracking-[0.16em] text-xl sm:text-2xl text-[#111111] dark:text-white pl-[0.16em]">
          UNSEEN
        </span>
        <span className="mt-1.5 font-sans font-medium tracking-[0.3em] text-[10px] sm:text-[11px] text-[#4D9FD6] dark:text-[#BCE6FF] pl-[0.3em] uppercase">
          ANONYMOUS CHAT
        </span>
      </div>
    </div>
  );
}
