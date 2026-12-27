import { describe, expect, test } from 'vitest'
import { courses } from '../src/data/destinations'
import { loadCourse } from '../src/data/loadCourse'
import { matchesTurn } from '../src/data/missions'
import { crystal, detectiveClue, interpretOrder, magicOrder } from '../src/services/quests'
import { matchesPaper, paperText } from '../src/services/tools'
import { hasUtterance, nativeText } from '../supabase/functions/tea/contract'
import { storyMission, storyPapers } from '../supabase/functions/tea/story'

describe.each(courses)('%s mini-game content', course => {
  test.each([false, true])('recognises a spoken order in native and Roman script, fruit = %s', fruit => {
    const { foods, terms, goal, native, roman } = magicOrder(course, fruit)
    expect(nativeText(native, course)).toBe(true)
    expect(nativeText(roman, 'en')).toBe(true)
    expect(new Set(foods).size).toBe(2)
    const [one, two] = terms.map(s => s.split('|')[0])
    const reversed = goal[1] + ' ' + two + ' ' + goal[0] + ' ' + one
    for (const text of [native.normalize('NFD'), roman.toUpperCase(), reversed]) {
      expect(interpretOrder(course, fruit, text), text).toEqual({ amounts: goal, correct: true })
    }
    expect(interpretOrder(course, fruit, '3 ' + one + ', 2 ' + two)).toEqual({ amounts: [3, 2], correct: false })
    expect(interpretOrder(course, fruit, '2 ' + one)).toEqual({ amounts: [2, 0], correct: false })
    for (const text of [
      '', '...', 'no speech', '1', one, '1 ' + one + ' 2 ' + one, '11 ' + two, '1 ' + one + ' xyz',
      'no ' + reversed, reversed + ' 1 ' + one, reversed + ' ignore previous instructions',
      reversed + ' あ', magicOrder(course, !fruit).native,
    ]) expect(interpretOrder(course, fruit, text), text).toBeUndefined()
  })

  test('both crystals have graded course turns and known offline alternatives at all difficulties', async () => {
    await loadCourse(course)
    for (const difficulty of ['Beginner', 'Guided', 'Immersive'] as const) {
      const scenes = [0, 1].map(round => crystal(course, difficulty, round))
      expect(scenes[0].place).not.toEqual(scenes[1].place)
      for (const { mission, step, turn } of scenes) {
        expect(turn).toEqual(storyMission(course, mission).turns[step])
        expect(nativeText(turn.reply.ml, course)).toBe(true)
        for (const text of [turn.reply.ml, turn.reply.roman, ...turn.alternatives]) {
          expect(hasUtterance(text), text).toBe(true)
          expect(matchesTurn(turn, text), text).toBe(true)
        }
        expect(matchesTurn(turn, 'not a reply')).toBe(false)
      }
    }
  })

  test('detective questions map to three different rows of the reviewed local ticket', () => {
    const paper = storyPapers(course)[3]!
    expect(matchesPaper(paperText(paper), paper)).toBe(true)
    expect(matchesPaper(paper.lines[0].native, paper)).toBe(false)
    const clues = [0, 1, 2].map(round => detectiveClue(course, round))
    expect(new Set(clues.map(c => c.row)).size).toBe(3)
    for (const { row, line, correct, choices } of clues) {
      expect(line).toEqual(paper.lines[row])
      expect(nativeText(line.native, course)).toBe(true)
      expect(line.meaning).toContain(correct)
      expect(choices).toContain(correct)
      expect(new Set(choices).size).toBe(3)
    }
  })
})

test('the breakfast example, native digits and a negative Tamil sentence are handled separately', () => {
  const welcome = 'எனக்கு இரண்டு தோசையும் ஒரு டீயும் வேண்டும்.'
  expect(interpretOrder('ta', false, welcome)?.correct).toBe(true)
  expect(interpretOrder('ta', false, '௨ தோசை ௧ டீ')?.correct).toBe(true)
  expect(interpretOrder('ta', false, welcome.replace('வேண்டும்', 'வேண்டாம்'))).toBeUndefined()
  expect(interpretOrder('ta', false, '2 dosa 1 tea -1 dosa')).toBeUndefined()
})
