export function HeroChatIllustration() {
  return (
    <svg
      viewBox="0 0 220 96"
      fill="none"
      aria-hidden="true"
      className="w-48 sm:w-56 h-auto mx-auto text-[#111111] dark:text-[#F3F3F1]"
    >
      {/* Subtle ground baseline */}
      <path
        d="M28 82 Q110 79 192 82"
        stroke="currentColor"
        strokeOpacity="0.14"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Left minimalist character */}
      <circle cx="54" cy="40" r="10.5" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M36 81 C36 64 43 56 54 56 C65 56 72 64 72 81"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="57.5" cy="39" r="1.15" fill="currentColor" />

      {/* Left speech bubble */}
      <path
        d="M72 24 C72 17 77 13 85 13 H102 C109 13 114 17 114 24 C114 31 109 35 102 35 H85 L77 41 L79 34 C74 32 72 28 72 24 Z"
        fill="#FAFAFA"
        className="dark:fill-[#0F0F0F]"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M84 22.5 H102 M84 27.5 H96"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />

      {/* Single subtle accent spark between both speakers */}
      <circle cx="112" cy="52" r="3" className="fill-[#2563EB] dark:fill-[#60A5FA]" />
      <path
        d="M94 52 H104 M120 52 H130"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeDasharray="2 4"
      />

      {/* Right speech bubble */}
      <path
        d="M110 34 C110 28 115 24 122 24 H140 C147 24 152 28 152 34 C152 40 147 44 140 44 H134 L137 51 L128 44 H122 C115 44 110 40 110 34 Z"
        fill="#FAFAFA"
        className="dark:fill-[#0F0F0F]"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="123" cy="34" r="1.4" fill="currentColor" />
      <circle cx="131" cy="34" r="1.4" className="fill-[#2563EB] dark:fill-[#60A5FA]" />
      <circle cx="139" cy="34" r="1.4" fill="currentColor" />

      {/* Right minimalist character */}
      <circle cx="166" cy="41" r="10.5" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M148 81 C148 64 155 57 166 57 C177 57 184 64 184 81"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="162.5" cy="40" r="1.15" fill="currentColor" />
    </svg>
  );
}

export function SearchingIllustration() {
  return (
    <svg
      viewBox="0 0 140 88"
      fill="none"
      aria-hidden="true"
      className="w-32 h-auto mx-auto text-[#111111] dark:text-[#F3F3F1]"
    >
      {/* Calm concentric signal waves: dashed ring spins clockwise */}
      <circle
        cx="70"
        cy="44"
        r="34"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="1.5"
        strokeDasharray="4 4"
        className="animate-orbit-cw"
      />
      <circle
        cx="70"
        cy="44"
        r="22"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1.6"
      />
      {/* Paper plane / messenger silhouette */}
      <path
        d="M47 45 L88 29 L76 62 L67 49 L47 45 Z"
        fill="#E5E8EF"
        className="dark:fill-[#0F0F0F]"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M88 29 L67 49"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      {/* Accent beacon dot orbits counter-clockwise around the center */}
      <g className="animate-orbit-ccw">
        <circle cx="70" cy="44" r="34" stroke="transparent" strokeWidth="0.1" />
        <circle cx="96" cy="24" r="3" className="fill-[#2563EB] dark:fill-[#60A5FA]" />
      </g>
    </svg>
  );
}

export function EndedIllustration() {
  return (
    <svg
      viewBox="0 0 96 44"
      fill="none"
      aria-hidden="true"
      className="w-20 h-auto mx-auto text-[#111111] dark:text-[#F3F3F1]"
    >
      <path
        d="M14 26 Q32 16 44 26"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M52 26 Q64 16 82 26"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="48" cy="22" r="2.5" className="fill-[#2563EB] dark:fill-[#60A5FA]" />
    </svg>
  );
}
