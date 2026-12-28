import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import gateway from '../api/tea'
import { courses, type Course } from '../src/data/destinations'
import { kiliCues } from '../src/data/kili'
import { loadCourse } from '../src/data/loadCourse'
import { askKili } from '../src/services/kili'
import { kiliStatus, newKiliSession } from '../src/services/kiliSession'
import { encodeWave } from '../src/services/recording'
import { evaluate, synthesize, transcribe } from '../src/services/voice'
import { validateAssessment, weights } from '../supabase/functions/tea/contract'
import { speechHeader, speechMode } from '../supabase/functions/tea/credits'
import type { KiliRequest } from '../supabase/functions/tea/kili'
import { missionsFor } from '../supabase/functions/tea/serverMissions'
import { createSpeechHandler } from '../supabase/functions/tea/speechHandler'
import { storyMission } from '../supabase/functions/tea/story'

// Run the real client, gateway and metered Edge together. The identity, firewall,
// database responses and model output are fixtures. No fetch falls through.
const host = 'karka.example'
const origin = 'https://' + host
const ref = 'a'.repeat(20)
const account = 'https://' + ref + '.supabase.co'
const quota = account + '/rest/v1/rpc/karka_kili_session'
const edgeURL = account + '/functions/v1/tea'
const ledgerRef = 'b'.repeat(20)
const reserve = 'https://' + ledgerRef + '.supabase.co/rest/v1/rpc/karka_reserve_credits'
const limiter = origin + '/.well-known/vercel/rate-limit-api/karka-voice'
const provider = 'https://api.sarvam.ai/'
const chat = provider + 'v1/chat/completions'
const owner = '12345678-1234-1234-1234-123456789012'
const bearer = 'fictional-user-'.repeat(3)
const publicKey = 'sb_publishable_offline_fixture'
const config = {
  KARKA_LESSON_GATEWAY_TOKEN: 'fixture'.repeat(8), KARKA_LESSON_API_KEY: 'lesson-fixture',
  KARKA_BUDGET_PROJECT_REF: ledgerRef, KARKA_BUDGET_SERVICE_KEY: 'sb_secret_' + 'offline'.repeat(4),
}
const signal = new AbortController().signal
const clip = encodeWave(new Float32Array(16000).fill(.25))
const audio = Buffer.from(await clip.arrayBuffer()).toString('base64')

vi.mock('../src/services/cloud', () => ({
  client: { auth: { getSession: async () => ({ data: { session: { user: { id: owner }, access_token: bearer } } }) } },
}))

beforeEach(() => {
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-28T10:00Z'))
  for (const [name, value] of Object.entries({
    NODE_ENV: 'production', VERCEL_ENV: 'production', KARKA_APP_ORIGIN: origin,
    KARKA_LESSON_MODE: speechMode, KARKA_SUPABASE_PROJECT_REF: ref,
    KARKA_LESSON_GATEWAY_TOKEN: config.KARKA_LESSON_GATEWAY_TOKEN,
    KARKA_AGENT_PUBLISHABLE_KEY: publicKey, VITE_SUPABASE_SYNC_ENABLED: 'true',
    VERCEL_AUTOMATION_BYPASS_SECRET: '', RATE_LIMIT_SECRET: '',
  })) vi.stubEnv(name, value)
})
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks() })

function route(answer: object, transcript?: string, remaining = 2) {
  const calls: string[] = []
  const network = vi.fn<typeof fetch>(async (url, init): Promise<Response> => {
    calls.push(String(url))
    const headers = new Headers(init?.headers)
    if (url === '/api/tea') {
      headers.set('origin', origin)
      headers.set('host', host)
      headers.set('x-real-ip', '192.0.2.22')
      headers.set('cookie', 'fixture=private-cookie')
      return gateway.fetch(new Request(origin + url, { ...init, headers }))
    }
    if (url === limiter) return new Response(null, { status: 204 })
    if (url === quota) return Response.json(JSON.parse(String(init?.body)).p_action === 'status' ? 3 : remaining)
    if (url === edgeURL) return edge(new Request(url, init))
    if (url === reserve) return Response.json(true)
    if (url === chat) return Response.json({ choices: [{ message: { content: JSON.stringify(answer) } }] })
    if (url === provider + 'speech-to-text') return Response.json({ transcript })
    if (url === provider + 'text-to-speech') return Response.json({ audios: [audio] })
    throw Error('Unexpected destination')
  })
  const edge: ReturnType<typeof createSpeechHandler> = createSpeechHandler(config, network)
  vi.stubGlobal('fetch', network)
  const sent = (url: string) => network.mock.calls.filter(([to]) => to === url).map(([, init]) => init!)
  return { calls, sent }
}

function kiliTurn(target: Course) {
  const [first, second] = kiliCues(target, 'shopping')
  const input: KiliRequest = { action: 'kili', mode: 'shopping', consent: true, target, difficulty: 'Guided',
    prompt: first.line.native, learner: first.example.native, recent: [], accepted: 0 }
  return {
    input,
    output: { line: second.line, expression: first.example, note: 'Good work.', engaged: true, closing: false },
  }
}

test.each(courses)('%s · NPC and story use their own assessment context and separate 105B reservations', async target => {
  for (const story of [false, true]) {
    const mission = story ? storyMission(target, 4) : missionsFor(target)[4]
    const [turn, next] = mission.turns
    const { reply } = turn
    const answer = {
      ...(target === 'ml' ? { ml: next.owner.ml, learnerMl: reply.ml } : { native: next.owner.ml, learnerNative: reply.ml }),
      intent: 'met', roman: next.owner.roman, en: next.owner.en, ta: next.owner.ta, learnerRoman: reply.roman,
      explanationEn: reply.en, explanationTa: reply.ta, vocabularyEn: reply.en, vocabularyTa: reply.ta,
      meaningEn: reply.en, meaningTa: reply.ta, suggestion: reply.ml, suggestionRoman: reply.roman,
      suggestionEn: reply.en, suggestionTa: reply.ta, score: 999, xp: 123,
      parts: Object.keys(weights).map(name => ({ name, issue: 'none', reasonEn: reply.en, reasonTa: reply.ta })),
    }
    const { calls, sent } = route(answer)
    const result = await evaluate(4, 0, reply.ml, [], signal, 'Guided', target, story)
    expect(validateAssessment(result, target)).toBe(true)
    expect(result).toMatchObject({ score: 100, target, ml: next.owner.ml, learnerMl: reply.ml })
    expect(result.parts).toHaveLength(5)
    expect(result).not.toHaveProperty('xp')
    expect(calls).toEqual(['/api/tea', limiter, edgeURL, reserve, chat])
    expect(JSON.parse(String(sent(reserve)[0].body))).toMatchObject({ p_product: 'chat', p_micros: 1_400_000 })
    const request = JSON.parse(String(sent(chat)[0].body))
    expect(request.model).toBe('sarvam-105b')
    const scene = JSON.parse(request.messages[1].content)
    expect(scene).toMatchObject({ learner: reply.ml, prompt: turn.owner.ml, objective: turn.goal, nextLine: next.owner.ml })
    expect(scene.situation).toBe(story ? mission.objective : undefined)
  }
})

test.each(courses)('%s · Kili checks the same account session before each metered clip, reply and playback', async target => {
  await loadCourse(target)
  const { input, output } = kiliTurn(target)
  const { calls, sent } = route(output, input.learner)
  const state = await kiliStatus(signal)
  expect(state).toMatchObject({ owner, remaining: 3 })
  const update = vi.fn()
  const blocked = vi.fn()
  const session = newKiliSession(state.owner, target, input.mode, update, blocked)
  const learner = await transcribe(clip, signal, target, session)
  expect(learner).toBe(input.learner)
  expect(await askKili({ ...input, learner }, signal, session)).toEqual(output)
  expect(await synthesize(output.line.native, signal, undefined, target, session)).toContain(audio)
  expect(update.mock.calls).toEqual([[2], [2], [2]])
  expect(blocked).not.toHaveBeenCalled()
  const endpoints = [provider + 'speech-to-text', chat, provider + 'text-to-speech']
  const admission = ['/api/tea', limiter, quota]
  expect(calls).toEqual([...admission, ...endpoints.flatMap(url => [...admission, edgeURL, reserve, url])])
  for (const [i, init] of sent(quota).entries()) {
    const headers = new Headers(init.headers)
    expect(headers.get('authorization')).toBe('Bearer ' + bearer)
    expect(headers.get('apikey')).toBe(publicKey)
    expect(JSON.parse(String(init.body))).toEqual(i === 0
      ? { p_action: 'status', p_session: '', p_course: '', p_mode: '' }
      : { p_action: 'turn', p_session: session.id, p_course: target, p_mode: input.mode })
  }
  const grants = sent(reserve).map(init => JSON.parse(String(init.body)))
  expect(new Set(grants.map(g => g.p_request)).size).toBe(3)
  expect(grants.map(g => [g.p_product, g.p_micros])).toEqual([['stt', 500_000], ['chat', 1_400_000], ['tts', 2_000_000]])
  for (const url of [edgeURL, reserve, ...endpoints]) {
    for (const init of sent(url)) {
      const headers = new Headers(init.headers)
      for (const field of ['authorization', 'cookie', 'x-karka-guest', 'x-karka-session', 'x-karka-mode', 'x-karka-consent'])
        expect(headers.has(field)).toBe(false)
      const forwarded = JSON.stringify([Object.fromEntries(headers),
        init.body instanceof FormData ? Object.fromEntries(init.body) : String(init.body)])
      for (const value of [session.id, owner, bearer, publicKey, 'private-cookie']) expect(forwarded).not.toContain(value)
      expect(headers.has(speechHeader)).toBe(url === edgeURL)
      expect(headers.has('apikey')).toBe(url === reserve)
      expect(headers.has('api-subscription-key')).toBe(endpoints.includes(url))
    }
  }
})

test('Kili refuses absent consent, a guest and exhausted quota before any reservation', async () => {
  const { input, output } = kiliTurn('ta')
  const { calls } = route(output, input.learner, -1)
  const session = newKiliSession(owner, 'ta', input.mode, vi.fn(), vi.fn())
  const headers = await session.authorize(signal)
  const post = (scope: Record<string, string>, consent = true) => gateway.fetch(new Request(origin + '/api/tea', {
    method: 'POST', body: JSON.stringify({ ...input, consent }),
    headers: { host, origin, 'x-real-ip': '192.0.2.22', 'x-karka-client': 'lesson', 'content-type': 'application/json',
      ...scope },
  }))
  const guest: Record<string, string> = { ...headers, 'x-karka-guest': owner }
  delete guest.authorization
  expect((await post(headers, false)).status).toBe(400)
  expect((await post({ ...headers, 'x-karka-consent': 'no' })).status).toBe(400)
  expect((await post({ ...headers, 'x-karka-guest': owner })).status).toBe(400)
  expect((await post(guest)).status).toBe(401)
  expect((await post(headers)).status).toBe(429)
  expect(calls).toEqual([limiter, limiter, limiter, limiter, quota])
})
