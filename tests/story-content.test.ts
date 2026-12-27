import { describe, expect, test } from 'vitest'
import { courses, type Course } from '../src/data/destinations'
import { loadCourse } from '../src/data/loadCourse'
import { matchesTurn, missionsFor } from '../src/data/missions'
import { buildPhrases } from '../src/services/study'
import { nativeText, wrongScript } from '../supabase/functions/tea/contract'
import { storyLead, storyMission, storyOrder, storyPapers } from '../supabase/functions/tea/story'

function native(text: string, course: Course) {
  expect(nativeText(text, course), text).toBe(true)
  expect(text).not.toMatch(/\p{Script=Latin}/u)
  expect(text.length).toBeLessThanOrEqual(260)
}

describe.each(courses)('%s connected city content', course => {
  test('all six scenes use the local script and allow complete typed and Romanized practice', async () => {
    await loadCourse(course)
    const source = missionsFor(course)
    const untouched = JSON.stringify(source)
    for (const index of [1, 4, 0, 3, 2, 5]) {
      const { npc, place, role, xp, coins, turns } = source[index]
      const scene = storyMission(course, index)
      expect(storyLead(course, index)).toBeTruthy()
      expect(scene).toMatchObject({ npc, place, xp, coins })
      if (index === 4) expect(scene.role).toMatch(/shopkeeper/)
      else expect(scene.role).toBe(role)
      expect(scene.turns).toHaveLength(turns.length + Number(index === 5))
      expect(new Set(scene.turns.map(t => t.reply.ml)).size).toBe(scene.turns.length)
      for (const line of [scene.goodbye, ...scene.turns.flatMap(t => [t.owner, t.reply])]) {
        native(line.ml, course)
        expect(nativeText(line.roman, 'en'), line.roman).toBe(true)
        expect(nativeText(line.en, 'en'), line.en).toBe(true)
        if (course === 'ml') native(line.ta, 'ta')
      }
      for (const turn of scene.turns) {
        expect(turn.goal).toBeTruthy()
        expect(turn.tip).toBeTruthy()
        for (const text of [turn.reply.ml, turn.reply.roman, ...turn.alternatives]) {
          expect(wrongScript(text, course), text).toBe(false)
          expect(matchesTurn(turn, text.normalize('NFD')), text).toBe(true)
        }
        expect(matchesTurn(turn, '...')).toBe(false)
        expect(matchesTurn(turn, 'not a reply')).toBe(false)
      }
      for (const step of buildPhrases(index, course))
        expect(scene.turns[step].reply.ml.split(/\s+/).length).toBeGreaterThan(1)
    }
    expect(storyMission(course, 2).turns.some(t => /price|cost/i.test(t.goal))).toBe(true)
    expect(storyMission(course, 5).turns.some(t => t.reply.ml.includes('?'))).toBe(true)
    expect(storyMission(course, 6)).toBe(source[6])
    expect(storyMission(course, 7)).toBe(source[7])
    expect(JSON.stringify(source)).toBe(untouched)
  })

  test('negotiation, quantity, travel, shopping and directions require distinct learner replies', async () => {
    await loadCourse(course)
    const ride = storyMission(course, 1).turns
    const [count] = storyMission(course, 0).turns
    const transport = storyMission(course, 3)
    const market = storyMission(course, 2)
    const dinner = storyMission(course, 5)
    const paper = storyPapers(course)[3]!
    expect(ride[1].goal).toMatch(/meter|₹/)
    expect(ride[1].owner.en).toMatch(/rupees|₹/)
    expect(matchesTurn(ride[1], ride[0].reply.ml)).toBe(false)
    expect(count.owner.en).toMatch(/how many/i)
    expect(matchesTurn(count, String(storyOrder(course).quantity + 1))).toBe(false)
    expect(transport.title).toBe('The Bus Ticket')
    expect(paper.title).toMatch(/^Bus (ticket|timetable)$/)
    expect(paper.lines.some(l => /₹|\d+:\d+/.test(l.meaning))).toBe(true)
    expect(transport.turns[0].goal).toContain(paper.title.toLowerCase().split(' ')[1])
    expect(transport.turns[0].reply.ml).toContain('?')
    expect(market.title).toBe('The Local Market')
    expect(market.turns.some(t => /price|cost/i.test(t.goal))).toBe(true)
    expect(market.turns.some(t => /half|one|two|a kilo|buy|order/i.test(t.goal))).toBe(true)
    expect(dinner.turns).toHaveLength(4)
    expect(dinner.turns[3].goal).toMatch(/directions/)
    expect(dinner.turns[3].reply.ml).toContain('?')
    expect(matchesTurn(dinner.turns[3], dinner.turns[2].reply.ml)).toBe(false)
    expect(dinner.goodbye.en).toMatch(/left|straight/i)
    expect(missionsFor(course)[5].turns).toHaveLength(3)
  })

  test('four regional documents include readable clues and the same order can be conveyed to both NPCs', async () => {
    await loadCourse(course)
    const papers = storyPapers(course)
    expect(Object.keys(papers).sort()).toEqual(['2', '3', '4', '5'])
    for (const index of [4, 3, 2, 5]) {
      const { lines, title, question, focus } = papers[index]!
      expect(title).toBeTruthy()
      expect(question).toMatch(/\?$/)
      expect(lines[focus]).toBeDefined()
      for (const { native: text, meaning, roman } of lines) {
        native(text, course)
        expect(nativeText(meaning, 'en'), meaning).toBe(true)
        expect(nativeText(roman, 'en'), roman).toBe(true)
      }
    }
    const slip = papers[4]!.lines
    const order = storyOrder(course)
    expect(order.sugar).toBe(slip[1].meaning)
    expect(order.extra).toBe(slip[2].meaning)
    expect(slip[0].meaning.split(' ')[0]).toBe(['', 'One', 'Two', 'Three'][order.quantity])
    const guide = storyMission(course, 4)
    const seller = storyMission(course, 0)
    expect(guide.npc).not.toBe(seller.npc)
    for (const [step, line] of slip.entries()) {
      expect(line.question).toBe(guide.turns[step].owner.en)
      expect(matchesTurn(guide.turns[step], line.native)).toBe(true)
      expect(matchesTurn(guide.turns[step], slip[(step + 1) % slip.length].native)).toBe(false)
      if (step < 2) {
        expect(matchesTurn(seller.turns[step], guide.turns[step].reply.ml)).toBe(true)
        expect(matchesTurn(seller.turns[step], line.roman)).toBe(true)
      }
    }
    expect(matchesTurn(seller.turns[0], missionsFor(course)[0].turns[0].reply.ml)).toBe(false)
  })
})

test('Chennai accepts colloquial requests and rejects a different destination, count or sweetness', () => {
  const ride = storyMission('ta', 1).turns[0]
  const [order, sugar] = storyMission('ta', 0).turns
  expect(matchesTurn(ride, 'டீ கடைக்கு கூட்டிட்டு போங்க!')).toBe(true)
  expect(matchesTurn(ride, 'சென்ட்ரல் போக எவ்வளவு ஆகும்?')).toBe(false)
  expect(matchesTurn(order, 'ரெண்டு டீ கொடுங்க.')).toBe(true)
  expect(matchesTurn(order, 'ஒரு டீ கொடுங்க.')).toBe(false)
  expect(matchesTurn(sugar, 'வேண்டாம் அண்ணா, ரெண்டுமே சர்க்கரை இல்லாம கொடுங்க.')).toBe(true)
  expect(matchesTurn(sugar, 'சர்க்கரை கொஞ்சம் போடுங்க.')).toBe(false)
})

test('receipts and timetables match the amounts and routes used by local NPCs', async () => {
  for (const course of ['hi', 'kn', 'od'] as const) {
    await loadCourse(course)
    const receipt = storyPapers(course)[2]!
    expect(receipt.title).toBe('Market receipt')
    const total = receipt.lines.at(-1)!.meaning.match(/₹\d+/)?.[0] ?? ''
    const amounts: Record<string, string> = { '₹35': 'thirty-five', '₹60': 'sixty', '₹30': 'thirty' }
    expect(amounts[total]).toBeTruthy()
    expect(storyMission(course, 2).goodbye.en.toLowerCase()).toContain(amounts[total] + ' rupees')
  }
  for (const course of ['mr', 'bn'] as const) {
    await loadCourse(course)
    const timetable = storyPapers(course)[3]!
    expect(timetable.title).toBe('Bus timetable')
    const destination = timetable.lines[timetable.focus].meaning.split(' ')[0]
    expect(storyMission(course, 3).turns[0].reply.en).toContain(destination)
    expect(timetable.lines.at(-1)?.meaning.match(/\d+:\d+/g)).toHaveLength(2)
  }
})
