import type { MoodPreference } from '../../shared/types.ts';

export const COUNTRIES: string[] = [
  'Indonesia',
  'Malaysia',
  'Singapura',
  'Jepang',
  'Korea Selatan',
  'Australia',
  'Amerika Serikat',
  'Inggris',
  'Belanda',
  'Jerman',
  'Global / Lainnya',
];

export const MOOD_OPTIONS: Array<{
  id: MoodPreference;
  label: string;
  description: string;
}> = [
  { id: 'any', label: 'Acak Bebas', description: 'Cocokkan dengan siapa saja yang siap mengobrol' },
  { id: 'casual', label: 'Santai', description: 'Obrolan ringan, humor, dan cerita sehari-hari' },
  { id: 'deep', label: 'Deep Talk', description: 'Diskusi bermakna, pikiran, dan sudut pandang' },
  { id: 'games', label: 'Main Game', description: 'Fokus main mini-game sambil ngobrol seru' },
];
