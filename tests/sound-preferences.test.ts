import { afterEach, expect, test, vi } from 'vitest'

async function fresh() {
  vi.resetModules()
  return import('../src/audio/preferences')
}

function storage(initial?: string) {
  const values = new Map<string, string>()
  if (initial !== undefined) values.set('karka:sound:v1', initial)
  const getItem = vi.fn((key: string) => values.get(key) ?? null)
  const setItem = vi.fn((key: string, value: string) => values.set(key, value))
  vi.stubGlobal('localStorage', { getItem, setItem })
  return { values, getItem, setItem }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

test('fresh sound settings use the requested mix and do not touch course progress', async () => {
  const { values, setItem } = storage()
  const { getSound, setSound } = await fresh()
  expect(getSound()).toEqual({
    master: 70, environment: 25, vehicles: 30, character: 35,
    effects: 40, mascot: 25, voice: 100, muted: false,
  })
  expect(setItem).not.toHaveBeenCalled()
  setSound({ voice: 0, master: 61, environment: 4 })
  setSound({ muted: true })
  expect([...values.keys()]).toEqual(['karka:sound:v1'])
  const reloaded = await fresh()
  expect(reloaded.getSound()).toEqual(getSound())
  reloaded.setSound({ muted: false })
  expect(reloaded.getSound()).toMatchObject({ voice: 0, master: 61, environment: 4, muted: false })
})

test('invalid or out-of-range stored values cannot corrupt the mixer', async () => {
  storage('{')
  expect((await fresh()).getSound().master).toBe(70)
  storage(JSON.stringify({ effects: 62.6, master: -10, character: 600, mascot: null, muted: 'yes', extra: 9 }))
  const { getSound, setSound } = await fresh()
  setSound({ effects: Number.NaN, environment: Infinity })
  expect(getSound()).toEqual({
    master: 0, environment: 25, vehicles: 30, character: 100,
    effects: 63, mascot: 25, voice: 100, muted: false,
  })
})

test('blocked storage still allows instant in-session mute and clean unsubscription', async () => {
  vi.stubGlobal('localStorage', {
    getItem() { throw Error('unavailable') },
    setItem() { throw Error('unavailable') },
  })
  const { getSound, setSound, subscribeSound } = await fresh()
  const listener = vi.fn()
  const unsubscribe = subscribeSound(listener)
  expect(setSound({ muted: true })).toBe(false)
  const snapshot = getSound()
  expect(snapshot.muted).toBe(true)
  setSound({ muted: true })
  expect(getSound()).toBe(snapshot)
  expect(listener).toHaveBeenCalledTimes(1)
  unsubscribe()
  setSound({ muted: false })
  expect(listener).toHaveBeenCalledTimes(1)
})

test('other tabs update observers while subscribed, including storage clears', async () => {
  const { values } = storage()
  const events = new EventTarget()
  vi.stubGlobal('window', events)
  const { getSound, subscribeSound } = await fresh()
  const listener = vi.fn()
  const unsubscribe = subscribeSound(listener)
  const signal = (key: string | null) => events.dispatchEvent(Object.assign(new Event('storage'), { key }))
  values.set('karka:sound:v1', '{"muted":true}')
  signal('karka:city:v2')
  expect(listener).not.toHaveBeenCalled()
  signal('karka:sound:v1')
  expect(getSound().muted).toBe(true)
  values.clear()
  signal(null)
  expect(getSound().muted).toBe(false)
  unsubscribe()
  signal('karka:sound:v1')
  expect(listener).toHaveBeenCalledTimes(2)
})
