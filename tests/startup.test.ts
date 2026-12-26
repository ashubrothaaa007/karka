import { expect, test, vi } from 'vitest'
import { newGame, prepareSavedCourse, switchCourse } from '../src/services/game'

test('startup loads a changed destination if another tab saves while the first pack is loading', async () => {
  let game = switchCourse(newGame(), 'hi')
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(game) })
  try {
    const loadCourse = vi.fn(async () => {
      await Promise.resolve()
      game = switchCourse(game, 'gu')
    })
    await prepareSavedCourse(loadCourse)
    expect(loadCourse.mock.calls).toEqual([['hi'], ['gu']])
  } finally {
    vi.unstubAllGlobals()
  }
})
