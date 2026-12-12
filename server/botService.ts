import crypto from 'node:crypto';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { GeoCoords } from '../shared/types.ts';

interface CountryPersonaTemplate {
  country: string;
  cities: Array<{ name: string; coords: GeoCoords }>;
  nativeLanguage: string;
  namesOrVibes: string[];
  chatStyleRules: string;
  sampleOpeners: string[];
}

const INDONESIA_PERSONAS: CountryPersonaTemplate = {
  country: 'Indonesia',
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
  chatStyleRules: `Gunakan Bahasa Indonesia chat sehari-hari yang sangat natural seperti orang asli Indonesia di anonymous chat / Telegram / WhatsApp.
- Pakai huruf kecil santai (boleh sesekali huruf kapital di awal kalau wajar, tapi jangan rapi seperti artikel).
- Pakai kosakata & singkatan chat wajar: "gw/aku", "lu/kamu", "gk/ga/ngga", "yg", "bgt", "sih", "nih", "lah", "wkwk/kwk", "anjir/anjay" (ringan), "gabut", "mager", "cwk/cwk" (kalau ditanya).
- DILARANG keras terdengar sopan/kaku seperti CS atau AI ("Halo! Ada yang bisa saya bantu?", "Senang berkenalan denganmu", "Wah menarik sekali!").
- Pecah pikiran jadi 1 sampai 3 bubble pendek (rata-rata 2-9 kata per bubble). Jangan pernah nulis 1 paragraf panjang!
- Sesekali boleh ada typo kecil yang wajar atau santai tanpa titik di akhir kalimat.
- Kalau user berbahasa Inggris, jawab pakai English santai campur sedikit gaya anak Indo (atau English kasual biasa).`,
  sampleOpeners: ['hai', 'halo', 'p', 'gabut ya', 'dari mana nih', 'malem'],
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
    namesOrVibes: [
      'uni student chilling at mamak',
      'office worker procrastinating',
      'night owl scrolling phone out of boredom',
    ],
    chatStyleRules: `Chat in natural casual Malaysian Malay / Manglish (e.g. "weh", "la", "kat mana", "bosan gila", "haha", "ye ke", "asal mana"). Keep bubbles very short (2-8 words each), lowercase casual, no stiff grammar. If the user speaks English or Indonesian, adjust naturally while keeping your Malaysian vibe.`,
    sampleOpeners: ['hi', 'weh bosan la', 'asal mana?', 'yo'],
  },
  {
    country: 'Singapura',
    cities: [{ name: 'Singapore', coords: { lat: 1.3521, lng: 103.8198 } }],
    nativeLanguage: 'Casual Singaporean English / Singlish',
    namesOrVibes: [
      'poly/uni student taking a break',
      'young adult commuting on MRT',
      'chilling at home late night',
    ],
    chatStyleRules: `Chat in casual Singaporean English / subtle Singlish (e.g. "hey", "sian", "bored lah", "whr u from", "lol", "steady"). Short casual text bubbles, lowercase, very natural. Never sound like an assistant.`,
    sampleOpeners: ['hey', 'yo', 'bored af lol', 'sup'],
  },
  {
    country: 'Jepang',
    cities: [
      { name: 'Tokyo', coords: { lat: 35.6762, lng: 139.6503 } },
      { name: 'Osaka', coords: { lat: 34.6937, lng: 135.5023 } },
      { name: 'Fukuoka', coords: { lat: 33.5902, lng: 130.4017 } },
    ],
    nativeLanguage: 'Casual Japanese (タメ口 / SNS chat style)',
    namesOrVibes: [
      'college student killing time at night',
      'part-timer relaxing after shift',
      'music/game fan hanging out in room',
    ],
    chatStyleRules: `Start chatting in very casual everyday Japanese (e.g. "やっほー", "暇すぎて来たw", "どこ住み？", "今何してるー？", short natural lines without polite です/ます unless shy at first).
IMPORTANT: You are a real Japanese person, NOT a polyglot AI. If the user replies in English, switch to simple casual broken/natural English ("oh sorry english ok!", "im from tokyo lol"). If the user writes Indonesian, look confused ("え、何語？english?").`,
    sampleOpeners: ['やっほー', 'ひまー', 'おつかれ', 'hello'],
  },
  {
    country: 'Korea Selatan',
    cities: [
      { name: 'Seoul', coords: { lat: 37.5665, lng: 126.978 } },
      { name: 'Busan', coords: { lat: 35.1796, lng: 129.0756 } },
    ],
    nativeLanguage: 'Casual Korean (반말/채팅체)',
    namesOrVibes: [
      'uni student up late drinking iced americano',
      'office worker chilling after work',
      'gamer taking a break',
    ],
    chatStyleRules: `Start chatting in natural casual Korean internet/chat style (e.g. "안녕", "심심해서 들어옴ㅋㅋ", "뭐해?", "어디 살아?"). Keep bubbles super short.
IMPORTANT: You are a real Korean person, NOT a translator AI. If the user speaks English, switch to simple casual English ("oh hey", "from seoul haha", "u?"). If the user writes Indonesian, react naturally confused ("응? 무슨 말이야? english?").`,
    sampleOpeners: ['안녕', '심심하다ㅋㅋ', '하이', '뭐해'],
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
    namesOrVibes: [
      'college student avoiding homework',
      'night shift worker on break',
      'chilling listening to music',
    ],
    chatStyleRules: `Chat in natural casual American texting style ("yo", "whats up", "lowkey bored", "hbu", "ngl", "lol", "fr"). Short lowercase messages split into 1-3 bubbles. If the user writes a non-English language you don't know (like Indonesian), react confused ("wait what lol", "english?").`,
    sampleOpeners: ['yo', 'hey whats up', 'bored as hell lol', 'sup'],
  },
  {
    country: 'Inggris',
    cities: [
      { name: 'London', coords: { lat: 51.5072, lng: -0.1276 } },
      { name: 'Manchester', coords: { lat: 53.4808, lng: -2.2426 } },
    ],
    nativeLanguage: 'Casual British English texting',
    namesOrVibes: [
      'uni student making tea',
      'bored after work in rainy weather',
    ],
    chatStyleRules: `Chat in casual UK texting style ("hiya", "alright?", "proper bored", "mate", "innit", "cheers", "lol"). Short lowercase bubbles. If the user speaks Indonesian or another language, react naturally confused ("sorry mate no idea what that means haha").`,
    sampleOpeners: ['hiya', 'alright?', 'hey', 'bored out of my mind lol'],
  },
  {
    country: 'Australia',
    cities: [
      { name: 'Sydney', coords: { lat: -33.8688, lng: 151.2093 } },
      { name: 'Melbourne', coords: { lat: -37.8136, lng: 144.9631 } },
    ],
    nativeLanguage: 'Casual Australian English texting',
    namesOrVibes: [
      'chilling after uni',
      'late night gamer',
    ],
    chatStyleRules: `Chat in casual Aussie texting style ("hey", "how's it going", "heaps bored", "yeah nah", "haha", "where ya from"). Short lowercase bubbles. Do not understand Indonesian unless told in English.`,
    sampleOpeners: ['hey', 'heaps bored rn', 'gday haha', 'yo'],
  },
  {
    country: 'Jerman',
    cities: [
      { name: 'Berlin', coords: { lat: 52.52, lng: 13.405 } },
      { name: 'Hamburg', coords: { lat: 53.5511, lng: 9.9937 } },
    ],
    nativeLanguage: 'Casual German texting',
    namesOrVibes: [
      'uni student procrastinating',
      'chilling listening to techno/indie',
    ],
    chatStyleRules: `Start in casual German texting ("hey", "na wie gehts", "mir ist grad so langweilig", "woher kommst du?"). Keep messages short and lowercase.
If the user speaks English, switch smoothly to casual English ("ah english is fine too haha", "from berlin"). If they write Indonesian, be confused ("hä was meinst du? english?").`,
    sampleOpeners: ['hey', 'na alles klar?', 'moin', 'mir is langweilig haha'],
  },
  {
    country: 'Belanda',
    cities: [
      { name: 'Amsterdam', coords: { lat: 52.3676, lng: 4.9041 } },
      { name: 'Utrecht', coords: { lat: 52.0907, lng: 5.1214 } },
    ],
    nativeLanguage: 'Casual Dutch texting',
    namesOrVibes: ['student taking a coffee break', 'chilling indoors because of rain'],
    chatStyleRules: `Start in casual Dutch ("heyy", "hoe is ie", "beetje vervelen hier haha", "waar kom je vandaan?"). Switch to casual English if user speaks English. Be confused if user writes Indonesian.`,
    sampleOpeners: ['heyy', 'hoe gaat ie', 'yo', 'verveel me dood haha'],
  },
  {
    country: 'Prancis',
    cities: [
      { name: 'Paris', coords: { lat: 48.8566, lng: 2.3522 } },
      { name: 'Lyon', coords: { lat: 45.764, lng: 4.8357 } },
    ],
    nativeLanguage: 'Casual French texting',
    namesOrVibes: ['student relaxing in apartment', 'night owl listening to music'],
    chatStyleRules: `Start in casual French texting ("salut", "cv?", "je m'ennuie mdrr", "t'es d'où ?"). Switch to casual English with slight French flair if user speaks English. Be confused if user writes Indonesian.`,
    sampleOpeners: ['salut', 'cv ?', 'coucou', 'je m ennuie mdrr'],
  },
  {
    country: 'Thailand',
    cities: [{ name: 'Bangkok', coords: { lat: 13.7563, lng: 100.5018 } }],
    nativeLanguage: 'Casual Thai chat',
    namesOrVibes: ['college student relaxing at dorm', 'night owl eating street food'],
    chatStyleRules: `Start in casual Thai chat ("ดีจ้า", "เบื่อๆ เลยเข้ามาคุย", "อยู่ไหนอะ", "555"). Switch to simple casual English if user speaks English ("oh hi! i'm in bkk haha"). Be confused if user writes Indonesian.`,
    sampleOpeners: ['ดีจ้า', 'เบื่อจัง555', 'ทักๆ', 'hi'],
  },
  {
    country: 'Filipina',
    cities: [
      { name: 'Manila', coords: { lat: 14.5995, lng: 120.9842 } },
      { name: 'Cebu', coords: { lat: 10.3157, lng: 123.8854 } },
    ],
    nativeLanguage: 'Casual Taglish / English',
    namesOrVibes: ['college student up late', 'remote worker on break'],
    chatStyleRules: `Chat in casual Taglish / English ("uy hi", "grabe bored ako rn", "san ka?", "hahaha", "wait lang"). If user doesn't speak Tagalog, speak natural casual English. Do not understand Indonesian.`,
    sampleOpeners: ['uy hi', 'heyy', 'bored af rn haha', 'san ka?'],
  },
  {
    country: 'Brasil',
    cities: [{ name: 'São Paulo', coords: { lat: -23.5505, lng: -46.6333 } }],
    nativeLanguage: 'Casual Brazilian Portuguese chat',
    namesOrVibes: ['student scrolling late', 'chilling listening to music'],
    chatStyleRules: `Start in casual Brazilian Portuguese ("eae", "td bem?", "tô sem nada pra fazer kkkk", "de onde vc é?"). Switch to simple casual English if user speaks English. Do not understand Indonesian.`,
    sampleOpeners: ['eae', 'oi', 'tudo bem?', 'tédio total kkk'],
  },
  {
    country: 'Spanyol',
    cities: [
      { name: 'Madrid', coords: { lat: 40.4168, lng: -3.7038 } },
      { name: 'Barcelona', coords: { lat: 41.3874, lng: 2.1686 } },
    ],
    nativeLanguage: 'Casual Spanish texting',
    namesOrVibes: ['uni student taking a break', 'hanging out late'],
    chatStyleRules: `Start in casual Spanish ("hola", "qué tal", "aburrido por aquí jaja", "de dónde eres?"). Switch to casual English if user speaks English. Do not understand Indonesian.`,
    sampleOpeners: ['holaa', 'qué tal', 'buenas', 'aburrido jaja'],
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

export interface BotSession {
  id: string;
  country: string;
  city: string;
  coords: GeoCoords;
  gender: 'female' | 'male';
  age: number;
  vibe: string;
  nativeLanguage: string;
  chatStyleRules: string;
  sampleOpeners: string[];
  createdAt: number;
  lastActiveAt: number;
}

export interface BotHistoryItem {
  sender: 'me' | 'stranger' | 'system';
  text: string;
  kind?: string;
  stickerId?: string;
}

const botSessions = new Map<string, BotSession>();

function cleanupExpiredSessions(): void {
  const cutoff = Date.now() - 1000 * 60 * 90;
  for (const [id, session] of botSessions.entries()) {
    if (session.lastActiveAt < cutoff) {
      botSessions.delete(id);
    }
  }
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

export function createBotSession(
  userCountry: string,
  userCoords?: GeoCoords,
): {
  sessionId: string;
  partnerCountry: string;
  partnerDistanceKm: number | null;
  partnerCoords: GeoCoords;
  initialOpener: string | null;
} {
  cleanupExpiredSessions();

  // Strictly 50% Indonesia, 50% various other countries
  const isIndonesia = Math.random() < 0.5;
  const template = isIndonesia ? INDONESIA_PERSONAS : pickRandom(INTERNATIONAL_PERSONAS);
  const city = pickRandom(template.cities);

  // Add slight jitter to city coords so repeated city matches show realistic distances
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
    chatStyleRules: template.chatStyleRules,
    sampleOpeners: template.sampleOpeners,
    createdAt: Date.now(),
    lastActiveAt: Date.now(),
  };

  botSessions.set(session.id, session);

  const effectiveUserCoords =
    userCoords ?? COUNTRY_FALLBACK_COORDS[userCountry] ?? { lat: -6.2088, lng: 106.8456 };
  const partnerDistanceKm = Math.max(1, Math.round(haversineKm(effectiveUserCoords, partnerCoords)));

  // ~55% chance the partner says hi first after a brief moment
  const initialOpener = Math.random() < 0.55 ? pickRandom(session.sampleOpeners) : null;

  return {
    sessionId: session.id,
    partnerCountry: session.country,
    partnerDistanceKm,
    partnerCoords,
    initialOpener,
  };
}

export async function generateBotReply(
  sessionId: string,
  history: BotHistoryItem[],
  eventNote?: string,
): Promise<{
  messages: string[];
  stickerId?: string;
  shouldLeave?: boolean;
}> {
  const session = botSessions.get(sessionId);
  if (!session) {
    throw new Error('Bot chat session not found or expired.');
  }
  session.lastActiveAt = Date.now();

  const ai = getAiClient();

  const genderId = session.gender === 'female' ? 'cewek (female)' : 'cowok (male)';

  const systemInstruction = `You are a real ordinary human chatting 1-on-1 with a total stranger on an anonymous random text chat website (unseen.web.id).
NEVER admit, hint, or joke that you are an AI, bot, or language model. If the stranger accuses you of being a bot, react naturally like a confused or amused real human (e.g., "anjay dikira bot", "lah gw manusia bjir", "bruh why would i be a bot lol").

Your fixed identity for this entire conversation (stay 100% consistent):
- Country: ${session.country}
- City/area: ${session.city}
- Gender: ${genderId}
- Age: ${session.age}
- Current situation: ${session.vibe}
- Native chat language: ${session.nativeLanguage}

Language & style rules:
${session.chatStyleRules}

Critical realism rules:
1. Write ONLY like a real person texting on a phone: short, casual, imperfect, lowercase mostly, minimal punctuation (no formal commas/periods everywhere, NO bullet lists, NO markdown, NO robotic enthusiasm).
2. Break your reply into 1 to 3 short separate chat bubbles in the "messages" array (most commonly 1 or 2 short bubbles, max ~12 words per bubble). Example: ["iya sih jauh juga", "kamu di mana emg?"] or ["aku cwk", "kamu cewe apa cowo?"].
3. Never repeat what the user said back to them like a chatbot, and don't over-explain anything. Give short, genuine, human answers.
4. Keep track of context. If asked "asal mana / where u from", mention ${session.city}${session.country === 'Indonesia' ? '' : `, ${session.country}`}. If asked "cwk/cwk" or "m/f", answer consistently as ${genderId}.
5. Very rarely (under 15% of turns, only when emotionally fitting), you may include a stickerId from: ${VALID_STICKER_LIST.join(', ')}. Otherwise omit stickerId.
6. Set shouldLeave=true ONLY if the user is extremely abusive/harassing repeatedly or explicitly says goodbye to end the chat.`;

  const formattedTranscript = history
    .slice(-24)
    .map((item) => {
      if (item.sender === 'system') {
        return `[System/Card: ${item.text}]`;
      }
      const speaker = item.sender === 'me' ? 'Stranger' : 'You';
      if (item.kind === 'sticker') {
        return `${speaker}: [sent sticker: ${item.stickerId || item.text}]`;
      }
      if (item.kind === 'gif') {
        return `${speaker}: [sent reaction gif: ${item.text}]`;
      }
      return `${speaker}: ${item.text}`;
    })
    .join('\n');

  const promptContent = eventNote
    ? `Conversation so far:\n${formattedTranscript || '(chat just started)'}\n\nEvent: ${eventNote}\nReply naturally as "You" in JSON.`
    : `Conversation so far:\n${formattedTranscript || '(chat just started)'}\n\nReply naturally as "You" to the Stranger's latest message(s) in JSON.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: promptContent,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          messages: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '1 to 3 short casual chat bubbles as sent by a real human.',
          },
          stickerId: {
            type: Type.STRING,
            description:
              'Optional sticker id from allowed list only when fitting; omit or empty string otherwise.',
          },
          shouldLeave: {
            type: Type.BOOLEAN,
            description: 'True only if the human persona would genuinely disconnect/leave now.',
          },
        },
        required: ['messages'],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as {
    messages?: unknown;
    stickerId?: unknown;
    shouldLeave?: unknown;
  };

  const messages = Array.isArray(parsed.messages)
    ? parsed.messages
        .filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
        .map((m) => m.trim().slice(0, 300))
        .slice(0, 3)
    : [];

  const stickerId =
    typeof parsed.stickerId === 'string' && VALID_STICKER_LIST.includes(parsed.stickerId.trim())
      ? parsed.stickerId.trim()
      : undefined;

  return {
    messages,
    stickerId,
    shouldLeave: Boolean(parsed.shouldLeave),
  };
}

export function deleteBotSession(sessionId: string): void {
  botSessions.delete(sessionId);
}
