// src/services/supabaseClient.js
// CEREVYON TECHNOLOGIES - Supabase Client
// FILE 13 - Connection ONLY. No queries here - see resultsService.js (File 14)
// Database: Supabase ONLY - no MongoDB

import { createClient } from '@supabase/supabase-js';
import { authStorage } from './authStorage.js';
export { setRememberSession, clearRememberSession } from './authStorage.js';

// --- CONFIG ---
// Set these in your .env file (Vite):
// VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
// VITE_SUPABASE_ANON_KEY=YOUR-ANON-PUBLIC-KEY
//
// DO NOT put the service_role key in frontend code.
// Frontend uses anon key + Row Level Security (RLS) in Supabase.

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.warn(
    '[CEREVYON] Missing Supabase env vars. ' +
    'Create .env with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. ' +
    'Authentication and Supabase-backed features will be unavailable until configured.'
  );
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      storage: authStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      experimental: { passkey: true },
    },
  }
);

// --- HELPERS ---

/**
 * Current logged-in user (teacher / admin) or null.
 * Use this to restrict: teachers only enter results for authorized classes.
 */
export const getCurrentUser = async () => {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return data?.user || null;
};


export default supabase;