import { describe, expect, test } from 'vitest'
import { courses, destinations, type Course } from '../src/data/destinations'
import { loadCourse } from '../src/data/loadCourse'
import { matchesTurn, missionsFor } from '../src/data/missions'
import { unitsFor, vocabularyFor } from '../src/data/vocabulary'
import {
  complete, dateKey, newGame, progressFor, recordAttempt, switchCourse,
  unlocked, upgradeGame, validGame, type Game,
} from '../src/services/game'
import {
  advanceNode, buildPhrases, dailyCoins, dailyXp, finishLesson, lessonCoins,
  lessonXp, pathNodes, studyWord,
} from '../src/services/study'
import { nativeText, wrongScript } from '../supabase/functions/tea/contract'

const added = ['hi', 'te', 'kn', 'bn', 'mr', 'gu', 'pa', 'od'] as const

function containsOnlyTargetLetters(text: string, course: Course) {
  return nativeText(text, course) && !/\p{Script=Latin}/u.test(text)
}

describe.each(added)('%s curriculum', (course) => {
  test('native text, English support, full dialogue and offline alternatives', async () => {
    await loadCourse(course)
    const missions = missionsFor(course)
    expect(missions.map(m => m.turns.length)).toEqual([4, 3, 3, 3, 3, 3, 2, 2])
    expect(new Set(missions.map(m => m.npc)).size).toBe(8)
    expect(new Set(missions.map(m => m.place)).size).toBe(8)
    for (const scene of missions) {
      expect(new Set(scene.turns.map(t => t.reply.ml)).size).toBe(scene.turns.length)
      for (const line of [scene.goodbye, ...scene.turns.flatMap(t => [t.owner, t.reply])]) {
        expect(containsOnlyTargetLetters(line.ml, course), line.ml).toBe(true)
        expect(nativeText(line.roman, 'en'), line.roman).toBe(true)
        expect(nativeText(line.en, 'en'), line.en).toBe(true)
      }
      for (const turn of scene.turns) {
        expect(turn.tip.length).toBeGreaterThan(10)
        expect(turn.goal).toBeTruthy()
        expect(turn.alternatives.some(s => containsOnlyTargetLetters(s, course)), turn.goal).toBe(true)
        expect(turn.alternatives.some(s => nativeText(s, 'en')), turn.goal).toBe(true)
        for (const variant of [turn.reply.ml, turn.reply.roman, ...turn.alternatives]) {
          expect(wrongScript(variant, course), variant).toBe(false)
          expect(matchesTurn(turn, variant.normalize('NFD')), variant).toBe(true)
        }
        expect(matchesTurn(turn, '')).toBe(false)
        expect(matchesTurn(turn, 'not an answer')).toBe(false)
      }
    }
  })
  test('every card has its own scene example and every unit has two buildable replies', async () => {
    await loadCourse(course)
    const words = vocabularyFor(course)
    expect(words).toHaveLength(40)
    expect(new Set(words.map(w => w.id)).size).toBe(40)
    expect(new Set(words.map(w => w.ml.normalize('NFC'))).size).toBe(40)
    const units = unitsFor(course)
    expect(units).toHaveLength(8)
    for (const [index, unit] of units.entries()) {
      const turns = missionsFor(course)[index].turns
      expect(unit.mission).toBe(index)
      expect(unit.words).toHaveLength(5)
      expect(new Set(unit.words.map(w => w.en)).size).toBe(5)
      for (const w of unit.words) {
        expect(containsOnlyTargetLetters(w.ml, course), w.ml).toBe(true)
        expect(nativeText(w.roman, 'en'), w.roman).toBe(true)
        expect(nativeText(w.en, 'en'), w.en).toBe(true)
        expect(w.example.ml).toContain(w.ml)
        expect(turns.some(t => t.reply === w.example || t.owner === w.example)).toBe(true)
      }
      const phrases = buildPhrases(index, course)
      expect(phrases[0]).toBe(unit.phrase)
      expect(new Set(phrases).size, unit.title).toBe(2)
      for (const i of phrases) expect(turns[i].reply.ml.trim().split(/\s+/).length).toBeGreaterThan(1)
    }
  })
})

function playScene(g: Game, mission: number) {
  const { turns } = missionsFor(g.course)[mission]
  for (const [step, turn] of turns.entries()) {
    g = recordAttempt({ ...g, steps: g.steps.map((s, i) => i === mission ? step : s) }, {
      mission, step, time: Date.now(), source: 'conversation', prompt: turn.owner.ml,
      reply: turn.reply.ml, feedback: turn.tip, live: false, spoken: false, passed: true,
    })
  }
  return complete(g, mission)
}

test('all ten courses survive a JSON round trip with separate checkpoints and one shared wallet', async () => {
  let game = newGame()
  const snapshots = new Map<Course, ReturnType<typeof progressFor>>()
  let xp = 0
  let coins = 0
  for (const course of courses) {
    await loadCourse(course)
    game = switchCourse(game, course)
    const unit = unitsFor(course)[0]
    const first = missionsFor(course)[0]
    expect(game.history).toEqual([])
    expect(game.words).toEqual({})
    expect(game.phrases ?? []).toEqual([])
    expect(unlocked(game, 1)).toBe(false)
    expect(unlocked(game, 6)).toBe(true)
    game = { ...game, phrases: [{ native: unit.words[0].ml, roman: unit.words[0].roman, meaning: unit.words[0].en }] }
    for (const word of unit.words) game = studyWord(game, word.id, true)
    expect(finishLesson(game, 0)).toBe(game)
    game = playScene(game, 0)
    expect(game.completed).toEqual([0])
    expect(unlocked(game, 1)).toBe(true)
    expect(game.history.at(-1)?.reply).toBe(first.turns.at(-1)?.reply.ml)
    expect(game.history.at(-1)?.finished).toBe(true)
    for (const kind of ['words', 'listen', 'build', 'speak', 'challenge']) {
      const node = pathNodes(game)[0].find(n => n.kind === kind)!
      expect(node.lock).toBeFalsy()
      for (let step = 0; step < node.total; step++) game = advanceNode(game, node, step)
    }
    game = finishLesson(game, 0)
    expect(game.lessons).toEqual([unit.id])
    xp += first.xp + lessonXp
    coins += first.coins + lessonCoins
    expect(game.xp).toBe(xp + dailyXp)
    expect(game.coins).toBe(coins + dailyCoins)
    expect(finishLesson(game, 0)).toBe(game)
    const replay = playScene(game, 0)
    expect(replay.xp).toBe(game.xp)
    expect(replay.coins).toBe(game.coins)
    snapshots.set(course, progressFor(game, course))
    expect(validGame(game), destinations[course].name).toBe(true)
    game = upgradeGame(JSON.parse(JSON.stringify(game)))!
  }
  expect(game.daily[dateKey()].challenge).toBe(1)
  expect(game.daily[dateKey()].words).toHaveLength(50)
  for (const course of [...courses].reverse()) {
    game = switchCourse(game, course)
    expect(progressFor(game, course)).toEqual(snapshots.get(course))
    expect(game.xp).toBe(xp + dailyXp)
    expect(game.coins).toBe(coins + dailyCoins)
    expect(validGame(game)).toBe(true)
  }
})
