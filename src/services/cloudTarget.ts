import { browserSupabase } from './supabaseAuth'

// Use one target for the sign-in screen, session lookup and pilot UI.
export const cloudTarget = import.meta.env.VITE_SUPABASE_SYNC_ENABLED === 'true'
  ? browserSupabase(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      globalThis.location?.origin)
  : undefined
