// Original KARKA environmental effects. No recordings, voice or music.
// Run from any directory with Node and an FFmpeg build with libmp3lame.
import { execFileSync } from 'node:child_process'
import { mkdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const folder = fileURLToPath(new URL('../public/audio/', import.meta.url))
mkdirSync(folder, { recursive: true })
const rate = 32000
const tau = Math.PI * 2
const sin = Math.sin
const decay = x => Math.exp(-x)
let seed, mix, length
function random() {
  seed = Math.imul(1664525, seed) + 1013904223 >>> 0
  return seed / 4294967296
}
const range = (a, b) => a + (b - a) * random()
const white = () => random() * 2 - 1
const pulse = t => sin(Math.PI * t) ** 2

// Constant-peak biquad bandpass, scaled to unit RMS for white excitation.
// Isolate every filter's history so a new droplet cannot reset a running bed.
function band(hz, q = .78) {
  const w = tau * hz / rate
  const alpha = sin(w) / (2 * q)
  const b = alpha / (1 + alpha)
  const c = 2 * Math.cos(w) / (1 + alpha)
  const d = (1 - alpha) / (1 + alpha)
  const gain = Math.sqrt(3 * b)
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  return (x = white()) => {
    const y = gain * (x - x2) + c * y1 - d * y2
    x2 = x1
    x1 = x
    y2 = y1
    y1 = y
    return y
  }
}

function layer(start, duration, sample) {
  const begin = Math.round(start * rate)
  const count = Math.round(duration * rate)
  for (let i = 0; i < count && begin + i < mix.length; i++) {
    const value = sample(i / rate, i / count)
    if (begin + i >= 0) mix[begin + i] += value
  }
}

function bed(hz, q, gain, level = () => 1) {
  const air = band(hz, q)
  layer(0, length, t => gain * air() * level(t))
}

function rustle(at, seconds, hz, q, gain) {
  const air = band(hz, q)
  layer(at, seconds, (_, u) => gain * pulse(u) * air())
}

function scatter(count, start, end, fn) {
  for (let i = 0; i < count; i++) fn(range(start, end))
}

// Impact noise followed by inharmonic material modes. Small detunings break
// the metallic ringing up into beats that decay at different rates.
function impact(at, hz, gain, ring, ratios) {
  const strike = band(Math.min(7800, hz * 2.53), 1.01)
  layer(at, .028, t => gain * .59 * strike() * decay(t * 240))
  for (const [i, ratio] of ratios.entries()) {
    const f = tau * hz * ratio * range(.996, 1.004)
    const damping = (1 + .33 * i) / ring
    const amp = gain / (1 + .39 * i)
    layer(at, 7 / damping, t => amp * sin(f * t) * decay(t * damping))
  }
}

// Short, rising resonances from entrained air, with a small splash.
function bubbles(count, start, end, lo, hi, level) {
  scatter(count, start, end, at => {
    const hz = range(lo, hi)
    const amp = level * range(.22, 1)
    const splash = band(hz * 1.27, 1.4)
    const duration = range(.011, .055)
    layer(at, duration, (t, u) =>
      amp * (sin(tau * t * hz * (1 + .138 * u)) + .44 * splash()) * u * decay(u * 6) * 16)
  })
}

function footsteps(start, count, level) {
  const stride = range(.338, .556)
  for (let k = 0; k < count; k++) {
    const at = start + k * stride + range(-.025, .025)
    const gain = level * range(.71, 1)
    impact(at, range(104, 148), gain, .014, [1, 1.46, 2.08])
    rustle(at, .089, 624, .74, gain * .29)
    rustle(at + .085, .134, 1650, .83, gain * .12)
  }
}

function street(chennai) {
  // Diffuse distant road wash. Close vehicles are separate moving sources.
  bed(96, .96, chennai ? .51 : .34, t => .88 + .18 * sin(1.08 * t))
  bed(296, .72, .32, t => .93 + .19 * sin(t * 1.31))
  bed(chennai ? 1210 : 850, .89, .092)
  for (let j = 0; j < (chennai ? 6 : 3); j++) {
    const at = 1.91 * j + range(-2, .47)
    const f = range(76, 136)
    const tyres = band(range(682, 1260), .73)
    const rumble = band(f * 1.9, 1.46)
    let phase = 0
    layer(at, range(3.1, 5.06), (t, u) => {
      phase += tau / rate * f * (1 - .069 * Math.tanh((u - .5) * 9) + .012 * sin(4 * t))
      return pulse(u) * (.255 * tyres() + .63 * rumble() + .23 * sin(phase) + .114 * sin(phase * 2))
    })
  }
  footsteps(chennai ? 5.13 : 8.43, 6, .47)
  if (!chennai) {
    bed(2521, .92, .08, t => 1 + .39 * sin(1.03 * t))
    scatter(68, 0, length, at => rustle(at, range(.16, .67), range(1340, 4040), 1.35, range(.03, .119)))
  }
}

function beach() {
  bed(99, .82, .24)
  bed(523, .71, .117)
  // Swells stack in different places. Foam reaches its peak after the breakers.
  for (const [at, size] of [[-2.29, .82], [1.56, 1], [6.96, .69], [10.85, .95]]) {
    rustle(at, 4.36, 147, .82, size * .79)
    rustle(at + .65, 4.81, 494, .61, size * .58)
    rustle(at + 1.348, 3.853, 1841, .79, size * .389)
    scatter(127, at + 1.32, at + 4.75, t =>
      rustle(t, range(.061, .633), range(693, 4600), 1.5, size * range(.014, .074)))
  }
}

function channel() {
  bed(156, .69, .36)
  bed(579, .8, .134)
  scatter(26, -.63, length, at => {
    const gain = range(.21, 1)
    rustle(at, .783, 245, 1, gain)
    rustle(at + .211, .687, 938, .7, gain * .611)
    bubbles(44, at + .157, at + .77, 360, 2490, gain * .61)
    bubbles(5, at, at + .522, 151, 433, gain)
  })
}

function palms() {
  bed(206, .72, .24)
  bed(1054, .62, .263, t => 1 + .29 * sin(1.47 * t))
  scatter(26, -1, length, at => {
    const time = range(.59, 2.56)
    const gain = range(.11, .48)
    rustle(at, time, 1494, .74, gain)
    scatter(65, at, at + time, t => {
      rustle(t, range(.027, .242), range(1264, 7100), 1.68, gain * range(.21, .73))
    })
  })
}

// Diffuse activity with no words or phonemes. Filtered pulses pass through
// randomly spaced resonances, staggered and obscured under many other voices.
function crowd() {
  bed(246, .8, .166)
  bed(1018, .92, .094)
  for (let i = 0; i < 35; i++) {
    let at = range(-1.2, .6)
    const f = range(94, 253)
    const gain = range(.045, .145)
    while (at < length) {
      let phase = random()
      const low = band(range(350, 842), 3.1)
      const high = band(range(1188, 2455), 4.6)
      const breath = band(2841, .842)
      const drift = range(-.29, .25)
      const amp = gain * range(.3, 1)
      const duration = range(.096, .439)
      layer(at, duration, (_, u) => {
        phase += f * (1 + drift * u + .021 * white()) / rate
        const buzz = 2 * (phase % 1) - 1 + .125 * white()
        return amp * pulse(u) * (low(buzz) + .41 * high(buzz) + .28 * sin(tau * phase) + .152 * breath())
      })
      at += duration + (random() < .28 ? range(.33, 1.147) : range(-.041, .073))
    }
  }
  footsteps(.89, 8, .439)
  footsteps(7.33, 5, .368)
}

function cooking(grill) {
  const heat = t => .844 + .174 * sin(1.81 * t) + .112 * sin(4.31 * t)
  bed(189, .762, grill ? .14 : .368)
  bed(grill ? 3278 : 1059, .62, grill ? .43 : .318, heat)
  bed(grill ? 7520 : 3843, .79, .19, heat)
  if (grill) {
    rustle(1.121, 3.913, 2737, .879, .57)
    rustle(1.294, 2.53, 6495, .878, .46)
    scatter(1186, 0, length, at => {
      const spit = band(range(1254, 6781), range(.971, 2.43))
      const gain = range(.178, 1.56)
      layer(at, .041, (t, u) => gain * spit() * decay(8 * u) * (1 - decay(2700 * t)))
    })
    for (const t of [6.133, 6.52]) {
      rustle(t, .296, 1528, 1.46, .64)
      rustle(t + .053, .169, 3047, 3.56, .421)
    }
  } else {
    bubbles(1497, 0, length, 236, 1438, .573)
    bubbles(272, 0, length, 129, 376, .725)
    rustle(4.957, 2.883, 2902, .709, .298)
  }
}

function rails() {
  const pass = t => .21 + .88 * pulse(t / length)
  bed(82, .865, .584, pass)
  bed(301, .759, .439, pass)
  bed(1635, 1.508, .157, pass)
  const brake = band(2537, 16.4)
  layer(7.415, 3.095, (t, u) => .156 * pulse(u) * brake() * (1 + .313 * sin(t * 21.5)))
  for (let t = .417; t < length; t += .902 + .017 * t) {
    const gain = pass(t)
    for (const offset of [0, .123, .381, .493]) {
      const at = t + offset + white() * .016
      const force = gain * range(.764, 1.311)
      impact(at, 92, force, .064, [1, 1.416, 2.847, 4.98])
      impact(at + .007, 617, force * .43, .127, [1, 1.72, 2.79])
      rustle(at, .215, 736, 1.16, force * .42)
    }
  }
}

function boat() {
  const low = band(111, 1.11)
  const spray = band(827, .68)
  let p = 0
  layer(0, length, t => {
    const revs = 24.33 + .539 * sin(2.384 * t) + 1.446 * sin(.647 * t)
    p += tau / rate * (revs + .529 * white())
    const stroke = (.5 + .5 * sin(2 * p)) ** 5
    return (.232 + stroke) * low() + spray() * (.202 + stroke * .154) +
      .54 * sin(2 * p) + .27 * sin(3 * p + .274) + .36 * sin(4 * p + .4) + .14 * sin(7 * p) +
      .153 * sin(8 * p) + .103 * sin(11 * p + .88)
  })
  bubbles(429, 0, length, 206, 871, .47)
  rustle(2.833, 4.561, 453, .79, .35)
}

function whistle() {
  const air = band(904, 1.2)
  const flutter = band(11.26, 1.371)
  // Multiple chambers, slow pressure rise and a receding tail.
  for (const [hz, gain] of [[303.15, .774], [395.7, .81], [499.1, .534]]) {
    let p = 0
    layer(.04, 2.654, t => {
      const pressure = (1 - decay(12 * t)) * decay(Math.max(0, t - .926) * 3.759)
      p += tau * hz / rate * (.961 + .04 * pressure - .025 * Math.tanh(5 * t - 2) + flutter() * .0029)
      return gain * pressure * (sin(p) + .435 * sin(2 * p) + .191 * sin(3 * p) + .21 * air())
    })
  }
}

function bird(gull) {
  const calls = gull ? [[.039, .759, 850], [1.059, .521, 994]] :
    [[.024, .157, 2453], [.24, .107, 3090], [.407, .262, 2087], [.948, .23, 2306], [1.235, .148, 3319]]
  for (const [at, duration, hz] of calls) {
    let p = 0
    const rasp = band(hz * 1.79, 3)
    layer(at, duration, (t, u) => {
      const pitch = gull ? .77 + .574 * sin((u + .039) * 3.319) - .172 * u + .023 * sin(t * 72)
        : 1 + .187 * sin(u * (duration > .2 ? 8.933 : 4.27)) + .105 * u + .021 * sin(t * 158)
      p += tau * hz / rate * (pitch + .027 * white())
      const contour = sin(u ** .697 * Math.PI) ** .75
      const buzz = gull ? .49 * sin(2 * p) + .287 * sin(3 * p) + .174 * sin(4 * p) + .355 * rasp()
        : .122 * sin(2 * p) + .087 * rasp()
      return contour * (sin(p) + buzz) * (1 + (gull ? .184 : .049) * sin(t * 96))
    })
  }
}

function clinks(glass) {
  const contacts = glass ? [[.023, 1], [.149, .44], [.414, .66]] :
    [[.043, .84], [.124, .316], [.293, .65], [.616, .319], [.963, .913], [1.051, .64]]
  for (const [at, level] of contacts) {
    impact(at, glass ? 1642 : 809, level, glass ? .177 : .127, glass ? [1, 1.009, 2.637, 4.683] : [1, 1.562, 2.318, 4.997])
    impact(at + .006, glass ? 2259 : 476, level * .64, .061, [1, 1.04, 2.349, 2.696])
    if (!glass) rustle(at - .028, .129, 1768, 1.644, level * .26)
  }
}

function pour() {
  const flow = band(1326, .88)
  const air = band(2867, .765)
  let p = 0
  layer(.053, 1.696, (t, u) => {
    p += tau / rate * (375 + 735 * u ** 2 + white() * 213)
    return pulse(u) ** .41 * (.513 * flow() + .268 * air() + .342 * sin(p)) * (1 + .078 * sin(27 * t))
  })
  bubbles(721, .142, 1.697, 542, 2536, .823)
  bubbles(71, .1, 1.631, 195, 524, .793)
  bubbles(5, 1.735, 2.127, 631, 1822, 1.126)
}

function market() {
  // Wooden crate, shifting produce, crumpled paper bag.
  for (const t of [.024, .302, .395]) {
    impact(t, range(134, 190), .86, .067, [1, 1.31, 2.08, 4.43])
    rustle(t, .159, 382, .89, .389)
  }
  scatter(284, .517, 1.539, t => {
    rustle(t, range(.007, .064), range(1343, 6433), 1.321, (.83 + .5 * sin(t * 23)) * range(.046, .323))
  })
}

function rms(samples) {
  let power = 0
  for (const x of samples) power += x * x
  return Math.sqrt(power / samples.length)
}

// Measure only active 50 ms windows for events so tails don't inflate gain.
function activeRms(samples) {
  const frames = []
  const size = rate / 20
  for (let i = 0; i < samples.length; i += size) frames.push(rms(samples.subarray(i, i + size)))
  const gate = Math.max(...frames) * .15
  return rms(frames.filter(x => x >= gate))
}

let bytes = 0
function render(name, duration, loop, draw) {
  seed = 633
  for (const c of name) seed = (Math.imul(31, seed) + c.charCodeAt(0)) >>> 0
  const frames = Math.round(duration * rate)
  const overlap = loop ? Math.round(.687 * rate) : 0
  mix = new Float32Array(frames + overlap)
  length = mix.length / rate
  draw()

  // Early reflections from nearby walls or a distant bank. Use the extended
  // source's end to complete the start of a loop with an equal-power overlap.
  const direct = mix.slice()
  for (const [delay, gain] of [[.023, .134], [.047, .081], [.078, .058], [.117, .032]]) {
    const n = Math.round(rate * delay)
    for (let i = n; i < mix.length; i++) mix[i] += gain * direct[i - n]
  }
  for (let i = 0; i < overlap; i++) {
    const angle = i / overlap * Math.PI / 2
    mix[i] = mix[i + frames] * Math.cos(angle) + mix[i] * sin(angle)
  }
  mix = mix.subarray(0, frames)
  if (!loop) {
    for (let i = 0; i < .119 * rate; i++) mix[frames - i - 1] *= i / (.119 * rate)
  }
  const gain = (loop ? .176 / rms(mix) : .192 / activeRms(mix))
  for (let i = 0; i < frames; i++) mix[i] = .749 * Math.tanh(mix[i] * gain / .749)

  const file = folder + name + '.mp3'
  const encode = ['-y', '-f', 'f32le', '-ac', '1', '-ar', String(rate), '-i', 'pipe:0',
    '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '56k', '-write_xing', '1', file]
  const ffmpeg = (args, input) => execFileSync('ffmpeg', ['-v', 'error', ...args], {
    input, windowsHide: true, maxBuffer: 4000000,
  })
  ffmpeg(encode, Buffer.from(mix.buffer, 0, mix.byteLength))
  const data = ffmpeg(['-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(rate), 'pipe:1'])
  const decoded = new Float32Array(data.buffer, data.byteOffset, data.length / 4)
  let peak = 0
  for (const v of decoded) peak = Math.max(peak, Math.abs(v))
  const level = loop ? rms(decoded) : activeRms(decoded)
  if (decoded.length !== frames || !(peak < .97 && level > .113 && level < .208))
    throw Error(name + ': check decoded length, peak or RMS ' + [decoded.length, peak, level].join(' '))
  const size = statSync(file).size
  bytes += size
  console.log([name, duration, level.toFixed(3), peak.toFixed(3), size].join(' | '))
}

render('street-ta', 12.8, true, () => street(true))
render('street-ml', 11.6, true, () => street(false))
render('surf', 14.2, true, beach)
render('backwater', 12.2, true, channel)
render('palm', 10.8, true, palms)
render('crowd', 12.6, true, crowd)
render('kitchen', 9.6, true, () => cooking(false))
render('grill', 10.4, true, () => cooking(true))
render('rails', 12.4, true, rails)
render('boat', 10.2, true, boat)
render('gull', 1.83, false, () => bird(true))
render('bird', 1.58, false, () => bird(false))
render('glass', 1.36, false, () => clinks(true))
render('pour', 2.34, false, pour)
render('dishes', 1.87, false, () => clinks(false))
render('whistle', 2.91, false, whistle)
render('market', 1.86, false, market)
console.log('Total bytes', bytes)
