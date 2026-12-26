import { expect, test } from 'vitest'
import { StreetSound, Strides, ground, falloff, type Emitter, type Contact } from '../src/audio/scene'
import { synthesize, surfaces, petCues, type Effect } from '../src/audio/synthesis'
import { actor, advance, controls } from '../src/world/motion'
import { spots, type Point } from '../src/world/layout'

function sample(course: 'ta' | 'ml', p: Point, cars: Point[] = [], room = new StreetSound(), dt = 0.05) {
  const out: Emitter[] = []
  room.sample(course, p, dt, cars, dt, (e) => out.push(e))
  return out
}

test('walking contacts follow the animated stride, running is quicker, jump has one takeoff and landing', () => {
  const p = actor({ x: 0, z: 3, yaw: 0 }),
    input = controls(),
    feet = new Strides()
  function frames(n: number) {
    const result: Contact[] = []
    for (let i = 0; i < n; i++) {
      advance(p, input, 1 / 120)
      const contact = feet.update(p)
      if (p.y > 0) expect(contact).not.toBe('step')
      if (contact) result.push(contact)
    }
    return result
  }
  expect(frames(100)).toEqual([])
  input.keys.add('KeyW')
  const walk = frames(120)
  expect(walk.length).toBe(4)
  input.sprint = true
  input.keys.clear()
  input.keys.add('KeyS')
  const run = frames(120)
  expect(run.length).toBeGreaterThan(walk.length)
  input.keys.clear()
  expect(frames(60)).toEqual(['skid'])
  input.jump = true
  input.keys.add('KeyW')
  const jumping = frames(78)
  expect(jumping).toEqual(['lift', 'land'])
})

test('ground follows painted paving, asphalt, piers and beach with road precedence', () => {
  expect(ground({ x: 30, z: 0 }, 'ta')).toBe('asphalt')
  expect(ground({ x: 30, z: 11 }, 'ta')).toBe('sand')
  expect(ground({ x: 30, z: 11 }, 'ml')).toBe('concrete')
  expect(ground({ x: 33.6, z: 9 }, 'ml')).toBe('wood')
  expect(ground({ x: 33.6, z: 9 }, 'ta')).toBe('sand')
  expect(ground({ x: 36, z: 13 }, 'ml')).toBe('grass')
})

test('each contact only activates its own nearby sources and the right coast', () => {
  const voices = (i: number, code: 'ta' | 'ml') => sample(code, spots[i]).map((e) => e.clip)
  expect(voices(0, 'ta')).toContain('kitchen')
  expect(voices(0, 'ml')).not.toContain('grill')
  expect(voices(2, 'ml')).toContain('crowd')
  expect(voices(5, 'ta')).toContain('grill')
  expect(voices(6, 'ta')).toContain('surf')
  expect(voices(6, 'ta')).not.toContain('boat')
  expect(voices(6, 'ml')).toEqual(expect.arrayContaining(['backwater', 'boat', 'street-ml']))
  expect(voices(6, 'ml')).not.toContain('surf')
  expect(voices(6, 'ta')).not.toContain('kitchen')
})

test('bus arrives, idles, brakes and leaves. Rail pass is local and intermittent', () => {
  const heard = (i: number) => {
    const room = new StreetSound()
    const events: Emitter[] = []
    for (let t = 0; t < 160; t++) events.push(...sample('ta', spots[i], [], room, 0.1))
    return events
  }
  const bus = heard(3)
  const diesel = bus.filter((e) => e.clip === 'diesel')
  expect(diesel.length).toBeGreaterThan(25)
  expect(diesel.length).toBeLessThan(150)
  expect(new Set(diesel.map((e) => e.rate)).size).toBeGreaterThan(3)
  expect(bus.filter((e) => e.clip === 'brake')).toHaveLength(1)
  expect(heard(4).some((e) => e.clip === 'rails')).toBe(true)
  expect(heard(0).some((e) => e.clip === 'rails')).toBe(false)
  expect(heard(0).some((e) => e.clip === 'pour')).toBe(true)
})

test('real vehicle positions control idle, throttle, pass, attenuation, cutoff and horn cooldown', () => {
  const room = new StreetSound(),
    p = { x: 0, z: 0 }
  const vehicle = (x: number) => sample('ml', p, [{ x, z: -1.7 }], room, 0.1).find((e) => e.clip === 'auto')
  const far = vehicle(-14)!
  expect(far.point?.x).toBe(-14)
  const approach = vehicle(-13.6)!
  expect(approach.rate).toBeGreaterThan(far.rate)
  const near = vehicle(1)!
  expect(near.level).toBeGreaterThan(far.level * 5)
  expect(near.point?.x).toBe(1)
  expect(vehicle(14)!.level).toBeLessThan(near.level)
  expect(vehicle(22)).toBeUndefined()
  expect([0, 5, 10, 15].map((d) => falloff(d, 15))).toEqual([1, expect.any(Number), expect.any(Number), 0])
  const honks: number[] = []
  for (let i = 0; i < 1700; i++) {
    const x = (i % 30) * 0.34 - 11
    if (sample('ta', p, [{ x, z: 0 }], room, 0.1).some((e) => e.clip === 'horn')) honks.push(i)
  }
  expect(honks.length).toBeGreaterThan(1)
  expect(honks.slice(1).every((frame, i) => frame - honks[i] >= 209)).toBe(true)
})

test('all original short effects have audible energy, silent endpoints and headroom', () => {
  const ctx = {
    createBuffer: (_: number, size: number) => {
      const pcm = new Float32Array(size)
      return { getChannelData: () => pcm }
    },
  } as unknown as BaseAudioContext
  const clips: Effect[] = [
    ...surfaces,
    ...petCues,
    'lift',
    'skid',
    'tap',
    'mission',
    'lesson',
    'correct',
    'incorrect',
    'coin',
    'chest',
    'xp',
    'level',
    'achievement',
    'select',
    'finish',
  ]
  for (const clip of clips) {
    const pcm = synthesize(ctx, clip).getChannelData(0)
    const peak = pcm.reduce((m, n) => Math.max(m, Math.abs(n)), 0)
    expect(peak, clip).toBeGreaterThan(0.05)
    expect(peak, clip).toBeLessThan(0.81)
    expect(Math.abs(pcm[0]) + Math.abs(pcm.at(-1)!)).toEqual(0)
  }
})
