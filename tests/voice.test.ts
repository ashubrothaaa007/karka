import { expect, test, vi } from 'vitest'
import { capture, encodeWave } from '../src/services/recording'
import { recordingIssue, synthesize, transcribe, unclear, unavailable } from '../src/services/voice'
import { maxBytes, meetsGoal, parseAnswer, sampleRate } from '../supabase/functions/tea/contract'
import { createHandler } from './offline-edge'

const gatewayToken = 'x'.repeat(40)
const apiKey = 'fixture-only'
const answer = {
  ml: 'പഞ്ചസാര വേണോ?', roman: 'Panchasaara veno?', en: 'Would you like sugar?', ta: 'சர்க்கரை வேண்டுமா?',
  suggestion: 'ഒരു ചായ തരാമോ?', suggestionRoman: 'Oru chaaya tharaamo?',
  explanationEn: 'Use tharaamo for a polite request.', explanationTa: 'மரியாதையாகக் கேட்க தராமோ என்று சொல்லலாம்.',
  intent: 'order_one_tea',
}
const turn = { action: 'reply', step: 0, text: 'ഒരു ചായ', history: [] }
const speech = { action: 'speak', text: answer.ml }
const clip = encodeWave(new Float32Array(sampleRate).fill(.25))

function req(input: object, token = gatewayToken) {
  return new Request('http://localhost/tea', {
    method: 'POST',
    headers: { 'x-karka-token': token, 'Content-Type': input instanceof Blob ? 'audio/wav' : 'application/json' },
    body: input instanceof Blob ? input : JSON.stringify(input),
  })
}

test('requires server credentials and a separate gateway token', async () => {
  const request = vi.fn()
  const handle = createHandler({ request, gatewayToken, apiKey })
  expect((await handle(req(turn, 'wrong'))).status).toBe(401)
  expect((await createHandler({ gatewayToken, request })(req(turn))).status).toBe(503)
  expect(request).not.toHaveBeenCalled()
})

test('rejects malformed history, invalid steps, arbitrary speech, silence and oversized requests', async () => {
  const request = vi.fn()
  const handle = createHandler({ gatewayToken, apiKey, request })
  for (const input of [{ ...turn, history: [null] }, { ...turn, step: 9 }, { ...speech, text: 'unrelated' },
    { ...turn, text: 'a'.repeat(241) }, new Blob(['bad']), { action: 'admin' }]) {
    expect((await handle(req(input))).status).toBe(400)
  }
  expect((await handle(req(encodeWave(new Float32Array(sampleRate))))).status).toBe(422)
  const click = new Float32Array(sampleRate)
  click[23] = .8
  expect((await handle(req(encodeWave(click)))).status).toBe(422)
  expect((await handle(req(new Blob([new ArrayBuffer(maxBytes + 1)])))).status).toBe(413)
  expect(request).not.toHaveBeenCalled()
})

test('microphone denial, abort while waiting for permission and broken codecs release capture without a clip', async () => {
  const track = { stop: vi.fn() }
  const getUserMedia = vi.fn()
    .mockRejectedValueOnce(new DOMException('Denied', 'NotAllowedError'))
    .mockResolvedValue({ getTracks: () => [track] })
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
  vi.stubGlobal('window', { MediaRecorder: true })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  vi.stubGlobal('MediaRecorder', class { constructor() { throw new Error('Unsupported format') } })
  try {
    const permission = new AbortController()
    const onStart = vi.fn()
    const recording = () => capture(permission.signal, onStart, vi.fn())
    const denied = recording()
    await expect(denied).rejects.toThrow('Denied')
    await expect(denied.catch(recordingIssue)).resolves.toMatch(/access was blocked/)
    expect(recordingIssue(Error('No clear speech.'))).toBe(unclear)
    expect(recordingIssue(Error(unavailable))).toBe(unavailable)
    expect(recordingIssue(new DOMException('Private device details', 'NotReadableError'))).toMatch(/busy/)
    expect(recordingIssue(Error('Private device details'))).not.toContain('Private device details')
    await expect(recording()).rejects.toThrow('Unsupported format')
    const late = recording()
    permission.abort()
    await expect(late).rejects.toThrow()
    expect(track.stop).toHaveBeenCalledTimes(2)
    expect(onStart).not.toHaveBeenCalled()
  } finally { vi.unstubAllGlobals() }
})

test('empty speech recognition and provider timeouts return recoverable errors without an assessment', async () => {
  for (const transcript of ['  ', '[silence]', 'No speech detected', '...', null]) {
    const handle = createHandler({ apiKey, gatewayToken, request: async () => Response.json({ transcript }) })
    expect(await (await handle(req(clip))).json()).toEqual({ error: 'silence' })
  }
  const handle = createHandler({ apiKey, gatewayToken, request: async () => { throw new DOMException('Timeout','TimeoutError') } })
  expect(await (await handle(req(clip))).json()).toEqual({ error: 'timeout' })
})

test('caps recordings and sends multipart Malayalam audio only to Saaras', async () => {
  expect(encodeWave(new Float32Array(sampleRate * 22)).size).toBe(maxBytes)
  const request = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => Response.json({ transcript: turn.text }))
  const handle = createHandler({ apiKey, gatewayToken, request })
  expect(await (await handle(req(clip))).json()).toEqual({ transcript: turn.text })
  const [url, init] = request.mock.calls[0]
  expect(url).toBe('https://api.sarvam.ai/speech-to-text')
  expect(new Headers(init?.headers).get('api-subscription-key')).toBe(apiKey)
  const form = init?.body as FormData
  expect(form.get('file')).toBeInstanceOf(Blob)
  expect(form.get('model')).toBe('saaras:v4')
  expect(form.get('language_code')).toBe('ml-IN')
  expect(form.get('mode')).toBe('transcribe')
})

test('Tamil capture sends ta-IN to Saaras and rejects a transcript from another course', async () => {
  const request = vi.fn<typeof fetch>()
  const handle = createHandler({ apiKey, gatewayToken, request })
  const wav = (target: string) => {
    const message = req(clip)
    message.headers.set('x-karka-target', target)
    return message
  }
  for (const bad of ['', 'en', 'ml-IN', 'ta,ml']) expect((await handle(wav(bad))).status).toBe(400)
  expect(request).not.toHaveBeenCalled()
  const transcript = 'ஒரு டீ கொடுங்க.'
  request.mockResolvedValueOnce(Response.json({ transcript, language_code: 'ta-IN' }))
  expect(await (await handle(wav('ta'))).json()).toEqual({ transcript })
  const form = request.mock.calls[0][1]?.body as FormData
  expect(form.get('language_code')).toBe('ta-IN')
  expect(form.get('mode')).toBe('transcribe')
  expect(form.get('model')).toBe('saaras:v4')
  for (const output of [{ transcript, language_code: 'ml-IN' }, { transcript: turn.text }, { transcript: '[silence]' }]) {
    request.mockResolvedValueOnce(Response.json(output))
    expect((await handle(wav('ta'))).status).toBe(422)
  }
})

test('passes recent context to 105B and removes model-supplied rewards', async () => {
  const content = JSON.stringify({ ...answer, xp: 999999 })
  const request = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) =>
    Response.json({ choices: [{ message: { content } }] }))
  const handle = createHandler({ apiKey, gatewayToken, request })
  const history = [{ learner: 'hello', biju: 'നമസ്കാരം' }]
  expect(await (await handle(req({ ...turn, history }))).json()).toEqual({ answer })
  const [url, init] = request.mock.calls[0]
  expect(url).toBe('https://api.sarvam.ai/v1/chat/completions')
  const body = JSON.parse(String(init?.body))
  expect(body.model).toBe('sarvam-105b')
  expect(JSON.parse(body.messages[1].content).previous).toEqual(history)
  expect(meetsGoal(0, turn.text, parseAnswer(answer))).toBe(true)
  expect(meetsGoal(0, 'hello', parseAnswer(answer))).toBe(false)
  expect(meetsGoal(1, turn.text, parseAnswer(answer))).toBe(false)
  expect(() => parseAnswer({ ...answer, ta: '' })).toThrow()
})

test('requests Malayalam WAV output from Bulbul', async () => {
  const audio = Buffer.from(await clip.arrayBuffer()).toString('base64')
  const request = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => Response.json({ audios: [audio] }))
  const handle = createHandler({ apiKey, gatewayToken, request })
  expect(await (await handle(req(speech))).json()).toEqual({ audio })
  const [url, init] = request.mock.calls[0]
  expect(url).toBe('https://api.sarvam.ai/text-to-speech')
  expect(JSON.parse(String(init?.body))).toMatchObject({
    model: 'bulbul:v4-flash', language_code: 'ml-IN', output_audio_codec: 'wav', text: speech.text,
  })
})

test('the server assigns a regional speaker by course and mission for all NPCs', async () => {
  const audio = Buffer.from(await clip.arrayBuffer()).toString('base64')
  const request = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => Response.json({ audios: [audio] }))
  const handle = createHandler({ apiKey, gatewayToken, request })
  for (const target of ['ta', 'ml']) {
    const text = target === 'ta' ? 'நன்றி' : 'നന്ദി'
    for (let mission = 0; mission < 8; mission++) {
      expect((await handle(req({ action: 'speak', text, mission, target, speaker: 'override' }))).status).toBe(200)
      const sent = JSON.parse(String(request.mock.lastCall?.[1]?.body))
      expect(sent).toMatchObject({ model: 'bulbul:v4-flash', language_code: target + '-IN', text })
      expect(sent.speaker).toContain('_' + target + '_')
    }
  }
  for (const [target, text] of [['ta', 'നന്ദി'], ['ml', 'நன்றி'], ['ta', 'நன்றி നന്ദി'], ['hi', 'நன்றி']]) {
    expect((await handle(req({ action: 'speak', target, text }))).status).toBe(400)
  }
  expect(request).toHaveBeenCalledTimes(16)
})

test('the browser carries the Tamil course on WAV and synthesis requests', async () => {
  const signal = new AbortController().signal
  const fetcher = vi.fn()
  vi.stubGlobal('fetch', fetcher)
  try {
    fetcher.mockResolvedValueOnce(Response.json({ transcript: 'ஒரு டீ' }))
    await expect(transcribe(clip, signal, 'ta')).resolves.toBe('ஒரு டீ')
    expect(fetcher.mock.calls[0][1].headers).toMatchObject({ 'x-karka-target': 'ta', 'content-type': 'audio/wav' })
    fetcher.mockResolvedValueOnce(Response.json({ transcript: 'ഒരു ചായ' }))
    await expect(transcribe(clip, signal, 'ta')).rejects.toThrow(unclear)
    fetcher.mockResolvedValueOnce(Response.json({ audio: Buffer.from(await clip.arrayBuffer()).toString('base64') }))
    await expect(synthesize('ஒரு டீ', signal, 0, 'ta')).resolves.toMatch(/^data:audio\/wav;base64,/)
    expect(JSON.parse(fetcher.mock.calls[2][1].body)).toMatchObject({ action: 'speak', target: 'ta', mission: 0 })
    await expect(synthesize('ഒരു ചായ', signal, 0, 'ta')).rejects.toThrow()
    expect(fetcher).toHaveBeenCalledTimes(3)
  } finally { vi.unstubAllGlobals() }
})

test('does not leak provider errors or malformed responses', async () => {
  for (const [status, code] of [[401, 'provider_auth'], [402, 'insufficient_credits'], [429, 'busy'], [500, 'provider_failure']] as const) {
    const handle = createHandler({ gatewayToken, apiKey, request: async () => new Response(apiKey, { status }) })
    expect(await (await handle(req(turn))).json()).toEqual({ error: code })
  }
  const invalid = createHandler({ gatewayToken, apiKey, request: async () => Response.json({}) })
  expect((await invalid(req(turn))).status).toBe(502)
  expect((await invalid(req(speech))).status).toBe(502)
  expect((await invalid(req(clip))).status).toBe(422)
})

test('bounds per-worker attempts before contacting the provider', async () => {
  const request = vi.fn()
  const handle = createHandler({ apiKey, gatewayToken, request })
  for (let i = 0; i < 45; i++) expect((await handle(req({ action: 'health' }))).status).toBe(200)
  expect((await handle(req(turn))).status).toBe(429)
  expect(request).not.toHaveBeenCalled()
})
