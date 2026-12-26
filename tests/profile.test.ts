import { expect, test } from 'vitest'
import { dateKey, equip, newGame, recordAttempt, upgradeGame, type HistoryEntry } from '../src/services/game'

function legacy(name: string) {
  const g = equip({ ...newGame(), name, coins: 75, xp: 250 }, 'lime')
  const record: Record<string, unknown> = {
    ...g,
    completed: [0],
    discovered: [0, 1],
    target: 1,
    steps: [0, 2, 0, 0, 0, 0, 0, 0],
    history: [
      {
        time: Date.now(),
        mission: 0,
        prompt: 'ചായ?',
        reply: 'നന്ദി',
        passed: true,
        live: false,
        spoken: false,
        feedback: 'Good',
      },
    ],
  }
  for (const field of ['daily', 'path', 'coinsEarned', 'conversations', 'avatar', 'profileReady'])
    delete record[field]
  return record
}

test('existing named profiles keep progress, cosmetics, history and preferences', () => {
  const prior = legacy('മണികണ്ഠൻ')
  const profile = upgradeGame(prior)!
  expect(profile).toMatchObject({
    name: 'മണികണ്ഠൻ',
    profileReady: true,
    shirt: 'lime',
    xp: 250,
    coins: 35,
    conversations: 1,
    coinsEarned: 75,
    target: 1,
    steps: prior.steps,
    history: prior.history,
  })
  expect(profile.daily[dateKey()].sentences).toBe(1)
  expect(upgradeGame(JSON.parse(JSON.stringify(profile)))).toEqual(profile)
})

test('old guest names can be completed once and an explicit Explorer name is remembered', () => {
  const profile = upgradeGame(legacy('Explorer'))!
  expect(profile.profileReady).toBe(false)
  for (const name of ['மணிகண்டன்', 'അനു', 'Sam', 'Explorer']) {
    const edited = {
      ...profile,
      name,
      profileReady: true,
      avatar: 3,
      dailyGoal: 10,
      language: 'ta',
      difficulty: 'Guided',
    }
    expect(upgradeGame(JSON.parse(JSON.stringify(edited)))).toEqual(edited)
  }
})

test('invalid attempts cannot change daily counters or spend rewards', () => {
  const guest = newGame()
  const entry: HistoryEntry = {
    time: Date.now(),
    mission: 0,
    prompt: 'Tea?',
    reply: '',
    spoken: true,
    live: true,
    feedback: '',
    passed: false,
  }
  for (const reply of ['', '[silence]', 'No speech detected', '…', '   '])
    expect(recordAttempt(guest, { ...entry, reply })).toBe(guest)
  expect(upgradeGame({ ...guest, avatar: 999 })).toBeNull()
  expect(upgradeGame({ ...guest, path: { '0.words': -1 } })).toBeNull()
  expect(upgradeGame({ ...guest, daily: { bad: { words: false } } })).toBeNull()
})
