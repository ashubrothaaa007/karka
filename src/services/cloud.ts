import { createClient } from '@supabase/supabase-js'
import { cloudTarget } from './cloudTarget'

// One auth client per browser. Import lazily only when cloud sync is enabled.
if (!cloudTarget) throw Error('Cloud sign-in is unavailable in this build.')
const {url, key, local}=cloudTarget
export const client = createClient(url, key, {
  auth: {
    flowType:'pkce',
    ...(local ? {storageKey:'karka-local-54321-auth',detectSessionInUrl:false} : {}),
  },
  // Keep account requests on the selected loopback service, even if a
  // process occupying its port attempts to return a redirect.
  ...(local ? {global:{fetch: (input, init) => {
    const target = new URL(input instanceof Request ? input.url : String(input))
    if (target.origin !== url) throw Error('Unexpected local auth destination')
    return fetch(input, {...init,redirect:'error',credentials:'omit',cache:'no-store'})
  }}} : {}),
})
