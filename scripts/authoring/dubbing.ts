import type { Course } from '../../supabase/functions/tea/languages.ts'
import { dubbingLocale, type Caption } from '../../src/services/cinema.ts'
import { AuthoringError } from './local.ts'
import { authoringMicros, reserveAuthoring, type Reserve } from './budget.ts'

const endpoint = 'https://api.sarvam.ai/dubbing/jobs'
export const maxWav = 10_000_000
const maxVtt = 64_000
const jobPattern = /^[a-zA-Z0-9_-]{1,120}$/

export function settings(course: Course) {
  return {
    src_lang: 'en-IN', target_langs: [dubbingLocale(course)],
    num_speakers: 1, voice_cloning: false, voice_id: 'ishita', editor_flow: false,
    export_options: ['audio_vocals', 'vtt'], job_name: 'KARKA-' + course,
  }
}

export function wavDuration(wav: Buffer, source = false) {
  const invalid = () => new AuthoringError('Expected a short 16-bit PCM WAV with audible speech.')
  // Latin-1 preserves high bits in chunk IDs. ASCII decoding would mask them.
  if (wav.length < 44 || wav.length > maxWav || wav.toString('latin1', 0, 4) !== 'RIFF' ||
      wav.toString('latin1', 8, 12) !== 'WAVE' || wav.readUInt32LE(4) + 8 !== wav.length) throw invalid()
  let rate = 0, frame = 0, length = 0, audibleSamples = 0
  for (let offset = 12; offset < wav.length;) {
    if (offset + 8 > wav.length) throw invalid()
    const type = wav.toString('latin1', offset, offset + 4)
    const size = wav.readUInt32LE(offset + 4)
    const pos = offset + 8
    if (pos + size + (size % 2) > wav.length) throw invalid()
    if (type === 'fmt ') {
      if (rate || size < 16 || (source && size !== 16) ||
          wav.readUInt16LE(pos) !== 1 || wav.readUInt16LE(pos + 14) !== 16) throw invalid()
      const channels = wav.readUInt16LE(pos + 2), hz = wav.readUInt32LE(pos + 4)
      if (channels < 1 || channels > (source ? 1 : 2) || hz < 8000 || hz > 48000) throw invalid()
      frame = 2 * channels
      rate = frame * hz
      if (wav.readUInt32LE(pos + 8) !== rate || wav.readUInt16LE(pos + 12) !== frame) throw invalid()
    } else if (type === 'data') {
      if (length || !rate || !size || size % frame) throw invalid()
      length = size
      for (let i = pos; i < pos + size; i += 2)
        if (Math.abs(wav.readInt16LE(i)) > 128) audibleSamples++
    } else if (source) throw new AuthoringError('Export the narration as mono PCM with all metadata removed.')
    offset = pos + size + (size % 2)
  }
  // Reject silence and isolated clicks. Listening is still required to
  // establish speech, speaker count, intelligibility and narration rights.
  if (audibleSamples < rate / 4 || length / rate < 20 || length / rate > 50) throw invalid()
  return length / rate
}

// Reviewers can split or join cues before publication. Each line represents
// one speaking turn and drives the corresponding actor and English subtitle.
export function readVtt(text: string): Caption[] {
  const [header, ...blocks] = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim().split(/\n\s*\n/)
  if (header.trim() !== 'WEBVTT' || !blocks.length) throw new AuthoringError('Expected WebVTT subtitles.')
  function seconds(timestamp: string) {
    if (!/^(?:00:)?00:[0-5]\d\.\d{3}$/.test(timestamp)) throw new AuthoringError('Check VTT timestamps.')
    return Number(timestamp.split(':').at(-1))
  }
  return blocks.map(block => {
    const rows = block.split('\n')
    if (/^\d+$/.test(rows[0])) rows.shift()
    const times = rows.shift()?.split(' --> ')
    if (times?.length !== 2) throw new AuthoringError('Expected one timestamp pair per VTT cue.')
    const [start, end] = times
    return { start: seconds(start), end: seconds(end), native: rows.join(' ').trim() }
  })
}

function signed(link: unknown) {
  if (typeof link !== 'string') throw new AuthoringError('Missing signed media URL.')
  const url = new URL(link)
  if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash || !url.search ||
      !(/^[a-z0-9]+\.blob\.core\.windows\.net$/.test(url.hostname) ||
        url.hostname === 'api.sarvam.ai' && url.pathname.startsWith('/dubbing/')))
    throw new AuthoringError('Unrecognised media host. Verify storage with Sarvam before continuing.')
  return url
}

async function bytes(response: Response, max: number) {
  if (!response.body || Number(response.headers.get('content-length')) > max) throw Error('Invalid body')
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return Buffer.concat(chunks, size)
    size += value.byteLength
    if (size > max) { await reader.cancel(); throw Error('Oversized body') }
    chunks.push(value)
  }
}

type ExportRow = {
  target_language: string; export_type: string; status: string; is_stale: boolean; download_url?: string
}

// The only API client in the authoring tool. No browser endpoint, automatic
// create retries or credentials on signed storage requests.
export function studioClient(key: string, request = fetch, pause = () => new Promise<void>(r => setTimeout(r, 15_000)),
  reserve?: Reserve) {
  if (!key?.trim()) throw new AuthoringError('Configure the private Sarvam key for the authoring process.')
  async function call(url: string | URL, init: RequestInit = {}) {
    const result = await request(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(45_000) })
    if (!result.ok) throw new AuthoringError('Dubbing request failed (HTTP ' + result.status + '). Check the private job before retrying.')
    return result
  }
  async function api(path: string, body?: object) {
    const result = await call(endpoint + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'api-subscription-key': key, 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    })
    const response = JSON.parse((await bytes(result, 256_000)).toString('utf8'))
    if (!response.data || response.status && response.status !== 'success') throw Error('Unexpected response')
    return response.data
  }
  async function create(course: Course, wav: Buffer, remember: (id: string) => void) {
    if (!Buffer.isBuffer(wav) || wav.length > maxWav) throw new AuthoringError('Invalid dubbing source.')
    const source = Buffer.from(wav)
    const options = settings(course)
    // The single reservation covers this job's create, upload and start.
    // Keep the exact validated bytes even if the caller reuses its buffer.
    const micros = authoringMicros('studio', wavDuration(source, true), options)
    await reserveAuthoring('studio', micros, reserve)
    const { job_id: id, upload_url: upload } = await api('', options)
    if (typeof id !== 'string' || !jobPattern.test(id)) throw Error('Invalid job')
    remember(id)
    await call(signed(upload), {
      method: 'PUT', headers: { 'content-type': 'audio/wav', 'x-ms-blob-type': 'BlockBlob' },
      body: new Uint8Array(source),
    })
    const started = await api('/' + id + '/start', {})
    if (started.job_id !== undefined && started.job_id !== id) throw Error('Mismatched job')
    return id
  }

  async function collect(course: Course, id: string, progress: (percent: number) => void) {
    if (!jobPattern.test(id)) throw Error('Invalid job')
    const target = dubbingLocale(course)
    let exported = false
    const deadline = Date.now() + 600_000
    for (let attempt = 0; attempt < 40 && Date.now() < deadline; attempt++) {
      if (attempt) await pause()
      if (!exported) {
        const info = await api('/' + id + '/live-status')
        if (info.job_id !== id) throw Error('Mismatched job')
        if (Number.isFinite(info.progress) && info.progress >= 0 && info.progress <= 100) progress(info.progress)
        if (['queued', 'in_progress'].includes(info.status)) continue
        if (!['completed', 'partial_failure'].includes(info.status))
          throw new AuthoringError('The job did not complete. Check its status in Content Studio.')
        exported = true
      }
      const result = await api('/' + id + '/export-status?limit=100')
      if (result.job_id !== undefined && result.job_id !== id) throw Error('Mismatched job')
      const rows: ExportRow[] = result.exports
      if (!Array.isArray(rows)) throw Error('Invalid exports')
      const [audio, captions] = settings(course).export_options.map(format => {
        const current = rows.filter(r => r.target_language === target && r.export_type === format && r.is_stale === false)
        if (current.length > 1) throw new AuthoringError('Multiple current exports. Check the job in Content Studio.')
        const [row] = current
        if (row?.status === 'failed') throw new AuthoringError('An export failed. Check the job in Content Studio.')
        return row?.status === 'completed' ? signed(row.download_url) : undefined
      })
      if (!audio || !captions) continue
      const wav = await bytes(await call(audio), maxWav)
      const vtt = await bytes(await call(captions), maxVtt)
      wavDuration(wav)
      if (!/^\uFEFF?WEBVTT\b/.test(vtt.toString('utf8'))) throw Error('Invalid captions')
      return { wav, vtt }
    }
    throw new AuthoringError('Polling paused. Resume collection using the saved job without a new upload.')
  }
  return { create, collect }
}
