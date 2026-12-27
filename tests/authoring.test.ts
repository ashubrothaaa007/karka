import { describe, expect, test } from 'vitest'
import { recordingPlan, recordingQuote, reviewedTrack } from '../scripts/authoring/studio'
import { readVtt, settings, studioClient, wavDuration } from '../scripts/authoring/dubbing'
import { authoringMicros, type Reserve } from '../scripts/authoring/budget'
import { cowork } from '../scripts/authoring/cowork'
import { reviewPack, reviewReport, reviewerRevision } from '../scripts/authoring/review'
import { courses, type Course } from '../src/data/destinations'
import { shortFilm } from '../src/data/cityArcade'
import { dubPosition, validDub } from '../src/services/cinema'

// Structural fixtures, never uploaded. A synthetic pulse, no voices.
function wav(seconds = 35) {
  const n = seconds * 16_000
  const b = Buffer.alloc(44 + n)
  b.write('RIFF'); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22)
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32)
  b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n, 40)
  b.fill(5, 44, 44 + 8000)
  return b
}
function vtt(course: Course) {
  const stamp = (i: number) => '00:00:' + String(i * 5).padStart(2, '0') + '.000'
  return 'WEBVTT\n\n' + shortFilm(course).frames.map((f,i) =>
    [i + 1, stamp(i) + ' --> ' + stamp(i + 1), f.native].join('\n'),
  ).join('\n\n')
}

describe.each(courses)('%s local film authoring', course => {
  test('keeps the story, disables cloning, checks the reviewed language and follows cue times', () => {
    const plan = recordingPlan(course)
    expect(plan.options).toMatchObject({
      src_lang: 'en-IN', target_langs: [course === 'od' ? 'or-IN' : course + '-IN'],
      num_speakers: 1, voice_id: 'ishita', voice_cloning: false, editor_flow: false,
      export_options: ['audio_vocals', 'vtt'],
    })
    expect(plan.estimatedINR).toBe(course === 'ta' ? 30 : 23.34)
    const { dub } = reviewedTrack(course, wav(plan.seconds), vtt(course))
    const film = shortFilm(course)
    expect(validDub(dub, course, film)).toBe(true)
    expect(validDub({ ...dub, source: [] }, course, film)).toBe(false)
    for (const key of ['speaker', 'native', 'roman', 'meaning']) {
      const source = dub.source.map((frame, i) => i ? frame : { ...frame, [key]: 'old wording' })
      expect(validDub({ ...dub, source }, course, film)).toBe(false)
    }
    expect(validDub({ ...dub, checks: dub.checks.slice(1) }, course, film)).toBe(false)
    expect(validDub({ ...dub, approved: false }, course, film)).toBe(false)
    expect(validDub(dub, course === 'ta' ? 'te' : 'ta', film)).toBe(false)
    expect(dubPosition(dub, 5)).toEqual({ frame: 1, text: film.frames[1].native })
    expect(dubPosition(dub, 1).frame).toBe(0)
    expect(dubPosition(dub, plan.seconds).text).toBe('')
    expect(() => reviewedTrack(course, wav(plan.seconds), vtt(course).replace(film.frames[0].native, 'wrong language'))).toThrow()
    expect(() => reviewedTrack(course, wav(plan.seconds), vtt(course) + '\u202e')).toThrow()
  })

  test('builds a deterministic public review request with interview, orders, film, questions and listening', () => {
    const { rows, message, revision } = reviewPack(course)
    expect(reviewPack(course).revision).toBe(revision)
    expect(new Set(rows.map(r => r.id)).size).toBe(rows.length)
    for (const id of ['interview-1', 'tea-1', 'ride-1', 'order-1', 'bus-1', 'market-1', 'meal-1', 'subtitle-1', 'check-3',
      'listening-3', 'game-auto-1', 'game-order-3', 'game-bridge-2', 'vocabulary-6'])
      expect(rows.some(row => row.id === id)).toBe(true)
    expect(JSON.parse(message).areas).toContain('culture')
    expect(message).not.toMatch(/api[_-]?key|credentials|learner|transcript|wallet|profile|@|https?:/i)
  })
})

test('the minimum-length pilot covers the entire Kochi script and binds the exact recording, settings and quote', () => {
  const plan = recordingPlan('ml', true)
  expect(plan.seconds).toBe(20)
  expect(plan.script.map(turn => turn.words)).toEqual(shortFilm('ml').frames.map(frame => frame.meaning))
  expect(plan.script.map(turn => turn.start)).toEqual([0, 2, 6, 9, 12, 14, 16])
  expect(plan.script.at(-1)?.end).toBe(plan.seconds)
  expect(() => recordingPlan('ta', true)).toThrow()
  const audio = wav(20)
  const { quote, revision } = recordingQuote('ml', audio, true)
  expect(quote).toMatchObject({ seconds: 20, estimatedINR: 13.34, reservedCredits: 40 })
  expect(recordingQuote('ta', wav(45)).quote).toMatchObject({ seconds: 45, estimatedINR: 30, reservedCredits: 40 })
  expect(recordingQuote('ml', audio).revision).not.toBe(revision)
  audio.writeInt16LE(500, 102)
  expect(recordingQuote('ml', audio, true).revision).not.toBe(revision)
  expect(() => recordingQuote('ml', wav(21), true)).toThrow()
  expect(() => recordingQuote('ml', wav(19), true)).toThrow()
  audio.fill(0, 44)
  audio.writeInt16LE(1000, 102)
  expect(() => recordingQuote('ml', audio, true)).toThrow()
})

test('Cowork execution fails before CLI or login access even with approval flags', async () => {
  await expect(cowork(['run','te','a'.repeat(64),'--verified-cowork-reviewer','--approved-single-run']))
    .rejects.toThrow('Cowork runs are disabled')
})

test('an unknown Studio charge or malformed audio cannot spend or reach a provider', async () => {
  const options = settings('ml')
  for (const seconds of [NaN, Infinity, 0, 19.99, 50.01])
    expect(() => authoringMicros('studio', seconds, options)).toThrow()
  for (const overrides of [{ target_langs: ['ml-IN', 'ta-IN'] }, { editor_flow: true }, { num_speakers: 2 },
    { voice_cloning: true }, { voice_id: 'unknown' }])
    expect(() => authoringMicros('studio', 20, { ...options, ...overrides })).toThrow()
  for (const seconds of [20, 35, 45, 50]) expect(authoringMicros('studio', seconds, options)).toBe(40_000_000)
  let attempts = 0
  const client = studioClient('fixture', async () => { attempts++; throw Error() }, undefined,
    async () => { attempts++; return true })
  const disguised = wav()
  disguised[36] |= 128 // An ASCII decoder alone would accept this as a data chunk.
  const invalidRate = wav()
  invalidRate.writeUInt32LE(32000, 28)
  for (const bytes of [disguised, invalidRate, wav(51), Buffer.alloc(240), Buffer.from('ftypmp4')])
    await expect(client.create('ml', bytes, () => {})).rejects.toThrow()
  expect(attempts).toBe(0)
})

test('unavailable or ambiguous ledger responses prevent every Studio request and job callback', async () => {
  const failures: Reserve[] = [async () => false, async () => { throw Error('internal') },
    async () => 'true' as unknown as boolean]
  for (const reserve of failures) {
    let attempts = 0
    const client = studioClient('fixture', async () => { attempts++; throw Error() }, undefined, reserve)
    await expect(client.create('ml', wav(), () => { attempts++ })).rejects.toThrow('shared Sarvam budget')
    expect(attempts).toBe(0)
  }
})

test('job creation and signed storage are isolated and polling waits for both current exports', async () => {
  const seen: string[] = []
  const store = 'https://sample.blob.core.windows.net/files/'
  const id = 'dub_fixture'
  const source = wav()
  const reservations: [string,number][] = []
  let jobs = 0, attempts = 0
  const request: typeof fetch = async (input, init) => {
    expect(reservations).toEqual([['studio', 40_000_000]])
    const url = new URL(String(input)), headers = new Headers(init?.headers)
    seen.push(url.pathname)
    expect(init?.redirect).toBe('error')
    if (url.origin === 'https://api.sarvam.ai') {
      expect(headers.get('api-subscription-key')).toBe('fixture')
      const result = (data: object) => Response.json({ status: 'success', data })
      if (url.pathname.endsWith('/jobs')) {
        expect(JSON.parse(String(init?.body))).toEqual(settings('ml'))
        return result({ job_id: id, upload_url: store + 'upload?sig=x' })
      }
      if (url.pathname.endsWith('/start')) return result({ job_id: id })
      if (url.pathname.endsWith('/live-status'))
        return result({ job_id: id, status: jobs++ ? 'completed' : 'queued' })
      expect(url.searchParams.get('limit')).toBe('100')
      return result({ exports: [
        { target_language: 'ta-IN', export_type: 'vtt', status: 'completed', is_stale: false, download_url: store + 'other?sig=x' },
        { target_language: 'ml-IN', export_type: 'vtt', status: 'completed', is_stale: true, download_url: store + 'old?sig=x' },
        { target_language: 'ml-IN', export_type: 'audio_vocals', status: 'completed', is_stale: false, download_url: store + 'wav?sig=x' },
        { target_language: 'ml-IN', export_type: 'vtt', status: attempts++ ? 'completed' : 'in_progress', is_stale: false, download_url: store + 'vtt?sig=x' },
      ] })
    }
    expect(headers.has('api-subscription-key')).toBe(false)
    if (url.pathname.endsWith('upload')) {
      expect(init?.method).toBe('PUT')
      expect(headers.get('x-ms-blob-type')).toBe('BlockBlob')
      expect(Buffer.from(init?.body as Uint8Array).equals(wav())).toBe(true)
      return new Response(null, { status: 201 })
    }
    return new Response(url.pathname.endsWith('wav') ? new Uint8Array(wav()) : vtt('ml'))
  }
  const api = studioClient('fixture', request, async () => {}, async (product, micros) => {
    expect(seen).toEqual([])
    reservations.push([product,micros])
    source.fill(0) // The approved upload must use the previously validated copy.
    return true
  })
  expect(await api.create('ml', source, saved => expect(saved).toBe(id))).toBe(id)
  const pair = await api.collect('ml', id, () => {})
  expect(wavDuration(pair.wav)).toBe(35)
  expect(readVtt(pair.vtt.toString())).toHaveLength(7)
  expect(attempts).toBe(2)
  expect(seen.filter(path => path.startsWith('/files'))).toEqual(['/files/upload','/files/wav','/files/vtt'])
})

test('rejects unsafe upload URLs, failed jobs, malformed input and overlapping cues', async () => {
  let calls = 0
  const client = studioClient('fixture', async () => {
    calls++
    return Response.json({ data: { job_id: 'dub_fixture', status: 'failed', upload_url: 'http://localhost/test?sig=x' } })
  }, undefined, async () => true)
  await expect(client.create('ml', wav(), () => {})).rejects.toThrow()
  expect(calls).toBe(1)
  await expect(client.collect('ml', 'dub_fixture', () => {})).rejects.toThrow()
  await expect(client.collect('ml', '../', () => {})).rejects.toThrow()
  expect(calls).toBe(2)
  expect(() => wavDuration(Buffer.alloc(16))).toThrow()
  expect(() => wavDuration(wav(51))).toThrow()
  expect(() => reviewedTrack('ml', wav(), vtt('ml').replace('00:00:05.000', '00:00:06.000'))).toThrow()
  expect(() => readVtt(vtt('ml').replace(' --> ', ' --> 00:00:01.500 --> '))).toThrow()
})

test('no media transfer for a mismatched job or ambiguous export', async () => {
  const job_id = 'dub_fixture'
  const current = { target_language: 'ml-IN', export_type: 'vtt', status: 'completed', is_stale: false,
    download_url: 'https://sample.blob.core.windows.net/file?test=1' }
  const audio = { ...current, export_type: 'audio_vocals' }
  for (const result of [{ job_id: 'other', exports: [current, audio] }, { job_id, exports: [current, current, audio] }]) {
    let calls = 0
    const client = studioClient('fixture', async input => {
      calls++
      expect(new URL(String(input)).origin).toBe('https://api.sarvam.ai')
      return Response.json({ data: calls === 1 ? { job_id, status: 'completed' } : result })
    })
    await expect(client.collect('ml', job_id, () => {})).rejects.toThrow()
    expect(calls).toBe(2)
  }
})

test('a Cowork review is pinned to the agent and exact public pack and excludes configured tools', () => {
  const id = 'ag_fixture', pack = reviewPack('te')
  const rev = reviewerRevision(id, { id }, { tools: [] }, pack.revision)
  expect(reviewerRevision(id, { id }, { tools: [] }, reviewPack('ta').revision)).not.toBe(rev)
  expect(() => reviewerRevision(id, { id, is_managed: true }, { tools: [] }, pack.revision)).toThrow()
  expect(() => reviewerRevision(id, { id }, { settings: { connectors: ['email'] } }, pack.revision)).toThrow()
  expect(() => reviewerRevision(id, { id: 'ag_other' }, { tools: [] }, pack.revision)).toThrow()
  for (const extra of [{ agent_id: 'ag_other' }, { origin: 'Managed Agent' }, { isCowork: false }, { draft_version: 1 }])
    expect(() => reviewerRevision(id, { id, ...extra }, { tools: [] }, pack.revision)).toThrow()
  expect(() => reviewerRevision(id, { id }, { settings: { enabledTools: ['web'] } }, pack.revision)).toThrow()
})

test('only a complete Cowork CLI stream can yield structured pending suggestions for known rows', () => {
  const stream = (row: string, issue = 'A little formal') => JSON.stringify({ type: 'done',
    final_output: JSON.stringify({ findings: [{ row, area: 'grammar', issue, suggestion: 'Use a polite greeting.', confidence: 'high' }] }),
  })
  const result = reviewReport('te', '{"type":"start"}\n' + stream('interview-1'))
  expect(JSON.parse(result.json).findings[0].status).toBe('pending human review')
  const original = reviewPack('te').rows.find(row => row.id === 'interview-1')!
  expect(JSON.parse(result.json).findings[0].original).toEqual(original)
  expect(result.report).toContain('Tell me a little about yourself.')
  expect(result.report).toContain('Use a polite greeting.')
  expect(result.report).toContain('pending human review')
  expect(() => reviewReport('te', stream('missing'))).toThrow()
  expect(() => reviewReport('te', stream('interview-1', 'https://invalid.example'))).toThrow()
  expect(() => reviewReport('te', stream('interview-1', '\u202eReport'))).toThrow()
  expect(() => reviewReport('te', '{"type":"start"}')).toThrow()
})
