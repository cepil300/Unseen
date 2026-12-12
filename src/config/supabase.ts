import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://ngnwneaxymxyrtiftyjk.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_LMp9-dZqt_y7vtqS8ZyirA_gfLMXSY_';

function normalizeSupabaseUrl(value?: string): string {
  const cleaned = (value || '').trim().replace(/^['"]|['"]$/g, '').replace(/\/+$/, '');
  if (!cleaned) return '';
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  return `https://${cleaned}`;
}

function normalizeKey(value?: string): string {
  return (value || '').trim().replace(/^['"]|['"]$/g, '');
}

const rawUrl =
  normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
  DEFAULT_SUPABASE_URL;

const rawAnonKey =
  normalizeKey(import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  DEFAULT_SUPABASE_PUBLISHABLE_KEY;

export const SUPABASE_ANON_KEY = rawAnonKey;

let clientInstance: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(rawUrl && rawAnonKey && /^https?:\/\//i.test(rawUrl));
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!clientInstance) {
    clientInstance = createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 20,
        },
      },
    });
  }
  return clientInstance;
}
