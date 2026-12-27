import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { courses, destinations } from '../src/data/destinations'
import { welcomeCaption, welcomes } from '../src/data/narration/welcomes'

test('only Chennai has a welcome pair and prompts for the tea and auto lessons', () => {
  expect(courses.filter(course => welcomes[course])).toEqual(['ta'])
  expect(Object.keys(welcomes.ta!.prompts)).toEqual(['0', '1'])
  expect(welcomes.ta!.prompts[0]).toContain('தேநீர்')
  expect(welcomes.ta!.prompts[1]).toContain('ஆட்டோ')
})

// A public checkout has neither recording. A partial local pair must still fail.
const hasExport = ['en', 'ta'].some(lang => existsSync('src/data/narration/chennai-intro-' + lang + '.wav'))
if (!hasExport) {
  test('the published welcome has both transcripts and no private audio references', () => {
    const { english, local } = welcomes.ta!
    expect(english.url).toBe('')
    expect(local.url).toBe('')
    expect(english.cues[0][1]).toContain('Welcome to Chennai')
    expect(local.cues[0][1]).toContain('சென்னைக்கு')
  })
} else test('the supplied English and revised Tamil exports stay byte-for-byte intact', () => {
  const digest = (lang: string) => createHash('sha256')
    .update(readFileSync('src/data/narration/chennai-intro-' + lang + '.wav')).digest('hex')
  expect(digest('en')).toBe('be7bfbff3c28c06fa182e2e2f5f3f5bfffcc21d91e1bc6cd12ef904f56c3b1a6')
  expect(digest('ta')).toBe('2e228bb36f0560cfa6bc29e24f605dc2dd2d3f33556614eca5609d22567729d6')
})

test('each track uses its own cue starts, including after a seek or restart', () => {
  const { english, local, seconds } = welcomes.ta!
  expect(welcomeCaption(english, 2)).toContain('I am Kili')
  expect(welcomeCaption(local, 2)).toContain('சென்னைக்கு')
  for (const track of [english, local]) {
    const script = track === english ? 'Latin' : destinations.ta.script
    expect(track.cues[0][0]).toBe(0)
    for (const [i, [at, text]] of track.cues.entries()) {
      expect(text).toMatch(new RegExp('\\p{Script=' + script + '}', 'u'))
      expect(at).toBeLessThan(seconds)
      expect(welcomeCaption(track, at)).toBe(text)
      if (i > 0) expect(welcomeCaption(track, at - .01)).toBe(track.cues[i - 1][1])
    }
    expect(welcomeCaption(track, 0)).toBe(track.cues[0][1])
  }
})
