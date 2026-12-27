import type { KiliMode } from '../../supabase/functions/tea/kili'
import type { Course } from '../data/destinations'
import { serviceError } from './voice'

export const dailyLimit = 'All 3 Kili voice sessions used today. Try again after midnight IST or practise offline.'
const guestKey = 'karka:kili:guest'

function localGuest() {
  // A browser label, never a login or permission to use an account.
  let guest = localStorage.getItem(guestKey)
  if (!guest) {
    guest = crypto.randomUUID()
    localStorage.setItem(guestKey, guest)
  }
  return guest
}

// Both conversation paths must revoke the old user's consent immediately,
// including while a permission prompt is pending in another tab.
export function watchKiliAccount(client:typeof import('./cloud').client, owner:string) {
  return (changed:()=>void)=>{
    const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{
      if (event==='SIGNED_OUT' || !session || session.user.is_anonymous || session.user.id!==owner) changed()
    })
    return ()=>subscription.unsubscribe()
  }
}

async function identity() {
  if (import.meta.env.VITE_SUPABASE_SYNC_ENABLED === 'true') {
    const { client } = await import('./cloud')
    const { data, error } = await client.auth.getSession()
    if (error || !data.session || data.session.user.is_anonymous) throw serviceError(401, 'kili_sign_in')
    const owner=data.session.user.id
    return { owner, watchAccount:watchKiliAccount(client,owner), headers: { authorization: 'Bearer ' + data.session.access_token } as Record<string,string> }
  }
  const guest = navigator.locks ? await navigator.locks.request(guestKey, localGuest) : localGuest()
  return { owner: guest, watchAccount:undefined, headers: { 'x-karka-guest': guest } as Record<string,string> }
}

async function control(action: 'kiliStatus' | 'kiliEnd', headers: Record<string,string>, signal: AbortSignal, target?: Course) {
  const result = await fetch('/api/tea', {
    method: 'POST', cache: 'no-store', redirect: 'error', keepalive: action === 'kiliEnd',
    headers: { ...headers, 'x-karka-client': 'lesson', 'content-type': 'application/json' },
    body: JSON.stringify({ action, target }), signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
  })
  const data = await result.json()
  if (!result.ok) throw serviceError(result.status, data.error)
  if (!Number.isInteger(data.remaining) || data.remaining < 0 || data.remaining > 3)
    throw serviceError(503, 'kili_quota_unavailable')
  return data.remaining as number
}

export async function kiliStatus(signal: AbortSignal) {
  const { owner, headers, watchAccount } = await identity()
  signal.throwIfAborted()
  return { owner, watchAccount, remaining: await control('kiliStatus', headers, signal) }
}

export function newKiliSessionId() {
  const day = new Date(Date.now() + 330 * 60_000).toISOString().slice(0,10)
  return day + '/' + crypto.randomUUID()
}

export function newKiliSession(owner: string, course: Course, mode: KiliMode,
  update: (remaining: number) => void, blocked: (message: string) => void) {
  const id = newKiliSessionId()
  const scope = { 'x-karka-session': id, 'x-karka-mode': mode }
  let sent = false
  let ended = false
  async function headers() {
    const current = await identity()
    if (current.owner !== owner) throw serviceError(401, 'kili_sign_in')
    return { ...current.headers, ...scope }
  }
  return {
    id,
    async authorize(signal: AbortSignal) {
      signal.throwIfAborted()
      if (ended) throw serviceError(409, 'kili_session_expired')
      const result = await headers().catch(() => {
        // An account change invalidates the original consent. Never continue
        // this conversation under a different identity, including a guest.
        const error = serviceError(401, 'kili_sign_in')
        if (!ended && !signal.aborted) blocked(error.message)
        throw error
      })
      signal.throwIfAborted()
      if (ended) throw serviceError(409, 'kili_session_expired')
      sent = true
      return { ...result, 'x-karka-consent': 'yes' }
    },
    observe(response: Response, code: unknown) {
      if (ended) return
      const left = response.headers.get('x-karka-remaining')
      if (left && /^[0-3]$/.test(left)) update(Number(left))
      if (code === 'kili_daily_limit' || code === 'kili_sign_in' || code === 'kili_session_expired'
        || code === 'kili_quota_unavailable') blocked(serviceError(response.status, code).message)
    },
    end() {
      if (ended) return
      ended = true
      // Navigation can interrupt this notification. The database also imposes
      // a fixed lifetime, and the client never persists or resumes the ID.
      if (sent) void headers().then(h => control('kiliEnd', h, new AbortController().signal, course)).catch(() => {})
    },
  }
}

export type KiliSession = ReturnType<typeof newKiliSession>
