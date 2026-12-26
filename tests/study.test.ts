import { expect, test, vi } from 'vitest'
import { matchesTurn, missions, missionsFor } from '../src/data/missions'
import { units, unitsFor, vocabulary, vocabularyFor } from '../src/data/vocabulary'
import { complete, dateKey, newGame, recordAttempt, switchCourse, upgradeGame, validGame, type Game } from '../src/services/game'
import {
  achievements, advanceNode, bestStreak, dailyGoals, dailyNode, dueWords, finishLesson,
  nextReview, pathNodes, recentDays, recommended, skills, status, studyWord, type Kind,
} from '../src/services/study'

test('each unit has five unique words with a real example, translation and playable sentence', () => {
  expect(units.length).toBe(missions.length)
  expect(new Set(vocabulary.map(w => w.id)).size).toBe(vocabulary.length)
  for (const { words, mission, phrase } of units) {
    expect(words).toHaveLength(5)
    for (const w of words) {
      expect(w.example.ml).toContain(w.ml)
      expect(w.ta).toMatch(/[\u0b80-\u0bff]/)
      expect(w.en).toBeTruthy()
    }
    const turn = missions[mission].turns[phrase]
    expect(turn.reply.ml.split(' ').length).toBeGreaterThan(1)
    expect(matchesTurn(turn, turn.reply.roman)).toBe(true)
  }
})

test('a visit is not a correct answer and a missed word stays in revision', () => {
  const id = vocabulary[0].id
  const opened = studyWord(newGame(), id, undefined, 10)
  expect(status(opened.words[id])).toBe('New')
  expect(dueWords(opened)).toEqual([])
  const missed = studyWord(opened, id, false, 20)
  expect(dueWords(missed)).toEqual([vocabulary[0]])
  const retried = studyWord(missed, id, true, 30)
  expect(status(retried.words[id], 31)).toBe('Review')
  const mastered = studyWord(retried, id, true, 40)
  expect(status(mastered.words[id], 41)).toBe('Mastered')
  expect(status(mastered.words[id], nextReview(mastered.words[id]))).toBe('Review')
})

function task(game: Game, kind: Kind, daily = false, index = 0) {
  const node = daily ? dailyNode(game) : pathNodes(game)[index].find(n => n.kind === kind)!
  for (let step = node.step; step < node.total; step++) {
    if (kind === 'listen') game = studyWord(game, unitsFor(game.course)[index].words[step].id, true)
    game = advanceNode(game, node, step, daily)
  }
  return game
}

function mission(game: Game, index = 0) {
  for (const [step, turn] of missionsFor(game.course)[index].turns.entries()) {
    game = recordAttempt(game, {
      mission: index, step, source: 'conversation', time: Date.now(), prompt: turn.owner.ml, reply: turn.reply.ml,
      spoken: false, live: false, passed: true, feedback: turn.tip,
    })
    game.steps[index] = step
  }
  return complete(game, index)
}

test('path checkpoints survive reloads, reject locked steps and skip duplicate requests', () => {
  const game = newGame()
  expect(recommended(game).kind).toBe('words')
  expect(pathNodes(game)[1][0].lock).toContain(missions[0].title)
  expect(task(game, 'listen').path).toEqual({})
  const first = pathNodes(game)[0][0]
  const progress = advanceNode(game, first, 0)
  expect(advanceNode(progress, first, 0)).toBe(progress)
  const loaded = upgradeGame(JSON.parse(JSON.stringify(progress)))!
  expect(recommended(loaded)).toMatchObject({ kind: 'words', state: 'progress', step: 1 })
  expect(recommended(task(loaded, 'words')).kind).toBe('listen')
})

test.each(['ta','ml'] as const)('%s units connect to the correct NPC, require every activity and pay each chest once', (course) => {
  let game = switchCourse(newGame(), course)
  for (let index = 0; index < unitsFor(course).length; index++) {
    for (const kind of ['words', 'listen', 'build', 'speak'] as const) game = task(game, kind, false, index)
    expect(task(game, 'challenge', false, index).path).toEqual(game.path)
    expect(finishLesson(game, index)).toBe(game)
    game = mission(game, index)
    expect(pathNodes(game)[index].find(n => n.kind === 'npc')?.done).toBe(true)
    const ready = task(game,'challenge',false,index)
    expect(recommended(ready)).toMatchObject({ kind: 'chest', index })
    const done = finishLesson(ready, index)
    expect(done.xp - ready.xp).toBe(100)
    expect(done.coins - ready.coins).toBe(20)
    expect(achievements(done).find(b => b.label === 'First chest')?.earned).toBe(true)
    const restored = JSON.parse(JSON.stringify(done))
    expect(validGame(restored)).toBe(true)
    expect(finishLesson(restored, index)).toBe(restored)
    game = restored
  }
  expect(game.lessons.length).toBe(8)
  expect(game.conversations).toBe(8)
  expect(game.coinsEarned).toBe(game.coins)
  expect(game.lessons).toEqual(unitsFor(course).map(u => u.id))
  expect(achievements(game).find(b => b.label === (course === 'ta' ? 'Chennai stories' : 'Kochi stories'))?.earned).toBe(true)
  expect(dailyGoals(game).map(goal => goal.count)).toEqual([40, expect.any(Number), 8, 1])
})

test('switching cities preserves both study tracks, keeps weak words private and caps the shared daily reward', () => {
  let chennai = switchCourse(newGame(), 'ta')
  const tea = vocabularyFor('ta')[0].id
  chennai = studyWord(chennai, tea, false)
  chennai = task(chennai, 'words')
  chennai = task(chennai, 'challenge', true)
  expect(chennai.xp).toBe(30)
  expect(dueWords(chennai).map(w => w.ml)).toEqual(['டீ'])
  const kochi = switchCourse(chennai, 'ml')
  expect(kochi.words).toEqual({})
  expect(dueWords(kochi)).toEqual([])
  expect(recommended(kochi)).toMatchObject({kind: 'words', course: 'ml', step: 0})
  expect(dailyNode(kochi).step).toBe(0)
  expect(advanceNode(kochi, pathNodes(chennai)[0][0], 0)).toBe(kochi)
  expect(studyWord(kochi, tea, true)).toBe(kochi)
  const trained = task(kochi, 'challenge', true)
  expect(trained).toMatchObject({xp: 30, coins: 5})
  const restored = switchCourse(upgradeGame(JSON.parse(JSON.stringify(trained)))!, 'ta')
  expect(dailyNode(restored).done).toBe(true)
  expect(recommended(restored)).toMatchObject({kind: 'listen', course: 'ta'})
  expect(dueWords(restored).map(w => w.ml)).toEqual(['டீ'])
  expect(restored.xp).toBe(30)
})

test('a challenge pays once per day, and incorrect or repeated vocabulary never inflates daily goals', () => {
  const empty = newGame()
  const word = units[0].words[0].id
  const wrong = studyWord(empty, word, false)
  expect(dailyGoals(wrong)[0].count).toBe(0)
  expect(pathNodes(wrong)[0].at(-1)?.kind).toBe('review')
  const one = studyWord(studyWord(wrong,word,true),word,true)
  expect(dailyGoals(one)[0].count).toBe(1)
  const done = task(one, 'challenge', true)
  expect(done).toMatchObject({ xp: 30, coins: 5, coinsEarned: 5 })
  expect(task(done, 'challenge', true)).toBe(done)
  expect(done.daily[dateKey()].challenge).toBe(1)
  const replay = mission(mission(done))
  expect(replay.daily[dateKey()].conversations).toBe(2)
  expect(replay.xp).toBe(30 + missions[0].xp)
  expect(complete(replay, 0)).toBe(replay)
})

test('old earned lessons remain completed and rewards stay claimed after upgrading', () => {
  const legacy: Partial<Game> = { ...newGame(), lessons: ['kochi-0'], xp: 100, coins: 20 }
  delete legacy.path
  delete legacy.daily
  delete legacy.coinsEarned
  delete legacy.conversations
  const restored = upgradeGame(legacy)!
  expect(pathNodes(restored)[0].filter(n => n.done).map(n => n.kind)).toEqual(['words','listen','build','speak','chest'])
  expect(finishLesson(restored,0)).toBe(restored)
  expect(restored.coinsEarned).toBe(20)
  expect(restored.daily).toEqual({})
})

test('best streak counts real consecutive days, even at the year boundary', () => {
  const game = { ...newGame(), activity: { '2025-12-31': 4, '2026-01-02': 2, '2026-01-01': 8, '2026-01-05': 1 } }
  expect(bestStreak(game)).toBe(3)
  expect(bestStreak(newGame())).toBe(0)
})

test('one bonus per day survives a refresh and resets at the next local date', () => {
  try {
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59))
    const paid = task(newGame(), 'challenge', true)
    const loaded = upgradeGame(JSON.parse(JSON.stringify(paid)))!
    expect(task(loaded, 'challenge', true).xp).toBe(30)
    vi.setSystemTime(new Date(2027, 0, 1, 0, 1))
    expect(dailyGoals(loaded)[3].count).toBe(0)
    expect(dailyNode(loaded).step).toBe(0)
    const newDay = task(loaded, 'challenge', true)
    expect(newDay).toMatchObject({ xp: 60, coins: 10, coinsEarned: 10 })
    expect(Object.keys(newDay.daily)).toEqual(['2026-12-31', '2027-01-01'])
  } finally { vi.useRealTimers() }
})

test('a speech failure never counts as an attempt, daily sentence or skill score', () => {
  const game = newGame()
  const silence = { time: 1, mission: 0, prompt: 'test', reply: 'No speech detected', spoken: true,
    live: true, passed: false, score: 0, ratings: { intent: 0 }, feedback: '' }
  expect(recordAttempt(game, silence)).toBe(game)
  expect(dailyGoals(game)[1].count).toBe(0)
  expect(skills([silence])).toEqual([])
  expect(skills([{ ...silence, reply: 'A different answer' }])).toEqual([{ skill: 'intent', score: 0 }])
})

test('weekly activity spans year boundaries, ignores unrelated dates and invents no scores', () => {
  const recent = recentDays({ '2025-12-30': 4, '2026-01-02': 3, '2025-12-20': 9 }, new Date(2026, 0, 2))
  expect(recent.map(d => d.count)).toEqual([0, 0, 0, 4, 0, 0, 3])
  expect(skills([])).toEqual([])
  const entry = { time: 20, mission: 2, prompt: 'test', reply: 'hi', spoken: true, live: true, passed: false, feedback: '' }
  expect(skills([{ ...entry, ratings: { intent: 2, grammar: 1 } }, { ...entry, ratings: { intent: 1, grammar: 0 } },
    { ...entry, live: false, ratings: { intent: 0 } }])).toEqual([{ skill: 'grammar', score: 25 }, { skill: 'intent', score: 75 }])
})
