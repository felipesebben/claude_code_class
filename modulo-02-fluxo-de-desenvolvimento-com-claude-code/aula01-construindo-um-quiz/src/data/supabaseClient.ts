import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Browser client with the public (anon/publishable) key only. supabase-js keeps the
 * anonymous session in localStorage and refreshes its token (PRD 11.6).
 */
export function createSupabaseClient(url: string, publicKey: string): SupabaseClient {
  return createClient(url, publicKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  })
}
