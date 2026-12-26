import { checkRateLimit } from '@vercel/firewall'
import {
  documentTypes, maxDocumentBytes, parseScan, parseStudy, parseTranslation, sourceLimit, plainText, nativeText,
  hasUtterance, isText, isVoiceTarget, maxBytes, parseAnswer, parseAssessment, wrongScript, type VoiceTarget,
} from '../supabase/functions/tea/contract.js'

// Vercel's Node.js function. Local development continues to use scripts/voice-dev.mjs.
const actions = new Set(['health', 'reply', 'conversation', 'tip', 'speak', 'translate', 'scan', 'study'])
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
  if (action === 'tip' && isText(data.tip, 460) && (bridge || !wrongScript(data.tip, target))) return { tip: data.tip.trim() }
  if (action === 'reply') return { answer: parseAnswer(data.answer) }
  if (action === 'conversation') return { answer: parseAssessment(data.answer, target) }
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

async function handle(req: Request) {
  if (req.method !== 'POST') return fail(405, 'method')
  const { KARKA_APP_ORIGIN: origin, KARKA_SUPABASE_PROJECT_REF: ref, KARKA_GATEWAY_TOKEN: token } = process.env
  // In development the firewall SDK can skip its check. Never use that mode here.
  if (process.env.NODE_ENV !== 'production' || !origin || !origin.startsWith('https://')
    || !ref || !/^[a-z0-9]{20}$/.test(ref) || !token || !/^[A-Za-z0-9_-]{43,128}$/.test(token)) {
    return fail(503, 'unavailable')
  }
  const url = new URL(req.url)
  const site = req.headers.get('sec-fetch-site')
  if (url.origin !== origin || url.host !== req.headers.get('host') || req.headers.get('origin') !== origin
    || req.headers.get('x-karka-client') !== 'lesson' || (site && site !== 'same-origin')) {
    return fail(403, 'forbidden')
  }
  const type = req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  const upload = !!type && documentTypes.includes(type)
  if (!type || (!upload && type !== 'application/json' && type !== 'audio/wav') || req.headers.has('content-encoding')) {
    return fail(415, 'invalid_input')
  }
  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(28_000)])
  try {
    if (upload && (!isVoiceTarget(req.headers.get('x-karka-target')) || req.headers.get('x-karka-consent') !== 'yes'))
      return fail(400, 'invalid_input')
    const body = await read(req, upload ? maxDocumentBytes : type === 'audio/wav' ? maxBytes : 12_000, signal)
    if (!body) return fail(413, 'too_large')
    if (!body.length) return fail(400, 'invalid_input')
    let action = upload ? 'upload' : 'transcribe'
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
    if (action === 'reply' && target !== 'ml') return fail(400, 'invalid_input')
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
    const ip = req.headers.get('x-real-ip')
    if (!ip) return fail(503, 'unavailable')
    const limit = await checkRateLimit('karka-voice', {
      headers: { host: url.host, 'x-real-ip': ip }, timeout: 1500,
    })
    if (limit.rateLimited) return fail(429, 'busy')
    if (limit.error || limit.rateLimited !== false) return fail(503, 'unavailable')
    signal.throwIfAborted()
    const response = await fetch('https://' + ref + '.supabase.co/functions/v1/tea', {
      method: 'POST', signal, body, redirect: 'error', cache: 'no-store',
      headers: { 'content-type': type, 'x-karka-token': token,
        ...(upload ? { 'x-karka-consent': 'yes' } : {}),
        ...((upload || type === 'audio/wav') && req.headers.has('x-karka-target') ? { 'x-karka-target': target } : {}) },
    })
    if (!response.ok) {
      await response.body?.cancel()
      return edgeError(response.status, action)
    }
    if (response.headers.get('content-type')?.split(';')[0] !== 'application/json') {
      await response.body?.cancel()
      return fail(502, 'invalid_response')
    }
    const output = await read(response, action === 'speak' ? 4_000_100 : 48_000, signal)
    if (!output?.length) return fail(502, 'invalid_response')
    try {
      const clean = result(action, JSON.parse(new TextDecoder().decode(output)), target, payload)
      return Response.json(clean, { headers: noStore })
    } catch {
      return fail(502, 'invalid_response')
    }
  } catch (error) {
    if (signal.aborted || (error instanceof Error && error.name === 'TimeoutError')) return fail(504, 'timeout')
    return fail(503, 'unavailable')
  }
}

export default { fetch: handle }
