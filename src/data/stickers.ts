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

export const DEFAULT_EMOJIS: readonly string[] = [
  '😀', '😄', '😁', '😂', '🤣', '😊', '😇', '🙂', '😉', '😌',
  '😍', '🥰', '😘', '😋', '😜', '🤪', '😎', '🤩', '🥳', '😏',
  '😒', '🙄', '😬', '😮', '😯', '😲', '😳', '🥺', '😢', '😭',
  '😤', '😡', '🤬', '🤯', '😱', '😰', '🤔', '🤭', '🤫', '😴',
  '🫠', '🫡', '💀', '👻', '🤡', '👋', '👌', '✌️', '🤞', '👍',
  '👎', '👏', '🙌', '🤝', '🙏', '💪', '❤️', '💔', '🔥', '✨',
];

export interface GifItem {
  id: string;
  src: string;
  labelId: string;
  labelEn: string;
  keywords: string;
}

const notoGif = (hex: string) => `https://fonts.gstatic.com/s/e/notoemoji/latest/${hex}/512.webp`;

export const GIFS: GifItem[] = [
  { id: 'gif_joy', src: notoGif('1f602'), labelId: 'Ngakak', labelEn: 'Laughing', keywords: 'ketawa ngakak laugh lol haha' },
  { id: 'gif_rofl', src: notoGif('1f923'), labelId: 'Ngakak Pol', labelEn: 'ROFL', keywords: 'ngakak guling rofl lol haha' },
  { id: 'gif_heart_eyes', src: notoGif('1f60d'), labelId: 'Suka Banget', labelEn: 'Heart Eyes', keywords: 'love suka cinta heart eyes' },
  { id: 'gif_hearts', src: notoGif('1f970'), labelId: 'Bucin', labelEn: 'Warm Love', keywords: 'sayang cinta love cute bucin' },
  { id: 'gif_sob', src: notoGif('1f62d'), labelId: 'Nangis', labelEn: 'Crying', keywords: 'nangis sedih cry sad sob' },
  { id: 'gif_scream', src: notoGif('1f631'), labelId: 'Kaget', labelEn: 'Shocked', keywords: 'kaget shock omg kaget banget' },
  { id: 'gif_mindblown', src: notoGif('1f92f'), labelId: 'Meledak', labelEn: 'Mind Blown', keywords: 'mind blown meledak kaget wow' },
  { id: 'gif_thinking', src: notoGif('1f914'), labelId: 'Mikir', labelEn: 'Thinking', keywords: 'mikir hmm thinking bingung' },
  { id: 'gif_cool', src: notoGif('1f60e'), labelId: 'Keren', labelEn: 'Cool', keywords: 'keren cool santai sunglasses' },
  { id: 'gif_party', src: notoGif('1f973'), labelId: 'Pesta', labelEn: 'Party', keywords: 'pesta party selamat congrats' },
  { id: 'gif_clap', src: notoGif('1f44f'), labelId: 'Tepuk Tangan', labelEn: 'Clapping', keywords: 'tepuk tangan clap bravo' },
  { id: 'gif_thumbsup', src: notoGif('1f44d'), labelId: 'Mantap', labelEn: 'Thumbs Up', keywords: 'mantap jempol ok sip good' },
  { id: 'gif_fire', src: notoGif('1f525'), labelId: 'Api Membara', labelEn: 'Fire', keywords: 'api fire keren panas lit' },
  { id: 'gif_heart', src: notoGif('2764_fe0f'), labelId: 'Hati', labelEn: 'Heart', keywords: 'hati love cinta heart' },
  { id: 'gif_broken', src: notoGif('1f494'), labelId: 'Patah Hati', labelEn: 'Heartbreak', keywords: 'patah hati sedih galau broken' },
  { id: 'gif_confetti', src: notoGif('1f389'), labelId: 'Selebrasi', labelEn: 'Celebrate', keywords: 'selamat pesta confetti hooray' },
  { id: 'gif_100', src: notoGif('1f4af'), labelId: 'Seratus', labelEn: '100%', keywords: '100 seratus setuju fakta real' },
  { id: 'gif_raise', src: notoGif('1f64c'), labelId: 'Hore', labelEn: 'Celebrate Hands', keywords: 'hore yeay hands yay' },
  { id: 'gif_skull', src: notoGif('1f480'), labelId: 'Meninggal', labelEn: 'Dead', keywords: 'tengkorak skull dead ngakak' },
  { id: 'gif_ghost', src: notoGif('1f47b'), labelId: 'Hantu', labelEn: 'Ghost', keywords: 'hantu ghost boo hilang' },
  { id: 'gif_sleep', src: notoGif('1f634'), labelId: 'Ngantuk', labelEn: 'Sleepy', keywords: 'tidur ngantuk sleep zzz' },
  { id: 'gif_rage', src: notoGif('1f621'), labelId: 'Marah', labelEn: 'Angry', keywords: 'marah kesal angry mad' },
  { id: 'gif_melt', src: notoGif('1fae0'), labelId: 'Meleleh', labelEn: 'Melting', keywords: 'meleleh mager melt malu' },
  { id: 'gif_salute', src: notoGif('1fae1'), labelId: 'Salut', labelEn: 'Salute', keywords: 'salut hormat siap salute respect' },
];

export const GIF_MAP: Record<string, GifItem> = Object.fromEntries(
  GIFS.map((g) => [g.id, g]),
);
