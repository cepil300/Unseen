export interface StickerItem {
  id: string;
  src: string;
  labelId: string;
  labelEn: string;
}

const rawBase = import.meta.env.BASE_URL || '/';
const BASE_URL = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

export const STICKERS: StickerItem[] = [
  { id: 'excited', src: `${BASE_URL}assets/stickers/excited.png`, labelId: 'Semangat', labelEn: 'Super Excited' },
  { id: 'pouting', src: `${BASE_URL}assets/stickers/pouting.png`, labelId: 'Ngambek', labelEn: 'Pouting' },
  { id: 'crying', src: `${BASE_URL}assets/stickers/crying.png`, labelId: 'Nangis', labelEn: 'Dramatic Crying' },
  { id: 'shocked', src: `${BASE_URL}assets/stickers/shocked.png`, labelId: 'Kaget', labelEn: 'Shocked' },
  { id: 'sleepy', src: `${BASE_URL}assets/stickers/sleepy.png`, labelId: 'Ngantuk', labelEn: 'Sleepy' },
  { id: 'snacking', src: `${BASE_URL}assets/stickers/snacking.png`, labelId: 'Ngemil', labelEn: 'Snacking' },
  { id: 'heart_eyes', src: `${BASE_URL}assets/stickers/heart_eyes.png`, labelId: 'Jatuh Cinta', labelEn: 'Heart Eyes' },
  { id: 'derp', src: `${BASE_URL}assets/stickers/derp.png`, labelId: 'Kocak', labelEn: 'Silly Derp' },
  { id: 'confused', src: `${BASE_URL}assets/stickers/confused.png`, labelId: 'Bingung', labelEn: 'Confused' },
  { id: 'smug', src: `${BASE_URL}assets/stickers/smug.png`, labelId: 'Iseng', labelEn: 'Sneaky Smug' },
  { id: 'panicked', src: `${BASE_URL}assets/stickers/panicked.png`, labelId: 'Panik', labelEn: 'Panicked' },
  { id: 'melted', src: `${BASE_URL}assets/stickers/melted.png`, labelId: 'Mager', labelEn: 'Melted / Lazy' },
];

export const STICKER_MAP: Record<string, StickerItem> = Object.fromEntries(
  STICKERS.map((s) => [s.id, s]),
);
