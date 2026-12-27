import { expect, test, vi } from 'vitest'
import { governor, graphics, initialDetail, saveGraphics, type Detail } from '../src/services/graphics'

test('Auto conserves fill rate on phones, limited cores or limited RAM. Explicit settings take precedence.', () => {
  expect(initialDetail('auto', 390, 12, 8)).toBe('low')
  expect(initialDetail('auto', 1440, 4, 8)).toBe('low')
  expect(initialDetail('auto', 1440, 16, 4)).toBe('low')
  expect(initialDetail('auto', 1440, 12)).toBe('medium')
  expect(initialDetail('high', 390, 4, 2)).toBe('high')
})
test('Auto needs sustained pressure and delays upgrades after a downgrade', () => {
  const sample = governor()
  let detail: Detail = 'medium'
  function render(frames: number, delta: number) {
    for (let n = 0; n < frames; n++) detail = sample(detail, delta)
    return detail
  }
  expect(render(20, 1)).toBe('medium')
  expect(render(75, .05)).toBe('medium')
  expect(render(45, .05)).toBe('low')
  expect(render(1200, .01)).toBe('low')
  expect(render(1500, .01)).toBe('medium')
  expect(render(3000, .01)).toBe('high')
})
test('Rendering settings are local to a device and tolerate blocked or invalid storage', () => {
  const store = new Map<string,string>()
  try {
    vi.stubGlobal('localStorage',{getItem: store.get.bind(store), setItem: store.set.bind(store)})
    expect(graphics()).toBe('auto')
    saveGraphics('high')
    expect(graphics()).toBe('high')
    expect([...store.keys()]).toEqual(['karka:graphics:v1'])
    store.set('karka:graphics:v1','corrupt')
    expect(graphics()).toBe('auto')
    vi.stubGlobal('localStorage',undefined)
    expect(graphics()).toBe('auto')
    expect(() => saveGraphics('low')).not.toThrow()
  } finally { vi.unstubAllGlobals() }
})
