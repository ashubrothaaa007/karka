import { languages, type Course } from '../../supabase/functions/tea/languages.ts'
import type { shortFilm } from '../data/cityArcade.ts'

type Film = ReturnType<typeof shortFilm>
export type Caption = { start: number; end: number; native: string }
export type FilmDub = {
  course: Course
  locale: string
  approved: true
  source: Film['frames']
  checks: Film['checks']
  duration: number
  captions: Caption[]
}

export const dubbingLocale = (course: Course) => course === 'od' ? 'or-IN' : languages[course].locale

// Check again at playback. An older approved dub must disappear if the
// underlying dialogue changes or this course is missing its reviewed track.
export function validDub(raw: unknown, course: Course, film: Film): raw is FilmDub {
  const dub = raw as FilmDub
  if (!dub || dub.approved !== true || dub.course !== course || dub.locale !== dubbingLocale(course) ||
      !Number.isFinite(dub.duration) || dub.duration < 20 || dub.duration > 50 ||
      !Array.isArray(dub.captions) || dub.captions.length !== film.frames.length ||
      !Array.isArray(dub.checks) || JSON.stringify(dub.checks) !== JSON.stringify(film.checks) ||
      !Array.isArray(dub.source) || dub.source.length !== film.frames.length) return false
  const native = new RegExp('\\p{Script=' + languages[course].script + '}', 'u')
  return film.frames.every((frame, i) => {
    const cue = dub.captions[i]
    const source = dub.source[i]
    return !!source && frame.native === source.native && frame.roman === source.roman &&
      frame.speaker === source.speaker && frame.meaning === source.meaning &&
      !!cue && Number.isFinite(cue.start) && Number.isFinite(cue.end)
      && cue.start >= (i ? dub.captions[i - 1].end : 0) && cue.start < cue.end && cue.end <= dub.duration + .05
      && typeof cue.native === 'string' && cue.native.length <= 260 && native.test(cue.native)
      && !/[<>\p{Script=Latin}\p{Cc}\p{Bidi_Control}\p{Zl}\p{Zp}]/u.test(cue.native)
      && [...cue.native].every(c => !/\p{L}/u.test(c) || native.test(c))
  })
}

export function dubPosition(dub: FilmDub, seconds: number) {
  let frame = 0
  while (frame + 1 < dub.captions.length && seconds >= dub.captions[frame + 1].start) frame++
  const { start, end, native } = dub.captions[frame]
  return { frame, text: seconds >= start && seconds < end ? native : '' }
}
