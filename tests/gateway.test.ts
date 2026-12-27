import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import gateway from '../api/tea'

// Exercise the complete provisioned path against fake services.
vi.mock('../supabase/functions/tea/release', () => ({ paidLessonsReleased: true }))
import { createHandler } from './offline-edge'
import { maxBytes, validateAssessment, weights } from '../supabase/functions/tea/contract'
import { missions } from '../supabase/functions/tea/missions'
import { encodeWave } from '../src/services/recording'

const host = 'karka.example'
const origin = 'https://' + host
const ref = 'a'.repeat(20)
const token = 'fixture'.repeat(9)
const limitUrl = origin + '/.well-known/vercel/rate-limit-api/karka-voice'
const endpoint = 'https://' + ref + '.supabase.co/functions/v1/tea'
const ip = '192.0.2.17'
const healthy = JSON.stringify({ action: 'health' })
const headers = {
  host, origin, 'x-karka-client': 'lesson', 'sec-fetch-site': 'same-origin',
  'x-real-ip': ip, 'content-type': 'application/json',
}
function request(body: BodyInit = healthy, extra: Record<string, string> = {}) {
  return new Request(origin + '/api/tea', { method: 'POST', headers: { ...headers, ...extra }, body })
}

// Test the installed SDK, Web Request handler and private Edge contract entirely in process.
const provider = vi.fn<typeof fetch>()
const edge = createHandler({ apiKey: 'fixture', gatewayToken: token, request: provider })
const network = vi.fn<typeof fetch>()
beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('VERCEL_AUTOMATION_BYPASS_SECRET', '')
  vi.stubEnv('RATE_LIMIT_SECRET', '')
  vi.stubEnv('KARKA_APP_ORIGIN', origin)
  vi.stubEnv('KARKA_SUPABASE_PROJECT_REF', ref)
  vi.stubEnv('KARKA_GATEWAY_TOKEN', token)
  vi.stubGlobal('fetch', network)
  network.mockReset().mockImplementation(async (url, init) => {
    if (url === limitUrl) return new Response(null, { status: 204 })
    if (url === endpoint) return edge(new Request(url, init))
    throw Error('Unexpected destination')
  })
  provider.mockReset()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

test('guest health checks go through the production quota and a private fixed endpoint', async () => {
  const res = await gateway.fetch(request(healthy, {
    cookie: 'session=test', authorization: 'private', 'x-karka-token': 'from-client', 'x-forwarded-for': '203.0.113.1',
  }))
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ ready: true })
  expect(res.headers.get('cache-control')).toContain('no-store')
  expect(res.headers.has('access-control-allow-origin')).toBe(false)
  const [quota, upstream] = network.mock.calls
  expect(quota[0]).toBe(limitUrl)
  const quotaHeaders = new Headers(quota[1]?.headers)
  expect(quotaHeaders.get('x-vercel-rate-limit-key')).toMatch(/^192\.0\.2\.17-/)
  expect(quotaHeaders.has('x-rr-cookie')).toBe(false)
  expect(quotaHeaders.has('x-rr-authorization')).toBe(false)
  expect(upstream[0]).toBe(endpoint)
  expect(upstream[1]).toMatchObject({ method: 'POST', redirect: 'error', cache: 'no-store' })
  expect(Object.fromEntries(new Headers(upstream[1]?.headers))).toEqual({
    'content-type': 'application/json', 'x-karka-token': token,
  })
  expect(provider).not.toHaveBeenCalled()
})

test('no credential, untrusted origin, wrong method or disabled SDK means no network requests', async () => {
  for (const field of ['KARKA_GATEWAY_TOKEN', 'KARKA_APP_ORIGIN', 'KARKA_SUPABASE_PROJECT_REF', 'NODE_ENV']) {
    const old = process.env[field]
    vi.stubEnv(field, 'invalid')
    expect((await gateway.fetch(request())).status).toBe(503)
    vi.stubEnv(field, old)
  }
  for (const key of ['host', 'origin', 'x-karka-client', 'sec-fetch-site']) {
    expect((await gateway.fetch(request(healthy, { [key]: 'other' }))).status).toBe(403)
  }
  expect((await gateway.fetch(request(healthy, { 'x-real-ip': '' }))).status).toBe(503)
  for (const method of ['GET', 'OPTIONS']) {
    const res = await gateway.fetch(new Request(origin + '/api/tea', { method, headers }))
    expect(res.status).toBe(405)
    expect(res.headers.get('allow')).toBe('POST')
    expect(res.headers.has('access-control-allow-origin')).toBe(false)
  }
  expect(network).not.toHaveBeenCalled()
})

test('bounded bodies, unsupported content and malformed actions fail before forwarding', async () => {
  for (const incoming of [
    request(healthy, { 'content-length': '12001' }),
    request('അ'.repeat(4001), { 'content-length': '1' }),
    request(new Uint8Array(maxBytes + 1), { 'content-type': 'audio/wav' }),
  ]) expect((await gateway.fetch(incoming)).status).toBe(413)
  for (const body of ['', '{', 'null', '{"action":"unknown"}']) {
    expect((await gateway.fetch(request(body))).status).toBe(400)
  }
  expect((await gateway.fetch(request(healthy, { 'content-type': 'text/plain' }))).status).toBe(415)
  expect((await gateway.fetch(request(healthy, { 'content-encoding': 'gzip' }))).status).toBe(415)
  expect(network).not.toHaveBeenCalled()
})

test('regional throttling and missing or unavailable rules never reach Supabase', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  for (const [status, expected] of [[429, 429], [403, 429], [404, 503], [502, 503]]) {
    network.mockResolvedValueOnce(new Response(null, { status }))
    const res = await gateway.fetch(request())
    expect(res.status).toBe(expected)
    if (expected === 429) expect(res.headers.get('retry-after')).toBe('60')
  }
  expect(network.mock.calls.every(([url]) => url === limitUrl)).toBe(true)
})

test('forwards PCM bytes unchanged, maps silence separately and accepts only validated speech', async () => {
  const input = (sample: number) => request(encodeWave(new Float32Array(16_000).fill(sample)), { 'content-type': 'audio/wav' })
  const silence = await gateway.fetch(input(0))
  expect(silence.status).toBe(422)
  expect(await silence.json()).toEqual({ error: 'silence' })
  expect(provider).not.toHaveBeenCalled()
  provider.mockResolvedValueOnce(Response.json({ transcript: 'ഒരു ചായ' }))
  expect(await (await gateway.fetch(input(.25))).json()).toEqual({ transcript: 'ഒരു ചായ' })
  expect(provider).toHaveBeenCalledOnce()
})

test('forwards only a validated target for binary clips and keeps the same course for JSON', async () => {
  const clip = encodeWave(new Float32Array(16_000).fill(.25))
  const wav = (target: string) => request(clip, { 'content-type': 'audio/wav', 'x-karka-target': target })
  for (const bad of ['en', 'ta-IN', 'ml,ta']) expect((await gateway.fetch(wav(bad))).status).toBe(400)
  const invalid = JSON.stringify({ action: 'conversation', target: null })
  expect((await gateway.fetch(request(invalid))).status).toBe(400)
  expect(network).not.toHaveBeenCalled()
  provider.mockResolvedValueOnce(Response.json({ transcript: 'ஒரு டீ' }))
  expect(await (await gateway.fetch(wav('ta'))).json()).toEqual({ transcript: 'ஒரு டீ' })
  expect(Object.fromEntries(new Headers(network.mock.calls[1][1]?.headers))).toEqual({
    'content-type': 'audio/wav', 'x-karka-target': 'ta', 'x-karka-token': token,
  })
  const audio = Buffer.from(await clip.arrayBuffer()).toString('base64')
  provider.mockResolvedValueOnce(Response.json({ audios: [audio] }))
  const input = JSON.stringify({ action: 'speak', text: 'ஒரு டீ', target: 'ta' })
  expect(await (await gateway.fetch(request(input))).json()).toEqual({ audio })
  const sent = JSON.parse(String(provider.mock.calls[1][1]?.body))
  expect(sent).toMatchObject({ language_code: 'ta-IN', speaker: 'arun_ta_customer' })
  network.mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockResolvedValueOnce(Response.json({ transcript: 'ഒരു ചായ' }))
  expect((await gateway.fetch(wav('ta'))).status).toBe(502)
})

test('the guest route preserves an evaluated turn, coach tip and WAV reply through both validators', async () => {
  const { owner } = missions[0].turns[1]
  const { reply } = missions[0].turns[0]
  const evaluation = {
    ...owner, intent: 'met', learnerMl: reply.ml, learnerRoman: reply.roman,
    meaningEn: reply.en, meaningTa: reply.ta, suggestion: reply.ml, suggestionRoman: reply.roman,
    suggestionEn: reply.en, suggestionTa: reply.ta, vocabularyEn: reply.en, vocabularyTa: reply.ta,
    explanationEn: reply.en, explanationTa: reply.ta, missingEn: '', missingTa: '',
    parts: Object.keys(weights).map(name => ({ name, issue: 'none', reasonEn: reply.en, reasonTa: reply.ta })),
    score: 1, coins: 500, debug: token,
  }
  function model(data: object) {
    provider.mockResolvedValueOnce(Response.json({ choices: [{ message: { content: JSON.stringify(data) } }] }))
  }
  async function send(action: string) {
    const res = await gateway.fetch(request(JSON.stringify({ action, text: reply.ml, history: [], mission: 0, step: 0 })))
    expect(res.status).toBe(200)
    return res.json()
  }
  model(evaluation)
  const { answer } = await send('conversation')
  expect(validateAssessment(answer)).toBe(true)
  expect(answer.score).toBe(100)
  expect(answer).not.toHaveProperty('coins')
  expect(JSON.stringify(answer)).not.toContain(token)
  model({ tip: 'Ask for a cup of tea.' })
  expect(await send('tip')).toEqual({ tip: 'Ask for a cup of tea.' })
  const audio = Buffer.from(await encodeWave(new Float32Array(4000).fill(.4)).arrayBuffer()).toString('base64')
  provider.mockResolvedValueOnce(Response.json({ audios: [audio] }))
  expect(await send('speak')).toEqual({ audio })
  expect(provider).toHaveBeenCalledTimes(3)
})

test('a cancelled guest request cannot start a provider operation', async () => {
  const controller = new AbortController()
  const req = new Request(request(), { signal: controller.signal })
  controller.abort()
  const res = await gateway.fetch(req)
  expect(res.status).toBe(504)
  expect(network).not.toHaveBeenCalled()
})

test('a classic Edge response cannot answer a connected mission at the same NPC', async () => {
  const input = { action: 'tip', mission: 0, step: 0, target: 'ta', story: true }
  const send = (payload: object) => gateway.fetch(request(JSON.stringify(payload)))
  for (const story of ['true', 1, null]) expect((await send({ ...input, story })).status).toBe(400)
  expect(network).not.toHaveBeenCalled()
  network.mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockResolvedValueOnce(Response.json({ tip: 'One tea.' }))
  expect((await send(input)).status).toBe(502)
  network.mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockResolvedValueOnce(Response.json({ tip: 'Check the number.', story: true, debug: token }))
  expect(await (await send(input)).json()).toEqual({ tip: 'Check the number.', story: true })
})

test('never relays error detail, untrusted response fields or invalid assessments', async () => {
  async function check(output: Response, data = healthy) {
    network.mockResolvedValueOnce(new Response(null, { status: 204 })).mockResolvedValueOnce(output)
    const res = await gateway.fetch(request(data))
    expect(res.headers.has('set-cookie')).toBe(false)
    return res.json()
  }
  expect(await check(Response.json({ ready: true, debug: token }, { headers: { 'Set-Cookie': 'test=fixture' } })))
    .toEqual({ ready: true })
  expect(await check(new Response(token, { status: 401 }))).toEqual({ error: 'unavailable' })
  expect(await check(new Response(token, { status: 429 }))).toEqual({ error: 'busy' })
  expect(await check(Response.json({ ready: true, debug: 'x'.repeat(50_000) }))).toEqual({ error: 'invalid_response' })
  expect(await check(Response.json({ answer: { score: 100 } }), '{"action":"conversation"}'))
    .toEqual({ error: 'invalid_response' })
  network.mockRejectedValueOnce(new DOMException(token, 'TimeoutError'))
  expect(await (await gateway.fetch(request())).json()).toEqual({ error: 'timeout' })
})

test('translates and studies one consented document end-to-end without forwarding private metadata', async () => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
  const binary = { 'content-type': 'image/png', 'x-karka-consent': 'yes', 'x-karka-target': 'te' }
  for (const invalid of [
    { ...binary, 'x-karka-consent': '' }, { ...binary, 'x-karka-target': 'unknown' },
    { ...binary, 'x-karka-target': '' },
  ]) expect((await gateway.fetch(request(png, invalid))).status).toBe(400)
  expect((await gateway.fetch(request(png, { ...binary, 'content-length': '2097153' }))).status).toBe(413)
  expect(network).not.toHaveBeenCalled()

  const job_id = '019ff577-91b7-7dde-b128-c5f418d06881'
  const job = { status: 'pending', job_id, private: token, status_url: 'https://example.invalid/private' }
  provider.mockResolvedValueOnce(Response.json(job, { status: 201 }))
  const start = await gateway.fetch(request(png, { ...binary, cookie: 'session', 'x-karka-token': 'caller' }))
  expect(start.headers.get('cache-control')).toContain('no-store')
  const issued = await start.json()
  expect(issued).toEqual({ status: 'pending', ticket: expect.any(String) })
  expect(issued.ticket).not.toContain(token)
  expect(new Headers(network.mock.lastCall?.[1]?.headers).get('cookie')).toBeNull()
  const [endpoint, init] = provider.mock.lastCall!
  expect(endpoint).toBe('https://api.sarvam.ai/doc-ai/v1/job/parse')
  expect(init?.redirect).toBe('error')
  const form = init?.body as FormData
  expect(form.get('language')).toBe('te-IN')
  expect((form.get('file') as File).name).toBe('scan.png')

  const run = async (payload: object) => gateway.fetch(request(JSON.stringify(payload)))
  const scan = { action: 'scan', target: 'te', ticket: issued.ticket }
  expect((await run({ ...scan, target: 'hi' })).status).toBe(400)
  expect(provider).toHaveBeenCalledTimes(1)
  provider.mockResolvedValueOnce(Response.json({ ...job, status: 'running' }))
  expect(await (await run(scan)).json()).toEqual({ status: 'pending' })
  expect(provider.mock.lastCall?.[0]).toBe('https://api.sarvam.ai/doc-ai/v1/job/' + job_id + '/status')
  expect(provider.mock.lastCall?.[1]?.method).toBe('GET')
  const text = 'ఇడ్లీ ₹80\nదోసె ₹60\nటీ ₹20'
  const completed = { ...job, status: 'completed' }
  provider.mockResolvedValueOnce(Response.json(completed)).mockResolvedValueOnce(Response.json({
    ...completed, type: 'digitise', documents: [{
      filename: 'private', status: 'completed', page_count: 1, partial: false, warnings: [],
      pages: [{ status: 'completed', page_num: 1, blocks: [{ text, layout_tag: 'paragraph', reading_order: 1 }] }],
    }],
  }))
  expect(await (await run(scan)).json()).toEqual({ status: 'complete', text, truncated: false })
  expect(provider.mock.lastCall?.[0]).toBe('https://api.sarvam.ai/doc-ai/v1/job/' + job_id + '/results')
  expect(provider.mock.lastCall?.[1]?.method).toBe('GET')

  const translation = 'Idli ₹80\nDosa ₹60\nTea ₹20'
  provider.mockResolvedValueOnce(Response.json({ translated_text: translation, secret: token }))
  expect(await (await run({ action: 'translate', direction: 'toEnglish', target: 'te', text })).json())
    .toEqual({ translation })
  const model = {
    roman: 'Idli ₹80\nDose ₹60\nTee ₹20', explanation: 'Tee means tea.', menu: true,
    words: [{ native: 'ఇడ్లీ', roman: 'idli', en: 'idli' }, { native: 'టీ', roman: 'tee', en: 'tea' }],
    xp: 1e6, private: token, practice: { native: 'కాఫీ' },
  }
  provider.mockResolvedValueOnce(Response.json({ choices: [{ message: { content: JSON.stringify(model) } }] }))
  const lesson = await run({ action: 'study', target: 'te', text, translation })
  const { study } = await lesson.json()
  expect(study).toMatchObject({ roman: model.roman, explanation: model.explanation, words: model.words, answer: 'ఇడ్లీ' })
  expect(study.choices).toEqual(expect.arrayContaining(['ఇడ్లీ', 'టీ']))
  expect(study.practice.native).toContain('ఇడ్లీ')
  expect(study).not.toHaveProperty('xp')
  expect(study).not.toHaveProperty('private')
  const coaching = JSON.parse(String(provider.mock.lastCall?.[1]?.body))
  expect(coaching.model).toBe('sarvam-105b')
  expect(JSON.parse(coaching.messages[1].content)).toEqual({ source: text, translation })
  expect(provider).toHaveBeenCalledTimes(6)
})

test('production path strips provider data and distinguishes failed OCR from silence', async () => {
  const mockEdge = (response: Response) =>
    network.mockResolvedValueOnce(new Response(null, { status: 204 })).mockResolvedValueOnce(response)
  const scan = JSON.stringify({ action: 'scan', ticket: 'fixture', target: 'kn' })
  mockEdge(new Response(token, { status: 422 }))
  expect(await (await gateway.fetch(request(scan))).json()).toEqual({ error: 'unreadable' })
  mockEdge(Response.json({ status: 'complete', text: 'चाय', truncated: false }))
  expect((await gateway.fetch(request(scan))).status).toBe(502)
  const translation = JSON.stringify({ action: 'translate', direction: 'toEnglish', target: 'mr', text: 'चहा' })
  mockEdge(Response.json({ translation: 'चहा' }))
  expect((await gateway.fetch(request(translation))).status).toBe(502)
  mockEdge(Response.json({ translation: 'Tea', key: token }))
  expect(await (await gateway.fetch(request(translation))).json()).toEqual({ translation: 'Tea' })
})
