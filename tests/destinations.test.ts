import { expect, test } from 'vitest'
import {
  complete,
  dateKey,
  equip,
  logDay,
  newGame,
  progressFor,
  recordAttempt,
  streak,
  switchCourse,
  upgradeGame,
  validGame,
  type Game,
} from '../src/services/game'
import { courses, destinations } from '../src/data/destinations'
import { missionsFor } from '../src/data/missions'
import { parseAssessment, weights } from '../supabase/functions/tea/contract'

function finishFirst(game: Game) {
  const m = missionsFor(game.course)[0]
  const i = m.turns.length - 1
  const g = recordAttempt(
    { ...game, steps: [i, ...game.steps.slice(1)] },
    {
      time: Date.now(),
      mission: 0,
      step: i,
      source: 'conversation',
      prompt: m.turns[i].owner.ml,
      reply: m.turns[i].reply.ml,
      passed: true,
      spoken: false,
      live: false,
      feedback: 'Met',
    },
  )
  return complete(g, 0)
}
test('ten real courses with English as a bridge only', () => {
  expect(courses).toEqual(['ta', 'ml', 'hi', 'te', 'kn', 'bn', 'mr', 'gu', 'pa', 'od'])
  expect(courses.map((id) => destinations[id].locale)).toEqual(courses.map(id => id + '-IN'))
  expect(newGame().language).toBe('en')
  expect(switchCourse(newGame(), 'ta').language).toBe('en')
})
test('a pre-course save migrates into Kochi without losing progress, preferences, or positions', () => {
  const original = finishFirst({
    ...newGame(),
    profileReady: true,
    name: 'அனு',
    avatar: 2,
    language: 'ta',
    discovered: [0],
    path: { '0.words': 3 },
    position: { ...newGame().position, yaw: 0.5 },
  })
  const raw = JSON.parse(JSON.stringify(original))
  for (const field of ['course', 'parked', 'sentences']) delete raw[field]
  const g = upgradeGame(raw)!
  expect(g).toEqual(original)
  const ta = switchCourse(g, 'ta')
  expect(ta).toMatchObject({
    name: 'அனு',
    avatar: 2,
    course: 'ta',
    language: 'en',
    history: [],
    steps: newGame().steps,
    completed: [],
    xp: 120,
    coins: 50,
    sentences: 0,
  })
  expect(progressFor(ta, 'ml')).toEqual(progressFor(g, 'ml'))
  expect(ta.position.yaw).toBe(0)
  expect(switchCourse(ta, 'ml')).toMatchObject(original)
})
test('a switch preserves local study state with shared rewards, inventory and activity', () => {
  const first = finishFirst(switchCourse(newGame(), 'ta'))
  const ta = equip(
    {
      ...first,
      discovered: [0],
      path: { '0.words': 5 },
      words: { tea: { correct: 1, attempts: 1, mastered: false, last: 1 } },
    },
    'lime',
  )
  const ml = switchCourse(ta, 'ml')
  expect(ml).toMatchObject({
    coins: 10,
    xp: 120,
    shirt: 'lime',
    words: {},
    completed: [],
    discovered: [],
    path: {},
    history: [],
  })
  expect(streak(ml)).toBe(1)
  const both = finishFirst(ml)
  const after = upgradeGame(JSON.parse(JSON.stringify(both)))!
  expect(after).toMatchObject({ course: 'ml', xp: 240, coins: 60, conversations: 1, sentences: 1 })
  const back = switchCourse(after, 'ta')
  expect(progressFor(back, 'ta')).toEqual(progressFor(ta, 'ta'))
  expect(back.history[0].reply).toMatch(/[அ-௿]/)
  expect(after.history[0].reply).toMatch(/[അ-ൿ]/)
  expect(switchCourse(back, 'ta')).toBe(back)
  expect(finishFirst(back)).toMatchObject({ coins: 60, xp: 240, coinsEarned: 100, completed: [0] })
  expect(finishFirst(switchCourse(back, 'ml'))).toMatchObject({ coins: 60, xp: 240, completed: [0] })
  expect(ml.daily[dateKey()].sentences).toBe(1)
  expect(after.daily[dateKey()].sentences).toBe(2)
})
test('same word IDs in different courses count separately toward shared daily goals', () => {
  const g = logDay(switchCourse(logDay(newGame(), 'words', 'bus'), 'ta'), 'words', 'bus')
  expect(g.daily[dateKey()].words).toEqual(['bus', 'ta/bus'])
  expect(logDay(g, 'words', 'bus')).toBe(g)
})
test('foreign parked balances cannot overwrite a wallet, malformed course state is rejected', () => {
  const g = switchCourse(newGame(), 'ta')
  expect(validGame({ ...g, course: 'en' })).toBe(false)
  expect(validGame({ ...g, parked: { ml: {} } })).toBe(false)
  expect(validGame({ ...g, parked: { ta: g.parked.ml } })).toBe(false)
  const tampered = JSON.parse(JSON.stringify(g))
  tampered.parked.ml.xp = 900
  expect(switchCourse(tampered, 'ml').xp).toBe(0)
})

test('legacy third-script coaching stays readable without entering a live tutor session', () => {
  const scene = missionsFor('ta')[0]
  const turn = scene.turns[3]
  const assessment = parseAssessment({
    ...scene.goodbye, intent: 'met', learnerMl: turn.reply.ml, learnerRoman: turn.reply.roman,
    suggestion: turn.reply.ml, suggestionRoman: turn.reply.roman, suggestionEn: turn.reply.en,
    meaningEn: turn.reply.en, missingEn: '', vocabularyEn: turn.tip,
    explanationEn: 'A polite thank-you.',
    parts: Object.keys(weights).map(name => ({ name, issue: 'none', reasonEn: 'Clear and natural.' })),
  }, 'ta')
  const original = finishFirst(switchCourse(newGame(), 'ta'))
  const older = { ...assessment, explanationEn: 'Nandri means thanks, like धन्यवाद in Hindi.' }
  const active = {
    ...original,
    history: [{ ...original.history[0], live: true, assessment: older, score: older.score, ratings: older.ratings }],
  }
  const parked = switchCourse(active, 'ml')
  for (const save of [active, parked]) {
    expect(validGame(save)).toBe(false)
    const restored = upgradeGame(save)!
    expect(validGame(restored)).toBe(true)
    expect(restored).toMatchObject({ course: save.course, xp: save.xp, coins: save.coins })
    const history = progressFor(restored, 'ta').history
    expect(history[0].assessment).toBeUndefined()
    expect(history[0].archivedAssessment).toEqual(older)
    expect(history[0].score).toBe(100)
    expect(progressFor(save, 'ta').history[0].assessment).toEqual(older)
    expect(upgradeGame(JSON.parse(JSON.stringify(restored)))).toEqual(restored)
  }
  for (const invalid of [{ ...older, score: 12 }, { ...older, target: 'hi' }, { ...older, ml: 'നന്ദി' }]) {
    expect(upgradeGame({ ...active, history: [{ ...active.history[0], assessment: invalid }] })).toBeNull()
  }
})
