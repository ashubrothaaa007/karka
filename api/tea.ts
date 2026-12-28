import { checkRateLimit } from '@vercel/firewall'
import { paidLessonsReleased } from '../supabase/functions/tea/release.ts'
import {
  assistanceHeader, assistanceMode, languageToolsHeader, languageToolsMode, speechAction, speechHeader, speechMode, speechPricingCurrent,
} from '../supabase/functions/tea/credits.ts'
import { parseKili, validKili } from '../supabase/functions/tea/kili.ts'
import { checkKili, type GuestCheck } from './_lib/kiliQuota.ts'
import { isPublishable, supabaseUrl } from './_lib/supabaseTarget.ts'
import {
  documentTypes, maxDocumentBytes, parseScan, parseStudy, parseTranslation, sourceLimit, plainText, nativeText,
  hasUtterance, isText, isVoiceTarget, maxBytes, parseAnswer, parseAssessment, wrongScript, type VoiceTarget,
} from '../supabase/functions/tea/contract.ts'
import {
  diaryType, parseAssistance, parseIndices, parseNote, parseTopic, validLocation,
} from '../supabase/functions/tea/assistance.ts'

// Both server entry points validate the same actions before reaching Edge.
const actions = new Set([
  'health', 'reply', 'conversation', 'tip', 'speak', 'translate', 'scan', 'study',
  'assistance', 'retryHint', 'relatedPhrases', 'kili', 'kiliStatus', 'kiliEnd',
])
const noStore = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }

function fail(status: number, error: string) {
  const headers = new Headers(noStore)
  if (status === 429) headers.set('Retry-After', '60')
  if (status === 405) headers.set('Allow', 'POST')
  return Response.json({ error }, { status, headers })
}

// Check actual bytes even when a client omits Content-Length or uses chunked transfer.
async function read(message: Request | Response, limit: number, signal: AbortSignal) {
  const bytes = message.headers.get('content-length')
  if (bytes && (!/^\d+$/.test(bytes) || Number(bytes) > limit)) return null
  const reader = message.body?.getReader()
  if (!reader) return new Uint8Array()
  const cancel = () => { void reader.cancel().catch(() => {}) }
  signal.addEventListener('abort', cancel, { once: true })
  try {
    const chunks: Uint8Array[] = []
    let length = 0
    while (true) {
      signal.throwIfAborted()
      const { value, done } = await reader.read()
      signal.throwIfAborted()
      if (done) return Buffer.concat(chunks, length)
      length += value.byteLength
      if (length > limit) {
        cancel()
        return null
      }
      chunks.push(value)
    }
  } finally {
    signal.removeEventListener('abort', cancel)
    reader.releaseLock()
  }
}

// Reject unrelated response fields, including provider errors and proxy metadata.
function result(action: string, data: Record<string, unknown>, target: VoiceTarget | 'en',
  payload: Record<string, unknown>) {
  if (action === 'speak' && isText(data.audio, 4_000_000) && data.audio.startsWith('UklGR')
    && atob(data.audio.slice(0, 16)).slice(8) === 'WAVE') return { audio: data.audio }
  if (target === 'en') throw Error('Invalid course')
  if (action === 'assistance') return parseAssistance(data)
  if (action === 'retryHint') return { topic: parseTopic(data.topic) }
  if (action === 'relatedPhrases') return { indices: parseIndices(data.indices) }
  if (action === 'dictate') return parseNote(data)
  if (action === 'translate' && (payload.direction === 'fromEnglish' || payload.direction === 'toEnglish'))
    return { translation: parseTranslation(data.translation, target, payload.direction) }
  if (action === 'upload' || action === 'scan') {
    const output = parseScan(data, target)
    const issued = output.status === 'pending' && !!output.ticket
    if ((action === 'upload') !== issued) throw Error('Unexpected document status')
    return output
  }
  if (action === 'study' && typeof payload.text === 'string') return { study: parseStudy(data.study, payload.text, target) }
  const bridge = target === 'ml' && payload.language === 'ta'
  if (action === 'health' && data.ready === true) return { ready: true }
  if (action === 'transcribe' && hasUtterance(data.transcript)
    && !wrongScript(data.transcript, target)) return { transcript: data.transcript.trim() }
  // A previous Edge version ignores the story flag and could otherwise
  // assess a different objective at the same physical NPC.
  const story = payload.story === true
  if ((action === 'tip' || action === 'conversation') && story !== (data.story === true)) throw Error('Unexpected route')
  if (action === 'tip' && isText(data.tip, 460) && (bridge || !wrongScript(data.tip, target)))
    return { tip: data.tip.trim(), ...(story ? { story: true } : {}) }
  if (action === 'reply') return { answer: parseAnswer(data.answer) }
  if (action === 'kili') return { answer: parseKili(data.answer, target) }
  if (action === 'conversation') return { answer: parseAssessment(data.answer, target), ...(story ? { story: true } : {}) }
  throw Error('Invalid response')
}

function edgeError(status: number, action: string) {
  switch (status) {
    case 400: return fail(400, 'invalid_input')
    case 413: return fail(413, 'too_large')
    case 422: return fail(422, action === 'scan' ? 'unreadable' : 'silence')
    case 429: return fail(429, 'busy')
    case 504: return fail(504, 'timeout')
    default: return fail(503, 'unavailable')
  }
}

type Local = { origin: string; endpoint: string; token: string; guestCheck: GuestCheck }
// A visible email screen and a browser's cached session do not establish
// identity at the gateway. Check each tool request, including document polls,
// with this deployment's Auth server. Never send files or lesson data to Auth.
async function verifyToolAccount(authorization: string | null, base: string, publishable: string, signal: AbortSignal) {
  if (!authorization || !/^Bearer [A-Za-z0-9_.-]{20,8192}$/.test(authorization)) return fail(401, 'kili_sign_in')
  const response = await fetch(base + '/auth/v1/user', {
    method: 'GET', redirect: 'error', cache: 'no-store', credentials: 'omit',
    headers: { authorization, apikey: publishable },
    signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]),
  })
  if (response.status === 401 || response.status === 403) return fail(401, 'kili_sign_in')
  if (response.status !== 200 || response.redirected) return fail(503, 'unavailable')
  const user = await response.json()
  if (user?.is_anonymous !== false || typeof user.id !== 'string'
    || !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(user.id)
    || typeof user.email !== 'string' || !user.email.trim()
    || typeof user.email_confirmed_at !== 'string' || !Number.isFinite(Date.parse(user.email_confirmed_at)))
    return fail(401, 'kili_sign_in')
}

async function handle(req: Request, local?: Local) {
  if (req.method !== 'POST') return fail(405, 'method')
  const url = new URL(req.url)
  const speech = process.env.KARKA_LESSON_MODE === speechMode
    && (!!local || process.env.VERCEL_ENV === 'production')
  const ref = process.env.KARKA_SUPABASE_PROJECT_REF
  const authBase = supabaseUrl(ref, local?.origin)
  const publishable = process.env.KARKA_AGENT_PUBLISHABLE_KEY
  const tools = speech && process.env.KARKA_LANGUAGE_TOOLS === languageToolsMode
    && !!authBase && isPublishable(publishable)
  const assist = tools && process.env.KARKA_ASSISTANCE_MODE === assistanceMode && speechPricingCurrent()
  const offline = !local && !paidLessonsReleased && !speech
  const origin = offline ? url.origin : local?.origin ?? process.env.KARKA_APP_ORIGIN
  if (!origin || (!local && !origin.startsWith('https://'))) return fail(503, 'unavailable')
  const site = req.headers.get('sec-fetch-site')
  if (url.origin !== origin || url.host !== req.headers.get('host') || req.headers.get('origin') !== origin
    || req.headers.get('x-karka-client') !== 'lesson' || (site && site !== 'same-origin')) {
    return fail(403, 'forbidden')
  }
  const type = req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  // Report only static capability flags. Never forward media, obtain a
  // quota grant or contact an existing hosted Edge during this hold.
  if (offline) {
    if (type !== 'application/json' || req.headers.has('content-encoding')) return fail(503, 'budget_blocked')
    try {
      const body = await read(req, 512, AbortSignal.any([req.signal, AbortSignal.timeout(3000)]))
      if (!body) return fail(413, 'too_large')
      const { action } = JSON.parse(new TextDecoder().decode(body))
      if (action === 'health') return Response.json({ ready: false }, { headers: noStore })
      if (action === 'assistance') return Response.json({ prism: false, embeddings: false, dictate: false }, { headers: noStore })
      return fail(503, 'budget_blocked')
    } catch { return fail(400, 'invalid_input') }
  }
  const token = local?.token ?? (speech ? process.env.KARKA_LESSON_GATEWAY_TOKEN : process.env.KARKA_GATEWAY_TOKEN)
  // In development the firewall SDK can skip its check. Never use that mode here.
  if (!token || !/^[A-Za-z0-9_-]{43,128}$/.test(token)
    || (!local && (process.env.NODE_ENV !== 'production' || !ref || !/^[a-z0-9]{20}$/.test(ref)))) {
    return fail(503, 'unavailable')
  }
  const upload = !!type && documentTypes.includes(type)
  const diary = type === diaryType
  if (!type || (!upload && !diary && type !== 'application/json' && type !== 'audio/wav') || req.headers.has('content-encoding')) {
    return fail(415, 'invalid_input')
  }
  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(28_000)])
  // Admission is durable even when the provider fails. Keep the displayed
  // balance accurate on these responses too, including a first-turn timeout.
  let remaining: number | undefined
  function withUsage(response: Response) {
    if (remaining !== undefined) response.headers.set('x-karka-remaining', String(remaining))
    return response
  }
  try {
    if (diary ? req.headers.get('x-karka-purpose') !== 'diary' : req.headers.has('x-karka-purpose'))
      return fail(400, 'invalid_input')
    if ((upload || diary) && (!isVoiceTarget(req.headers.get('x-karka-target')) || req.headers.get('x-karka-consent') !== 'yes'))
      return fail(400, 'invalid_input')
    const body = await read(req, upload ? maxDocumentBytes : diary || type === 'audio/wav' ? maxBytes : 12_000, signal)
    if (!body) return fail(413, 'too_large')
    if (!body.length) return fail(400, 'invalid_input')
    let action = upload ? 'upload' : diary ? 'dictate' : 'transcribe'
    let target: unknown = req.headers.get('x-karka-target') ?? 'ml'
    let payload: Record<string, unknown> = {}
    if (type === 'application/json') {
      try {
        payload = JSON.parse(new TextDecoder().decode(body))
        if (typeof payload.action !== 'string') return fail(400, 'invalid_input')
        action = payload.action
        target = payload.target === undefined ? 'ml' : payload.target
      }
      catch { return fail(400, 'invalid_input') }
      if (!actions.has(action)) return fail(400, 'invalid_input')
    }
    if (!isVoiceTarget(target) && !(target === 'en' && action === 'speak' && payload.mission === undefined))
      return fail(400, 'invalid_input')
    if (speech && !speechAction(action, tools, assist)) return fail(503, 'budget_blocked')
    if (speech && !speechPricingCurrent() && !['health', 'assistance', 'kiliStatus', 'kiliEnd'].includes(action))
      return fail(503, 'budget_blocked')
    if (action === 'reply' && target !== 'ml') return fail(400, 'invalid_input')
    if (action === 'kili' && !validKili(payload as unknown)) return fail(400, 'invalid_input')
    if (action === 'speak' && (!plainText(payload.text, 260) || !nativeText(payload.text, target)))
      return fail(400, 'invalid_input')
    if ((action === 'conversation' || action === 'tip') && payload.story !== undefined
      && (typeof payload.story !== 'boolean' || (payload.story && !isVoiceTarget(payload.target))))
      return fail(400, 'invalid_input')
    if ((action === 'retryHint' || action === 'relatedPhrases')
      && (!isVoiceTarget(payload.target) || !validLocation(payload))) return fail(400, 'invalid_input')
    if (action === 'scan' || action === 'translate' || action === 'study') {
      if (!isVoiceTarget(payload.target)) return fail(400, 'invalid_input')
      const { direction, text, translation } = payload
      if (action === 'scan' && !isText(payload.ticket, 180)) return fail(400, 'invalid_input')
      if (action === 'translate' && ((direction !== 'toEnglish' && direction !== 'fromEnglish')
        || !plainText(text, sourceLimit) || !nativeText(text, direction === 'toEnglish' ? target : 'en')))
        return fail(400, 'invalid_input')
      if (action === 'study' && (!plainText(text, sourceLimit) || !nativeText(text, target)
        || !plainText(translation, 2000) || !nativeText(translation, 'en'))) return fail(400, 'invalid_input')
    }

    // Use the Vercel-supplied address. Never accept a guest-selected bucket or
    // forward caller cookies, access tokens or user-provided rate-limit headers.
    if (!local) {
      const ip = req.headers.get('x-real-ip')
      if (!ip) return fail(503, 'unavailable')
      const limit = await checkRateLimit('karka-voice', {
        headers: { host: url.host, 'x-real-ip': ip }, timeout: 1500,
      })
      if (limit.rateLimited) return fail(429, 'busy')
      if (limit.error || limit.rateLimited !== false) return fail(503, 'unavailable')
    }
    signal.throwIfAborted()
    // The allowlist above admitted this action only with tools enabled.
    // A translation within a Kili session must also pass the usual quota gate.
    if (tools && !speechAction(action)) {
      const denied = await verifyToolAccount(req.headers.get('authorization'), authBase, publishable, signal)
      if (denied) return denied
      signal.throwIfAborted()
    }
    const admission = await checkKili(req.headers, action, target, payload, signal, process.env, local?.guestCheck)
    if (admission instanceof Response) return admission
    remaining = admission
    signal.throwIfAborted()
    const response = await fetch(local?.endpoint ?? 'https://' + ref + '.supabase.co/functions/v1/tea', {
      method: 'POST', signal, body, redirect: 'error', cache: 'no-store',
      headers: { 'content-type': type, [speech ? speechHeader : 'x-karka-token']: token,
        ...(tools ? { [languageToolsHeader]: languageToolsMode } : {}),
        ...(assist ? { [assistanceHeader]: assistanceMode } : {}),
        ...(diary ? { 'x-karka-purpose': 'diary' } : {}),
        ...(upload || diary ? { 'x-karka-consent': 'yes' } : {}),
        ...((upload || diary || type === 'audio/wav') && req.headers.has('x-karka-target') ? { 'x-karka-target': target } : {}) },
    })
    if (!response.ok) {
      // Preserve only known public codes. Provider diagnostics and details stay private.
      if ([502,503].includes(response.status) && response.headers.get('content-type')?.includes('application/json')) {
        const bytes = await read(response, 1024, signal)
        if (bytes?.length) {
          try {
            const { error } = JSON.parse(new TextDecoder().decode(bytes))
            if (action === 'kili' && ['kili_status','kili_dialogue','kili_coaching','kili_tip','kili_format','kili_truncated'].includes(error))
              return withUsage(fail(502,error))
            if (['budget_blocked','insufficient_credits','provider_auth','provider_access','invalid_audio','invalid_response','provider_failure'].includes(error))
              return withUsage(fail(503, error))
          } catch { /* Fall through to generic failure. */ }
        }
      } else await response.body?.cancel()
      return withUsage(edgeError(response.status, action))
    }
    if (response.headers.get('content-type')?.split(';')[0] !== 'application/json') {
      await response.body?.cancel()
      return withUsage(fail(502, 'invalid_response'))
    }
    const output = await read(response, action === 'speak' ? 4_000_100 : 48_000, signal)
    if (!output?.length) return withUsage(fail(502, 'invalid_response'))
    try {
      const data = JSON.parse(new TextDecoder().decode(output))
      if (speech && action === 'health') {
        // A pre-budget Edge can claim ready but cannot speak this protocol.
        const ready = data?.protocol === speechMode && data.ready === true && speechPricingCurrent()
        const languageTools = ready && tools && data.languageTools === true
        return Response.json(languageTools ? { ready, languageTools } : { ready }, { headers: noStore })
      }
      if (speech && action === 'assistance' && !assist)
        return Response.json({ prism: false, embeddings: false, dictate: false }, { headers: noStore })
      const clean = result(action, data, target, payload)
      const headers = new Headers(noStore)
      if (local) headers.set('server-timing', response.headers.get('server-timing') ?? '')
      return withUsage(Response.json(clean, { headers }))
    } catch {
      return withUsage(fail(502, 'invalid_response'))
    }
  } catch (error) {
    if (signal.aborted || (error instanceof Error && error.name === 'TimeoutError')) return withUsage(fail(504, 'timeout'))
    return withUsage(fail(503, 'unavailable'))
  }
}

// The local-only bypass is never selected from HTTP headers or runtime context.
export function localTea(req: Request, local: Local) {
  if (!/^http:\/\/127\.0\.0\.1:517[34]$/.test(local.origin)
    || !/^http:\/\/127\.0\.0\.1:543(?:29|30)\/functions\/v1\/tea$/.test(local.endpoint))
    return fail(503, 'unavailable')
  return handle(req, local)
}

export default { fetch: (req: Request) => handle(req) }
