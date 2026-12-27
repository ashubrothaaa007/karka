import { kiliModes } from '../../supabase/functions/tea/kili.ts'
import { isPublishable, supabaseUrl } from './supabaseTarget.ts'

type Env = Record<string, string | undefined>
type Operation = 'turn' | 'status' | 'end'
export type GuestCheck = (guest: string, action: Operation, session: string, course: string, mode: string) => number
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i

export function quotaError(error: string, status: number) {
  return Response.json({ error }, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

// The same authenticated RPC is used by both gateways and the live URL issuer.
// PostgREST verifies the bearer. Only auth.uid() inside the transaction owns
// the counter. No client-supplied user ID, profile, conversation or audio.
export async function accountQuota(env: Env, authorization: string | null, action: Operation | 'call',
  session: string, course: string, mode: string, signal: AbortSignal, request: typeof fetch = fetch, localOrigin?: string) {
  const base = supabaseUrl(env.KARKA_SUPABASE_PROJECT_REF, localOrigin)
  const publishable = env.KARKA_AGENT_PUBLISHABLE_KEY
  if (!authorization || !/^Bearer [A-Za-z0-9_.-]{20,8192}$/.test(authorization))
    return quotaError('kili_sign_in', 401)
  if (!base || !isPublishable(publishable))
    return quotaError('kili_quota_unavailable', 503)
  try {
    signal.throwIfAborted()
    const response = await request(base + '/rest/v1/rpc/karka_kili_session', {
      method: 'POST', signal, redirect: 'error', cache: 'no-store',
      headers: { authorization, apikey: publishable, 'content-type': 'application/json' },
      body: JSON.stringify({ p_action: action, p_session: session, p_course: course, p_mode: mode }),
    })
    if (response.status === 401 || response.status === 403) return quotaError('kili_sign_in', 401)
    if (response.ok) return checked(await response.json())
  } catch { /* Fail closed, never echo upstream messages. */ }
  return quotaError('kili_quota_unavailable', 503)
}

function checked(result: unknown) {
  if (result === -1) return quotaError('kili_daily_limit', 429)
  if (result === -2) return quotaError('kili_session_expired', 409)
  if (typeof result === 'number' && Number.isInteger(result) && result >= 0 && result <= 3) return result
  return quotaError('kili_quota_unavailable', 503)
}

export async function checkKili(headers: Headers, action: string, target: string, payload: Record<string, unknown>,
  signal: AbortSignal, env: Env, guestCheck?: GuestCheck) {
  const status = action === 'kiliStatus'
  const end = action === 'kiliEnd'
  const marked = headers.has('x-karka-session') || headers.has('x-karka-mode') || headers.has('x-karka-guest')
  if (!marked && action !== 'kili' && !status && !end) return
  const session = headers.get('x-karka-session') ?? ''
  const mode = headers.get('x-karka-mode') ?? ''
  const course = status ? '' : target
  const invalid = () => quotaError('invalid_input', 400)
  if (status) {
    if (session || mode) return invalid()
  } else if (!['kili', 'kiliEnd', 'speak', 'transcribe', 'translate'].includes(action)
    || (!end && headers.get('x-karka-consent') !== 'yes') || target === 'en'
    || !/^\d{4}-\d{2}-\d{2}\//.test(session) || !uuid.test(session.slice(11))
    || !Object.hasOwn(kiliModes, mode) || (action === 'kili' && payload.mode !== mode)
    || payload.mission !== undefined) return invalid()

  const op = status ? 'status' : end ? 'end' : 'turn'
  const guest = headers.get('x-karka-guest')
  let result
  // Only the local, account-free runner accepts anonymous browser IDs.
  // A missing/invalid login must never downgrade an account to a guest.
  if (guestCheck && env.KARKA_SUPABASE_PROJECT_REF !== 'local' && !env.KARKA_AGENT_PUBLISHABLE_KEY && env.KARKA_VOICE_AGENTS_ENABLED !== 'true'
      && !headers.has('authorization')) {
    if (!guest || !uuid.test(guest)) return invalid()
    try { result = checked(guestCheck(guest, op, session, course, mode)) }
    catch { return quotaError('kili_quota_unavailable', 503) }
  } else {
    if (guest && headers.has('authorization')) return invalid()
    // Only localTea supplies a guest checker. The gateway already verified
    // the origin against its configured loopback listener before admission.
    result = await accountQuota(env, headers.get('authorization'), op, session, course, mode, signal, fetch,
      guestCheck ? headers.get('origin') ?? undefined : undefined)
  }
  if (result instanceof Response) return result
  if (op === 'turn') return result
  return Response.json({ remaining: result }, { headers: { 'Cache-Control': 'private, no-store' } })
}
