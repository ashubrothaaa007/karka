import type { Course } from '../data/destinations'
import type { Point } from '../world/layout'
import type { Actor } from '../world/motion'
import { getSound } from './preferences'
import { getFocus } from './focus'
import { StreetSound, Strides, ground, type Emitter, type Position, type Bus } from './scene'
import { synthesize, isFoley, petCues, type Effect, type Cue } from './synthesis'

const buses: Bus[] = ['environment', 'vehicles', 'character', 'effects', 'mascot']
type Clip = Emitter['clip']
function ease(param: AudioParam, target: number, now: number, seconds = 0.032) {
  param.setTargetAtTime(target, now, seconds)
}

// Pool the expensive panners, filters and gains. Buffer sources themselves
// are single use in Web Audio and release their connections on ended.
class Strip {
  volume: GainNode
  pan?: PannerNode
  filter?: BiquadFilterNode
  source?: AudioBufferSourceNode
  constructor(private ctx: AudioContext) {
    this.volume = ctx.createGain()
  }
  start(
    buffer: AudioBuffer,
    dest: GainNode,
    rate: number,
    volume: number,
    point?: Position,
    delay = 0,
    loop = false,
  ) {
    const ctx = this.ctx,
      node = ctx.createBufferSource()
    this.source = node
    node.buffer = buffer
    node.loop = loop
    node.playbackRate.value = rate
    const at = ctx.currentTime + delay
    this.volume.gain.cancelScheduledValues(0)
    this.volume.gain.value = loop ? 0 : volume
    this.volume.connect(dest)
    if (point) {
      if (!this.pan) {
        this.pan = ctx.createPanner()
        this.pan.panningModel = 'equalpower'
        // The scene uses finite-radius falloff and wall occlusion.
        this.pan.rolloffFactor = 0
        this.filter = ctx.createBiquadFilter()
        this.filter.type = 'lowpass'
        this.filter.Q.value = -3
        this.filter.connect(this.pan)
        this.pan.connect(this.volume)
      }
      this.filter!.frequency.cancelScheduledValues(0)
      this.filter!.frequency.value = 15000
      this.position(point, true)
      node.connect(this.filter!)
    } else node.connect(this.volume)
    node.onended = () => {
      if (this.source === node) this.clear()
    }
    node.start(at, loop ? Math.random() * buffer.duration : 0)
  }
  position(point: Position, immediate = false) {
    const pan = this.pan!
    if (!pan.positionX) return pan.setPosition(point.x, point.y, point.z)
    const move = (p: AudioParam, n: number) => {
      if (immediate) {
        p.cancelScheduledValues(0)
        p.value = n
      } else ease(p, n, this.ctx.currentTime, 0.026)
    }
    move(pan.positionX, point.x)
    move(pan.positionY, point.y)
    move(pan.positionZ, point.z)
  }
  follow(e: Emitter) {
    const now = this.ctx.currentTime
    if (e.point) {
      this.position(e.point)
      ease(this.filter!.frequency, e.blocked ? 1150 : 3800 + Math.min(1, e.level * 2) * 11000, now, 0.07)
    }
    ease(this.volume.gain, e.level, now, 0.067)
    ease(this.source!.playbackRate, e.rate, now, 0.071)
  }
  clear() {
    const node = this.source
    if (!node) return
    this.source = undefined
    node.onended = null
    node.stop()
    node.disconnect()
    this.volume.disconnect()
  }
}

export class Mixer {
  private buses = {} as Record<Bus, GainNode>
  private master: GainNode
  private world: GainNode
  private loops = new Map<string, { strip: Strip; seen: number }>()
  private shots: Strip[] = []
  private effects = new Map<string, AudioBuffer>()
  private sole = 0
  private files = new Map<Clip, AudioBuffer>()
  private loading = new Set<Clip>()
  private retryAt = new Map<Clip, number>()
  private requests = new AbortController()
  private scene = new StreetSound()
  private stride = new Strides()
  private nextStep = 0
  private nextPet = 0
  private nextTap = 0
  private lastFrame = -1
  private pet?: Position
  private flow = 0
  private state = 'Welcome'
  private course?: Course
  private inactive = false
  private muted = false
  private quiet?: ReturnType<typeof setTimeout>
  private epoch = 0
  private heard = new Set<string>()
  constructor(private ctx: AudioContext) {
    this.master = ctx.createGain()
    this.world = ctx.createGain()
    const limit = ctx.createWaveShaper()
    // Unity through the normal mix, smooth peaks only if many buses are maximised.
    const curve = new Float32Array(2049)
    for (let i = 0; i < curve.length; i++) {
      const x = i / 1024 - 1
      curve[i] =
        Math.abs(x) < 0.62 ? x : Math.sign(x) * (0.62 + 0.28 * Math.tanh((Math.abs(x) - 0.62) / 0.28))
    }
    limit.curve = curve
    limit.connect(this.master)
    this.master.connect(ctx.destination)
    this.world.connect(limit)
    this.world.gain.value = 0
    for (const name of buses) {
      const channel = ctx.createGain()
      this.buses[name] = channel
      channel.connect(
        name === 'environment' || name === 'vehicles' || name === 'character' ? this.world : limit,
      )
    }
    this.balance()
  }
  private get walking() {
    return this.state === 'Explore' || this.state === 'Talk'
  }
  balance() {
    const levels = getSound(),
      now = this.ctx.currentTime
    this.muted = this.inactive || levels.muted || levels.master === 0 || getFocus() !== 'idle'
    const output = this.master.gain
    output.cancelScheduledValues(now)
    if (this.muted) {
      // Hard gate after the limiter, including delayed rewards and one-shots.
      output.setValueAtTime(0, now)
      this.stopShots()
    } else ease(output, levels.master / 100, now, 0.052)
    for (const id of buses) ease(this.buses[id].gain, levels[id] / 100, now, 0.019)
  }
  screen(course: Course, state: string) {
    if (course !== this.course) {
      this.reset()
      this.course = course
    }
    this.state = state
    this.stride = new Strides()
    this.lastFrame = -1
    clearTimeout(this.quiet)
    const output = this.world.gain,
      now = this.ctx.currentTime
    output.cancelScheduledValues(now)
    ease(
      output,
      state === 'Explore' ? 1 : state === 'Talk' ? 0.075 : 0,
      now,
      state === 'Explore' ? 0.105 : 0.034,
    )
    if (!this.walking) this.quiet = setTimeout(() => this.clearWorld(), 260)
  }
  visibility(hidden: boolean) {
    this.inactive = hidden
    this.balance()
    if (hidden) {
      this.clearWorld()
      void this.ctx.suspend().catch(() => {})
    } else if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {})
  }
  private stopShots() {
    this.epoch++
    for (const channel of this.shots) channel.clear()
  }
  private clearWorld() {
    for (const { strip } of this.loops.values()) strip.clear()
    this.loops.clear()
    this.lastFrame = -1
  }
  private reset() {
    clearTimeout(this.quiet)
    this.clearWorld()
    this.stopShots()
    this.requests.abort()
    this.requests = new AbortController()
    this.files.clear()
    this.loading.clear()
    this.retryAt.clear()
    this.scene = new StreetSound()
    this.pet = undefined
    this.nextPet = this.nextStep = 0
  }
  dispose() {
    this.reset()
    this.master.disconnect()
    this.effects.clear()
    void this.ctx.close().catch(() => {})
  }
  private load(clip: Clip, event?: Emitter) {
    if (this.loading.has(clip) || (this.retryAt.get(clip) ?? 0) > this.ctx.currentTime) return
    this.loading.add(clip)
    const { signal } = this.requests,
      epoch = this.epoch
    const began = this.ctx.currentTime
    void fetch('/audio/' + clip + '.mp3', { signal })
      .then(async (res) => {
        if (!res.ok) throw Error('Audio unavailable')
        const buffer = await this.ctx.decodeAudioData(await res.arrayBuffer())
        if (signal.aborted) return
        this.files.set(clip, buffer)
        if (event && epoch === this.epoch && this.walking && this.ctx.currentTime - began < 0.6)
          this.spot(event)
      })
      .catch(() => {
        if (!signal.aborted) this.retryAt.set(clip, this.ctx.currentTime + 45)
      })
      .finally(() => {
        if (!signal.aborted) this.loading.delete(clip)
      })
  }
  private spot = (e: Emitter) => {
    if (this.muted || !getSound()[e.bus]) return
    if (isFoley(e.clip)) {
      this.effect(e.clip, e.bus, e.level, 0, e.rate, e.point)
      return
    }
    const buffer = this.files.get(e.clip)
    if (!buffer) {
      this.load(e.clip, e.once ? e : undefined)
      return
    }
    if (e.once) {
      this.shot(buffer, e.bus, e.level, e.rate, e.point)
      return
    }
    this.heard.add(e.id)
    let running = this.loops.get(e.id)
    if (!running) {
      if (this.loops.size >= 15) return
      const strip = this.slot()
      if (!strip) return
      strip.start(buffer, this.buses[e.bus], e.rate, 0, e.point, 0, true)
      running = { strip, seen: this.flow }
      this.loops.set(e.id, running)
    }
    running.seen = this.flow
    running.strip.follow(e)
  }
  private pool: Strip[] = []
  private slot() {
    const free = this.pool.find((s) => !s.source)
    if (free) return free
    if (this.pool.length >= 15) return
    const next = new Strip(this.ctx)
    this.pool.push(next)
    return next
  }
  private shot(buffer: AudioBuffer, bus: Bus, gain: number, rate: number, point?: Position, delay = 0) {
    if (this.muted || !getSound()[bus]) return
    let slot = this.shots.find((s) => !s.source)
    if (!slot) {
      if (this.shots.length >= 10) return
      slot = new Strip(this.ctx)
      this.shots.push(slot)
    }
    slot.start(buffer, this.buses[bus], rate, gain, point, delay)
  }
  private effect(key: Effect, bus: Bus, gain: number, delay = 0, rate = 1, point?: Position) {
    if (this.muted || !getSound()[bus]) return
    // Keep three different heel and toe textures per surface. Never repeat
    // the immediately preceding sample, even on long straight streets.
    const step = bus === 'character' && key !== 'lift' && key !== 'skid'
    if (step) this.sole = (this.sole + 1 + Math.floor(Math.random() * 2)) % 3
    const variant = step ? key + this.sole : key
    let buffer = this.effects.get(variant)
    if (!buffer) {
      buffer = synthesize(this.ctx, key)
      this.effects.set(variant, buffer)
    }
    this.shot(
      buffer,
      bus,
      gain * (0.89 + Math.random() * 0.11),
      rate * (0.95 + 0.1 * Math.random()),
      point,
      delay,
    )
  }
  cue(key: Cue, delay = 0) {
    if (this.muted) return
    const t = this.ctx.currentTime
    if (key === 'tap' && t < this.nextTap) return
    this.nextTap = t + 0.09
    if (petCues.has(key)) {
      if (t + delay < this.nextPet && (key === 'follow' || key === 'hop')) return
      this.nextPet = t + delay + 4.5 + Math.random() * 3
      this.effect(
        key,
        'mascot',
        key === 'follow' ? 0.32 : 0.66,
        delay,
        1,
        this.state === 'Explore' ? this.pet : undefined,
      )
    } else this.effect(key, 'effects', key === 'tap' ? 0.38 : 0.7, delay)
  }
  frame(
    course: Course,
    p: Actor,
    elapsed: number,
    vehicles: readonly Point[],
    camera?: ArrayLike<number>,
    pet?: Point,
    following = 0,
  ) {
    if (!this.walking || this.inactive || course !== this.course || this.ctx.state !== 'running') return
    if (this.muted) {
      if (getFocus() === 'idle') this.clearWorld()
      this.lastFrame = -1
      return
    }
    const t = this.ctx.currentTime
    if (this.state === 'Explore') {
      if (pet) this.pet = { x: pet.x, y: 0.55, z: pet.z }
      const foot = this.stride.update(p)
      if (foot === 'lift') {
        this.effect('lift', 'character', 0.64)
        this.cue('hop', 0.035)
      } else if (foot === 'skid') this.effect('skid', 'character', 0.49)
      else if (foot === 'land' || (foot === 'step' && t >= this.nextStep)) {
        const landing = foot === 'land'
        this.nextStep = t + (landing ? 0.135 : 0.098)
        this.effect(
          ground(p, course),
          'character',
          landing ? 0.95 : p.speed > 4.8 ? 0.64 : 0.49,
          0,
          landing ? 0.76 : p.speed > 4.8 ? 1.085 : 1,
        )
      }
      if (following > 2 && t >= this.nextPet && foot === 'step') this.cue('follow')
    }
    if (this.lastFrame >= 0 && elapsed - this.lastFrame < 0.04 && elapsed >= this.lastFrame) return
    const dt = this.lastFrame < 0 ? 0.05 : Math.max(0.001, Math.min(0.25, elapsed - this.lastFrame))
    this.lastFrame = elapsed
    this.flow += dt
    const listener = this.ctx.listener
    // Ear position follows the explorer. Orientation follows the actual
    // Three.js camera including its eased shoulder turn and vertical pitch.
    const x = camera ? -camera[8] : 0,
      y = camera ? -camera[9] : 0,
      z = camera ? -camera[10] : -1
    const upX = camera ? camera[4] : 0,
      upY = camera ? camera[5] : 1,
      upZ = camera ? camera[6] : 0
    if (listener.positionX) {
      ease(listener.positionX, p.x, t)
      ease(listener.positionY, 1.55 + p.y, t)
      ease(listener.positionZ, p.z, t)
      ease(listener.forwardX, x, t)
      ease(listener.forwardY, y, t)
      ease(listener.forwardZ, z, t)
      ease(listener.upX, upX, t)
      ease(listener.upY, upY, t)
      ease(listener.upZ, upZ, t)
    } else {
      listener.setPosition(p.x, 1.55 + p.y, p.z)
      listener.setOrientation(x, y, z, upX, upY, upZ)
    }
    this.heard.clear()
    this.scene.sample(course, p, dt, vehicles, elapsed, this.spot)
    for (const [id, loop] of this.loops) {
      if (this.heard.has(id)) continue
      if (this.flow - loop.seen > 0.29) {
        loop.strip.clear()
        this.loops.delete(id)
      } else ease(loop.strip.volume.gain, 0, t, 0.049)
    }
  }
}
