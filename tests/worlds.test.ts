import { afterEach, expect, test, vi } from 'vitest'
import { Mesh, Scene } from 'three'
import { missionsFor } from '../src/data/missions'
import { lots, spawn, spots, trafficSolids } from '../src/world/layout'
import { createTown, loadDistrict } from '../src/world/town'
import { Maker } from '../src/world/townArt'

afterEach(() => vi.unstubAllGlobals())

test.each(['ta', 'ml'] as const)('%s landmarks bind every local to a sign in the correct script', async course => {
  const district = await loadDistrict(course)
  expect(district.course).toBe(course)
  const missions = missionsFor(course)
  const atlas = new Maker()
  const art = new Maker(atlas)
  district.landmarks(art)
  for (const lot of lots) district.building(art, lot.rect, lot.yaw, lot.tint, lot.sign)
  const signs = atlas.bake()
  const { position, uv } = signs.attributes
  expect(uv.count).toEqual(position.count)
  // Read each baked quad's top-left UV and centre in world coordinates.
  // A correct translation alone wouldn't catch a sign on the wrong shop.
  const locations = new Map<number, { x: number; z: number }>()
  for (let i = 0; i < uv.count; i += 4) {
    const label = Math.floor(uv.getX(i) * 2) + 2 * Math.floor((1 - uv.getY(i + 3)) * 8)
    locations.set(label, {
      x: (position.getX(i) + position.getX(i + 2)) / 2,
      z: (position.getZ(i) + position.getZ(i + 2)) / 2,
    })
  }
  signs.dispose()
  expect(missions.length).toBe(spots.length)
  for (const [i, mission] of missions.entries()) {
    expect(district.labels[i][0]).toBe(mission.place.toUpperCase())
    const sign = locations.get(i)!
    expect(sign, mission.place).toBeDefined()
    expect(Math.hypot(spots[i].x - sign.x, spots[i].z - sign.z), mission.place).toBeLessThan(4.1)
  }
  for (const [, native] of district.labels) {
    expect(native).toMatch(course === 'ta' ? /\p{Script=Tamil}/u : /\p{Script=Malayalam}/u)
    expect(native).not.toMatch(course === 'ta' ? /\p{Script=Malayalam}/u : /\p{Script=Tamil}/u)
  }
})

test('switching destinations replaces geometry and removes old traffic and lights', async () => {
  // Exercise the real meshes, traffic update and teardown with only the
  // browser canvas paint operations replaced for the Node test runner.
  const noop = () => {}
  const ctx = {
    createLinearGradient: () => ({ addColorStop: noop }),
    save: noop, restore: noop, fillRect: noop, strokeRect: noop, translate: noop, scale: noop,
    rotate: noop, fillText: noop, beginPath: noop, moveTo: noop, lineTo: noop, fill: noop,
    arc: noop, bezierCurveTo: noop, stroke: noop, createRadialGradient: () => ({ addColorStop: noop }),
  }
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  const scene = new Scene()
  const counts: number[] = []
  for (const course of ['ml', 'ta', 'ml'] as const) {
    const world = createTown(scene, true, await loadDistrict(course))
    try {
      expect(trafficSolids.length).toBeGreaterThan(0)
      const start = trafficSolids[0].x
      world.update(.1, spawn)
      expect(trafficSolids[0].x).not.toBe(start)
      let count = 0
      scene.traverse(obj => {
        if (obj instanceof Mesh) {
          if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere()
          expect(Number.isFinite(obj.geometry.boundingSphere.radius)).toBe(true)
          count += obj.geometry.attributes.position.count
        }
      })
      expect(count).toBeGreaterThan(0)
      counts.push(count)
    } finally {
      world.dispose()
    }
    expect(trafficSolids).toHaveLength(0)
    expect(scene.children).toHaveLength(0)
    expect(scene.fog).toBeNull()
    expect(scene.background).toBeNull()
  }
  expect(counts[0]).not.toEqual(counts[1])
  expect(counts[0]).toEqual(counts[2])
})
