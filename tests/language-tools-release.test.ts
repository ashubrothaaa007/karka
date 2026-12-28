import { assistanceReady, dictate } from '../src/services/assistance'
import { encodeWave } from '../src/services/recording'
import { diaryType, topics } from '../supabase/functions/tea/assistance'
import { assistanceHeader, assistanceMode } from '../supabase/functions/tea/credits'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import gateway from '../api/tea'
import { translate as translateText } from '../src/services/tools'
import { languageToolsHeader, languageToolsMode, speechHeader, speechMode } from '../supabase/functions/tea/credits'
import { languages, type Course } from '../supabase/functions/tea/languages'
import { createSpeechHandler } from '../supabase/functions/tea/speechHandler'

const host = 'karka.example'
const origin = 'https://' + host
const ref = 'b'.repeat(20)
const edgeURL = 'https://' + ref + '.supabase.co/functions/v1/tea'
const rpc = 'https://' + ref + '.supabase.co/rest/v1/rpc/'
const authURL = 'https://' + ref + '.supabase.co/auth/v1/user'
const account = {
  id: '12345678-1234-1234-1234-123456789012', is_anonymous: false,
  email: 'learner@example.invalid', email_confirmed_at: '2026-12-27T10:00:00Z',
}
const publicKey = 'sb_publishable_offline_fixture'
const bearer = 'fictional-learner-'.repeat(2)
const auth = vi.fn<() => Promise<Response>>()
const getSession = vi.fn()
vi.mock('../src/services/cloud', () => ({ client: { auth: { getSession } } }))
const limiter = origin + '/.well-known/vercel/rate-limit-api/karka-voice'
const token = 'test'.repeat(16)
const network = vi.fn<typeof fetch>()
const backend = vi.fn<typeof fetch>()
const png = new Blob([Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64',
)], { type: 'image/png' })
const translate = { action: 'translate', target: 'ta', text: 'Tea', direction: 'fromEnglish' }
const upload = { 'x-karka-consent': 'yes', 'x-karka-target': 'te' }
const text = 'ఇడ్లీ ₹80\nదోసె ₹60\nటీ ₹20'
const translation = 'Idli ₹80\nDosa ₹60\nTea ₹20'
const study = { action: 'study', target: 'te', text, translation }

function send(input: object = { action: 'health' }, headers: Record<string, string> = {}, signedIn = true) {
  return gateway.fetch(new Request(origin + '/api/tea', {
    method: 'POST', headers: {
      host, origin, 'x-karka-client': 'lesson', 'x-real-ip': '192.0.2.3',
      ...(signedIn ? { authorization: 'Bearer ' + bearer } : {}),
      'content-type': input instanceof Blob ? input.type : 'application/json',
      [speechHeader]: 'browser-controlled', [languageToolsHeader]: languageToolsMode, ...headers,
    }, body: input instanceof Blob ? input : JSON.stringify(input),
  }))
}

function setup(edgeMode: string) {
  const edge = createSpeechHandler({
    KARKA_LANGUAGE_TOOLS: edgeMode, KARKA_LESSON_GATEWAY_TOKEN: token, KARKA_LESSON_API_KEY: 'lesson-fixture',
    KARKA_BUDGET_PROJECT_REF: ref, KARKA_BUDGET_SERVICE_KEY: 'sb_secret_' + 'offline'.repeat(4),
  }, backend)
  network.mockReset().mockImplementation(async (url, init) => {
    if (url === limiter) return new Response(null, { status: 204 })
    if (url === authURL) return auth()
    if (url === rpc + 'karka_kili_session') return Response.json(-1)
    if (url === edgeURL) return edge(new Request(url, init))
    throw Error('Unexpected destination')
  })
}

beforeEach(() => {
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-28T00:00Z'))
  for (const [name, value] of Object.entries({
    NODE_ENV: 'production', VERCEL_ENV: 'production', KARKA_APP_ORIGIN: origin,
    KARKA_LESSON_MODE: speechMode, KARKA_LANGUAGE_TOOLS: languageToolsMode,
    KARKA_SUPABASE_PROJECT_REF: ref, KARKA_LESSON_GATEWAY_TOKEN: token,
    KARKA_AGENT_PUBLISHABLE_KEY: publicKey, VITE_SUPABASE_SYNC_ENABLED: 'true',
    VERCEL_AUTOMATION_BYPASS_SECRET: '', RATE_LIMIT_SECRET: '',
  })) vi.stubEnv(name, value)
  backend.mockReset().mockRejectedValue(Error('Unexpected network use'))
  auth.mockReset().mockImplementation(async () => Response.json(account))
  getSession.mockReset().mockResolvedValue({ data: { session: { user: account, access_token: bearer } } })
  setup(languageToolsMode)
  vi.stubGlobal('fetch', network)
})
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks() })

test.each([['', languageToolsMode], [languageToolsMode, ''], ['true', 'true']])(
  'an unmatched gateway (%s) or Edge (%s) keeps tools off despite a browser header', async (gatewayMode, edgeMode) => {
    vi.stubEnv('KARKA_LANGUAGE_TOOLS', gatewayMode)
    setup(edgeMode)
    backend.mockResolvedValueOnce(Response.json(true))
    expect(await (await send()).json()).toEqual({ ready: true })
    for (const blocked of [await send(translate), await send(png, upload), await send(study)]) {
      expect(blocked.status).toBe(503)
      expect(await blocked.json()).toEqual({ error: 'budget_blocked' })
    }
    expect(backend.mock.calls.map(([url]) => url)).toEqual([rpc + 'karka_lesson_ready'])
  },
)

test('only a ready metered Edge can advertise the extra public capability', async () => {
  backend.mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(false))
  expect(await (await send()).json()).toEqual({ ready: true, languageTools: true })
  expect(await (await send()).json()).toEqual({ ready: false })
  vi.stubEnv('VERCEL_ENV', 'preview')
  expect(await (await send()).json()).toEqual({ ready: false })
  expect(backend.mock.calls.map(([url]) => url)).toEqual(Array(2).fill(rpc + 'karka_lesson_ready'))
  expect(auth).not.toHaveBeenCalled()
})

test('a missing server publishable key leaves tools off, with ordinary speech still available', async () => {
  vi.stubEnv('KARKA_AGENT_PUBLISHABLE_KEY', '')
  backend.mockResolvedValueOnce(Response.json(true))
  expect(await (await send()).json()).toEqual({ ready: true })
  expect((await send(translate)).status).toBe(503)
  expect(auth).not.toHaveBeenCalled()
  expect(backend.mock.calls.map(([url]) => url)).toEqual([rpc + 'karka_lesson_ready'])
})

test('all tool routes reject missing or malformed identity before Edge, including document polling', async () => {
  for (const denied of [
    await send(translate, {}, false), await send(png, upload, false), await send(study, {}, false),
    await send({ action: 'scan', target: 'te', ticket: 'fictional' }, {}, false),
    await send(translate, { authorization: 'Bearer malformed' }),
  ]) expect(denied.status).toBe(401)
  expect(auth).not.toHaveBeenCalled()
  expect(network.mock.calls.every(([url]) => url === limiter)).toBe(true)
  expect(backend).not.toHaveBeenCalled()
})

test('Auth must confirm a non-anonymous email account before any reservation', async () => {
  for (const identity of [
    { ...account, email_confirmed_at: null }, { ...account, is_anonymous: true },
    { ...account, email: '' }, { ...account, id: '' }, {},
  ]) {
    auth.mockResolvedValueOnce(Response.json(identity))
    expect((await send(translate)).status).toBe(401)
  }
  auth.mockResolvedValueOnce(new Response(null, { status: 401 }))
  expect((await send(study)).status).toBe(401)
  auth.mockRejectedValueOnce(Error('private'))
  const failed = await send(png, upload)
  expect(failed.status).toBe(503)
  expect(await failed.json()).toEqual({ error: 'unavailable' })
  expect(backend).not.toHaveBeenCalled()
  expect(network.mock.calls.every(([url]) => url === limiter || url === authURL)).toBe(true)
})

test('a verified email cannot replace consent or Kili quota on a session translation', async () => {
  const scope = { 'x-karka-session': '2026-12-28/' + account.id, 'x-karka-mode': 'free' }
  expect((await send(translate, scope)).status).toBe(400)
  const denied = await send(translate, { ...scope, 'x-karka-consent': 'yes' })
  expect(denied.status).toBe(429)
  expect(await denied.json()).toEqual({ error: 'kili_daily_limit' })
  expect(network.mock.calls.map(([url]) => url)).toEqual([limiter, authURL, limiter, authURL, rpc + 'karka_kili_session'])
  expect(backend).not.toHaveBeenCalled()
})

test('the cloud client sends its current bearer only to the same-origin gateway and never falls back to guest', async () => {
  const signal = new AbortController().signal
  const result = languages.ta.menu[0]
  network.mockResolvedValueOnce(Response.json({ translation: result }))
  expect(await translateText('Tea', 'ta', 'fromEnglish', signal)).toBe(result)
  const [url, init] = network.mock.calls[0]
  expect(url).toBe('/api/tea')
  expect(init).toMatchObject({ redirect: 'error', mode: 'same-origin', credentials: 'omit' })
  expect(new Headers(init?.headers).get('authorization')).toBe('Bearer ' + bearer)
  getSession.mockResolvedValueOnce({ data: { session: null } })
  await expect(translateText('Tea', 'ta', 'fromEnglish', signal)).rejects.toThrow()
  expect(network).toHaveBeenCalledTimes(1)
})

test('activation preserves consent, product restrictions, rate limits and the pricing stop', async () => {
  expect((await send(png, { 'x-karka-target': 'te' })).status).toBe(400)
  expect((await send({ action: 'retryHint', target: 'te' })).status).toBe(503)
  expect((await send({ action: 'relatedPhrases', target: 'te' })).status).toBe(503)
  expect(await (await send({ action: 'assistance' })).json()).toEqual({ prism: false, embeddings: false, dictate: false })
  network.mockResolvedValueOnce(new Response(null, { status: 429 }))
  expect((await send(translate)).status).toBe(429)
  vi.mocked(Date.now).mockReturnValue(Date.parse('2027-01-01T00:00:00+05:30'))
  expect((await send(translate)).status).toBe(503)
  expect((await send(png, upload)).status).toBe(503)
  expect(backend).not.toHaveBeenCalled()
})

test.each(Object.keys(languages) as Course[])('reserves before Mayura and strips private data in %s', async target => {
  const result = languages[target].menu[0]
  backend.mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json({
    translated_text: result, private: token,
  }))
  const response = await send({ ...translate, target }, { cookie: 'private', [languageToolsHeader]: 'wrong' })
  expect(await response.json()).toEqual({ translation: result })
  expect(network.mock.calls.map(([url]) => url)).toEqual([limiter, authURL, edgeURL])
  const verify = network.mock.calls[1][1]
  expect(verify).toMatchObject({ method: 'GET', credentials: 'omit', cache: 'no-store', redirect: 'error' })
  expect(verify?.body).toBeUndefined()
  expect(verify?.headers).toEqual({ authorization: 'Bearer ' + bearer, apikey: publicKey })
  const headers = new Headers(network.mock.calls[2][1]?.headers)
  expect(headers.has('cookie')).toBe(false)
  expect(headers.has('authorization')).toBe(false)
  expect(headers.has('apikey')).toBe(false)
  expect(headers.get(languageToolsHeader)).toBe(languageToolsMode)
  expect(headers.get(speechHeader)).toBe(token)
  expect(backend.mock.calls.map(([url]) => url)).toEqual([rpc + 'karka_reserve_credits', 'https://api.sarvam.ai/translate'])
  expect(backend.mock.calls.every(([, init]) => !new Headers(init?.headers).has('authorization'))).toBe(true)
  expect(JSON.parse(String(backend.mock.calls[0][1]?.body))).toMatchObject({ p_product: 'translate', p_micros: 2_000_000 })
})

test('a denied reservation stops every billable operation before provider dispatch', async () => {
  backend.mockImplementation(async () => Response.json(false))
  for (const blocked of [await send(translate), await send(png, upload), await send(study)]) {
    expect(blocked.status).toBe(503)
    expect(await blocked.json()).toEqual({ error: 'budget_blocked' })
  }
  expect(backend.mock.calls.map(([url]) => url)).toEqual(Array(3).fill(rpc + 'karka_reserve_credits'))
  expect(backend.mock.calls.map(([, init]) => JSON.parse(String(init?.body)))).toMatchObject([
    { p_product: 'translate', p_micros: 2_000_000 },
    { p_product: 'document', p_micros: 10_000_000 },
    { p_product: 'chat', p_micros: 1_400_000 },
  ])
})

test('ticketed scans charge once, poll for free and reserve separately for translation and study', async () => {
  const job = { job_id: '019ff577-91b7-7dde-b128-c5f418d06881', status: 'pending' }
  const done = { ...job, status: 'completed' }
  const model = {
    roman: 'Idli ₹80\nDose ₹60\nTee ₹20', explanation: 'Tee means tea.', menu: true,
    words: [{ native: 'ఇడ్లీ', roman: 'idli', en: 'idli' }, { native: 'టీ', roman: 'tee', en: 'tea' }],
  }
  for (const payload of [
    true, job, { ...job, status: 'running' }, done,
    { ...done, type: 'digitise', documents: [{
      status: 'completed', page_count: 1, partial: false, warnings: [],
      pages: [{ status: 'completed', page_num: 1, blocks: [{ text, layout_tag: 'paragraph', reading_order: 1 }] }],
    }] },
    true, { translated_text: translation }, true, { choices: [{ message: { content: JSON.stringify(model) } }] },
  ]) backend.mockResolvedValueOnce(Response.json(payload))
  const issued = await (await send(png, upload)).json()
  expect(issued).toEqual({ status: 'pending', ticket: expect.any(String) })
  const scan = { action: 'scan', target: 'te', ticket: issued.ticket }
  expect((await send({ ...scan, target: 'hi' })).status).toBe(400)
  expect(await (await send(scan)).json()).toEqual({ status: 'pending' })
  expect(await (await send(scan)).json()).toEqual({ status: 'complete', text, truncated: false })
  expect(await (await send({ action: 'translate', target: 'te', direction: 'toEnglish', text })).json()).toEqual({ translation })
  expect(await (await send(study)).json()).toMatchObject({ study: { words: model.words } })
  vi.mocked(Date.now).mockReturnValue(Date.now() + 10 * 60_000)
  expect((await send(scan)).status).toBe(400)
  expect(backend.mock.calls.map(([url, init]) => url === rpc + 'karka_reserve_credits'
    ? JSON.parse(String(init?.body)).p_product : init?.method)).toEqual([
    'document', 'POST', 'GET', 'GET', 'GET', 'translate', 'POST', 'chat', 'POST',
  ])
})

const assistanceFlags = { prism: true, embeddings: true, dictate: true }
const noFlags = { prism: false, embeddings: false, dictate: false }
const hint = { action: 'retryHint', target: 'ta', mission: 0, step: 0, story: true }
const phrases = { ...hint, action: 'relatedPhrases' }
const note = new Blob([encodeWave(new Float32Array(16000).fill(.25))], { type: diaryType })
const noteHeaders = { 'x-karka-purpose': 'diary', 'x-karka-target': 'ta', 'x-karka-consent': 'yes' }
const probe = { action: 'assistance' }
const enableAssist = () => vi.stubEnv('KARKA_ASSISTANCE_MODE', assistanceMode)

test('only the metered production gateway can negotiate assistance with a ready Edge', async () => {
  vi.stubEnv('KARKA_ASSISTANCE_MODE', '')
  expect(await (await send(probe, { [assistanceHeader]: assistanceMode })).json()).toEqual(noFlags)
  expect((await send(hint, { [assistanceHeader]: assistanceMode })).status).toBe(503)
  expect(backend).not.toHaveBeenCalled()
  enableAssist()
  backend.mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(false))
  expect(await (await send(probe, {}, false)).json()).toEqual(assistanceFlags)
  expect(await (await send(probe)).json()).toEqual(noFlags)
  expect(backend.mock.calls.map(([url]) => url)).toEqual([rpc+'karka_lesson_ready', rpc+'karka_lesson_ready'])
  expect(auth).not.toHaveBeenCalled()
  vi.stubEnv('VERCEL_ENV','preview')
  expect(await (await send(probe)).json()).toEqual(noFlags)
  expect((await send(note, noteHeaders)).status).toBe(503)
})

test('missing tool opt-in, missing identity, extraneous private text and unconsented clips fail closed',async () => {
  enableAssist()
  for (const input of [hint, phrases, note]) {
    expect((await send(input, input === note ? noteHeaders : {}, false)).status).toBe(401)
  }
  expect((await send(note, { ...noteHeaders, 'x-karka-consent':'no' })).status).toBe(400)
  expect((await send({ ...hint, text:'private reply' })).status).toBe(400)
  expect((await send({ ...phrases, history:[] })).status).toBe(400)
  expect(auth).not.toHaveBeenCalled()
  setup('')
  expect(await (await send(probe)).json()).toEqual(noFlags)
  expect((await send(hint)).status).toBe(503)
  expect((await send(note, noteHeaders)).status).toBe(503)
  expect(backend).not.toHaveBeenCalled()
})

test('all three assistance products stop on a denied reservation or expired pricing', async () => {
  enableAssist()
  backend.mockImplementation(async () => Response.json(false))
  for (const input of [hint, phrases, note])
    expect((await send(input, input === note ? noteHeaders : {})).status).toBe(503)
  expect(backend.mock.calls.map(([url]) => url)).toEqual(Array(3).fill(rpc+'karka_reserve_credits'))
  expect(backend.mock.calls.map(([,init]) => JSON.parse(String(init?.body)))).toMatchObject([
    { p_product:'prism', p_micros:140000 }, { p_product:'embeddings', p_micros:500000 },
    { p_product:'dictate', p_micros:500000 },
  ])
  vi.mocked(Date.now).mockReturnValue(Date.parse('2027-01-01T00:00:00+05:30'))
  expect(await (await send(probe)).json()).toEqual(noFlags)
  expect((await send(phrases)).status).toBe(503)
  expect((await send(note,noteHeaders)).status).toBe(503)
  expect(backend).toHaveBeenCalledTimes(3)
})

test('verified learners get a hint, phrase indices and editable note through the production routes', async () => {
  enableAssist()
  const probabilities=Object.fromEntries(topics.map(t => [t,t==='quantity'?1:0]))
  const decision={ model:'sarvam-prism', answers:{ hint:{ type:'choice', choice:'quantity', confidence:1, probabilities } } }
  backend.mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(decision))
    .mockResolvedValueOnce(Response.json(true)).mockImplementationOnce(async (_,init) => {
      const { input }=JSON.parse(String(init?.body))
      const data=input.map((_:string,index:number)=>({ index, embedding:[1,...Array(767).fill(0)] }))
      return Response.json({ model:'embeddinggemma-2', data })
    }).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json({
      text:'One tea please', degraded:null, private:'redacted',
    }))
  expect(await (await send(hint)).json()).toEqual({topic:'quantity'})
  expect((await (await send(phrases)).json()).indices).toHaveLength(3)
  expect(await (await send(note,noteHeaders)).json()).toEqual({text:'One tea please',degraded:false})
  expect(auth).toHaveBeenCalledTimes(3)
  expect(backend.mock.calls.map(([url]) => url)).toEqual(['systemone','embeddings','dictate'].flatMap(path =>
    [rpc+'karka_reserve_credits','https://api.sarvam.ai/v2/'+path]))
  for(const [url,init] of network.mock.calls) if(url === edgeURL) {
    const headers = new Headers(init?.headers)
    expect(headers.get(assistanceHeader)).toBe(assistanceMode)
    expect(headers.has('authorization')).toBe(false)
  }
})

test('Dictate uses same-origin session authentication even after a cached availability result', async () => {
  const signal = new AbortController().signal
  network.mockResolvedValueOnce(Response.json(assistanceFlags))
    .mockResolvedValueOnce(Response.json({text:'One tea please',degraded:false}))
  expect(await assistanceReady(signal,true)).toEqual(assistanceFlags)
  expect(await dictate(note,'ta',signal)).toEqual({text:'One tea please',degraded:false})
  const [url, init] = network.mock.calls[1]
  expect(url).toBe('/api/tea')
  expect(init).toMatchObject({redirect:'error',credentials:'omit',mode:'same-origin'})
  expect(new Headers(init?.headers).get('authorization')).toBe('Bearer '+bearer)
  getSession.mockResolvedValue({ data:{session:null} })
  expect(await assistanceReady(signal)).toEqual(noFlags)
  await expect(dictate(note,'ta',signal)).rejects.toThrow()
  expect(network).toHaveBeenCalledTimes(2)
})
