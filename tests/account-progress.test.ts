import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { copyDeviceSave, deviceSaveAvailable, newGame, offlineOwner, prepareSavedCourse, readGame, saveGame } from '../src/services/game'

beforeEach(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  })
})

afterEach(() => { vi.unstubAllGlobals() })

test('offline practice resumes only an unclaimed device game and keeps imported saves intact', () => {
  saveGame({ ...newGame(), name: 'Old', profileReady: true })
  expect(readGame(offlineOwner()).game.name).toBe('Old')
  expect(copyDeviceSave('alice')).toBe(true)
  expect(readGame(offlineOwner()).returning).toBe(false)
  expect(saveGame({ ...newGame(), name: 'Guest' }, offlineOwner())).toBe(true)
  expect(readGame(offlineOwner()).game.name).toBe('Guest')
  expect(readGame().game.name).toBe('Old')
  expect(readGame('alice').game.name).toBe('Old')
})

test('sign-in keeps each account separate from guests and other accounts', async () => {
  const guest = { ...newGame(), name: 'Mani', profileReady: true }
  expect(saveGame(guest)).toBe(true)
  expect(readGame('alice').returning).toBe(false)
  expect(deviceSaveAvailable('alice')).toBe(true)
  expect(copyDeviceSave('alice')).toBe(true)
  expect(copyDeviceSave('bob')).toBe(false)
  expect(readGame('bob').returning).toBe(false)
  expect(readGame('alice').game.name).toBe('Mani')
  expect(saveGame({ ...guest, name: 'Alice' }, 'alice')).toBe(true)
  expect((await prepareSavedCourse(async () => {}, undefined, 'alice')).game.name).toBe('Alice')
  expect(readGame().game.name).toBe('Mani')
})

test('starting fresh preserves earlier device progress and never overwrites an account', () => {
  expect(deviceSaveAvailable('a')).toBe(false)
  saveGame({ ...newGame(), name: 'Old' })
  saveGame({ ...newGame(), name: 'New' }, 'a')
  expect(copyDeviceSave('a')).toBe(false)
  expect(readGame('a').game.name).toBe('New')
  expect(readGame().game.name).toBe('Old')
})

test('malformed guest data and blocked storage are safe for onboarding', () => {
  localStorage.setItem('karka:city:v2', 'not-json')
  expect(copyDeviceSave('a')).toBe(false)
  vi.stubGlobal('localStorage', undefined)
  expect(deviceSaveAvailable('b')).toBe(false)
  expect(saveGame(newGame(), 'b')).toBe(false)
  expect(readGame('b').returning).toBe(false)
})

test('a failed reservation leaves no account copy and the guest can still opt in', () => {
  saveGame({ ...newGame(), name: 'Old' })
  vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => { throw Error('storage blocked') })
  expect(copyDeviceSave('a')).toBe(false)
  expect(readGame('a').returning).toBe(false)
  expect(readGame().game.name).toBe('Old')
  expect(copyDeviceSave('b')).toBe(true)
})

test('an interrupted import can be retried only by its original account', () => {
  saveGame({ ...newGame(), name: 'Old' })
  const write = localStorage.setItem.bind(localStorage)
  vi.spyOn(localStorage, 'setItem').mockImplementationOnce(write)
    .mockImplementationOnce(() => { throw Error('out of space') })
  expect(copyDeviceSave('a')).toBe(false)
  expect(readGame('a').returning).toBe(false)
  expect(deviceSaveAvailable('b')).toBe(false)
  expect(copyDeviceSave('b')).toBe(false)
  expect(readGame('b').returning).toBe(false)
  expect(deviceSaveAvailable('a')).toBe(true)
  expect(copyDeviceSave('a')).toBe(true)
  expect(copyDeviceSave('a')).toBe(false)
  expect(readGame('a').game.name).toBe('Old')
  expect(readGame().game.name).toBe('Old')
})

test('guest imports require an owner, respect old claims and never overwrite damaged profiles', () => {
  saveGame({ ...newGame(), name: 'Old' })
  expect(copyDeviceSave('')).toBe(false)
  localStorage.setItem('karka:city:v2:user:a', '')
  expect(copyDeviceSave('a')).toBe(false)
  expect(localStorage.getItem('karka:city:v2:user:a')).toBe('')
  localStorage.setItem('karka:city:v2:imported', '1')
  expect(copyDeviceSave('b')).toBe(false)
  expect(readGame().game.name).toBe('Old')
})
