import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import gateway from '../api/tea'
import issuer from '../api/voice-agent'
import { paidAuthoringReleased, paidLessonsReleased, voiceAgentsReleased } from '../supabase/functions/tea/release'

const host = 'karka.example'
const origin = 'https://' + host
const network = vi.fn<typeof fetch>()

function post(action: string, extra: Record<string, string> = {}) {
  return gateway.fetch(new Request(origin + '/api/tea', {
    method: 'POST',
    headers: { host, origin, 'x-karka-client': 'lesson', 'x-real-ip': '192.0.2.1',
      'sec-fetch-site': 'same-origin', 'content-type': 'application/json', ...extra },
    body: JSON.stringify({ action, target: 'ta' }),
  }))
}

beforeEach(() => {
  network.mockReset().mockRejectedValue(Error('No network allowed in the locked release'))
  vi.stubGlobal('fetch', network)
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('KARKA_APP_ORIGIN', origin)
  vi.stubEnv('KARKA_GATEWAY_TOKEN', 'fixture'.repeat(9))
  vi.stubEnv('KARKA_SUPABASE_PROJECT_REF', 'a'.repeat(20))
  vi.stubEnv('KARKA_BUDGET_PROJECT_REF', 'a'.repeat(20))
  vi.stubEnv('KARKA_BUDGET_SERVICE_KEY', 'sb_secret_' + 'offline'.repeat(4))
  vi.stubEnv('KARKA_VOICE_AGENTS_ENABLED', 'true')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

test('locked release answers only same-origin app capability probes without an upstream', async () => {
  vi.stubEnv('KARKA_GATEWAY_TOKEN', '')
  vi.stubEnv('KARKA_APP_ORIGIN', '')
  const health = await post('health')
  expect(health.status).toBe(200)
  expect(health.headers.get('cache-control')).toContain('no-store')
  expect(await health.json()).toEqual({ ready: false })
  expect(await (await post('assistance')).json()).toEqual({ prism: false, embeddings: false, dictate: false })
  expect((await post('health', { origin: 'https://other.example' })).status).toBe(403)
  expect((await post('health', { 'x-karka-client': '' })).status).toBe(403)
  expect((await post('health', { 'content-length': '513' })).status).toBe(413)
  expect(network).not.toHaveBeenCalled()
})

test('old deployment settings cannot send lesson text, files or audio, or use the ledger or Kili quota', async () => {
  expect(paidLessonsReleased).toBe(false)
  expect(paidAuthoringReleased).toBe(false)
  for (const action of ['reply', 'conversation', 'tip', 'speak', 'translate', 'scan', 'study',
    'retryHint', 'relatedPhrases', 'kili', 'kiliStatus', 'kiliEnd']) {
    const result = await post(action)
    expect(result.status).toBe(503)
    expect(await result.json()).toEqual({ error: 'budget_blocked' })
  }
  for (const type of ['audio/wav', 'audio/x-wav', 'application/pdf', 'image/png']) {
    expect((await post('health', { 'content-type': type, 'x-karka-consent': 'yes' })).status).toBe(503)
  }
  expect(network).not.toHaveBeenCalled()
})

test('production Voice Agents status and signing routes are unavailable before authentication or quota', async () => {
  expect(voiceAgentsReleased).toBe(false)
  for (const query of ['?status', '?route=orgs/karka/workspaces/city/apps/ta/url&interaction_type=call&version=3']) {
    const result = await issuer.fetch(new Request(origin + '/api/voice-agent' + query))
    expect(result.status).toBe(503)
    expect(await result.json()).toEqual({ enabled: false })
  }
  expect(network).not.toHaveBeenCalled()
})
