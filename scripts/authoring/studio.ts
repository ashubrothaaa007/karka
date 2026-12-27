import { existsSync, lstatSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import '../../supabase/functions/tea/serverMissions.ts'
import { shortFilm } from '../../src/data/cityArcade.ts'
import type { Course } from '../../supabase/functions/tea/languages.ts'
import { dubbingLocale, validDub, type FilmDub } from '../../src/services/cinema.ts'
import { maxWav, readVtt, settings, studioClient, wavDuration } from './dubbing.ts'
import { AuthoringError, courseId, digest, failure, pretty, workspace } from './local.ts'
import { authoringMicros } from './budget.ts'
import { paidAuthoringReleased } from '../../supabase/functions/tea/release.ts'

// Leave the normal five-second pacing intact for every city. The optional
// Kochi pilot fits all seven existing turns into the minimum playback length.
const pilotTimes = [0, 2, 6, 9, 12, 14, 16, 20]
const estimate = (seconds: number) => Math.ceil(seconds * 4000 / 60) / 100

export function recordingPlan(course: Course, pilot = false) {
  const film = shortFilm(course)
  if (pilot && (course !== 'ml' || film.frames.length !== pilotTimes.length - 1))
    throw new AuthoringError('The short pilot is for the seven-turn Kochi film only.')
  const time = (i: number) => pilot ? pilotTimes[i] : i * 5
  const seconds = time(film.frames.length)
  return {
    title: film.title, seconds, estimatedINR: estimate(seconds),
    options: settings(course),
    narrator: 'One authorised adult reads both parts in English. Read the words only. Leave a pause between turns.',
    script: film.frames.map((f, i) => ({
      start: time(i), end: time(i + 1), character: f.speaker, words: f.meaning, expectedMeaning: f.native,
    })),
  }
}

export function recordingQuote(course: Course, wav: Buffer, pilot = false) {
  const plan = recordingPlan(course, pilot)
  const seconds = Math.ceil(wavDuration(wav, true))
  if (seconds > plan.seconds) throw new AuthoringError('Recording exceeds the planned duration. Shorten the source first.')
  const reservedCredits = authoringMicros('studio', seconds, plan.options) / 1_000_000
  const quote = { course, script: digest(pretty(plan)), recording: digest(wav), seconds,
    estimatedINR: estimate(seconds), reservedCredits }
  return { quote, revision: digest(pretty(quote)) }
}

export function reviewedTrack(course: Course, wav: Buffer, vtt: string) {
  const film = shortFilm(course)
  const dub: FilmDub = {
    approved: true, course, locale: dubbingLocale(course), source: film.frames, checks: film.checks,
    duration: wavDuration(wav), captions: readVtt(vtt),
  }
  if (!validDub(dub, course, film))
    throw new AuthoringError('Check timing, target script and one VTT cue per turn against the recording plan.')
  return { dub, revision: digest(digest(wav) + pretty(dub)) }
}

async function main() {
  const args = process.argv.slice(2)
  const pilot = args.at(-1) === '--pilot'
  if (pilot) args.pop()
  const [command, code, approval, consent] = args
  const course = courseId(code)
  const plan = recordingPlan(course, pilot)
  const script = digest(pretty(plan))
  if (command === 'plan') return console.log(pretty(plan))
  const files = workspace(course, 'studio')
  function client() {
    if (!paidAuthoringReleased) throw new AuthoringError('Content Studio requests are disabled for this release.')
    return studioClient(process.env.SARVAM_API_KEY ?? '')
  }
  let id: string
  if (command === 'quote' || command === 'submit') {
    const wav = files.read('source.wav', maxWav)
    const { quote, revision } = recordingQuote(course, wav, pilot)
    if (command === 'quote') return console.log(pretty({ ...quote, revision }))
    if (approval !== revision || consent !== '--authorised-media-and-spend')
      throw new AuthoringError('Require separate upload rights and spending approval for this exact quote.')
    const api = client()
    // Exclusive creation blocks double submission even if a response is lost.
    files.save('submission.json', pretty(quote))
    id = await api.create(course, wav, job => files.save('job.json', pretty({ job, script })))
  } else if (command === 'collect' && approval === '--approved-job') {
    const record = JSON.parse(files.read('job.json').toString('utf8'))
    if (record.script !== script || typeof record.job !== 'string') throw Error('Script mismatch')
    id = record.job
  } else if (command === 'review' || command === 'publish') {
    const record = JSON.parse(files.read('export.json').toString('utf8'))
    const wav = files.read('dub.wav', maxWav)
    if (record.script !== script || record.audio !== digest(wav)) throw Error('Stale export')
    const { dub, revision } = reviewedTrack(course, wav, files.read('review.vtt').toString('utf8'))
    if (command === 'review') return console.log(pretty({
      revision, cues: dub.captions.map((cue, i) => ({ ...plan.script[i], dubbed: cue })),
      questions: shortFilm(course).checks,
    }))
    if (approval !== revision || consent !== '--speaker-editor-and-rights-approved')
      throw new AuthoringError('The audio and subtitle revision needs human approval before publication.')
    const dir = fileURLToPath(new URL('../../src/data/dubs/', import.meta.url))
    mkdirSync(dir, { recursive: true })
    if (lstatSync(dir).isSymbolicLink() || existsSync(join(dir, course + '.json'))) throw Error('Invalid output')
    // Ship only the reviewed recording and its clean, bounded cue sheet.
    writeFileSync(join(dir, course + '.wav'), wav, { flag: 'wx' })
    writeFileSync(join(dir, course + '.json'), pretty(dub), { flag: 'wx' })
    return console.log('Approved local film assets added. Rebuild and check Story Cinema.')
  } else throw new AuthoringError('Use plan, quote, submit, collect, review or publish. See docs/AUTHORING.md.')
  const { wav, vtt } = await client().collect(course, id, percent => console.log('Dubbing progress ' + percent + '%'))
  files.save('dub.wav', wav)
  files.save('export.vtt', vtt)
  files.save('export.json', pretty({ script, audio: digest(wav), subtitles: digest(vtt) }))
  files.save('review.vtt', vtt)
  console.log('Private exports ready. Check dub.wav and edit review.vtt before review.')
}

if (import.meta.main) void main().catch(failure)
