import { bound, playerRadius as radius, solids, spots, trafficSolids, type Point, type Rect } from './layout'

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(x, b))
export const facing = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z)
export const turn = (from: number, to: number, t: number) =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * (1 - Math.exp(-t))
const npcBoxes = spots.map((p) => ({ ...p, w: 0.68, d: 0.68, h: 1.85 }))
const obstacles = solids.concat(npcBoxes)

function inside({ x, z }: Point, b: Rect, pad: number) {
  return Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad
}

export function canStand(p: Point, pad = radius) {
  return Math.abs(p.x) <= bound - pad && Math.abs(p.z) <= bound - pad && !obstacles.some((b) => inside(p, b, pad))
}

// Slab intersection, as a fraction of the segment. Also used by the camera boom.
export function hit(a: Point, b: Point, box: Rect, pad = 0) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  const w = box.w / 2 + pad,
    d = box.d / 2 + pad
  const x = box.x - a.x,
    z = box.z - a.z
  if ((Math.abs(dx) < 1e-7 && Math.abs(x) > w) || (Math.abs(dz) < 1e-7 && Math.abs(z) > d)) return 1
  const x1 = (x - w) / (dx || 1e-8),
    x2 = (x + w) / (dx || 1e-8)
  const z1 = (z - d) / (dz || 1e-8),
    z2 = (z + d) / (dz || 1e-8)
  const near = Math.max(0, Math.min(x1, x2), Math.min(z1, z2))
  return near <= Math.min(1, Math.max(x1, x2), Math.max(z1, z2)) ? near : 1
}
export function clear(a: Point, b: Point, pad = 0) {
  return !solids.some((box) => hit(a, b, box, pad) < 1)
}
export function nearby(p: Point) {
  return spots.findIndex(
    (s) => distance(p, s) <= 2.65 && clear(p, s, 0.08) && !trafficSolids.some((b) => hit(p, s, b) < 1),
  )
}

// Resolve one axis at a time to slide alongside walls. Bound every step for slow frames.
export function slide(p: Point, x: number, z: number, pad = radius, traffic = true) {
  const steps = Math.ceil(Math.hypot(x, z) / 0.14)
  for (let i = 0; i < steps; i++) {
    for (const axis of ['x', 'z'] as const) {
      const old = p[axis]
      p[axis] += (axis === 'x' ? x : z) / steps
      if (!canStand(p, pad) || (traffic && trafficSolids.some((b) => inside(p, b, pad)))) p[axis] = old
    }
  }
}
type Walk = { target: number; path: Point[]; waiting: number; facePath: boolean }
export function controls() {
  return { keys: new Set<string>(), side: 0, forward: 0, sprint: false, jump: false, dx: 0, dy: 0, walk: null as Walk | null }
}
export type Input = ReturnType<typeof controls>
export function walkWithKili(input: Input, player: Point, target: number, facePath: boolean) {
  release(input)
  if (spots[target] && nearby(player) !== target) {
    input.walk = { target, path: pathTo(player, spots[target], .53), waiting: 0, facePath }
  }
}
export function release(input: Input) {
  input.walk = null
  input.keys.clear()
  input.jump = input.sprint = false
  input.dx = input.dy = input.forward = input.side = 0
}
export function actor(p: Point & { yaw: number }) {
  return { ...p, facing: p.yaw + Math.PI, pitch: 0.236, y: 0, vy: 0, land: 0, speed: 0, stride: 0 }
}
export type Actor = ReturnType<typeof actor>
export function advance(p: Actor, input: Input, delta: number) {
  const dt = Math.min(delta, 0.1)
  const pressed = (a: string, b: string) => Number(input.keys.has(a) || input.keys.has(b))
  const f = pressed('KeyW', 'ArrowUp') - pressed('KeyS', 'ArrowDown') + input.forward
  const s = pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft') + input.side
  // Follow the same route as the map, on foot, until the normal Talk prompt.
  // Manual input always takes priority. Menus and loss of focus call release().
  if (input.walk && (s || f || input.jump || input.dx || input.dy || nearby(p) === input.walk.target))
    input.walk = null
  const walk = input.walk
  if (walk && walk.path.length > 1 && distance(p,walk.path[0]) < .12) walk.path.shift()
  p.yaw -= input.dx * 0.005
  p.pitch = clamp(p.pitch + input.dy * 0.0035, 0.035, 0.98)
  input.dx = input.dy = 0
  const moving = walk ? 1 : Math.hypot(f, s)
  const running = input.sprint || pressed('ShiftLeft', 'ShiftRight')
  const speed = (running ? 6.6 : 3.65) * Math.min(moving, 1)
  p.speed += (speed - p.speed) * (1 - Math.exp(-dt * (speed ? 15 : 25)))
  if (moving > 0.05) {
    const angle = walk ? facing(p,walk.path[0]) : p.yaw + Math.atan2(s, -f)
    if (walk?.facePath) p.yaw = turn(p.yaw, angle - Math.PI, dt * 5)
    p.facing = turn(p.facing, angle, dt * 17)
    const prevX = p.x,
      prevZ = p.z
    const step = walk ? Math.min(p.speed * dt, distance(p,walk.path[0])) : p.speed * dt
    slide(p, Math.sin(angle) * step, Math.cos(angle) * step)
    const travel = Math.hypot(prevX - p.x, prevZ - p.z)
    if (walk) {
      // Sliding past traffic is allowed. Stop safely if a crossing stays blocked.
      walk.waiting = travel < .001 ? walk.waiting + dt : 0
      if (walk.waiting > 4 || nearby(p) === walk.target) input.walk = null
    }
    p.stride += travel * (running ? 2.6 : 3.5)
    if (travel < 0.0001) p.speed = 0
  }
  if (input.jump && !p.y && !p.vy) p.vy = 5.8
  input.jump = false
  p.land = Math.max(0, p.land - dt * 6)
  p.y += p.vy * dt - 9 * dt * dt
  p.vy -= dt * 18
  if (p.y <= 0) {
    if (p.vy < -3) p.land = 1
    p.y = p.vy = 0
  }
}

// Breadth-first route on a quarter-metre grid. Rebuild only on a blocked sight line.
// The target NPC's own footprint is omitted so the route ends at their feet.
const resolution = 4
const width = 2 * resolution * bound + 1
const cell = (p: Point) => Math.round((p.z + bound) * resolution) * width + Math.round((p.x + bound) * resolution)
const point = (i: number): Point => ({
  x: (i % width) / resolution - bound,
  z: Math.floor(i / width) / resolution - bound,
})
const grids = new Map<string, Uint8Array>()
function grid(pad: number, skip: number) {
  const key = pad + '/' + skip
  if (!grids.has(key)) {
    const field = new Uint8Array(width * width).fill(1)
    const lo = Math.ceil(pad * resolution)
    for (let i = 0; i < width; i++) {
      field.fill(0, i * width, i * width + (i < lo || i >= width - lo ? width : lo))
      field.fill(0, (i + 1) * width - lo, (i + 1) * width)
    }
    for (const box of obstacles) {
      if (box === npcBoxes[skip]) continue
      const start = Math.max(0, Math.ceil((bound + box.x - box.w / 2 - pad) * resolution))
      const end = Math.min(width, Math.floor((bound + box.x + box.w / 2 + pad) * resolution) + 1)
      const first = Math.max(0, Math.ceil((bound + box.z - box.d / 2 - pad) * resolution))
      const last = Math.min(width - 1, Math.floor((bound + box.z + box.d / 2 + pad) * resolution))
      for (let i = first; i <= last; i++) field.fill(0, i * width + start, i * width + end)
    }
    grids.set(key, field)
  }
  return grids.get(key)!
}
export function pathTo(start: Point, goal: Point, pad = 0.4): Point[] {
  const skip = spots.findIndex((s) => s.x === goal.x && s.z === goal.z)
  const walkable = (a: Point, b: Point) =>
    !obstacles.some((box) => box !== npcBoxes[skip] && hit(a, b, box, pad) < 1)
  if (walkable(start, goal)) return [goal]
  const open = grid(pad, skip)
  let from = cell(start)
  const end = cell(goal)
  if (!open[from]) {
    const origin = from
    let nearest = Infinity
    for (let dx = -3; dx <= 3; dx++)
      for (let dz = -3; dz <= 3; dz++) {
        const i = origin + dx + dz * width
        if (!open[i]) continue
        const d = distance(start, point(i))
        if (d < nearest) {
          nearest = d
          from = i
        }
      }
  }
  const parent = new Int32Array(open.length).fill(-1)
  const queue = new Int32Array(open.length)
  parent[from] = from
  queue[0] = from
  let best = from
  let closest = Infinity
  for (let i = 0, n = 1; i < n; i++) {
    const here = queue[i]
    if (here === end) {
      best = end
      break
    }
    const d = ((here % width) - (end % width)) ** 2 + (Math.floor(here / width) - Math.floor(end / width)) ** 2
    if (d < closest) {
      best = here
      closest = d
    }
    for (const next of [here - 1, here + 1, here + width, here - width]) {
      if (open[next] && parent[next] === -1) {
        parent[next] = here
        queue[n++] = next
      }
    }
  }
  const result: Point[] = [goal]
  let towards = goal
  for (let i = best; i !== from; i = parent[i]) {
    if (!walkable(point(parent[i]), towards)) {
      towards = point(i)
      result.push(towards)
    }
  }
  if (!walkable(start, towards) && distance(start, point(from)) > 0.2) result.push(point(from))
  return result.reverse()
}
