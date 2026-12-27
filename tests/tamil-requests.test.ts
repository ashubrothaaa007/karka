import { expect, test } from 'vitest'
import { matchesTurn, missionsFor } from '../src/data/missions'
import { kiliCues } from '../src/data/kili'
import { interpretOrder } from '../src/services/quests'
import { storyMission } from '../supabase/functions/tea/story'

const lessons = missionsFor('ta')
const endings = ['கொடுங்க', 'குடுங்க', 'கொடுங்கள்']

test.each([
  [0, 0, 'ஒரு டீ', 'இரண்டு டீ'],
  [2, 1, 'அரை கிலோ தக்காளி', 'ஒரு கிலோ தக்காளி'],
  [2, 1, 'அரை கிலோ', 'அரை கிலோ வெங்காயம்'],
  [2, 2, 'ஒரு கட்டு கொத்தமல்லி', 'இரண்டு கட்டு கொத்தமல்லி'],
  [3, 1, 'மெரினாவுக்கு ஒரு டிக்கெட்', 'சென்ட்ரலுக்கு ஒரு டிக்கெட்'],
  [5, 0, 'ஒரு மசாலா தோசை', 'ஒரு டீ'],
  [5, 0, 'ரெண்டு இட்லி', 'காபி'],
  [5, 1, 'இன்னும் கொஞ்சம் சட்னி', 'இன்னும் கொஞ்சம் சாம்பார்'],
  [5, 2, 'ஒரு ஃபில்டர் காபி', 'ஒரு டீ'],
  [6, 0, 'ஒரு பொட்டலம் சுண்டல்', 'ஒரு பொட்டலம் பிஸ்கட்'],
] as const)('Tamil mission %i turn %i accepts the three request endings for %s', (index, step, valid, wrong) => {
  const turn = lessons[index].turns[step]
  for (const end of endings) {
    expect(matchesTurn(turn, valid + ' ' + end), valid + ' ' + end).toBe(true)
    expect(matchesTurn(turn, 'வணக்கம், அக்கா! ' + valid + ' ' + end + '.')).toBe(true)
    for (const incomplete of [end, 'அண்ணா ' + end, wrong + ' ' + end, 'ஒரு ' + end, 'எதுவும் வேண்டாம்'])
      expect(matchesTurn(turn, incomplete), incomplete).toBe(false)
  }
})

test('request matching leaves other words and the story slip constraints intact', () => {
  const [count, sugar] = storyMission('ta', 0).turns
  const [first] = kiliCues('ta', 'daily')
  for (const end of endings) {
    expect(first.matches('ஒரு டீ ' + end)).toBe(true)
    expect(interpretOrder('ta', true, 'ஒரு மாம்பழம், ரெண்டு வாழைப்பழம் ' + end)?.correct).toBe(true)
    expect(interpretOrder('ta', true, 'ஒரு மாம்பழம் ' + end)?.correct).toBe(false)
    expect(matchesTurn(count, 'ஒரு டீ ' + end)).toBe(false)
    expect(matchesTurn(count, 'ரெண்டு டீ ' + end)).toBe(true)
    expect(matchesTurn(sugar, 'ரெண்டு டீ ' + end)).toBe(false)
    expect(matchesTurn(sugar, 'ரெண்டுமே சர்க்கரை இல்லாம ' + end)).toBe(true)
    expect(matchesTurn(sugar, 'சர்க்கரை கொஞ்சம் ' + end)).toBe(false)
    expect(matchesTurn(lessons[2].turns[2], 'ஒரு கட்டு குத்தமல்லி ' + end)).toBe(false)
    expect(matchesTurn(storyMission('ta', 5).turns[0], 'ரெண்டு இட்லி ' + end)).toBe(false)
  }
  expect(first.matches('oru tea kudunga')).toBe(true)
  expect(first.matches('ஒரு டீ குடுங்காதீங்க')).toBe(false)
  expect(first.matches('ஒரு டீ குடுங்க ஒரு காபி')).toBe(false)
  expect(matchesTurn(lessons[3].turns[0], 'எந்த பஸ்')).toBe(false)
  expect(matchesTurn(lessons[2].turns[1], 'தக்காளி குடுங்க')).toBe(false)
  expect(matchesTurn(lessons[2].turns[2], 'கொத்தமல்லி குடுங்க')).toBe(false)
  expect(matchesTurn(lessons[3].turns[1], 'மெரினாவுக்கு குடுங்க')).toBe(false)
})
