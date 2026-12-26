// Offline original SFX. node scripts/render-traffic.mjs with ffmpeg + libmp3lame on PATH.
// Float mono PCM at 32 kHz. No sampled recordings or third-party audio inputs.
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
mkdirSync('public/audio', { recursive: true })
const rate = 32000,
  tau = Math.PI * 2
let state = 0x2fa883
function noise() {
  state = (Math.imul(1664525, state) + 1013904223) >>> 0
  return state / 2147483648 - 1
}
function lowpass(cut) {
  const a = 1 - Math.exp((-tau * cut) / rate)
  let v = 0
  return (input) => (v += (input - v) * a)
}
function band(lo, hi) {
  const l = lowpass(lo),
    h = lowpass(hi)
  return (x) => h(x) - l(x)
}
function render(name, length, generate, loop = true) {
  const n = Math.round(rate * length),
    blend = loop ? 6400 : 0
  const signal = new Float32Array(n)
  const dc = lowpass(28)
  for (let i = 0; i < n + blend; i++) {
    const raw = generate(i / rate)
    const value = raw - dc(raw)
    if (i < n) signal[i] = value
    else {
      // Continue the last combustion cycle through the loop boundary.
      const j = i - n,
        mix = j / blend
      signal[j] = mix * signal[j] + (1 - mix) * value
    }
  }
  const rms = Math.sqrt(signal.reduce((s, x) => s + x * x, 0) / n)
  const peak = signal.reduce((p, x) => Math.max(p, Math.abs(x)), 0)
  const gain = Math.min(0.175 / rms, 0.78 / peak)
  for (let i = 0; i < n; i++) {
    signal[i] *= gain
    if (!loop) signal[i] *= Math.max(0, Math.min(1, i / 115, (n - i - 1) / 750))
  }
  const run = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'f32le',
      '-ar',
      String(rate),
      '-ac',
      '1',
      '-i',
      'pipe:0',
      '-c:a',
      'libmp3lame',
      '-b:a',
      '64k',
      '-map_metadata',
      '-1',
      'public/audio/' + name + '.mp3',
    ],
    { input: signal, windowsHide: true },
  )
  if (run.status !== 0) throw Error(run.error || String(run.stderr))
  console.log(name, length + 's', 'RMS', (rms * gain).toFixed(3))
}

// The little single cylinder putters at 16 ignition pulses/s, the diesel
// fires more evenly. A second short pulse and a hollow casing follow each hit.
function motor(bus) {
  let phase = 0,
    blow = 1
  const metal = band(780, 2900),
    exhaust = band(50, 370),
    block = lowpass(bus ? 500 : 1250)
  return (t) => {
    phase +=
      ((bus ? 27 : 16.2) * (1 + 0.017 * Math.sin(7 * t) + 0.009 * Math.sin(13.77 * t) + 0.055 * noise())) /
      rate
    if (phase >= 1) {
      phase -= 1
      blow = 1 + noise() * (bus ? 0.08 : 0.21)
    }
    const fire = Math.exp(-phase * (bus ? 5.7 : 8))
    const knock = Math.exp(-Math.abs(phase - 0.33) * 19)
    const rattle = metal(noise()) * (0.14 + fire + 0.72 * knock)
    const rumble = exhaust(noise()) * (1.2 + 4.5 * fire)
    const wobble = phase * tau
    const charge =
      Math.sin((bus ? 3 : 6.3) * wobble) * fire +
      Math.sin((bus ? 4 : 10) * wobble) * knock * 0.55 +
      0.13 * Math.sin(4 * wobble)
    return block(Math.tanh((rumble + charge * 1.36 + 0.6 * rattle) * blow)) + 0.11 * rattle
  }
}
render('auto', 3.8, motor(false))
render('diesel', 4.7, motor(true))
const tread = band(320, 2600),
  road = band(49, 220)
render(
  'tyres',
  3.3,
  (t) =>
    road(noise()) * 3.2 +
    tread(noise()) * (0.46 + 0.032 * Math.sin(89 * t)) +
    0.065 * Math.sin(727 * t + 0.9 * Math.sin(6.1 * t)),
)
const vent = band(650, 5200),
  pump = band(35, 350)
render(
  'brake',
  1.45,
  (t) => {
    const release = Math.max(0, t - 0.36)
    const air = release ? Math.min(1, release * 44) * Math.exp(-release * 5.1) : 0
    return (
      0.18 * Math.sin(tau * (1670 * t - 570 * t * t)) * Math.max(0, Math.sin(Math.min(Math.PI, 7 * t))) +
      vent(noise()) * air +
      pump(noise()) * Math.exp(-Math.abs(t - 0.36) * 15)
    )
  },
  false,
)
// Two imperfect vibrating diaphragms, with a brief sag as the relay opens.
function horn(name, seconds, f1, f2) {
  const body = lowpass(1950)
  render(
    name,
    seconds,
    (t) => {
      const pos = t + 0.006 * Math.exp(-t * 37) - 0.00022 * Math.sin(t * 26)
      const wave = Math.sin(tau * f1 * pos) + 0.63 * Math.sin(tau * f2 * pos)
      const gate = Math.min(1, t * 55) * Math.exp(-Math.max(0, t - seconds * 0.58) * 24)
      return gate * body(Math.tanh(2 * wave + 0.2 * noise()))
    },
    false,
  )
}
horn('horn', 0.32, 456, 541)
horn('bus-horn', 0.72, 294, 368)
