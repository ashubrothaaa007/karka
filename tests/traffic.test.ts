import { describe, expect, it } from 'vitest'
import { solids, spawn, trafficSolids, walks, type Rect } from '../src/world/layout'
import { actor, advance, canStand, controls, nearby } from '../src/world/motion'
import { routes } from '../src/world/traffic'

const intersects = (a: Rect, b: Rect) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.d + b.d) / 2

describe('Kochi traffic', () => {
  it('lets a guest walk to Biju even when an auto reaches the crossing first', () => {
    for (const dt of [1 / 60, 1 / 27]) {
      for (let delay = 0; delay < 5; delay += .25) {
        const traffic = routes()
        const player = actor({ ...spawn, yaw: 0 })
        const input = controls()
        input.forward = 1
        trafficSolids.push(...traffic.bodies)
        try {
          for (let t = 0; t < delay; t += dt) traffic.advance(dt, player)
          for (let t = 0; t < 9 && nearby(player) < 0; t += dt) {
            advance(player, input, dt)
            traffic.advance(dt, player)
          }
          expect(nearby(player), `Waited ${delay}s, stopped at z=${player.z}`).toBe(0)
        } finally {
          trafficSolids.length = 0
        }
      }
    }
  })

  it('leaves room for a guest reloading in a traffic lane', () => {
    const traffic = routes()
    const player = { ...traffic.bodies[0], w: .72, d: .72 }
    traffic.advance(.016, player)
    expect(traffic.bodies.some(body => intersects(player, body))).toBe(false)
  })

  it('keeps pedestrian routes clear of scenery and stationary locals', () => {
    for (const [a, b] of walks) {
      for (let i = 0; i <= 100; i++) {
        const p = { x: a.x + (b.x - a.x) * i / 100, z: a.z + (b.z - a.z) * i / 100 }
        expect(canStand(p, .22), `obstruction at ${p.x}, ${p.z}`).toBe(true)
      }
    }
  })

  it('completes continuous circuits without driving into buildings, palms or other vehicles', () => {
    const traffic = routes()
    const last = traffic.bodies.map(b => ({ ...b }))
    const distances = traffic.bodies.map(() => 0)
    let worstStep = 0
    let contact = false
    for (let i = 0; i < 1200; i++) {
      traffic.advance(.1, spawn)
      traffic.bodies.forEach((body, j) => {
        const moved = Math.hypot(body.x - last[j].x, body.z - last[j].z)
        worstStep = Math.max(worstStep, moved)
        distances[j] += moved
        contact ||= solids.some(s => intersects(s, body)) || traffic.bodies.some(b => b !== body && intersects(b, body))
        Object.assign(last[j], body)
      })
    }
    expect(contact).toBe(false)
    expect(worstStep).toBeLessThan(.5)
    expect(Math.min(...distances)).toBeGreaterThan(300)
  })

  it('waits for a player in the centre crossing, then clears the road', () => {
    const traffic = routes()
    const player = { x: 0, z: -1.7, w: .72, d: .72, h: 2 }
    let contact = false
    for (let i = 0; i < 240; i++) {
      traffic.advance(.1, player)
      contact ||= traffic.bodies.some(body => intersects(player, body))
    }
    expect(contact).toBe(false)
    expect(traffic.bodies[0].x).toBeLessThan(-1.5)
    for (let i = 0; i < 24; i++) traffic.advance(.1, spawn)
    expect(traffic.bodies[0].x).toBeGreaterThan(1)
  })
})
