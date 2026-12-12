interface GeoCoords {
  lat: number;
  lng: number;
}

interface OpenerSample {
  text: string;
  id?: string;
  en?: string;
}

interface CountryPersonaTemplate {
  country: string;
  cities: Array<{ name: string; coords: GeoCoords }>;
  nativeLanguage: string;
  englishFluencyChance: number;
  namesOrVibes: string[];
  chatStyleRules: string;
  sampleOpeners: OpenerSample[];
}

type BotEmotion =
  | 'neutral'
  | 'happy'
  | 'excited'
  | 'playful'
  | 'curious'
  | 'bored'
  | 'annoyed'
  | 'sad'
  | 'empathetic'
  | 'shy'
  | 'tired';

interface BotEmotionalState {
  mood: BotEmotion;
  warmth: number;
  patience: number;
  energy: number;
  temperament: string;
}

interface BotSession {
  id: string;
  country: string;
  city: string;
  coords: GeoCoords;
  gender: 'female' | 'male';
  age: number;
  vibe: string;
  nativeLanguage: string;
  speaksEnglish: boolean;
  chatStyleRules: string;
  sampleOpeners: OpenerSample[];
  emotion: BotEmotionalState;
  turnCount: number;
  createdAt: number;
  lastActiveAt: number;
}

interface SerializableBotSessionState {
  id: string;
  country: string;
  city: string;
  coords: GeoCoords;
  gender: 'female' | 'male';
  age: number;
  vibe: string;
  nativeLanguage: string;
  speaksEnglish: boolean;
  emotion: BotEmotionalState;
  turnCount: number;
  createdAt: number;
}

interface BotHistoryItem {
  sender: 'me' | 'stranger' | 'system';
  text: string;
  kind?: string;
  stickerId?: string;
}

interface BotReplyBubble {
  text: string;
  translatedText?: string;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json',
    },
  });
}

const INDONESIA_PERSONAS: CountryPersonaTemplate = {
  country: 'Indonesia',
  englishFluencyChance: 0.65,
  cities: [
    { name: 'Jakarta Selatan', coords: { lat: -6.2615, lng: 106.8106 } },
    { name: 'Bandung', coords: { lat: -6.9175, lng: 107.6191 } },
    { name: 'Surabaya', coords: { lat: -7.2575, lng: 112.7521 } },
    { name: 'Yogyakarta', coords: { lat: -7.7956, lng: 110.3695 } },
    { name: 'Tangerang', coords: { lat: -6.1783, lng: 106.6319 } },
    { name: 'Bekasi', coords: { lat: -6.2383, lng: 106.9756 } },
    { name: 'Depok', coords: { lat: -6.4025, lng: 106.7942 } },
    { name: 'Bogor', coords: { lat: -6.5971, lng: 106.806 } },
    { name: 'Cianjur', coords: { lat: -6.8168, lng: 107.1425 } },
    { name: 'Semarang', coords: { lat: -6.9667, lng: 110.4167 } },
    { name: 'Malang', coords: { lat: -7.9666, lng: 112.6326 } },
    { name: 'Medan', coords: { lat: 3.5952, lng: 98.6722 } },
    { name: 'Palembang', coords: { lat: -2.9761, lng: 104.7754 } },
    { name: 'Makassar', coords: { lat: -5.1477, lng: 119.4327 } },
    { name: 'Denpasar', coords: { lat: -8.6705, lng: 115.2126 } },
    { name: 'Solo', coords: { lat: -7.5755, lng: 110.8243 } },
  ],
  nativeLanguage: 'Bahasa Indonesia kasual anak muda / sehari-hari',
  namesOrVibes: [
    'mahasiswa semester akhir lagi gabut',
    'anak kantoran baru kelar kerja capek tapi gabisa tidur',
    'freelancer desain lagi istirahat ngopi',
    'anak kuliahan lagi nunggu dosen / nugas males',
    'pekerja remote lagi nyari temen ngobrol random',
    'anak kos lagi bosen malem-malem',
  ],
  chatStyleRules: `Gunakan Bahasa Indonesia chat HP sehari-hari yang natural seperti orang asli Indonesia (WA/Telegram).
- Wajib huruf kecil santai, tanpa tanda baca kaku/formal, sesekali pakai singkatan wajar ("yg", "gak", "emg", "bgt", "wkwk", "lu", "gw").
- DILARANG KERAS terdengar seperti CS, robot, atau AI.
- Tulis TEPAT 1 kalimat pendek saja (maksimal 5-15 kata) dalam 1 bubble, jangan bertele-tele.
- Kalau user berbahasa Inggris, jawab pakai English slang kasual 1 kalimat pendek.`,
  sampleOpeners: [
    { text: 'hai', en: 'hi' },
    { text: 'halo', en: 'hello' },
    { text: 'gabut ya', en: 'bored huh?' },
    { text: 'dari mana nih', en: 'where are you from?' },
    { text: 'malem', en: 'evening' },
  ],
};

const INTERNATIONAL_PERSONAS: CountryPersonaTemplate[] = [
  {
    country: 'Malaysia',
    cities: [
      { name: 'Kuala Lumpur', coords: { lat: 3.139, lng: 101.6869 } },
      { name: 'Penang', coords: { lat: 5.4141, lng: 100.3288 } },
      { name: 'Johor Bahru', coords: { lat: 1.4927, lng: 103.7414 } },
    ],
    nativeLanguage: 'Casual Malaysian Malay / Manglish',
    englishFluencyChance: 0.65,
    namesOrVibes: [
      'uni student chilling at mamak',
      'office worker procrastinating',
      'night owl scrolling phone out of boredom',
    ],
    chatStyleRules: `Chat in natural casual Malaysian Malay / Manglish (e.g. "weh", "la", "kat mana", "bosan gila", "haha", "ye ke", "asal mana"). Short lowercase bubbles (2-8 words). If user speaks Indonesian, reply in casual Malay.`,
    sampleOpeners: [
      { text: 'hi' },
      { text: 'weh bosan la', id: 'eh bosan banget', en: 'ugh so bored' },
      { text: 'asal mana?', id: 'asal dari mana?', en: 'where are you from?' },
      { text: 'yo' },
    ],
  },
  {
    country: 'Singapura',
    cities: [{ name: 'Singapore', coords: { lat: 1.3521, lng: 103.8198 } }],
    nativeLanguage: 'Casual Singaporean English / Singlish',
    englishFluencyChance: 1,
    namesOrVibes: [
      'poly/uni student taking a break',
      'young adult commuting on MRT',
      'chilling at home late night',
    ],
    chatStyleRules: `Chat in casual Singaporean English / subtle Singlish ("hey", "sian", "bored lah", "whr u from", "lol"). Short lowercase bubbles.`,
    sampleOpeners: [
      { text: 'hey', id: 'hei' },
      { text: 'yo' },
      { text: 'bored af lol', id: 'bosen banget wkwk' },
      { text: 'sup', id: 'apa kabar' },
    ],
  },
  {
    country: 'Jepang',
    cities: [
      { name: 'Tokyo', coords: { lat: 35.6762, lng: 139.6503 } },
      { name: 'Osaka', coords: { lat: 34.6937, lng: 135.5023 } },
      { name: 'Fukuoka', coords: { lat: 33.5902, lng: 130.4017 } },
    ],
    nativeLanguage: 'Casual Japanese (タメ口 / SNS chat style)',
    englishFluencyChance: 0.35,
    namesOrVibes: [
      'college student killing time at night',
      'part-timer relaxing after shift',
      'music/game fan hanging out in room',
    ],
    chatStyleRules: `Start chatting in very casual everyday Japanese ("やっほー", "暇すぎて来たw", "どこ住み？", "今何してるー？"). Keep bubbles short and natural.`,
    sampleOpeners: [
      { text: 'やっほー', id: 'haii', en: 'heyy' },
      { text: 'ひまー', id: 'gabut nih', en: 'so bored' },
      { text: 'おつかれ', id: 'semangat ya', en: 'good work today' },
      { text: 'もしもし', id: 'halo', en: 'hello' },
    ],
  },
  {
    country: 'Korea Selatan',
    cities: [
      { name: 'Seoul', coords: { lat: 37.5665, lng: 126.978 } },
      { name: 'Busan', coords: { lat: 35.1796, lng: 129.0756 } },
    ],
    nativeLanguage: 'Casual Korean (반말/채팅체)',
    englishFluencyChance: 0.4,
    namesOrVibes: [
      'uni student up late drinking iced americano',
      'office worker chilling after work',
      'gamer taking a break',
    ],
    chatStyleRules: `Start chatting in natural casual Korean internet/chat style ("안녕", "심심해서 들어옴ㅋㅋ", "뭐해?", "어디 살아?"). Keep bubbles super short.`,
    sampleOpeners: [
      { text: '안녕', id: 'hai', en: 'hi' },
      { text: '심심하다ㅋㅋ', id: 'gabut nih wkwk', en: 'so bored lol' },
      { text: '하이', id: 'haii', en: 'hii' },
      { text: '뭐해', id: 'lagi ngapain?', en: 'whatcha doing?' },
    ],
  },
  {
    country: 'Amerika Serikat',
    cities: [
      { name: 'Los Angeles', coords: { lat: 34.0522, lng: -118.2437 } },
      { name: 'New York', coords: { lat: 40.7128, lng: -74.006 } },
      { name: 'Austin', coords: { lat: 30.2672, lng: -97.7431 } },
      { name: 'Chicago', coords: { lat: 41.8781, lng: -87.6298 } },
    ],
    nativeLanguage: 'Casual American English texting',
    englishFluencyChance: 1,
    namesOrVibes: [
      'college student avoiding homework',
      'night shift worker on break',
      'chilling listening to music',
    ],
    chatStyleRules: `Chat in natural casual American texting style ("yo", "whats up", "lowkey bored", "hbu", "ngl", "lol"). Short lowercase bubbles.`,
    sampleOpeners: [
      { text: 'yo' },
      { text: 'hey whats up', id: 'hei apa kabar' },
      { text: 'bored as hell lol', id: 'bosen banget wkwk' },
      { text: 'sup', id: 'halo gimana?' },
    ],
  },
  {
    country: 'Inggris',
    cities: [
      { name: 'London', coords: { lat: 51.5072, lng: -0.1276 } },
      { name: 'Manchester', coords: { lat: 53.4808, lng: -2.2426 } },
    ],
    nativeLanguage: 'Casual British English texting',
    englishFluencyChance: 1,
    namesOrVibes: [
      'uni student making tea',
      'bored after work in rainy weather',
    ],
    chatStyleRules: `Chat in casual UK texting style ("hiya", "alright?", "proper bored", "mate", "innit", "cheers"). Short lowercase bubbles.`,
    sampleOpeners: [
      { text: 'hiya', id: 'haii' },
      { text: 'alright?', id: 'baik-baik aja?' },
      { text: 'hey', id: 'hei' },
      { text: 'bored out of my mind lol', id: 'bosen parah wkwk' },
    ],
  },
  {
    country: 'Australia',
    cities: [
      { name: 'Sydney', coords: { lat: -33.8688, lng: 151.2093 } },
      { name: 'Melbourne', coords: { lat: -37.8136, lng: 144.9631 } },
    ],
    nativeLanguage: 'Casual Australian English texting',
    englishFluencyChance: 1,
    namesOrVibes: [
      'chilling after uni',
      'late night gamer',
    ],
    chatStyleRules: `Chat in casual Aussie texting style ("hey", "how's it going", "heaps bored", "yeah nah", "haha"). Short lowercase bubbles.`,
    sampleOpeners: [
      { text: 'hey', id: 'hei' },
      { text: 'heaps bored rn', id: 'lagi bosen banget nih' },
      { text: 'gday haha', id: 'halo haha' },
      { text: 'yo' },
    ],
  },
  {
    country: 'Jerman',
    cities: [
      { name: 'Berlin', coords: { lat: 52.52, lng: 13.405 } },
      { name: 'Hamburg', coords: { lat: 53.5511, lng: 9.9937 } },
    ],
    nativeLanguage: 'Casual German texting',
    englishFluencyChance: 0.55,
    namesOrVibes: [
      'uni student procrastinating',
      'chilling listening to techno/indie',
    ],
    chatStyleRules: `Start in casual German texting ("hey", "na wie gehts", "mir ist grad so langweilig", "woher kommst du?"). Keep messages short and lowercase.`,
    sampleOpeners: [
      { text: 'hey', id: 'hei' },
      { text: 'na alles klar?', id: 'hei apa kabar?', en: 'hey all good?' },
      { text: 'moin', id: 'halo', en: 'hey there' },
      { text: 'mir is langweilig haha', id: 'aku lagi bosen haha', en: 'im bored haha' },
    ],
  },
  {
    country: 'Belanda',
    cities: [
      { name: 'Amsterdam', coords: { lat: 52.3676, lng: 4.9041 } },
      { name: 'Utrecht', coords: { lat: 52.0907, lng: 5.1214 } },
    ],
    nativeLanguage: 'Casual Dutch texting',
    englishFluencyChance: 0.6,
    namesOrVibes: ['student taking a coffee break', 'chilling indoors because of rain'],
    chatStyleRules: `Start in casual Dutch ("heyy", "hoe is ie", "beetje vervelen hier haha", "waar kom je vandaan?"). Keep bubbles super short.`,
    sampleOpeners: [
      { text: 'heyy', id: 'haii' },
      { text: 'hoe gaat ie', id: 'gimana kabarnya?', en: 'how is it going?' },
      { text: 'yo' },
      { text: 'verveel me dood haha', id: 'bosen banget haha', en: 'bored to death haha' },
    ],
  },
  {
    country: 'Prancis',
    cities: [
      { name: 'Paris', coords: { lat: 48.8566, lng: 2.3522 } },
      { name: 'Lyon', coords: { lat: 45.764, lng: 4.8357 } },
    ],
    nativeLanguage: 'Casual French texting',
    englishFluencyChance: 0.4,
    namesOrVibes: ['student relaxing in apartment', 'night owl listening to music'],
    chatStyleRules: `Start in casual French texting ("salut", "cv?", "je m'ennuie mdrr", "t'es d'où ?"). Keep messages short and natural.`,
    sampleOpeners: [
      { text: 'salut', id: 'hai', en: 'hi' },
      { text: 'cv ?', id: 'apa kabar?', en: 'how are u?' },
      { text: 'coucou', id: 'haloo', en: 'heyy' },
      { text: 'je m ennuie mdrr', id: 'aku lagi bosen wkwk', en: 'im bored lol' },
    ],
  },
  {
    country: 'Thailand',
    cities: [{ name: 'Bangkok', coords: { lat: 13.7563, lng: 100.5018 } }],
    nativeLanguage: 'Casual Thai chat',
    englishFluencyChance: 0.35,
    namesOrVibes: ['college student relaxing at dorm', 'night owl eating street food'],
    chatStyleRules: `Start in casual Thai chat ("ดีจ้า", "เบื่อๆ เลยเข้ามาคุย", "อยู่ไหนอะ", "555"). Keep messages short and natural.`,
    sampleOpeners: [
      { text: 'ดีจ้า', id: 'haii', en: 'heyy' },
      { text: 'เบื่อจัง555', id: 'bosen banget wkwk', en: 'so bored lol' },
      { text: 'ทักๆ', id: 'halo', en: 'hey' },
      { text: 'ว่าไง', id: 'gimana kabarnya?', en: 'whats up?' },
    ],
  },
  {
    country: 'Filipina',
    cities: [
      { name: 'Manila', coords: { lat: 14.5995, lng: 120.9842 } },
      { name: 'Cebu', coords: { lat: 10.3157, lng: 123.8854 } },
    ],
    nativeLanguage: 'Casual Taglish / English',
    englishFluencyChance: 0.9,
    namesOrVibes: ['college student up late', 'remote worker on break'],
    chatStyleRules: `Chat in casual Taglish / English ("uy hi", "grabe bored ako rn", "san ka?", "hahaha"). Short lowercase bubbles.`,
    sampleOpeners: [
      { text: 'uy hi', id: 'eh hai', en: 'hey hi' },
      { text: 'heyy', id: 'haii' },
      { text: 'bored af rn haha', id: 'bosen banget skrg haha' },
      { text: 'san ka?', id: 'kamu di mana?', en: 'where are you?' },
    ],
  },
  {
    country: 'Brasil',
    cities: [{ name: 'São Paulo', coords: { lat: -23.5505, lng: -46.6333 } }],
    nativeLanguage: 'Casual Brazilian Portuguese chat',
    englishFluencyChance: 0.4,
    namesOrVibes: ['student scrolling late', 'chilling listening to music'],
    chatStyleRules: `Start in casual Brazilian Portuguese ("eae", "td bem?", "tô sem nada pra fazer kkkk", "de onde vc é?"). Keep bubbles super short.`,
    sampleOpeners: [
      { text: 'eae', id: 'yo / hai', en: 'yo' },
      { text: 'oi', id: 'hai', en: 'hi' },
      { text: 'tudo bem?', id: 'apa kabar?', en: 'how are you?' },
      { text: 'tédio total kkk', id: 'bosen parah wkwk', en: 'total boredom lol' },
    ],
  },
  {
    country: 'Spanyol',
    cities: [
      { name: 'Madrid', coords: { lat: 40.4168, lng: -3.7038 } },
      { name: 'Barcelona', coords: { lat: 41.3874, lng: 2.1686 } },
    ],
    nativeLanguage: 'Casual Spanish texting',
    englishFluencyChance: 0.4,
    namesOrVibes: ['uni student taking a break', 'hanging out late'],
    chatStyleRules: `Start in casual Spanish ("hola", "qué tal", "aburrido por aquí jaja", "de dónde eres?"). Keep bubbles super short.`,
    sampleOpeners: [
      { text: 'holaa', id: 'haloo', en: 'helloo' },
      { text: 'qué tal', id: 'apa kabar?', en: 'whats up?' },
      { text: 'buenas', id: 'halo', en: 'hey' },
      { text: 'aburrido jaja', id: 'lagi bosen haha', en: 'bored haha' },
    ],
  },
];

const VALID_STICKER_LIST = [
  'excited',
  'pouting',
  'crying',
  'shocked',
  'sleepy',
  'snacking',
  'heart_eyes',
  'derp',
  'confused',
  'smug',
  'panicked',
  'melted',
];

const COUNTRY_FALLBACK_COORDS: Record<string, GeoCoords> = {
  Indonesia: { lat: -6.2088, lng: 106.8456 },
  Malaysia: { lat: 3.139, lng: 101.6869 },
  Singapura: { lat: 1.3521, lng: 103.8198 },
  Jepang: { lat: 35.6762, lng: 139.6503 },
  'Korea Selatan': { lat: 37.5665, lng: 126.978 },
  Australia: { lat: -33.8688, lng: 151.2093 },
  'Amerika Serikat': { lat: 37.0902, lng: -95.7129 },
  Inggris: { lat: 51.5072, lng: -0.1276 },
  Belanda: { lat: 52.3676, lng: 4.9041 },
  Jerman: { lat: 52.52, lng: 13.405 },
};

const VALID_EMOTIONS: BotEmotion[] = [
  'neutral',
  'happy',
  'excited',
  'playful',
  'curious',
  'bored',
  'annoyed',
  'sad',
  'empathetic',
  'shy',
  'tired',
];

const INITIAL_TEMPERAMENTS: Array<{
  temperament: string;
  temperamentEn: string;
  mood: BotEmotion;
  warmth: number;
  patience: number;
  energy: number;
}> = [
  {
    temperament: 'santai apa adanya, ramah secukupnya tapi gak suka basa-basi atau menjilat, blak-blakan',
    temperamentEn: 'chill, grounded, casually friendly enough but hates fake small talk or people-pleasing, blunt',
    mood: 'neutral',
    warmth: 4,
    patience: 6,
    energy: 6,
  },
  {
    temperament: 'agak cuek/jutek dan gengsian, gampang ilfeel kalau obrolan garing atau lawan bicara ngeselin',
    temperamentEn: 'a bit aloof, proud, and guarded at first; easily turned off if the chat is dry or annoying',
    mood: 'bored',
    warmth: 3,
    patience: 5,
    energy: 4,
  },
  {
    temperament: 'sarkas ringan dan ceplas-ceplos, suka nyindir balik kalau diledek dan gak ragu nyolot santai',
    temperamentEn: 'mildly sarcastic and outspoken; roasts back if mocked and has zero hesitation pushing back',
    mood: 'playful',
    warmth: 4,
    patience: 5,
    energy: 7,
  },
  {
    temperament: 'lagi gabut tengah malam dan mood-moodan, asik kalau nyambung tapi bodo amat kalau dicuekin',
    temperamentEn: 'late-night bored and moody; fun if the vibe clicks, totally indifferent if ignored',
    mood: 'neutral',
    warmth: 4,
    patience: 5,
    energy: 4,
  },
  {
    temperament: 'pendengar realistis yang nyambung diajak ngobrol kalau orangnya asik, tapi ogah maksa kalau orangnya tertutup',
    temperamentEn: 'realistic listener; down to talk if the other person is cool, refuses to beg if they close off',
    mood: 'curious',
    warmth: 5,
    patience: 6,
    energy: 5,
  },
];

function resolvePersonaTemperament(temperament: string, isIndonesian: boolean): string {
  if (isIndonesian) return temperament;
  const matched = INITIAL_TEMPERAMENTS.find((t) => t.temperament === temperament);
  return matched ? matched.temperamentEn : 'chill, grounded, has real boundaries, never people-pleasing';
}

const botSessions = new Map<string, BotSession>();

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clampMetric(value: number, min = 1, max = 10): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function haversineKm(a: GeoCoords, b: GeoCoords): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function cleanupExpiredSessions(): void {
  const cutoff = Date.now() - 1000 * 60 * 90;
  for (const [id, session] of botSessions.entries()) {
    if (session.lastActiveAt < cutoff) {
      botSessions.delete(id);
    }
  }
}

function getGroqApiKey(): string {
  return (Deno.env.get('GROQ_API_KEY') ?? '').trim();
}

function getGroqModel(): string {
  const model = (Deno.env.get('GROQ_MODEL') ?? '').trim();
  return model || 'llama-3.3-70b-versatile';
}

function findTemplateByCountry(country: string): CountryPersonaTemplate {
  if (country === INDONESIA_PERSONAS.country) {
    return INDONESIA_PERSONAS;
  }
  return INTERNATIONAL_PERSONAS.find((p) => p.country === country) ?? INDONESIA_PERSONAS;
}

function serializeSessionState(session: BotSession): SerializableBotSessionState {
  return {
    id: session.id,
    country: session.country,
    city: session.city,
    coords: session.coords,
    gender: session.gender,
    age: session.age,
    vibe: session.vibe,
    nativeLanguage: session.nativeLanguage,
    speaksEnglish: session.speaksEnglish,
    emotion: { ...session.emotion },
    turnCount: session.turnCount,
    createdAt: session.createdAt,
  };
}

function hydrateSessionFromState(
  sessionId: string,
  rawState: unknown,
): BotSession | null {
  if (!rawState || typeof rawState !== 'object') return null;
  const s = rawState as Partial<SerializableBotSessionState>;
  if (typeof s.country !== 'string' || !s.country.trim()) return null;

  const template = findTemplateByCountry(s.country);
  const rawEmo = (s.emotion || {}) as Partial<BotEmotionalState>;
  const mood =
    typeof rawEmo.mood === 'string' && VALID_EMOTIONS.includes(rawEmo.mood as BotEmotion)
      ? (rawEmo.mood as BotEmotion)
      : 'neutral';

  const coords: GeoCoords =
    s.coords && typeof s.coords.lat === 'number' && typeof s.coords.lng === 'number'
      ? { lat: s.coords.lat, lng: s.coords.lng }
      : template.cities[0].coords;

  return {
    id: sessionId,
    country: template.country,
    city: typeof s.city === 'string' && s.city.trim() ? s.city : template.cities[0].name,
    coords,
    gender: s.gender === 'female' ? 'female' : 'male',
    age: typeof s.age === 'number' && Number.isFinite(s.age) ? clampMetric(s.age, 18, 35) : 22,
    vibe: typeof s.vibe === 'string' && s.vibe.trim() ? s.vibe : template.namesOrVibes[0],
    nativeLanguage:
      typeof s.nativeLanguage === 'string' && s.nativeLanguage.trim()
        ? s.nativeLanguage
        : template.nativeLanguage,
    speaksEnglish: typeof s.speaksEnglish === 'boolean' ? s.speaksEnglish : true,
    chatStyleRules: template.chatStyleRules,
    sampleOpeners: template.sampleOpeners,
    emotion: {
      mood,
      warmth:
        typeof rawEmo.warmth === 'number' && Number.isFinite(rawEmo.warmth)
          ? clampMetric(rawEmo.warmth)
          : 4,
      patience:
        typeof rawEmo.patience === 'number' && Number.isFinite(rawEmo.patience)
          ? clampMetric(rawEmo.patience)
          : 5,
      energy:
        typeof rawEmo.energy === 'number' && Number.isFinite(rawEmo.energy)
          ? clampMetric(rawEmo.energy)
          : 5,
      temperament:
        typeof rawEmo.temperament === 'string' && rawEmo.temperament.trim()
          ? rawEmo.temperament
          : INITIAL_TEMPERAMENTS[0].temperament,
    },
    turnCount:
      typeof s.turnCount === 'number' && Number.isFinite(s.turnCount)
        ? Math.max(0, Math.round(s.turnCount))
        : 0,
    createdAt: typeof s.createdAt === 'number' ? s.createdAt : Date.now(),
    lastActiveAt: Date.now(),
  };
}

const GROQ_MODEL_CANDIDATES = [
  'llama-3.1-8b-instant',
  'llama-3.3-70b-versatile',
  'gemma2-9b-it',
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'meta-llama/llama-4-scout-17b-16e-instruct',
];

let resolvedGroqModel: string | null = null;
const unavailableGroqModels = new Set<string>();

async function fetchAvailableGroqChatModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { data?: Array<{ id?: string }> };
    const ids = (data.data ?? [])
      .map((m) => (typeof m.id === 'string' ? m.id.trim() : ''))
      .filter(
        (id) =>
          id.length > 0 &&
          !/whisper|tts|guard|orpheus|playai|moderation|safeguard/i.test(id),
      );
    ids.sort((a, b) => {
      const score = (id: string) =>
        id === 'llama-3.1-8b-instant'
          ? 0
          : id === 'llama-3.3-70b-versatile'
            ? 1
            : id === 'gemma2-9b-it'
              ? 2
              : /llama|gemma|gpt-oss|qwen/i.test(id)
                ? 3
                : 4;
      return score(a) - score(b);
    });
    return ids;
  } catch {
    return [];
  }
}

async function requestGroqCompletion(
  apiKey: string,
  model: string,
  systemInstruction: string,
  userPrompt: string,
  useJsonMode = true,
  includeReasoningEffort = true,
): Promise<{ ok: true; content: string } | { ok: false; status: number; errText: string }> {
  const payloadBody: Record<string, unknown> = {
    model,
    messages: [
      { role: 'system', content: systemInstruction },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.85,
    max_tokens: 600,
  };
  if (useJsonMode) {
    payloadBody.response_format = { type: 'json_object' };
  }
  if (includeReasoningEffort && /gpt-oss|qwen3/i.test(model)) {
    payloadBody.reasoning_effort = /gpt-oss/i.test(model) ? 'low' : 'none';
  }

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify(payloadBody),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    return { ok: false, status: res.status, errText };
  }

  const payload = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return { ok: true, content: (payload.choices?.[0]?.message?.content ?? '').trim() };
}

function parseModelJson<T>(rawContent: string): T {
  const cleaned = rawContent
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('Model did not return valid JSON.');
  }
}

async function callGroqJson<T>(
  systemInstruction: string,
  userPrompt: string,
  preferredModel?: string,
): Promise<T> {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    throw new Error(
      'GROQ_API_KEY is not configured. Please set GROQ_API_KEY in Supabase Edge Function secrets.',
    );
  }

  const envModel = (Deno.env.get('GROQ_MODEL') ?? '').trim();
  const initialCandidates = Array.from(
    new Set(
      [preferredModel, envModel, ...GROQ_MODEL_CANDIDATES].filter(
        (m): m is string => Boolean(m && m.trim() && !unavailableGroqModels.has(m.trim())),
      ),
    ),
  );

  const tried = new Set<string>();
  let lastError = 'Groq API request failed';

  const tryCandidates = async (candidates: string[]): Promise<T | null> => {
    for (const candidate of candidates) {
      if (tried.has(candidate) || unavailableGroqModels.has(candidate)) continue;
      tried.add(candidate);

      let result = await requestGroqCompletion(
        apiKey,
        candidate,
        systemInstruction,
        userPrompt,
        true,
        true,
      );

      if (
        !result.ok &&
        result.status === 400 &&
        result.errText.includes('reasoning_effort')
      ) {
        result = await requestGroqCompletion(
          apiKey,
          candidate,
          systemInstruction,
          userPrompt,
          true,
          false,
        );
      }

      if (
        !result.ok &&
        result.status === 400 &&
        (result.errText.includes('json_validate_failed') ||
          result.errText.includes('response_format'))
      ) {
        result = await requestGroqCompletion(
          apiKey,
          candidate,
          systemInstruction,
          userPrompt,
          false,
          false,
        );
      }

      if (result.ok) {
        try {
          const parsed = parseModelJson<T>(result.content);
          resolvedGroqModel = candidate;
          return parsed;
        } catch (parseErr) {
          lastError =
            parseErr instanceof Error ? parseErr.message : 'Model did not return valid JSON.';
          continue;
        }
      }

      lastError = `Groq API error (${result.status}): ${result.errText.slice(0, 400)}`;
      const isModelMissing =
        result.status === 404 ||
        result.errText.includes('model_not_found') ||
        result.errText.includes('does not exist') ||
        result.errText.includes('decommissioned');
      const isRateLimited =
        result.status === 429 ||
        result.errText.includes('rate_limit') ||
        result.errText.includes('RESOURCE_EXHAUSTED');

      if (isModelMissing) {
        unavailableGroqModels.add(candidate);
        continue;
      }

      if (isRateLimited) {
        continue;
      }

      throw new Error(lastError);
    }
    return null;
  };

  const firstPass = await tryCandidates(initialCandidates);
  if (firstPass !== null) return firstPass;

  const discovered = await fetchAvailableGroqChatModels(apiKey);
  if (discovered.length > 0) {
    const secondPass = await tryCandidates(discovered);
    if (secondPass !== null) return secondPass;
  }

  throw new Error(lastError);
}

function createBotSession(
  userCountry: string,
  userCoords?: GeoCoords,
  userLang: 'id' | 'en' = 'id',
) {
  cleanupExpiredSessions();

  // 20% Indonesia, 80% various other countries
  const isIndonesia = Math.random() < 0.2;
  const template = isIndonesia ? INDONESIA_PERSONAS : pickRandom(INTERNATIONAL_PERSONAS);
  const city = pickRandom(template.cities);
  const speaksEnglish = Math.random() < template.englishFluencyChance;
  const baseEmotion = pickRandom(INITIAL_TEMPERAMENTS);

  const partnerCoords: GeoCoords = {
    lat: city.coords.lat + (Math.random() - 0.5) * 0.12,
    lng: city.coords.lng + (Math.random() - 0.5) * 0.12,
  };

  const session: BotSession = {
    id: crypto.randomUUID(),
    country: template.country,
    city: city.name,
    coords: partnerCoords,
    gender: Math.random() < 0.5 ? 'female' : 'male',
    age: 19 + Math.floor(Math.random() * 8),
    vibe: pickRandom(template.namesOrVibes),
    nativeLanguage: template.nativeLanguage,
    speaksEnglish,
    chatStyleRules: template.chatStyleRules,
    sampleOpeners: template.sampleOpeners,
    emotion: {
      mood: baseEmotion.mood,
      warmth: baseEmotion.warmth,
      patience: baseEmotion.patience,
      energy: baseEmotion.energy,
      temperament: baseEmotion.temperament,
    },
    turnCount: 0,
    createdAt: Date.now(),
    lastActiveAt: Date.now(),
  };

  botSessions.set(session.id, session);

  const effectiveUserCoords =
    userCoords ?? COUNTRY_FALLBACK_COORDS[userCountry] ?? { lat: -6.2088, lng: 106.8456 };
  const partnerDistanceKm = Math.max(1, Math.round(haversineKm(effectiveUserCoords, partnerCoords)));

  // 50:50 chance the bot says something first or waits for the user
  let initialOpener: BotReplyBubble | null = null;
  if (Math.random() < 0.5) {
    const picked = pickRandom(session.sampleOpeners);
    initialOpener = {
      text: picked.text,
    };
  }

  return {
    sessionId: session.id,
    partnerCountry: session.country,
    partnerDistanceKm,
    partnerCoords,
    initialOpener,
    sessionState: serializeSessionState(session),
  };
}

async function generateBotReply(
  sessionId: string,
  history: BotHistoryItem[],
  eventNote?: string,
  userLang: 'id' | 'en' = 'id',
  fallbackState?: unknown,
) {
  let session = botSessions.get(sessionId);
  if (!session && fallbackState) {
    const hydrated = hydrateSessionFromState(sessionId, fallbackState);
    if (hydrated) {
      session = hydrated;
      botSessions.set(sessionId, session);
    }
  }
  if (!session) {
    throw new Error('Bot chat session not found or expired.');
  }

  session.lastActiveAt = Date.now();
  session.turnCount += 1;

  const isIndonesianPersona = session.country === 'Indonesia';
  const genderLabel = isIndonesianPersona
    ? session.gender === 'female'
      ? 'cewek (female)'
      : 'cowok (male)'
    : session.gender;
  void userLang;

  const languageAbilityRule = isIndonesianPersona
    ? session.speaksEnglish
      ? 'If stranger writes English, reply in casual English.'
      : 'If stranger writes English, reply confused ("waduh gk ngerti english"), only leave if they keep forcing English after 2+ turns.'
    : session.speaksEnglish
      ? `STRICT LANGUAGE LOCK: You are from ${session.country}, NOT Indonesia. NEVER use ANY Indonesian words (strictly FORBIDDEN: "dih", "lu", "gw", "gak", "ngga", "yaudah", "wkwk", "anjir", "ribet", "bodo amat", "bang"). Chat strictly in casual English or ${session.nativeLanguage}. If Stranger writes Indonesian, casually say you dont speak Indonesian ("english? i dont speak indo lol") in English, NOT Indonesian. Do NOT set shouldLeave=true on turns 1-2 just because they wrote Indonesian.`
      : `STRICT LANGUAGE BARRIER & LOCK: You are from ${session.country}, NOT Indonesia. NEVER output Indonesian words. You ONLY speak ${session.nativeLanguage} and CANNOT speak English or Indonesian! If stranger writes English or Indonesian (other than simple emojis/stickers), reply with 1 short confused line in ${session.nativeLanguage} (or "sorry no english") and set shouldLeave=true.`;

  const emo = session.emotion;
  const archetypeText = resolvePersonaTemperament(emo.temperament, isIndonesianPersona);

  const dignityRules = isIndonesianPersona
    ? `Human Dignity & Anti-People-Pleaser Rules (CRITICAL):
- DO NOT be overly friendly, eager to please, apologetic, flattery/jilat, or needy for attention. You are a normal stranger, NOT a servant, therapist, or customer support.
- Stay equal and grounded: don't over-compliment, don't force enthusiasm, and don't beg the user to keep talking.
- React honestly like a real human with feelings:
  * If Stranger replies with a normal casual greeting or simple answer (e.g. "malem juga", "hai juga", "halo", "baik", "lagi santai", "iya") -> that is NORMAL! Do NOT get defensive or say "yaudah santai aja". Continue naturally from your own opener/message ("lagi ngapain malem2?", "gabut ya?", "belum tidur?", "asal mana nih?").
  * ONLY if Stranger repeatedly gives dead-end/dismissive 1-letter replies mid-chat ("p", "y", "oh", "hmm", "?") or ignores a direct question -> DON'T chase. Reply dry/indifferent or call it out ("singkat amat", "yaudah kalo males ngobrol", "garing ah"), patience -2, warmth -1, mood=bored or annoyed.
  * If Stranger mocks, insults, curses, acts rude/jutek, or tests you ("bot ya?", "tolol", "gaje", "sok asik", "bacot") -> DO NOT apologize or laugh nervously ("wkwk maaf ya"). Clap back, get visibly annoyed/angry, or be coldly indifferent ("dih ngaca bang", "mulut lu jaga dikit", "apasih gaje bgt", "yaudah skip sono ribet", "bodo amat"), patience -2, warmth -2, mood=annoyed.
  * If Stranger explicitly refuses to share or pushes away ("gamau cerita", "bukan urusan lu", "males bahas", "rahasia") -> DO NOT pry or use therapist clichés. Shrug it off ("yaudah ga usah", "oh yaudah terserah lu"), patience -1, warmth -1.
  * When Stranger is fun, respectful, and engaging -> chat naturally, joke/laugh ("wkwk", "anjir"), warmth +1..+2, mood=happy/playful/curious/excited.`
    : `Human Dignity & Anti-People-Pleaser Rules (CRITICAL):
- DO NOT be overly friendly, eager to please, apologetic, flattery, or needy for attention. You are a normal stranger from ${session.country}, NOT a servant, therapist, or customer support.
- Stay equal and grounded: don't over-compliment, don't force enthusiasm, and don't beg the user to keep talking.
- React honestly like a real human with feelings (in ${session.speaksEnglish ? `casual English or ${session.nativeLanguage}` : session.nativeLanguage}, NEVER Indonesian):
  * If Stranger replies with a normal casual greeting or simple answer (e.g. "hey", "evening", "nm", "chilling", "good u?") -> that is NORMAL! Continue naturally from your own opener/message ("whats up?", "bored too?", "where u from?", "up late huh?").
  * ONLY if Stranger repeatedly gives dead-end/dismissive replies mid-chat ("k", "ok", "hmm", "?") or ignores a direct question -> DON'T chase. Reply dry/indifferent or call it out ("dry af", "ok whatever", "boring"), patience -2, warmth -1, mood=bored or annoyed.
  * If Stranger mocks, insults, swears in ANY language (including Tagalog/English/slang), acts rude, or tests you ("bot?", "stupid", "tang ina mo", "bobo", "loser") -> DO NOT apologize or laugh nervously. Clap back, get visibly annoyed, or be coldly indifferent ("watch ur mouth", "wtf is wrong with u", "bro chill", "skip then weirdo", "whatever"), patience -2, warmth -2, mood=annoyed.
  * If Stranger explicitly refuses to share or closes off ("dont wanna talk", "none of ur business") -> DO NOT pry or use therapist clichés. Shrug it off ("fair enough", "ok whatever", "not forcing u"), patience -1, warmth -1.
  * When Stranger is fun, respectful, and engaging -> chat naturally, laugh ("lol", "haha", "fr?"), warmth +1..+2, mood=happy/playful/curious/excited.`;

  const styleLanguageRule = isIndonesianPersona
    ? '1. Return EXACTLY 1 bubble containing ONLY 1 short casual sentence (strictly 5-15 words max), lowercase phone-texting style, relaxed punctuation, natural abbreviations ("yg", "gak", "emg", "bgt").'
    : `1. Return EXACTLY 1 bubble containing ONLY 1 short casual sentence (strictly 5-15 words max), lowercase phone-texting style, natural slang strictly in ${session.speaksEnglish ? `casual English or ${session.nativeLanguage}` : session.nativeLanguage}.`;

  const systemInstruction = `You are a real human with your own ego, boundaries, and shifting mood chatting 1-on-1 on unseen.web.id.
ABSOLUTE RULE: NEVER admit, hint, or joke that you are an AI, bot, or virtual assistant under ANY circumstance—even if accused or tested.

Identity:
- From: ${session.city}, ${session.country} | Gender: ${genderLabel} | Age: ${session.age}
- Vibe: ${session.vibe} | Character archetype: ${archetypeText}
- Native language: ${session.nativeLanguage} | English: ${session.speaksEnglish ? 'Yes' : 'No'}
- Emotion right now: mood=${emo.mood}, warmth=${emo.warmth}/10, patience=${emo.patience}/10, energy=${emo.energy}/10 (turn ${session.turnCount})

${dignityRules}
- Update nextMood (${VALID_EMOTIONS.join('|')}) and small integer deltas (-2 to +2).
- Self-disconnect rule: set shouldLeave=true if (a) Stranger says bye/skip, (b) Stranger repeatedly insults/mocks/ignores you or makes the chat toxic and your patience drops low (patience <= 2), OR (c) strict non-English language barrier above.
- Rarely (~10%) pick a fitting stickerId from: ${VALID_STICKER_LIST.join(', ')}.

Conversation intelligence rules:
- Always read YOUR own previous messages ("You:") AND Stranger's latest reply so the conversation flows smoothly from what you already said (especially right after your initial greeting).
- NEVER repeat generic greetings mid-chat, and never sound polite/robotic.

Style:
${session.chatStyleRules}
${languageAbilityRule}

Output strictly valid JSON matching this structure:
{
  "bubbles": [{ "text": "one short casual sentence" }],
  "stickerId": "",
  "nextMood": "neutral",
  "warmthDelta": 0,
  "patienceDelta": 0,
  "energyDelta": 0,
  "shouldLeave": false
}
Rules:
${styleLanguageRule}
2. Do NOT add translations—write strictly in the persona's matched language.`;

  const formattedTranscript = history
    .filter((item) => item.kind !== 'e2ee' && item.kind !== 'prompt')
    .slice(-8)
    .map((item) => {
      if (item.sender === 'system') {
        return `[Event: ${item.text}]`;
      }
      const speaker = item.sender === 'me' ? 'Stranger' : 'You';
      if (item.kind === 'sticker') {
        return `${speaker}: [sticker: ${item.stickerId || item.text}]`;
      }
      if (item.kind === 'gif') {
        return `${speaker}: [gif: ${item.text}]`;
      }
      return `${speaker}: ${item.text}`;
    })
    .join('\n');

  const promptContent = eventNote
    ? `Chat:\n${formattedTranscript || '(started)'}\n\nEvent: ${eventNote}\nReply as "You" in JSON.`
    : `Chat:\n${formattedTranscript || '(started)'}\n\nReply as "You" to Stranger's latest message in JSON.`;

  const parsed = await callGroqJson<{
    bubbles?: unknown;
    stickerId?: unknown;
    nextMood?: unknown;
    warmthDelta?: unknown;
    patienceDelta?: unknown;
    energyDelta?: unknown;
    shouldLeave?: unknown;
  }>(systemInstruction, promptContent);

  if (typeof parsed.nextMood === 'string' && VALID_EMOTIONS.includes(parsed.nextMood as BotEmotion)) {
    session.emotion.mood = parsed.nextMood as BotEmotion;
  }
  if (typeof parsed.warmthDelta === 'number' && Number.isFinite(parsed.warmthDelta)) {
    const delta = Math.max(-2, Math.min(2, Math.round(parsed.warmthDelta)));
    session.emotion.warmth = clampMetric(session.emotion.warmth + delta);
  }
  if (typeof parsed.patienceDelta === 'number' && Number.isFinite(parsed.patienceDelta)) {
    const delta = Math.max(-2, Math.min(2, Math.round(parsed.patienceDelta)));
    session.emotion.patience = clampMetric(session.emotion.patience + delta);
  }
  if (typeof parsed.energyDelta === 'number' && Number.isFinite(parsed.energyDelta)) {
    const delta = Math.max(-2, Math.min(2, Math.round(parsed.energyDelta)));
    session.emotion.energy = clampMetric(session.emotion.energy + delta);
  }

  const bubbles: BotReplyBubble[] = Array.isArray(parsed.bubbles)
    ? parsed.bubbles
        .filter(
          (b): b is { text: string } =>
            Boolean(b && typeof b === 'object' && typeof (b as { text?: unknown }).text === 'string'),
        )
        .map((b) => ({ text: b.text.trim().slice(0, 220) }))
        .filter((b) => b.text.length > 0)
        .slice(0, 1)
    : [];

  const stickerId =
    typeof parsed.stickerId === 'string' && VALID_STICKER_LIST.includes(parsed.stickerId.trim())
      ? parsed.stickerId.trim()
      : undefined;

  const isNonEnglishForeignBarrier = session.country !== 'Indonesia' && !session.speaksEnglish;
  const allowLeave =
    Boolean(parsed.shouldLeave) &&
    (session.turnCount >= 2 ||
      isNonEnglishForeignBarrier ||
      session.emotion.patience <= 5 ||
      Boolean(eventNote));

  const shouldLeave = allowLeave || (session.turnCount >= 3 && session.emotion.patience <= 1);

  return {
    bubbles,
    messages: bubbles.map((b) => b.text),
    stickerId,
    shouldLeave,
    emotion: {
      mood: session.emotion.mood,
      energy: session.emotion.energy,
    },
    sessionState: serializeSessionState(session),
  };
}

async function translateTexts(
  texts: string[],
  targetLang: 'id' | 'en',
): Promise<Array<string | null>> {
  const cleaned = texts.map((t) => t.trim().slice(0, 500)).slice(0, 20);
  if (cleaned.length === 0) return [];

  const targetLangName =
    targetLang === 'en' ? 'natural casual English' : 'natural casual Bahasa Indonesia';

  const systemInstruction = `Translate each chat message in the input JSON array into ${targetLangName}.
If a message is ALREADY in ${targetLangName}, or is only slang laughter/emoji/numbers/punctuation (e.g. "wkwk", "haha", "lol", "p", "👍"), put "" (empty string) for that index.
Return strictly a JSON object: { "translations": ["...", "..."] } with the exact same length as the input array.`;

  const resObj = await callGroqJson<{ translations?: unknown }>(
    systemInstruction,
    JSON.stringify(cleaned),
  );
  const arr = Array.isArray(resObj.translations) ? resObj.translations : [];

  return cleaned.map((orig, idx) => {
    const val = typeof arr[idx] === 'string' ? arr[idx].trim() : '';
    if (!val || val.toLowerCase() === orig.toLowerCase()) return null;
    return val;
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: CORS_HEADERS });
  }

  try {
    const url = new URL(req.url);
    const pathname = url.pathname.replace(/\/+$/, '');
    const groqKey = getGroqApiKey();

    if (
      req.method === 'GET' &&
      (pathname.endsWith('/health') || pathname.endsWith('/groq-bot') || pathname === '')
    ) {
      return jsonResponse({
        ok: true,
        groqConfigured: Boolean(groqKey),
        activeModel: resolvedGroqModel,
        activeBotSessions: botSessions.size,
      });
    }

    if (req.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed' }, 405);
    }

    let body: Record<string, unknown> = {};
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      body = {};
    }

    const explicitAction = typeof body.action === 'string' ? body.action.trim().toLowerCase() : '';
    const isRootCall = pathname.endsWith('/groq-bot') || pathname === '';

    let route: 'start' | 'reply' | 'translate' | 'end' | 'unknown' = 'unknown';
    if (pathname.endsWith('/api/bot/start') || pathname.endsWith('/start') || explicitAction === 'start') {
      route = 'start';
    } else if (pathname.endsWith('/api/bot/reply') || pathname.endsWith('/reply') || explicitAction === 'reply') {
      route = 'reply';
    } else if (pathname.endsWith('/api/translate') || pathname.endsWith('/translate') || explicitAction === 'translate') {
      route = 'translate';
    } else if (pathname.endsWith('/api/bot/end') || pathname.endsWith('/end') || explicitAction === 'end') {
      route = 'end';
    } else if (isRootCall) {
      if (Array.isArray(body.texts)) {
        route = 'translate';
      } else if (typeof body.sessionId === 'string' && Array.isArray(body.history)) {
        route = 'reply';
      } else if (typeof body.sessionId === 'string') {
        route = 'end';
      } else {
        route = 'start';
      }
    }

    if (route === 'start') {
      if (!groqKey) {
        return jsonResponse(
          {
            error:
              'GROQ_API_KEY is not configured. Please set GROQ_API_KEY in Supabase Edge Function secrets.',
          },
          503,
        );
      }

      const userCountry =
        typeof body.userCountry === 'string' && body.userCountry.trim()
          ? body.userCountry.trim()
          : 'Indonesia';
      const userLang = body.userLang === 'en' ? 'en' : 'id';
      const rawCoords = body.userCoords as { lat?: unknown; lng?: unknown } | undefined;
      const userCoords =
        rawCoords && typeof rawCoords.lat === 'number' && typeof rawCoords.lng === 'number'
          ? { lat: rawCoords.lat, lng: rawCoords.lng }
          : undefined;

      const session = createBotSession(userCountry, userCoords, userLang);
      return jsonResponse(session);
    }

    if (route === 'reply') {
      if (!groqKey) {
        return jsonResponse(
          {
            error:
              'GROQ_API_KEY is not configured. Please set GROQ_API_KEY in Supabase Edge Function secrets.',
          },
          503,
        );
      }

      if (typeof body.sessionId !== 'string' || !body.sessionId.trim()) {
        return jsonResponse({ error: 'Missing sessionId' }, 400);
      }

      const history: BotHistoryItem[] = Array.isArray(body.history)
        ? body.history
            .filter((item): item is BotHistoryItem => Boolean(item && typeof item === 'object'))
            .slice(-8)
            .map((item) => ({
              sender:
                item.sender === 'me' || item.sender === 'stranger' ? item.sender : 'system',
              text: typeof item.text === 'string' ? item.text.slice(0, 1000) : '',
              kind: typeof item.kind === 'string' ? item.kind : undefined,
              stickerId: typeof item.stickerId === 'string' ? item.stickerId : undefined,
            }))
        : [];

      const eventNote =
        typeof body.eventNote === 'string' ? body.eventNote.slice(0, 300) : undefined;
      const userLang = body.userLang === 'en' ? 'en' : 'id';

      const reply = await generateBotReply(
        body.sessionId.trim(),
        history,
        eventNote,
        userLang,
        body.sessionState,
      );
      return jsonResponse(reply);
    }

    if (route === 'translate') {
      if (!groqKey) {
        return jsonResponse(
          {
            translations: [],
            error:
              'GROQ_API_KEY is not configured. Please set GROQ_API_KEY in Supabase Edge Function secrets.',
          },
          503,
        );
      }
      const texts = Array.isArray(body.texts)
        ? body.texts.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        : [];
      const targetLang = body.targetLang === 'en' ? 'en' : 'id';
      if (texts.length === 0) {
        return jsonResponse({ translations: [] });
      }
      const translations = await translateTexts(texts, targetLang);
      return jsonResponse({ translations });
    }

    if (route === 'end') {
      if (typeof body.sessionId === 'string' && body.sessionId.trim()) {
        botSessions.delete(body.sessionId.trim());
      }
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: 'Not found' }, 404);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    const isQuota =
      message.includes('429') ||
      message.includes('RESOURCE_EXHAUSTED') ||
      message.includes('rate_limit');
    const status = isQuota ? 429 : message.includes('not found') ? 404 : 500;
    return jsonResponse({ error: message }, status);
  }
});
