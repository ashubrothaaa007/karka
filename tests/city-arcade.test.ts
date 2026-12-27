import { beforeAll, describe, expect, test } from 'vitest'
import { cityRounds, cityWords, shortFilm } from '../src/data/cityArcade'
import { courses, type Course } from '../src/data/destinations'
import { loadCourse } from '../src/data/loadCourse'
import { matchesTurn, missionsFor } from '../src/data/missions'
import { validSource } from '../src/services/tools'
import { nativeText } from '../supabase/functions/tea/contract'
import { storyMission, storyOrder, storyPapers } from '../supabase/functions/tea/story'

function spoken(script: string, course: Course) {
  expect(nativeText(script, course), script).toBe(true)
  expect(script).not.toMatch(/\p{Script=Latin}/u)
  expect(script.length).toBeLessThanOrEqual(260)
}

describe.each(courses)('%s local mini-games', course => {
  beforeAll(async () => { await loadCourse(course) })

  test('five games each provide three independent rounds of three distinct choices', () => {
    const scene = missionsFor(course)
    const original = JSON.stringify(scene)
    for (const id of ['auto', 'order', 'bridge', 'catch', 'cinema'] as const) {
      const rounds = cityRounds(course, id)
      expect(rounds).toHaveLength(3)
      expect(new Set(rounds.map(r => r.prompt))).toHaveLength(3)
      for (const { answers, clue, example } of rounds) {
        expect(clue).toBeTruthy()
        expect(answers).toHaveLength(3)
        expect(new Set(answers.map(a => a.label.normalize()))).toHaveLength(3)
        spoken(example.native, course)
        expect(example.roman).toBeTruthy()
        expect(example.meaning).toBeTruthy()
        if (id !== 'catch' && id !== 'cinema') for (const a of answers) spoken(a.label, course)
      }
    }
    expect(JSON.stringify(scene)).toBe(original)
  })

  test('only the intended travel turn matches each set of choices, including regional alternatives', () => {
    for (const id of ['auto', 'bridge'] as const) {
      const trip = storyMission(course, id === 'auto' ? 1 : 3)
      cityRounds(course, id).forEach(({ answers, turn, prompt }, step) => {
        expect(turn).toEqual(trip.turns[step])
        expect(answers.filter(answer => matchesTurn(turn!, answer.label))).toEqual([answers[0]])
        for (const phrase of [turn!.reply.roman, ...turn!.alternatives]) expect(matchesTurn(turn!, phrase)).toBe(true)
        if (id === 'bridge') {
          expect(prompt).toBe(turn!.reply.en)
          expect(validSource(prompt, 'en')).toBe(true)
        }
      })
    }
  })

  test('the order slip, repaired tray and illustrated listening tasks agree on quantity, sugar and snack', () => {
    const { quantity, sugar, extra } = storyOrder(course)
    const [drink, preference, snack] = storyPapers(course)[4]!.lines
    const repaired = cityRounds(course, 'order')
    expect(repaired.map(r => r.answers[0].label)).toEqual([
      cityWords[course].numbers[quantity - 1], preference.native, snack.native,
    ])
    expect(repaired.map(r => r.example.meaning)).toEqual([drink.meaning, sugar, extra])
    const [word, counted, request] = cityRounds(course, 'catch')
    expect(word.example.native.split(/\s+/u)).toHaveLength(1)
    expect(word.answers[0].picture).toBe('bus')
    expect(counted.answers[0]).toMatchObject({ count: quantity, label: drink.meaning, picture: 'drink' })
    expect(counted.example.native).toBe(drink.native)
    expect(new Set(counted.answers.map(a => a.count))).toHaveLength(3)
    expect(request.example.native).toContain(snack.native)
    expect(request.example.native.length).toBeGreaterThan(snack.native.length)
    expect(request.answers[0]).toMatchObject({ picture: 'snack', label: extra })
    expect(request.answers.every(a => a.count === cityWords[course].snackCount)).toBe(true)
  })

  test('cinema runs 20–60 seconds with readable local captions and three source-backed checks', () => {
    const { frames, checks, npc } = shortFilm(course)
    const quiz = cityRounds(course, 'cinema')
    expect(frames.length * 5).toBeGreaterThanOrEqual(20)
    expect(frames.length * 5).toBeLessThanOrEqual(60)
    frames.forEach(({ speaker, native, meaning, roman }, i) => {
      expect(speaker).toBe(i % 2 ? 'Kili' : npc)
      spoken(native, course)
      expect(nativeText(meaning, 'en')).toBe(true)
      expect(nativeText(roman, 'en')).toBe(true)
    })
    expect(new Set(checks.map(([frame]) => frame))).toHaveLength(3)
    checks.forEach(([frame, question, answer], i) => {
      expect(quiz[i].example).toEqual(frames[frame])
      expect(quiz[i].prompt).toBe(question)
      expect(quiz[i].answers[0].label).toBe(answer)
    })
  })
})
