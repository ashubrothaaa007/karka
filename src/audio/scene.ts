import type { Course } from '../data/destinations'
import { buildings, garden, lawns, palms, roads, waterfront, type Point } from '../world/layout'
import { hit, type Actor } from '../world/motion'
import type { Foley, Surface } from './synthesis'
import { mixes } from './regions'

export type Bus = 'environment' | 'vehicles' | 'character' | 'effects' | 'mascot'
export type Bed =
  | 'street-ta'
  | 'street-ml'
  | 'surf'
  | 'backwater'
  | 'palm'
  | 'crowd'
  | 'kitchen'
  | 'grill'
  | 'rails'
  | 'boat'
  | 'auto'
  | 'diesel'
  | 'tyres'
export type Accent =
  'gull' | 'bird' | 'glass' | 'pour' | 'dishes' | 'whistle' | 'market' | 'brake' | 'horn' | 'bus-horn' | Foley
export type Position = Point & { y: number }
export type Emitter = {
  id: string
  clip: Bed | Accent
  bus: 'environment' | 'vehicles'
  point?: Position
  level: number
  rate: number
  blocked: boolean
  once: boolean
}

export function ground(p: Point, course: Course): Surface {
  if (roads.some((r) => Math.abs(r.x - p.x) <= r.w / 2 && Math.abs(r.z - p.z) <= r.d / 2)) return 'asphalt'
  if (course === 'ta' && p.x >= 29.744) return 'sand'
  if (garden(course) && lawns.some(l => p.x >= l.x && p.x < l.x + l.w
    && p.z >= l.z && p.z < l.z + l.d && (p.z < l.z + l.path || p.z >= l.z + l.path + l.width))) return 'grass'
  // The leading foot crosses the pier lip before the collision capsule does.
  if (course === 'ml' && p.x >= 33.5 && [-6, 9, 27].some((z) => Math.abs(z - p.z) < 1.8)) return 'wood'
  // The other plazas are paved up to the gardens.
  return Math.abs(p.x) > 34 || Math.abs(p.z) > 34 ? 'grass' : 'concrete'
}

export function falloff(distance: number, radius: number) {
  const u = Math.min(1, distance / radius)
  return (1 - u * u * (3 - 2 * u)) / Math.sqrt(1 + (u * 2.7) ** 2)
}

export type Contact = 'step' | 'lift' | 'land' | 'skid'
export class Strides {
  private stride = -1
  private air = false
  private sprint = false
  update(p: Actor): Contact | undefined {
    const last = this.stride,
      previousAir = this.air,
      sprint = this.sprint
    this.stride = p.stride
    this.air = p.y > 0
    this.sprint = p.speed > 4.8 && last !== p.stride
    if (last < 0) return
    if (this.air) return previousAir ? undefined : 'lift'
    if (previousAir) return 'land'
    if (last === p.stride && sprint) return 'skid'
    // Each half-cycle of the existing leg animation has one foot contact.
    if (p.speed > 0.15 && Math.floor(last / Math.PI + 0.5) < Math.floor(p.stride / Math.PI + 0.5))
      return 'step'
  }
}

const random = (lo: number, hi: number) => lo + Math.random() * (hi - lo)
const env = 'environment',
  motors = 'vehicles'
export class StreetSound {
  private previous: Point[] = []
  private times = new Map<string, number>()
  private horn = 0
  private busVisit = -1
  private time = 0
  private train = -1
  private car = -1
  private nextTrain = 0
  private nextBus = 0
  private nextCar = 0
  /** All source coordinates are in the same metres as the Three scene. */
  sample(
    course: Course,
    p: Point,
    dt: number,
    vehicles: readonly Point[],
    elapsed: number,
    send: (e: Emitter) => void,
  ) {
    this.time += dt
    const t = this.time, tamil = course === 'ta'
    const mix = mixes[course], water = waterfront(course), waves = tamil || course === 'mr'
    const near = (x: number, z: number) => Math.hypot(p.x - x, p.z - z)
    function place(
      id: string,
      clip: Bed | Accent,
      bus: Emitter['bus'],
      x: number,
      y: number,
      z: number,
      radius: number,
      level: number,
      rate = 1,
      once = false,
    ) {
      const dist = near(x, z)
      if (dist >= radius) return
      const point = { x, y, z }
      // Tuck sounds behind buildings. Both anchors are outdoors, apart from
      // deliberately muffled background sources beyond the station and map.
      const blocked = dist > 3 && buildings.some((b) => hit(p, point, b, 0) < 0.985)
      const gain = level * falloff(dist, radius) * (blocked ? 0.48 : 1)
      if (gain > 0.006) send({ id, clip, bus, point, level: gain, rate, once, blocked })
    }
    const event = (
      clip: Accent,
      x: number,
      y: number,
      z: number,
      radius: number,
      volume: number,
      min: number,
      max: number,
      bus: Emitter['bus'] = env,
    ) => {
      if (near(x, z) > radius * 0.83) return
      const due = this.times.get(clip)
      if (due === undefined) this.times.set(clip, t + random(0.8, Math.min(4, min)))
      else if (t >= due) {
        this.times.set(clip, t + random(min, max))
        place(clip, clip, bus, x, y, z, radius, volume, random(0.91, 1.09), true)
      }
    }
    // A quiet diffuse bed ties the point sources together. Reduce the city
    // wash on the water's edge, and spread the waves along the actual coast.
    const coastal = falloff(Math.max(0, 34 - p.x), 17)
    send({
      id: 'street',
      clip: mix.street,
      bus: env,
      level: mix.city * (1 - coastal * (water ? .68 : .48)),
      rate: mix.rate,
      once: false,
      blocked: false,
    })
    if (water) for (const z of [-33, -17, -1, 15, 31]) {
      place(
        'water' + z,
        waves ? 'surf' : 'backwater',
        env,
        waves ? 36.2 : 35,
        0.32,
        z,
        21,
        waves ? course === 'mr' && z === 15 ? .22 : .96 : .82,
        1 + z * 0.0017,
      )
    }
    place('plaza', 'crowd', env, 31, 1.3, -11, 12, mix.plaza)
    if (waves) event('gull', 35, 6, p.z - 5, 19, 0.46, 13, 29)
    else if (course === 'ml') {
      // Follow the bobbing ferry group built in landmarks.ts and town.ts.
      for (let i = 0; i < 4; i++) {
        const z = i * 17 - 22 + Math.sin(elapsed * 0.35) * 0.7
        place('ferry' + i, 'boat', motors, 42 + (i % 2) * 7, 0.7, z, 24, 0.54, 0.92 + i * 0.033)
      }
    } else if (course === 'bn') {
      place('ferry', 'boat', motors, 40, .7, -10 + Math.sin(elapsed * .35) * .7, 23, .58, .95)
    } else if (garden(course)) {
      place('park', 'palm', env, 35, 3.4, -12, 15, .52, .84)
      event('chirrup', 32, 4, -13, 13, .39, 6, 13)
    }
    let closest = Infinity,
      tree = palms[0]
    for (const a of palms) {
      const d = near(a[0], a[1])
      if (d < closest) {
        tree = a
        closest = d
      }
    }
    if (closest < 11) {
      place(
        'leaves' + tree[0] + '-' + tree[1],
        'palm',
        env,
        tree[0],
        tree[2] * 0.68,
        tree[1],
        12,
        mix.leaves,
      )
      if (!tamil) event('bird', tree[0], tree[2] * 0.8, tree[1], 15, 0.26, 8, 21)
    }
    place('tea', 'kitchen', env, 1.1, 1.3, -8.65, 10, 0.74, tamil ? 1.02 : 0.95)
    event('glass', -0.75, 1, -8.55, 10, 0.36, 5, 13)
    event('pour', 1.1, 1, -8.4, 9, 0.63, 6, 12)
    if (course === 'kn' || course === 'te') event('tumbler', 2.54, 1.4, -9.1, 9, .42, 5, 11)
    place('meal', 'grill', env, 8.8, 1.4, 8.9, 11, mix.grill, tamil ? 1.07 : .88 * mix.rate)
    place('dining', 'crowd', env, 6.7, 1.3, 8.9, 10, 0.28, 0.94)
    event('dishes', 8.3, 1, 8.8, 11, 0.41, 5, 10)
    place('bazaar', 'crowd', env, -21, 1.4, 8.8, 16, 0.72)
    event('market', -21.5, 1, 8.65, 13, 0.61, 4, 9)
    if (course === 'hi' || course === 'pa' || course === 'mr') event('spatula', 8.86, 1, 8.91, 11, .56, 6, 11)
    if (course !== 'ml' && !tamil) {
      place('shop', 'crowd', env, 23.18, 1.18, 8.87, 9, .34, .89)
      if (course === 'bn') event('tumbler', 23.9, 1.2, 8.71, 9, .28, 7, 13)
      else if (course !== 'mr') event('rustle', 23.9, 1.2, 8.71, 9, .47, 6, 12)
    }
    place('stand', mix.stand, motors, -20, 0.58, -9.2, 10, 0.33, 0.76)
    place('station', 'crowd', env, 0, 1.6, 28.46, 15, 0.52, 1.03)
    place('stop', 'crowd', env, -4.3, 1.4, 16.1, 10, 0.35, 0.98)
    // Station arrivals, cross traffic and buses are beyond the playable area.
    if (near(0, 28) < 16 && t >= this.nextTrain) {
      this.train = t
      this.nextTrain = t + random(32, 57)
    }
    const rail = t - this.train
    if (this.train >= 0 && rail < 14) {
      const tram = mix.rail === 'tram'
      place('train', 'rails', motors, (rail - 7) * (tram ? 2.4 : 3.9), 1.4, tram ? 31.6 : 34.9,
        24, tram ? .95 : 1.5, (tram ? .76 : .94) + rail * .01)
      if (rail > 3 && rail < 9) {
        if (tram) event('tram-bell', 3, 2.7, 29, 18, .57, 32, 48, motors)
        else if (mix.rail === 'metro') event('metro', 3, 1.8, 30, 18, .66, 32, 48, motors)
        else event('whistle', 3, 2, 35, 24, 0.68, 37, 74, motors)
      }
    }
    if (near(-4.5, 16) < 13 && t >= this.nextBus) {
      this.busVisit = t
      this.nextBus = t + random(24, 49)
    }
    const bus = t - this.busVisit
    if (this.busVisit >= 0 && bus < 13) {
      const drift = bus < 3 ? -((3 - bus) ** 2) * 1.8 : bus > 8 ? (bus - 8) ** 2 * 0.91 : 0
      place(
        'bus',
        'diesel',
        motors,
        -8.1,
        0.64,
        16 + drift,
        15,
        0.56,
        0.82 + Math.min(1, Math.abs(drift) * 0.27) * 0.57,
      )
      if (bus > 2.4 && bus - dt <= 2.4) place('air', 'brake', motors, -8, 1, 16, 13, 0.57, 1, true)
      if (bus > 10 && bus - dt <= 10 && t > this.horn && Math.random() < 0.25) {
        place('bus-horn', 'bus-horn', motors, -8, 2, 23, 18, 0.24, 1, true)
        this.horn = t + 24
      }
    }
    if (t >= this.nextCar) {
      this.car = t
      this.nextCar = t + random(9, 19)
    }
    const passing = t - this.car
    if (passing < 8) {
      // Remote cross traffic travels along the two roads beyond the walkable area.
      place('north-pass', 'tyres', motors, -39 + passing * 10, 0.56, -36, 20, 0.53, 1.12 - passing * 0.021)
      place('west-pass', 'tyres', motors, -36, 0.56, 39 - passing * 10, 17, 0.51, 1.04 - passing * 0.016)
    }
    if (!this.horn) this.horn = t + random(9, 19)
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i],
        last = this.previous[i]
      const speed = last ? Math.min(5.2, Math.hypot(v.x - last.x, v.z - last.z) / dt) : 0
      const d = near(v.x, v.z)
      const approach = last ? (near(last.x, last.z) - d) / dt : 0
      const pitch =
        (0.75 + speed * 0.135 + i * 0.011) * (1 + Math.max(-0.05, Math.min(0.05, approach * 0.012)))
      this.previous[i] = { x: v.x, z: v.z }
      if (d > 18) continue
      place('motor' + i, mix.stand, motors, v.x, 0.57, v.z, 18, 0.41 + speed * 0.054, pitch)
      if (speed > 0.4)
        place('tread' + i, 'tyres', motors, v.x, 0.15, v.z, 12, speed * 0.055, 0.75 + 0.082 * speed)
      if (t >= this.horn && speed > 1.2 && approach > 0.5 && d > 4 && d < 12) {
        this.horn = t + random(21, 46)
        place('beep', 'horn', motors, v.x, 1.1, v.z, 16, 0.38, random(0.93, 1.065), true)
      }
    }
  }
}
