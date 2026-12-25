import { expect, test } from 'vitest'
import { matchesReply, tea } from '../src/data/tea'
import { advance, type Progress } from '../src/services/storage'

test('every prompt accepts its Malayalam and Romanized reply, but not an unrelated turn', () => {
  tea.forEach((turn, index) => {
    expect(matchesReply(turn, turn.reply.ml)).toBe(true)
    expect(matchesReply(turn, turn.reply.roman)).toBe(true)
    expect(matchesReply(turn, tea[(index + 1) % tea.length].reply.ml)).toBe(false)
    expect(matchesReply(turn, '   ')).toBe(false)
  })
})

test('allows common variations of a tea order', () => {
  expect(matchesReply(tea[0], '  ORU   chaaya! ')).toBe(true)
  expect(matchesReply(tea[0], 'നമസ്കാരം! ഒരു ചായ വേണം.')).toBe(true)
})

test('finishing a mission sets a single persistent completion flag across replays', () => {
  let progress: Progress = { language: 'en', step: 0, completed: false, simplified: false }
  for (const _turn of tea) {
    expect(progress.completed).toBe(false)
    progress = advance(progress)
  }
  expect(progress.completed).toBe(true)
  expect(advance(progress)).toEqual(progress)
  expect(advance({ ...progress, step: 0 }).completed).toBe(true)
})
