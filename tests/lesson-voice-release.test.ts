import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import gateway from '../api/tea'
import { createSpeechHandler } from '../supabase/functions/tea/speechHandler'
import { speechHeader, speechMode, speechReady } from '../supabase/functions/tea/credits'
import { encodeWave } from '../src/services/recording'
import { languages, type Course } from '../supabase/functions/tea/languages'
import { voiceAgentsReleased, paidAuthoringReleased, paidLessonsReleased } from '../supabase/functions/tea/release'

const host = 'karka.example'
const origin = 'https://' + host
const ref = 'b'.repeat(20)
const edgeURL = 'https://' + ref + '.supabase.co/functions/v1/tea'
const rpc = 'https://' + ref + '.supabase.co/rest/v1/rpc/'
const limiter = origin + '/.well-known/vercel/rate-limit-api/karka-voice'
const token = 'test'.repeat(16)
const config = {
  KARKA_LESSON_GATEWAY_TOKEN: token, KARKA_LESSON_API_KEY: 'lesson-fixture',
  KARKA_BUDGET_PROJECT_REF: ref, KARKA_BUDGET_SERVICE_KEY: 'sb_secret_' + 'offline'.repeat(4),
}
const network = vi.fn<typeof fetch>()
const backend = vi.fn<typeof fetch>()
const clip = encodeWave(new Float32Array(16000).fill(.25))
const audio = Buffer.from(await clip.arrayBuffer()).toString('base64')

function send(input: object = { action: 'health' }, target = 'ta') {
  const wave = input instanceof Blob
  return gateway.fetch(new Request(origin + '/api/tea', {
    method: 'POST', headers: {
      host, origin, 'x-karka-client': 'lesson', 'x-real-ip': '192.0.2.3',
      'content-type': wave ? 'audio/wav' : 'application/json', 'x-karka-target': target,
      [speechHeader]: 'browser-controlled', 'x-karka-token': 'legacy',
    }, body: wave ? input : JSON.stringify(input),
  }))
}

beforeEach(() => {
  // Cover the reviewed rate window even when running the suite later.
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-28T00:00Z'))
  for (const [name, value] of Object.entries({
    NODE_ENV: 'production', VERCEL_ENV: 'production', KARKA_APP_ORIGIN: origin,
    KARKA_LESSON_MODE: speechMode, KARKA_SUPABASE_PROJECT_REF: ref,
    KARKA_LESSON_GATEWAY_TOKEN: token, KARKA_GATEWAY_TOKEN: 'legacy'.repeat(8),
    VERCEL_AUTOMATION_BYPASS_SECRET: '', RATE_LIMIT_SECRET: '',
  })) vi.stubEnv(name, value)
  backend.mockReset().mockRejectedValue(Error('Unexpected network use'))
  const edge = createSpeechHandler(config, backend)
  network.mockReset().mockImplementation(async (url, init) => {
    if (url === limiter) return new Response(null, { status: 204 })
    if (url === edgeURL) return edge(new Request(url, init))
    throw Error('Unexpected destination')
  })
  vi.stubGlobal('fetch', network)
})
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks() })

test('voice release is independent of full lessons, calls and authoring. Preview stays offline', async () => {
  expect([paidLessonsReleased, voiceAgentsReleased, paidAuthoringReleased]).toEqual([false, false, false])
  vi.stubEnv('VERCEL_ENV', 'preview')
  expect(await (await send()).json()).toEqual({ ready: false })
  vi.stubEnv('VERCEL_ENV', 'production')
  vi.stubEnv('KARKA_LESSON_MODE', 'true')
  expect(await (await send()).json()).toEqual({ ready: false })
  vi.stubEnv('KARKA_LESSON_MODE', speechMode)
  vi.stubEnv('KARKA_LESSON_GATEWAY_TOKEN', '')
  expect((await send()).status).toBe(503)
  expect(network).not.toHaveBeenCalled()
})

test('health is service-only, checks the ledger without a reservation, and strips all privileged details', async () => {
  backend.mockResolvedValueOnce(Response.json(true))
  expect(await (await send()).json()).toEqual({ ready: true })
  expect(network.mock.calls.map(([url]) => url)).toEqual([limiter, edgeURL])
  const headers = new Headers(network.mock.calls[1][1]?.headers)
  expect(headers.get(speechHeader)).toBe(token)
  expect(headers.has('x-karka-token')).toBe(false)
  expect(backend).toHaveBeenCalledOnce()
  expect(backend.mock.calls[0][0]).toBe(rpc + 'karka_lesson_ready')
  expect(backend.mock.calls[0][1]).toMatchObject({ body: '{}', redirect: 'error', cache: 'no-store' })
})

test('old Edge capability responses, missing or exhausted budget, and malformed probes cannot enable the mic', async () => {
  network.mockResolvedValueOnce(new Response(null, { status: 204 })).mockResolvedValueOnce(Response.json({ ready: true }))
  expect(await (await send()).json()).toEqual({ ready: false })
  for (const r of [Response.json(false), Response.json(true, { status: 401 }), Response.json('true'), new Response('bad')]) {
    backend.mockResolvedValueOnce(r)
    expect(await (await send()).json()).toEqual({ ready: false })
  }
  expect(await (await send()).json()).toEqual({ ready: false })
  expect(backend.mock.calls.every(([url]) => url === rpc + 'karka_lesson_ready')).toBe(true)
})

test('a missing private setting or legacy header is refused at Edge before contacting any service', async () => {
  for (const field of [...Object.keys(config), 'oldHeader']) {
    const edge = createSpeechHandler({ ...config, [field]: '', SARVAM_API_KEY: 'legacy' }, backend)
    const header = field === 'oldHeader' ? 'x-karka-token' : speechHeader
    const response = await edge(new Request(edgeURL, { method: 'POST', headers: { [header]: token,
      'content-type': 'application/json' }, body: JSON.stringify({ action: 'health' }) }))
    expect([401, 503]).toContain(response.status)
  }
  expect(backend).not.toHaveBeenCalled()
})

test('the voice release cannot start document, translation or assistance jobs or skip Kili login', async () => {
  for (const action of ['translate', 'scan', 'study', 'relatedPhrases', 'retryHint']) {
    expect((await send({ action, target: 'ta' })).status).toBe(503)
  }
  expect((await send({ action: 'kiliStatus' })).status).toBe(401)
  expect(backend).not.toHaveBeenCalled()
})

test('a positive health result never substitutes for a separate atomic spending reservation', async () => {
  backend.mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(false))
  expect(await (await send()).json()).toEqual({ ready: true })
  const denied = await send({ action: 'speak', target: 'ta', text: 'ஒரு டீ' })
  expect(denied.status).toBe(503)
  expect(await denied.json()).toEqual({ error: 'budget_blocked' })
  expect(backend.mock.calls.map(([url]) => url)).toEqual([rpc + 'karka_lesson_ready', rpc + 'karka_reserve_credits'])
})

test.each(Object.keys(languages) as Course[])('metered voice gateway passes %s audio and charges the bounded amounts before dispatch', async target => {
  const text = languages[target].menu[0]
  backend.mockResolvedValueOnce(Response.json(true))
    .mockResolvedValueOnce(Response.json({ transcript: text, language_code: target + '-IN' }))
    .mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json({ audios: [audio] }))
  expect(await (await send(clip, target)).json()).toEqual({ transcript: text })
  expect(await (await send({ action: 'speak', text, target })).json()).toEqual({ audio })
  expect(backend.mock.calls.map(([url]) => url)).toEqual([rpc + 'karka_reserve_credits',
    'https://api.sarvam.ai/speech-to-text', rpc + 'karka_reserve_credits', 'https://api.sarvam.ai/text-to-speech'])
  for (const [i, product, micros] of [[0, 'stt', 500000], [2, 'tts', 2000000]] as const) {
    const init = backend.mock.calls[i][1]
    expect(JSON.parse(String(init?.body))).toMatchObject({ p_product: product, p_micros: micros })
    expect(new Headers(init?.headers).has('api-subscription-key')).toBe(false)
    expect(new Headers(backend.mock.calls[i+1][1]?.headers).has('apikey')).toBe(false)
  }
})

test('an approved NPC tip requires a separate 105B reservation', async () => {
  backend.mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json({
    choices: [{ message: { content: JSON.stringify({ tip: 'Ask for a cup of tea.' }) } }],
  }))
  expect(await (await send({ action: 'tip', target: 'ta', mission: 0, step: 0, text: 'ஒரு டீ', history: [] })).json())
    .toEqual({ tip: 'Ask for a cup of tea.' })
  expect(JSON.parse(String(backend.mock.calls[0][1]?.body))).toMatchObject({ p_product: 'chat', p_micros: 1400000 })
})

test('an expired pricing window or aborted request prevents a ready response', async () => {
  expect(await speechReady(config, AbortSignal.abort(), backend)).toBe(false)
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-31T18:30:00Z'))
  expect(await (await send()).json()).toEqual({ ready: false })
  expect(backend).not.toHaveBeenCalled()
})

test('a pricing cutoff during the readiness probe or a reservation cannot expose readiness or send audio', async () => {
  const after = Date.parse('2026-12-31T18:30:00Z')
  const crossDeadline = async () => {
    vi.spyOn(Date, 'now').mockReturnValue(after)
    return Response.json(true)
  }
  backend.mockImplementationOnce(crossDeadline)
  expect(await (await send()).json()).toEqual({ ready: false })
  vi.spyOn(Date, 'now').mockReturnValue(after - 1)
  backend.mockImplementationOnce(crossDeadline)
  expect((await send(clip)).status).toBe(503)
  expect((await send(clip)).status).toBe(503)
  expect(backend.mock.calls.map(([url]) => url)).toEqual([rpc + 'karka_lesson_ready', rpc + 'karka_reserve_credits'])
})
