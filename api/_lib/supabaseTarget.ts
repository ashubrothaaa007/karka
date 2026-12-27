// "local" is a fixed development target. Never derive an Auth or RPC host
// from a request header or use a client-supplied project URL on the server.
export const localSupabaseUrl = 'http://127.0.0.1:54321'

function developmentOrigin(origin?: string) {
  return origin === 'http://127.0.0.1:5173' || origin === 'http://127.0.0.1:5174'
}

export function supabaseUrl(ref: string | undefined, localOrigin?: string) {
  if (ref === 'local' && developmentOrigin(localOrigin)) return localSupabaseUrl
  if (ref && /^[a-z0-9]{20}$/.test(ref)) return 'https://' + ref + '.supabase.co'
}

export { isPublishable } from '../../src/services/supabaseAuth.ts'
