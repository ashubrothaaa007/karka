import { afterEach, expect, test, vi } from 'vitest'
import gateway from '../api/tea'

// Exercise the complete provisioned path against fake services.
vi.mock('../supabase/functions/tea/release', () => ({ paidLessonsReleased: true }))
import { assistanceReady, dictate, relatedPhrases, retryHint } from '../src/services/assistance'
import { encodeWave } from '../src/services/recording'
import { evaluate, getTip } from '../src/services/voice'
import { diaryType, topics, type Assistance } from '../supabase/functions/tea/assistance'
import { languages, type Course } from '../supabase/functions/tea/languages'
import { maxBytes, nativeText, validateAssessment, weights } from '../supabase/functions/tea/contract'
import { createHandler } from './offline-edge'
import { storyMission } from '../supabase/functions/tea/story'

const enabled = { prism: true, embeddings: true, dictate: true }
const clip = encodeWave(new Float32Array(16000).fill(.25))
const signal = new AbortController().signal
const diary = {
  'content-type': diaryType, 'x-karka-purpose': 'diary', 'x-karka-consent': 'yes', 'x-karka-target': 'ta',
}
const hint = { action: 'retryHint', target: 'ta', mission: 0, step: 0, story: true }
const related = { ...hint, action: 'relatedPhrases' }

// Run the actual browser adapter, firewall SDK, gateway, Edge handler and
// response validators in memory. Only the network and providers are mocked.
function setup(features: Partial<Assistance> = enabled) {
  const host = 'karka.example'
  const origin = 'https://' + host
  const ref = 'b'.repeat(20)
  const gatewayToken = 'test-gateway-'.repeat(4)
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('VERCEL_AUTOMATION_BYPASS_SECRET', '')
  vi.stubEnv('RATE_LIMIT_SECRET', '')
  vi.stubEnv('KARKA_APP_ORIGIN', origin)
  vi.stubEnv('KARKA_SUPABASE_PROJECT_REF', ref)
  vi.stubEnv('KARKA_GATEWAY_TOKEN', gatewayToken)
  const request = vi.fn<typeof fetch>()
  const edge = createHandler({ features, request, apiKey: 'fixture', gatewayToken })
  const browser = vi.fn<typeof fetch>(async (url, init) => {
    if (url === origin + '/.well-known/vercel/rate-limit-api/karka-voice') return new Response(null, { status: 204 })
    if (url === 'https://' + ref + '.supabase.co/functions/v1/tea') return edge(new Request(url, init))
    if (url !== '/api/tea') throw Error('Unexpected network access')
    const headers = new Headers(init?.headers)
    headers.set('host', host)
    headers.set('origin', origin)
    headers.set('x-real-ip', '192.0.2.13')
    return gateway.fetch(new Request(origin + url, { ...init, headers }))
  })
  vi.stubGlobal('fetch', browser)
  const post = (body: object, extra: Record<string,string> = {}) => browser('/api/tea', {
    method: 'POST', headers: { 'x-karka-client': 'lesson', 'content-type': 'application/json', ...extra },
    body: body instanceof Blob ? body : JSON.stringify(body),
  })
  const send = (data: object) => request.mockResolvedValueOnce(Response.json(data))
  const sent = () => JSON.parse(String(request.mock.lastCall?.[1]?.body))
  return { request, post, send, sent, browser }
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function decision(probability: number) {
  const probabilities = Object.fromEntries(topics.map(t => [t, t === 'quantity' ? probability : (1 - probability) / 6]))
  const result = { type: 'choice', choice: 'quantity', probabilities, confidence: .95 }
  return { model: 'sarvam-prism', answers: { hint: result }, xp: 1000, score: 100 }
}

test('new operations default off, malformed locations and free text never reach a provider', async () => {
  const { post, request } = setup({})
  expect(await (await post({ action: 'assistance' })).json()).toEqual({ prism: false, embeddings: false, dictate: false })
  expect((await post(clip, diary)).status).toBe(503)
  for (const request of [hint, related]) {
    expect((await post(request)).status).toBe(503)
    for (const bad of [
      { mission: -1 }, { mission: 6 }, { step: 900 }, { story: 1 }, { target: undefined },
      { history: [] }, { text: 'my private phrase' }, { state: 'my own decision' },
    ]) expect((await post({ ...request, ...bad })).status).toBe(400)
  }
  expect(request).not.toHaveBeenCalled()
})

test('Prism selects only an authored skill from public context with a calibrated threshold', async () => {
  const { request, post, sent, send } = setup()
  const turn = storyMission('ta', 0).turns[0]
  send(decision(.95))
  expect(await retryHint('ta', 0, 0, signal, true)).toMatch(/How many/)
  expect(request.mock.lastCall?.[0]).toBe('https://api.sarvam.ai/v2/systemone')
  expect(sent().state).toEqual({ objective: turn.goal, prompt: turn.owner.en, example: turn.reply.en })
  expect(sent()).toMatchObject({ model: 'sarvam-prism', questions: { hint: { type: 'choice' } } })
  expect(await (await post(hint)).json()).toEqual({ topic: 'quantity' })
  expect(request).toHaveBeenCalledTimes(1)
  send(decision(.75))
  expect(await retryHint('ta', 0, 1, signal, true)).toBe(storyMission('ta', 0).turns[1].tip)
  send({ answers: { hint: { choice: 'completed', confidence: 1 } } })
  expect((await post({ ...hint, step: 2 })).status).toBe(503)
  request.mockResolvedValueOnce(new Response('private', { status: 500 }))
  expect(await retryHint('ta', 0, 3, signal, true)).toBe(storyMission('ta', 0).turns[3].tip)
})

test('embedding retrieval ranks public examples, excludes the current reply and reuses course vectors', async () => {
  const { request, sent } = setup()
  request.mockImplementation(async (_, init) => {
    const { input } = JSON.parse(String(init?.body))
    // SIMULATED unit vectors. The example at index 2 ranks first after exclusion.
    const data = input.map((_: string, index: number) => {
      const embedding = Array(768).fill(0)
      embedding[index === 0 || index === 1 || index === 3 ? 0 : 1] = 1
      return { index, embedding }
    })
    return Response.json({ model: 'embeddinggemma-2', data })
  })
  const lines = await relatedPhrases('ta', 0, 0, signal, true)
  const turns = storyMission('ta', 0).turns
  expect(lines[0]).toEqual(turns[2].reply)
  expect(lines).toHaveLength(3)
  expect(lines).not.toContainEqual(turns[0].reply)
  expect(request.mock.lastCall?.[0]).toBe('https://api.sarvam.ai/v2/embeddings')
  const { input, model } = sent()
  expect(model).toBe('embeddinggemma-2')
  expect(input[0]).toMatch(/^task: search result \| query: /)
  expect(input[1]).toContain('title: none | text: ' + turns[0].goal)
  expect(await relatedPhrases('ta', 0, 0, signal, true)).toEqual(lines)
  expect(request).toHaveBeenCalledTimes(1)
  await relatedPhrases('ta', 1, 0, signal, true)
  expect(sent().input).toHaveLength(1)
  await relatedPhrases('ta', 1, 0, signal, false)
  expect(sent().input.length).toBeGreaterThan(1)
})

test('Dictate requires a separate consented recording and never falls through to Saaras', async () => {
  const { post, request, send } = setup()
  for (const invalid of [
    { ...diary, 'x-karka-consent': 'no' }, { ...diary, 'x-karka-purpose': '' },
    { ...diary, 'x-karka-target': '' }, { ...diary, 'content-type': 'audio/wav' },
  ]) expect((await post(clip, invalid)).status).toBe(400)
  expect((await post(new Blob([new Uint8Array(maxBytes + 1)]), diary)).status).toBe(413)
  expect((await post(encodeWave(new Float32Array(16000)), diary)).status).toBe(422)
  expect(await assistanceReady(signal)).toEqual(enabled)
  expect(request).not.toHaveBeenCalled()
  const text = 'I learned to order tea.'
  send({ text, degraded: null, transcript: 'private', corrections: ['private'], xp: 50 })
  expect(await dictate(clip, 'ta', signal)).toEqual({ text, degraded: false })
  const [url, init] = request.mock.lastCall!
  expect(url).toBe('https://api.sarvam.ai/v2/dictate')
  const form = init?.body as FormData
  expect(form.get('model')).toBe('dictate-v1')
  expect(form.get('language_code')).toBe('ta-IN')
  expect((form.get('file') as File).name).toBe('note.wav')
  expect((form.get('file') as File).type).toBe('audio/wav')
  send({ text, degraded: 'timeout' })
  expect(await dictate(clip, 'od', signal)).toEqual({ text, degraded: true })
  expect((request.mock.lastCall![1]?.body as FormData).get('language_code')).toBe('or-IN')
  send({ text: '', degraded: null })
  expect((await post(clip, diary)).status).toBe(422)
  send({ transcript: text })
  expect((await post(clip, diary)).status).toBe(503)
  for (let i = 0; i < 2; i++) {
    send({ text, degraded: null })
    expect((await post(clip, diary)).status).toBe(200)
  }
  expect((await post(clip, diary)).status).toBe(429)
  expect(request.mock.calls.every(([url]) => url === 'https://api.sarvam.ai/v2/dictate')).toBe(true)
  expect(request).toHaveBeenCalledTimes(6)
})

test('cancelled help and diary calls stop before network access', async () => {
  const { browser } = setup()
  const aborted = AbortSignal.abort()
  await expect(dictate(clip, 'hi', aborted)).rejects.toThrow()
  await expect(retryHint('hi', 1, 0, aborted, true)).rejects.toThrow()
  await expect(relatedPhrases('hi', 1, 0, aborted, true)).rejects.toThrow()
  expect(browser).not.toHaveBeenCalled()
})

test.each(Object.keys(languages) as Course[])('story %s uses the written order, guards retries and keeps 100-point evaluation', async target => {
  const { send, sent } = setup()
  const mission = storyMission(target, 0)
  const [turn, next] = mission.turns
  const { reply } = turn
  const chat = (value: object) => send({ choices: [{ message: { content: JSON.stringify(value) } }] })
  chat({ tip: 'Check the drink count.' })
  expect(await getTip(0, 0, signal, 'en', target, true)).toBe('Check the drink count.')
  expect(JSON.parse(sent().messages[1].content).example).toBe(reply.ml)
  for (const passed of [false, true]) {
    const line = passed ? reply : mission.turns[2].reply
    chat({
      ...next.owner, native: next.owner.ml, intent: passed ? 'met' : 'other', score: 7, xp: 900,
      learnerMl: line.ml, learnerNative: line.ml, learnerRoman: line.roman, meaningEn: line.en, meaningTa: line.ta,
      suggestion: reply.ml, suggestionRoman: reply.roman, suggestionEn: reply.en, suggestionTa: reply.ta,
      explanationEn: 'A short request.', explanationTa: 'ஒரு வேண்டுகோள்.',
      vocabularyEn: 'Count the drinks.', vocabularyTa: 'எண்ணுங்கள்.',
      missingEn: 'Drink count.', missingTa: 'எண்ணிக்கை.',
      parts: Object.keys(weights).map(name => ({
        name, issue: !passed && name === 'intent' ? 'missing' : 'none',
        reasonEn: 'The number.', reasonTa: 'எண்ணிக்கை.', correctionEn: 'Check the count.', correctionTa: 'எண்ணுங்கள்.',
      })),
    })
    const answer = await evaluate(0, 0, line.ml, [], signal, 'Beginner', target, true)
    expect(validateAssessment(answer, target)).toBe(true)
    expect(answer.parts.map(p => p.max)).toEqual([30,20,20,15,15])
    expect(answer.score).toBe(passed ? 100 : 70)
    expect(answer.ml).toBe(passed ? next.owner.ml : turn.owner.ml)
    expect(answer).not.toHaveProperty('xp')
    const { messages } = sent()
    expect(messages[0].content).toContain('written order')
    expect(JSON.parse(messages[1].content)).toMatchObject({
      example: reply.ml, personality: mission.personality, objective: turn.goal, prompt: turn.owner.ml,
      alternatives: turn.alternatives, situation: mission.objective, nextLine: next.owner.ml,
    })
  }
  send({ model: 'embeddinggemma-2', data: [{ index: 0, embedding: [1] }] })
  const local = await relatedPhrases(target, 0, 0, signal, true)
  expect(local).toHaveLength(3)
  expect(local.every(l => nativeText(l.ml, target) && l.ml !== reply.ml)).toBe(true)
})
