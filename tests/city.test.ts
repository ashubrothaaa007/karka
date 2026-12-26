import { expect, test, vi, afterEach } from 'vitest'
import { missions } from '../src/data/missions'
import { complete, equip, newGame, readGame, saveGame, unlocked, validGame } from '../src/services/game'
import { bound, solids, spawn, spots, tea } from '../src/world/layout'
import { actor, advance, canStand, controls, distance, hit, nearby, pathTo, slide } from '../src/world/motion'

afterEach(() => vi.unstubAllGlobals())

test('walk to Biju, stop before the counter, and lose the prompt on leaving', () => {
  const p = actor({ ...spawn, yaw: 0 }),
    input = controls()
  expect(nearby(p)).toBe(-1)
  input.keys.add('KeyW')
  for (let i = 0; i < 320; i++) advance(p, input, 1 / 60)
  expect(nearby(p)).toBe(0)
  expect(distance(p, spots[0])).toBeGreaterThanOrEqual(0.69)
  input.keys.clear()
  input.keys.add('ArrowDown')
  for (let i = 0; i < 60; i++) advance(p, input, 1 / 60)
  expect(nearby(p)).toBe(-1)
})
test('all eight contacts can be reached in sequence by following walkable routes', () => {
  const p = { ...spawn }
  expect(missions.length).toBe(8)
  spots.forEach((spot, i) => {
    const path = pathTo(p, spot)
    for (const goal of path) {
      for (let step = 0; step < 1000 && nearby(p) !== i && distance(p, goal) > 0.08; step++) {
        const length = distance(p, goal)
        slide(p, ((goal.x - p.x) / length) * 0.07, ((goal.z - p.z) / length) * 0.07)
        expect(canStand(p)).toBe(true)
      }
    }
    expect(nearby(p), missions[i].place).toBe(i)
  })
})
test('no tunneling through buildings or beyond boundaries, and camera hits the facade', () => {
  const p = { x: 1.5, z: 0 }
  slide(p, 0, -45)
  expect(p.z).toBeGreaterThan(tea.z + tea.d / 2)
  expect(hit(p, tea, tea)).toBeLessThan(1)
  expect(solids.length).toBeGreaterThan(40)
  slide(p, 100, 0)
  expect(p.x).toBeLessThan(bound)
  expect(canStand(p)).toBe(true)
})
test('every destination has a clear route from each other contact', () => {
  for (const [i, start] of spots.entries())
    for (const [j, goal] of spots.entries()) {
      if (i === j) continue
      const p = { x: start.x + 1.2 * Math.sin(start.yaw), z: start.z + 1.2 * Math.cos(start.yaw) }
      expect(canStand(p), missions[i].place).toBe(true)
      for (const step of pathTo(p, goal)) {
        slide(p, step.x - p.x, step.z - p.z)
        if (nearby(p) === j) break
      }
      expect(nearby(p), missions[i].place + ' to ' + missions[j].place).toBe(j)
    }
})
test('drag changes the forward axis, sprint is faster and jumping returns to ground', () => {
  const input = controls()
  const p = actor({ x: 0, z: 0, yaw: 0 })
  input.keys.add('KeyW')
  input.dx = Math.PI * 100
  input.jump = true
  for (let n = 0; n < 12; n++) advance(p, input, 1 / 60)
  expect(p.y).toBeGreaterThan(0.5)
  expect(p.x).toBeGreaterThan(0)
  expect(p.z).toBeCloseTo(0)
  const speed = p.speed
  input.sprint = true
  for (let n = 0; n < 39; n++) advance(p, input, 1 / 60)
  expect(p.speed).toBeGreaterThan(speed)
  expect(p.y).toBe(0)
  expect(p.vy).toBe(0)
})
test('unlocked missions pay once and cosmetics cannot overdraw the wallet', () => {
  const guest = newGame()
  expect(complete(guest, 1)).toBe(guest)
  expect(equip(guest, 'lime')).toBe(guest)
  expect(unlocked(guest, 6)).toBe(true)
  expect(complete(guest, 0)).toBe(guest)
  guest.steps[0] = missions[0].turns.length - 1
  guest.history.push({
    time: Date.now(),
    mission: 0,
    passed: true,
    live: false,
    spoken: false,
    prompt: 'Ten rupees',
    reply: 'നന്ദി',
    feedback: 'Thanks',
  })
  const paid = complete(guest, 0)
  expect(paid.xp).toBe(missions[0].xp)
  expect(complete(paid, 0)).toEqual(paid)
  expect(complete({ ...paid, steps: guest.steps }, 0)).toEqual(paid)
  expect(paid.target).toBe(1)
  const changed = equip(paid, 'lime')
  expect(changed.coins).toBe(missions[0].coins - 40)
  expect(equip(equip(changed, 'coral'), 'lime').coins).toBe(changed.coins)
  expect(validGame(changed)).toBe(true)
  expect(validGame({ ...paid, position: { ...tea, yaw: 0 } })).toBe(false)
  expect(validGame({ ...paid, steps: [] })).toBe(false)
})
test('previous guests retain their XP, new saves survive reload and bad saves do not crash', () => {
  const storage = new Map([['karka:guest:v1', JSON.stringify({ language: 'ta', completed: true })]])
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key),
    setItem: (k: string, v: string) => storage.set(k, v),
  })
  const { game } = readGame()
  expect(game.language).toBe('ta')
  expect(complete(game, 0).xp).toBe(50)
  game.position.z = 2
  game.steps[1] = 1
  expect(saveGame(game)).toBe(true)
  expect(readGame()).toEqual({ game, returning: true })
  storage.set('karka:city:v2', '{')
  expect(readGame().returning).toBe(false)
})
