import { expect, test } from 'vitest'
import { matchesTurn, missions, missionsFor } from '../src/data/missions'
import { units, unitsFor, vocabulary, vocabularyFor } from '../src/data/vocabulary'
import { buildPhrases } from '../src/services/study'
import { missionsFor as tutorMissions } from '../supabase/functions/tea/missions'

const chennai = missionsFor('ta')
const tamil = /\p{Script=Tamil}/u
const malayalam = /\p{Script=Malayalam}/u

test('the tutor and learning path use the same Chennai scripts and keep Kochi indices intact', () => {
  expect(missionsFor('ml')).toBe(missions)
  expect(unitsFor('ml')).toBe(units)
  expect(vocabularyFor('ml')).toBe(vocabulary)
  expect(chennai).toBe(tutorMissions('ta'))
  expect(chennai).toHaveLength(8)
  expect(new Set(chennai.map(m => m.npc)).size).toBe(8)
  expect(new Set(chennai.map(m => m.place)).size).toBe(8)
  expect(chennai.slice(0, 6).map(m => m.title)).toEqual([
    'A Cup of Tea', 'Catch an Auto', 'Visit the Market',
    'Find the Right Bus', 'Chennai Central', 'Order Breakfast',
  ])
  for (const [i, mission] of chennai.entries()) {
    expect(mission.place).not.toBe(missions[i].place)
    expect(mission.turns.length).toBeGreaterThan(1)
    for (const line of [mission.goodbye, ...mission.turns.flatMap(t => [t.reply, t.owner])]) {
      expect(line.ml).toMatch(tamil)
      expect(line.ta).toBe(line.ml)
      expect(line.ml).not.toMatch(malayalam)
      expect(line.roman).toMatch(/[a-z]/i)
      expect(line.en).toMatch(/[a-z]/i)
    }
    for (const [step, turn] of mission.turns.entries()) {
      expect(matchesTurn(turn, turn.reply.ml)).toBe(true)
      expect(matchesTurn(turn, turn.reply.roman)).toBe(true)
      expect(matchesTurn(turn, '')).toBe(false)
      expect(matchesTurn(turn, missions[i].turns[step].reply.ml)).toBe(false)
      expect(matchesTurn(missions[i].turns[step], turn.reply.ml)).toBe(false)
      expect(turn.alternatives.some(text => tamil.test(text))).toBe(true)
      expect(turn.tip).toBeTruthy()
    }
  }
})

test('forty distinct Tamil words each occur in a practical example from that unit', () => {
  const words = vocabularyFor('ta')
  expect(words).toHaveLength(40)
  expect(new Set(words.map(w => w.id)).size).toBe(40)
  expect(new Set(words.map(w => w.ml)).size).toBe(40)
  expect(unitsFor('ta')).toHaveLength(chennai.length)
  for (const [i, unit] of unitsFor('ta').entries()) {
    expect(unit.id).toBe('chennai-' + i)
    expect(unit.mission).toBe(i)
    expect(unit.words).toHaveLength(5)
    expect(new Set(unit.words.map(w => w.en)).size).toBe(5)
    const turns = chennai[i].turns
    for (const word of unit.words) {
      expect(word.roman).toMatch(/[a-z]/i)
      expect(word.en).toMatch(/[a-z]/i)
      expect(word.ml).toMatch(tamil)
      expect(word.example.ml).toContain(word.ml)
      expect(turns.some(t => t.owner === word.example || t.reply === word.example)).toBe(true)
    }
    const phrases = buildPhrases(i, 'ta')
    expect(phrases[0]).toBe(unit.phrase)
    expect(new Set(phrases).size).toBe(2)
    for (const id of phrases) expect(turns[id].reply.ml.split(' ').length).toBeGreaterThan(1)
  }
})

test.each([
  [0, 0, 'வணக்கம்! அண்ணா, ஒரு டீ கொடுங்க.', 'ஒரு தேநீர் கொடுங்கள்'],
  [0, 1, 'சர்க்கரை வேணாம்', 'சர்க்கரை வேண்டாம்'],
  [1, 0, 'சென்ட்ரல் போக எவ்வளவு ஆகும்?', 'சென்னை சென்ட்ரலுக்குப் போக வேண்டும்'],
  [2, 0, 'தக்காளி கிலோ எவ்வளவு?', 'ஒரு கிலோ தக்காளி என்ன விலை?'],
  [3, 0, 'மெரினா பீச் போக எந்த பஸ்?', 'மெரினா கடற்கரைக்கு எந்தப் பேருந்து செல்லும்?'],
  [4, 1, 'முதல் நடைமேடை எங்க இருக்கு?', 'முதல் நடைமேடை எங்கே இருக்கிறது?'],
  [5, 0, 'ஒரு மசாலா தோசை கொடுங்க.', 'இரண்டு இட்லி கொடுங்கள்.'],
  [6, 1, 'சேருங்க', 'மாங்காய் சேர்க்க வேண்டாம்.'],
  [7, 0, 'தமிழ் கதை புத்தகம் இருக்கா?', 'தமிழில் கதைகள் உள்ளனவா?'],
] as const)('offline alternatives include everyday and formal replies for mission %i, turn %i', (i, step, casual, formal) => {
  const turn = chennai[i].turns[step]
  expect(matchesTurn(turn, casual)).toBe(true)
  expect(matchesTurn(turn, formal)).toBe(true)
})
