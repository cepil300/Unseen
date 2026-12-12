import type { ReactNode } from 'react';

const NAME_TO_ISO: Record<string, string> = {
  indonesia: 'ID',
  malaysia: 'MY',
  singapura: 'SG',
  singapore: 'SG',
  jepang: 'JP',
  japan: 'JP',
  'korea selatan': 'KR',
  'south korea': 'KR',
  'republic of korea': 'KR',
  australia: 'AU',
  'amerika serikat': 'US',
  'united states': 'US',
  'united states of america': 'US',
  usa: 'US',
  inggris: 'GB',
  'united kingdom': 'GB',
  'great britain': 'GB',
  uk: 'GB',
  belanda: 'NL',
  netherlands: 'NL',
  jerman: 'DE',
  germany: 'DE',
  perancis: 'FR',
  prancis: 'FR',
  france: 'FR',
  italia: 'IT',
  italy: 'IT',
  spanyol: 'ES',
  spain: 'ES',
  portugal: 'PT',
  swiss: 'CH',
  switzerland: 'CH',
  belgia: 'BE',
  belgium: 'BE',
  austria: 'AT',
  swedia: 'SE',
  sweden: 'SE',
  norwegia: 'NO',
  norway: 'NO',
  finlandia: 'FI',
  finland: 'FI',
  denmark: 'DK',
  polandia: 'PL',
  poland: 'PL',
  irlandia: 'IE',
  ireland: 'IE',
  ukraina: 'UA',
  ukraine: 'UA',
  rusia: 'RU',
  russia: 'RU',
  turki: 'TR',
  turkey: 'TR',
  turkiye: 'TR',
  kanada: 'CA',
  canada: 'CA',
  brasil: 'BR',
  brazil: 'BR',
  meksiko: 'MX',
  mexico: 'MX',
  argentina: 'AR',
  chili: 'CL',
  chile: 'CL',
  kolombia: 'CO',
  colombia: 'CO',
  india: 'IN',
  tiongkok: 'CN',
  china: 'CN',
  taiwan: 'TW',
  'hong kong': 'HK',
  thailand: 'TH',
  vietnam: 'VN',
  filipina: 'PH',
  philippines: 'PH',
  'selandia baru': 'NZ',
  'new zealand': 'NZ',
  'arab saudi': 'SA',
  'saudi arabia': 'SA',
  'uni emirat arab': 'AE',
  'united arab emirates': 'AE',
  uae: 'AE',
  mesir: 'EG',
  egypt: 'EG',
  'afrika selatan': 'ZA',
  'south africa': 'ZA',
  nigeria: 'NG',
  pakistan: 'PK',
  bangladesh: 'BD',
  yunani: 'GR',
  greece: 'GR',
  ceko: 'CZ',
  czechia: 'CZ',
  'czech republic': 'CZ',
  hungaria: 'HU',
  hungary: 'HU',
  rumania: 'RO',
  romania: 'RO',
  israel: 'IL',
  brunei: 'BN',
  kamboja: 'KH',
  cambodia: 'KH',
  laos: 'LA',
  myanmar: 'MM',
};

let intlReverseCache: Map<string, string> | null = null;

function getIntlReverseMap(): Map<string, string> {
  if (intlReverseCache) return intlReverseCache;
  const map = new Map<string, string>();
  try {
    const idNames = new Intl.DisplayNames(['id'], { type: 'region' });
    const enNames = new Intl.DisplayNames(['en'], { type: 'region' });
    for (let a = 65; a <= 90; a++) {
      for (let b = 65; b <= 90; b++) {
        const code = String.fromCharCode(a, b);
        const idVal = idNames.of(code);
        const enVal = enNames.of(code);
        if (idVal && idVal !== code) map.set(idVal.toLowerCase(), code);
        if (enVal && enVal !== code) map.set(enVal.toLowerCase(), code);
      }
    }
  } catch {
    // Ignore Intl errors
  }
  intlReverseCache = map;
  return map;
}

export function resolveCountryCode(country: string): string | null {
  const trimmed = country.trim();
  if (!trimmed) return null;
  if (/^[A-Za-z]{2}$/.test(trimmed)) return trimmed.toUpperCase();
  const lower = trimmed.toLowerCase();
  if (NAME_TO_ISO[lower]) return NAME_TO_ISO[lower];
  return getIntlReverseMap().get(lower) ?? null;
}

// Horizontal bands: [top, middle, bottom] (or 2-band [top, bottom])
const HORIZ_BANDS: Record<string, string[]> = {
  ID: ['#CE1126', '#FFFFFF'],
  PL: ['#FFFFFF', '#DC143C'],
  UA: ['#005BBB', '#FFD500'],
  DE: ['#111111', '#DD0000', '#FFCE00'],
  NL: ['#AE1C28', '#FFFFFF', '#21468B'],
  RU: ['#FFFFFF', '#0039A6', '#D52B1E'],
  AT: ['#ED2939', '#FFFFFF', '#ED2939'],
  HU: ['#CD2A3E', '#FFFFFF', '#436F4D'],
  BG: ['#FFFFFF', '#00966E', '#D62612'],
  EE: ['#0072CE', '#111111', '#FFFFFF'],
  LT: ['#FDB913', '#006A44', '#C1272D'],
  LV: ['#9E3039', '#FFFFFF', '#9E3039'],
  CO: ['#FCD116', '#FCD116', '#003893', '#CE1126'],
  TH: ['#A51931', '#F4F5F8', '#2D2A4A', '#2D2A4A', '#F4F5F8', '#A51931'],
  EG: ['#CE1126', '#FFFFFF', '#111111'],
};

// Vertical tricolors: [left, center, right]
const VERT_BANDS: Record<string, string[]> = {
  FR: ['#002395', '#FFFFFF', '#ED2939'],
  IT: ['#009246', '#FFFFFF', '#CE2B37'],
  BE: ['#111111', '#FDDA24', '#EF3340'],
  IE: ['#169B62', '#FFFFFF', '#FF883E'],
  RO: ['#002B7F', '#FCD116', '#CE1126'],
  NG: ['#008751', '#FFFFFF', '#008751'],
  PE: ['#D91023', '#FFFFFF', '#D91023'],
};

// Nordic crosses: [bg, cross, innerCross?]
const NORDIC_FLAGS: Record<string, [string, string, string?]> = {
  SE: ['#006AA7', '#FECC02'],
  NO: ['#BA0C2F', '#FFFFFF', '#00205B'],
  FI: ['#FFFFFF', '#003580'],
  DK: ['#C8102E', '#FFFFFF'],
  IS: ['#02529C', '#FFFFFF', '#DC1E35'],
};

function renderComplexFlag(code: string): ReactNode | null {
  switch (code) {
    case 'JP':
      return (
        <>
          <rect width="36" height="36" fill="#FFFFFF" />
          <circle cx="18" cy="18" r="7.5" fill="#BC002D" />
        </>
      );
    case 'KR':
      return (
        <>
          <rect width="36" height="36" fill="#FFFFFF" />
          <circle cx="18" cy="18" r="6.8" fill="#CD2E3A" />
          <path d="M 11.2 18 A 6.8 6.8 0 0 0 24.8 18 A 3.4 3.4 0 0 1 18 18 A 3.4 3.4 0 0 0 11.2 18 Z" fill="#0047A0" />
          <g stroke="#111111" strokeWidth="1.4" strokeLinecap="round">
            <line x1="7.5" y1="10.5" x2="10.5" y2="7.5" />
            <line x1="25.5" y1="7.5" x2="28.5" y2="10.5" />
            <line x1="7.5" y1="25.5" x2="10.5" y2="28.5" />
            <line x1="25.5" y1="28.5" x2="28.5" y2="25.5" />
          </g>
        </>
      );
    case 'SG':
      return (
        <>
          <rect width="36" height="18" fill="#EF3340" />
          <rect y="18" width="36" height="18" fill="#FFFFFF" />
          <circle cx="11.5" cy="9.5" r="4.6" fill="#FFFFFF" />
          <circle cx="13.2" cy="9.5" r="4.1" fill="#EF3340" />
          <circle cx="14.5" cy="7" r="0.9" fill="#FFFFFF" />
          <circle cx="16.5" cy="9" r="0.9" fill="#FFFFFF" />
          <circle cx="15.7" cy="11.5" r="0.9" fill="#FFFFFF" />
          <circle cx="13.1" cy="11.5" r="0.9" fill="#FFFFFF" />
          <circle cx="12.3" cy="9" r="0.9" fill="#FFFFFF" />
        </>
      );
    case 'MY':
      return (
        <>
          <rect width="36" height="36" fill="#FFFFFF" />
          {[0, 6, 12, 18, 24, 30].map((y) => (
            <rect key={y} y={y} width="36" height="3" fill="#CC0001" />
          ))}
          <rect width="18" height="18" fill="#010066" />
          <circle cx="8" cy="9" r="4.5" fill="#FFCC00" />
          <circle cx="9.6" cy="9" r="3.9" fill="#010066" />
          <circle cx="12.5" cy="9" r="2.1" fill="#FFCC00" />
        </>
      );
    case 'US':
      return (
        <>
          <rect width="36" height="36" fill="#FFFFFF" />
          {[0, 5.5, 11, 16.5, 22, 27.5, 33].map((y) => (
            <rect key={y} y={y} width="36" height="2.8" fill="#B22234" />
          ))}
          <rect width="17" height="19.3" fill="#3C3B6E" />
          {[4, 8.5, 13].map((x) =>
            [4.5, 9.5, 14.5].map((y) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="0.85" fill="#FFFFFF" />
            )),
          )}
        </>
      );
    case 'GB':
      return (
        <>
          <rect width="36" height="36" fill="#012169" />
          <path d="M0 0 L36 36 M36 0 L0 36" stroke="#FFFFFF" strokeWidth="6" />
          <path d="M0 0 L36 36 M36 0 L0 36" stroke="#C8102E" strokeWidth="2.8" />
          <path d="M18 0 V36 M0 18 H36" stroke="#FFFFFF" strokeWidth="8.5" />
          <path d="M18 0 V36 M0 18 H36" stroke="#C8102E" strokeWidth="5" />
        </>
      );
    case 'AU':
    case 'NZ':
      return (
        <>
          <rect width="36" height="36" fill="#00008B" />
          <rect width="18" height="18" fill="#012169" />
          <path d="M0 0 L18 18 M18 0 L0 18" stroke="#FFFFFF" strokeWidth="2.6" />
          <path d="M0 0 L18 18 M18 0 L0 18" stroke="#C8102E" strokeWidth="1.2" />
          <path d="M9 0 V18 M0 9 H18" stroke="#FFFFFF" strokeWidth="4" />
          <path d="M9 0 V18 M0 9 H18" stroke="#C8102E" strokeWidth="2.2" />
          <circle cx="9" cy="26" r="2.2" fill="#FFFFFF" />
          <circle cx="27" cy="11" r="1.4" fill={code === 'NZ' ? '#C8102E' : '#FFFFFF'} />
          <circle cx="23.5" cy="17" r="1.4" fill={code === 'NZ' ? '#C8102E' : '#FFFFFF'} />
          <circle cx="30.5" cy="17" r="1.4" fill={code === 'NZ' ? '#C8102E' : '#FFFFFF'} />
          <circle cx="27" cy="25" r="1.6" fill={code === 'NZ' ? '#C8102E' : '#FFFFFF'} />
        </>
      );
    case 'CA':
      return (
        <>
          <rect width="9" height="36" fill="#FF0000" />
          <rect x="9" width="18" height="36" fill="#FFFFFF" />
          <rect x="27" width="9" height="36" fill="#FF0000" />
          <path
            d="M18 10 L19.8 14 L23.5 13 L21.5 17 L24.5 18.5 L20.2 20.5 L20.8 23.5 L18.5 22 L18.5 26.5 H17.5 V22 L15.2 23.5 L15.8 20.5 L11.5 18.5 L14.5 17 L12.5 13 L16.2 14 Z"
            fill="#FF0000"
          />
        </>
      );
    case 'BR':
      return (
        <>
          <rect width="36" height="36" fill="#009739" />
          <polygon points="18,5 32,18 18,31 4,18" fill="#FEDD00" />
          <circle cx="18" cy="18" r="6" fill="#012169" />
          <path d="M12.5 16.8 Q18 19.5 23.5 17.5" stroke="#FFFFFF" strokeWidth="1.4" fill="none" />
        </>
      );
    case 'IN':
      return (
        <>
          <rect width="36" height="12" fill="#FF9933" />
          <rect y="12" width="36" height="12" fill="#FFFFFF" />
          <rect y="24" width="36" height="12" fill="#138808" />
          <circle cx="18" cy="18" r="4.2" stroke="#000080" strokeWidth="1.3" fill="none" />
          <circle cx="18" cy="18" r="1.2" fill="#000080" />
        </>
      );
    case 'CN':
      return (
        <>
          <rect width="36" height="36" fill="#DE2910" />
          <circle cx="10.5" cy="10.5" r="3.2" fill="#FFDE00" />
          <circle cx="16.5" cy="7.5" r="1" fill="#FFDE00" />
          <circle cx="18.5" cy="10" r="1" fill="#FFDE00" />
          <circle cx="18.2" cy="13" r="1" fill="#FFDE00" />
          <circle cx="15.8" cy="15.2" r="1" fill="#FFDE00" />
        </>
      );
    case 'TW':
      return (
        <>
          <rect width="36" height="36" fill="#FE0000" />
          <rect width="18" height="18" fill="#000095" />
          <circle cx="9" cy="9" r="4" fill="#FFFFFF" />
        </>
      );
    case 'HK':
      return (
        <>
          <rect width="36" height="36" fill="#DE2910" />
          <circle cx="18" cy="18" r="6" fill="#FFFFFF" />
          <circle cx="18" cy="18" r="2.2" fill="#DE2910" />
        </>
      );
    case 'VN':
      return (
        <>
          <rect width="36" height="36" fill="#DA251D" />
          <polygon
            points="18,9.5 20.4,16 27.2,16 21.8,20 23.8,26.5 18,22.5 12.2,26.5 14.2,20 8.8,16 15.6,16"
            fill="#FFFF00"
          />
        </>
      );
    case 'PH':
      return (
        <>
          <rect width="36" height="18" fill="#0038A8" />
          <rect y="18" width="36" height="18" fill="#CE1126" />
          <polygon points="0,0 18,18 0,36" fill="#FFFFFF" />
          <circle cx="6.5" cy="18" r="3.2" fill="#FCD116" />
        </>
      );
    case 'TR':
      return (
        <>
          <rect width="36" height="36" fill="#E30A17" />
          <circle cx="15" cy="18" r="6.5" fill="#FFFFFF" />
          <circle cx="17" cy="18" r="5.3" fill="#E30A17" />
          <circle cx="22.8" cy="18" r="2.3" fill="#FFFFFF" />
        </>
      );
    case 'CH':
      return (
        <>
          <rect width="36" height="36" fill="#D52B1E" />
          <rect x="14.5" y="7.5" width="7" height="21" fill="#FFFFFF" />
          <rect x="7.5" y="14.5" width="21" height="7" fill="#FFFFFF" />
        </>
      );
    case 'ES':
      return (
        <>
          <rect width="36" height="9" fill="#AA151B" />
          <rect y="9" width="36" height="18" fill="#F1BF00" />
          <rect y="27" width="36" height="9" fill="#AA151B" />
          <rect x="9" y="13" width="5" height="9" rx="2" fill="#AA151B" />
        </>
      );
    case 'PT':
      return (
        <>
          <rect width="14" height="36" fill="#006600" />
          <rect x="14" width="22" height="36" fill="#FF0000" />
          <circle cx="14" cy="18" r="4.8" fill="#FFFF00" />
          <rect x="12" y="15.5" width="4" height="5" rx="1.5" fill="#003399" />
        </>
      );
    case 'MX':
      return (
        <>
          <rect width="12" height="36" fill="#006847" />
          <rect x="12" width="12" height="36" fill="#FFFFFF" />
          <rect x="24" width="12" height="36" fill="#CE1126" />
          <circle cx="18" cy="18" r="3" fill="#7A5230" />
        </>
      );
    case 'AR':
      return (
        <>
          <rect width="36" height="12" fill="#74ACDF" />
          <rect y="12" width="36" height="12" fill="#FFFFFF" />
          <rect y="24" width="36" height="12" fill="#74ACDF" />
          <circle cx="18" cy="18" r="3.2" fill="#F6B40E" />
        </>
      );
    case 'CL':
      return (
        <>
          <rect width="36" height="18" fill="#FFFFFF" />
          <rect y="18" width="36" height="18" fill="#D52B1E" />
          <rect width="18" height="18" fill="#0039A6" />
          <circle cx="9" cy="9" r="3.2" fill="#FFFFFF" />
        </>
      );
    case 'SA':
      return (
        <>
          <rect width="36" height="36" fill="#006C35" />
          <line x1="9" y1="15" x2="27" y2="15" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="10" y1="22" x2="26" y2="22" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'AE':
      return (
        <>
          <rect x="10" width="26" height="12" fill="#00732F" />
          <rect x="10" y="12" width="26" height="12" fill="#FFFFFF" />
          <rect x="10" y="24" width="26" height="12" fill="#111111" />
          <rect width="10" height="36" fill="#FF0000" />
        </>
      );
    case 'ZA':
      return (
        <>
          <rect width="36" height="18" fill="#E03C31" />
          <rect y="18" width="36" height="18" fill="#001489" />
          <path d="M0 4 L14 18 L0 32" stroke="#FFFFFF" strokeWidth="7" fill="none" />
          <path d="M0 18 H36 M0 4 L14 18 L0 32" stroke="#007749" strokeWidth="4.5" fill="none" />
          <polygon points="0,7 10,18 0,29" fill="#111111" stroke="#FFB81C" strokeWidth="1.5" />
        </>
      );
    case 'PK':
      return (
        <>
          <rect width="10" height="36" fill="#FFFFFF" />
          <rect x="10" width="26" height="36" fill="#01411C" />
          <circle cx="22.5" cy="18" r="6" fill="#FFFFFF" />
          <circle cx="24.5" cy="16.5" r="5" fill="#01411C" />
          <circle cx="26.5" cy="15" r="1.8" fill="#FFFFFF" />
        </>
      );
    case 'BD':
      return (
        <>
          <rect width="36" height="36" fill="#006A4E" />
          <circle cx="16.5" cy="18" r="7.2" fill="#F42A41" />
        </>
      );
    case 'GR':
      return (
        <>
          <rect width="36" height="36" fill="#0D5EAF" />
          {[4, 12, 20, 28].map((y) => (
            <rect key={y} y={y} width="36" height="4" fill="#FFFFFF" />
          ))}
          <rect width="18" height="18" fill="#0D5EAF" />
          <rect x="7" width="4" height="18" fill="#FFFFFF" />
          <rect y="7" width="18" height="4" fill="#FFFFFF" />
        </>
      );
    case 'CZ':
      return (
        <>
          <rect width="36" height="18" fill="#FFFFFF" />
          <rect y="18" width="36" height="18" fill="#D7141A" />
          <polygon points="0,0 18,18 0,36" fill="#11457E" />
        </>
      );
    case 'IL':
      return (
        <>
          <rect width="36" height="36" fill="#FFFFFF" />
          <rect y="5" width="36" height="4.5" fill="#0038B8" />
          <rect y="26.5" width="36" height="4.5" fill="#0038B8" />
          <polygon points="18,11.5 23,20.5 13,20.5" fill="none" stroke="#0038B8" strokeWidth="1.6" />
          <polygon points="18,24.5 23,15.5 13,15.5" fill="none" stroke="#0038B8" strokeWidth="1.6" />
        </>
      );
    default:
      return null;
  }
}

interface CircularFlagProps {
  country: string;
  className?: string;
}

export function CircularFlag({ country, className = 'w-full h-full' }: CircularFlagProps) {
  const code = resolveCountryCode(country);

  let flagArtwork: ReactNode = null;
  if (code) {
    const horiz = HORIZ_BANDS[code];
    const vert = VERT_BANDS[code];
    const nordic = NORDIC_FLAGS[code];

    if (horiz) {
      const h = 36 / horiz.length;
      flagArtwork = horiz.map((color, idx) => (
        <rect key={`${code}-${idx}`} y={idx * h} width="36" height={h + 0.5} fill={color} />
      ));
    } else if (vert) {
      const w = 36 / vert.length;
      flagArtwork = vert.map((color, idx) => (
        <rect key={`${code}-${idx}`} x={idx * w} width={w + 0.5} height="36" fill={color} />
      ));
    } else if (nordic) {
      const [bg, cross, inner] = nordic;
      flagArtwork = (
        <>
          <rect width="36" height="36" fill={bg} />
          <rect x="11" width="6.5" height="36" fill={cross} />
          <rect y="14.75" width="36" height="6.5" fill={cross} />
          {inner && (
            <>
              <rect x="12.5" width="3.5" height="36" fill={inner} />
              <rect y="16.25" width="36" height="3.5" fill={inner} />
            </>
          )}
        </>
      );
    } else {
      flagArtwork = renderComplexFlag(code);
    }
  }

  return (
    <svg
      viewBox="0 0 36 36"
      aria-label={country || undefined}
      role="img"
      className={`block rounded-full select-none ${className}`}
    >
      {flagArtwork ?? (
        <>
          <rect width="36" height="36" fill="#182232" />
          <circle cx="18" cy="18" r="10.5" stroke="#38BDF8" strokeWidth="1.6" fill="none" />
          <ellipse cx="18" cy="18" rx="5.2" ry="10.5" stroke="#38BDF8" strokeWidth="1.3" fill="none" />
          <line x1="7.5" y1="18" x2="28.5" y2="18" stroke="#38BDF8" strokeWidth="1.3" />
        </>
      )}
    </svg>
  );
}
