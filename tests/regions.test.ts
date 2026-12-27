import { afterEach, describe, expect, test, vi } from 'vitest'
import { Mesh, Scene } from 'three'
import { courses, destinations, type Course } from '../src/data/destinations'
import { loadCourse } from '../src/data/loadCourse'
import { missionsFor } from '../src/data/missions'
import { lots, spawn, spots, trafficSolids } from '../src/world/layout'
import { nearby, pathTo, slide } from '../src/world/motion'
import { createTown, loadDistrict } from '../src/world/town'
import { Maker } from '../src/world/townArt'
import { ground, StreetSound, type Emitter } from '../src/audio/scene'
import { foley, synthesize } from '../src/audio/synthesis'

const regions = courses.filter(c => c !== 'ta' && c !== 'ml')
afterEach(() => vi.unstubAllGlobals())

test.each(regions)('%s shop signs, prices, contact points and routes match the mission pack', async c => {
  // The artwork can arrive before its language pack during parallel startup.
  const district = await loadDistrict(c)
  await loadCourse(c)
  expect(district.course).toBe(c)
  expect(district.labels).toHaveLength(16)
  const script = new RegExp('\\p{Script=' + destinations[c].script + '}', 'u')
  for (const [, local] of district.labels) {
    expect(local).toMatch(script)
    expect([...local].filter(char => /\p{L}/u.test(char)).every(char => script.test(char)), local).toBe(true)
  }
  expect(district.labels[13][0]).toContain(c === 'hi' ? '₹10' : '₹20')
  const atlas = new Maker(), buildings = new Maker(atlas)
  district.landmarks(buildings)
  for (const lot of lots) district.building(buildings, lot.rect, lot.yaw, lot.tint, lot.sign)
  const signs = atlas.bake()
  const { uv, position } = signs.attributes
  const seen = new Set<number>()
  for (let i = 0; i < uv.count; i += 4) {
    const id = Math.floor(uv.getX(i) * 2) + 2 * Math.floor((1 - uv.getY(i + 3)) * 8)
    if (id > 7) continue
    const x = (position.getX(i) + position.getX(i + 2)) / 2
    const z = (position.getZ(i) + position.getZ(i + 2)) / 2
    expect(Math.hypot(spots[id].x - x, spots[id].z - z), district.labels[id][0]).toBeLessThan(4.1)
    seen.add(id)
  }
  signs.dispose()
  expect(seen.size).toBe(8)
  const player = { ...spawn }
  for (const [i, mission] of missionsFor(c).entries()) {
    expect(district.labels[i][0]).toBe(mission.place.toUpperCase())
    for (const step of pathTo(player, spots[i])) {
      slide(player, step.x - player.x, step.z - player.z)
      if (nearby(player) === i) break
    }
    expect(nearby(player), mission.place).toBe(i)
  }
})

// Keep one scene across switches, but account for each full town separately.
describe.sequential('district switching', () => {
  const scene = new Scene()
  test.each(regions)('%s frees all district meshes and traffic', async c => {
    // Node has no canvas. Exercise real Three geometry, transforms and disposal
    // with just the paint operations stubbed.
    const noop = () => {}
    const ctx = {
      rotate: noop, createLinearGradient: () => ({ addColorStop: noop }),
      save: noop, restore: noop, fillRect: noop, strokeRect: noop, translate: noop, scale: noop,
      fillText: noop, createRadialGradient: () => ({ addColorStop: noop }),
    }
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })

    await loadCourse(c)
    const district = await loadDistrict(c)
    const town = createTown(scene, true, district)
    const resources = new Set()
    try {
      const x = trafficSolids[0].x
      town.update(.1, spawn)
      expect(trafficSolids[0].x).not.toBe(x)
      let vertices = 0, draws = 0
      scene.traverse(o => {
        if (!(o instanceof Mesh)) return
        draws++
        if (resources.has(o.geometry)) return
        resources.add(o.geometry)
        o.geometry.addEventListener('dispose', () => resources.delete(o.geometry))
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere()
        expect(Number.isFinite(o.geometry.boundingSphere.radius)).toBe(true)
        vertices += o.geometry.attributes.position.count
      })
      expect(draws).toBeLessThan(36)
      expect(vertices).toBeLessThan(240_000)
    } finally {
      town.dispose()
    }
    expect(resources.size).toBe(0)
    expect(trafficSolids).toHaveLength(0)
    expect(scene.children).toHaveLength(0)
    expect(scene.fog).toBeNull()
    expect(scene.background).toBeNull()
  })
})

test('each eastern vista has its own geometry', async () => {
  const signatures = new Set<string>()
  for (const c of regions) {
    const art = new Maker()
    const district = await loadDistrict(c)
    district.coast(art)
    const geometry = art.bake()
    try {
      geometry.computeBoundingBox()
      expect(geometry.boundingBox!.max.y).toBeGreaterThan(7)
      expect(geometry.boundingBox!.min.x).toBeGreaterThanOrEqual(33)
      signatures.add([geometry.attributes.position.count, geometry.boundingBox!.max.y].join('/'))
    } finally {
      geometry.dispose()
    }
  }
  expect(signatures.size).toBe(8)
})

function listen(c: Course, spot: number) {
  const heard = new Set<Emitter['clip']>()
  const world = new StreetSound()
  for (let frame = 0; frame < 120; frame++)
    world.sample(c, spots[spot], .1, [], frame * .1, e => heard.add(e.clip))
  return heard
}

test.each(regions)('%s regional activity and coast agree with the actual streets', c => {
  const view = listen(c, 6)
  expect(view.has('surf')).toBe(c === 'mr')
  expect(view.has('boat')).toBe(c === 'bn')
  expect(view.has('backwater')).toBe(c === 'bn' || c === 'gu')
  expect(view.has('chirrup')).toBe(c === 'hi' || c === 'kn')
  expect(listen(c, 0).has('kitchen')).toBe(true)
  expect(listen(c, 5).has('grill')).toBe(true)
  const rail = listen(c, 4)
  expect(rail.has('tram-bell')).toBe(c === 'bn')
  expect(rail.has('metro')).toBe(c === 'hi' || c === 'kn')
  expect(listen(c, 1).has('auto')).toBe(c !== 'bn' && c !== 'mr')
  expect(ground({ x: 32, z: -16 }, c)).toBe(c === 'hi' || c === 'kn' ? 'grass' : 'concrete')
  expect(ground({ x: 32, z: -12 }, c)).toBe('concrete')
})

test.each(foley)('%s is generated locally, audible and fades to zero', key => {
  const ctx = {
    createBuffer: (_: number, size: number) => {
      const pcm = new Float32Array(size)
      return { getChannelData: () => pcm }
    },
  } as unknown as BaseAudioContext
  const pcm = synthesize(ctx, key).getChannelData(0)
  const peak = pcm.reduce((m, n) => Math.max(m, Math.abs(n)), 0)
  expect(peak).toBeGreaterThan(.05)
  expect(peak).toBeLessThan(.81)
  expect(Math.abs(pcm[0]) + Math.abs(pcm.at(-1)!)).toBe(0)
})
