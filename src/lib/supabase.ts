import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase credentials in .env")
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: typeof window !== "undefined" ? window.localStorage : undefined,
  },
})

/**
 * Asserts that an active, valid authenticated Supabase session exists.
 * Throws an error if called anonymously to prevent unauthenticated direct DB operations.
 */
export async function assertAuthenticatedSession(): Promise<string> {
  const { data: { session }, error } = await supabase.auth.getSession()
  if (error || !session || !session.user) {
    throw new Error("Unauthorized: Active authenticated session required for this operation.")
  }
  return session.user.id
}
