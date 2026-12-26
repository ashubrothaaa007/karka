// Short non-musical foley, tactile UI clicks and Kili's breathy chirrups.
// One mono buffer per variant, generated on first use and reused at varying rates.
export const surfaces = ['concrete', 'asphalt', 'grass', 'sand', 'wood'] as const
export type Surface = (typeof surfaces)[number]
export type Cue =
  | 'tap'
  | 'select'
  | 'mission'
  | 'lesson'
  | 'correct'
  | 'incorrect'
  | 'xp'
  | 'coin'
  | 'chest'
  | 'achievement'
  | 'finish'
  | 'level'
  | 'hint'
  | 'encourage'
  | 'celebrate'
  | 'discover'
  | 'follow'
  | 'hop'
  | 'treat'
export const foley = ['tram-bell', 'metro', 'chirrup', 'tumbler', 'spatula', 'rustle'] as const
export type Foley = (typeof foley)[number]
export const isFoley = (key: string): key is Foley => foley.some(f => key === f)
export type Effect = Cue | Surface | 'lift' | 'skid' | Foley
export const petCues = new Set<Cue>(['hint', 'encourage', 'celebrate', 'discover', 'follow', 'hop', 'treat'])

export function synthesize(ctx: BaseAudioContext, name: Effect) {
  const sr = 24000,
    tau = Math.PI * 2
  const seconds =
    isFoley(name) ? .91 : name === 'chest' || name === 'level'
      ? 0.67
      : petCues.has(name as Cue)
        ? 0.44
        : name === 'tap'
          ? 0.09
          : name === 'coin' || name === 'achievement' || name === 'finish'
            ? 0.46
            : 0.31
  const out = ctx.createBuffer(1, Math.ceil(sr * seconds), sr)
  const data = out.getChannelData(0)
  function ring(at: number, hz: number, amplitude: number, decay: number, glide = 0, vibrato = 0) {
    let phase = 0
    for (let i = Math.round(at * sr), j = 0; i < data.length; i++, j++) {
      const t = j / sr
      const amp = Math.min(1, t * 650) * Math.exp(-t / decay)
      if (t > decay * 7) break
      phase += (tau / sr) * (hz + glide * t + vibrato * Math.sin(t * 77))
      data[i] += amplitude * amp * Math.sin(phase)
    }
  }
  function rub(at: number, span: number, amount: number, cutoff: number, grain: number) {
    let low = 0,
      sub = 0,
      crackle = 0
    const smooth = 1 - Math.exp((-tau * cutoff) / sr)
    for (let i = Math.round(at * sr), j = 0; i < data.length && j < span * sr; i++, j++) {
      const t = j / sr / span
      const n = Math.random() * 2 - 1
      low += smooth * (n - low)
      sub += smooth * 0.19 * (low - sub)
      crackle *= 0.91
      if (Math.random() < 0.023) crackle += grain * Math.random()
      data[i] += (low - sub) * amount * (0.6 + crackle) * Math.sin(Math.PI * Math.sqrt(t)) ** 2
    }
  }
  const sole = (low: number, hi: number, crunch: number, span: number) => {
    const toe = 0.034 + Math.random() * 0.039
    const pressure = 0.8 + 0.4 * Math.random()
    ring(0, low * pressure, 0.32, 0.019, -520)
    rub(0.001, 0.049, 0.85, 380, 0.3)
    rub(0.004, span, 0.29 * pressure, hi, crunch)
    rub(toe, span * 0.72, 0.24 / pressure, hi * 0.68, crunch)
    ring(toe, low * 1.53, 0.115, 0.016, -440)
  }
  const glint = (at: number, pitch: number) => {
    ring(at, pitch, 0.155, 0.054, -90)
    ring(at, pitch * 1.57, 0.08, 0.043)
    ring(at, pitch * 2.61, 0.05, 0.027)
    rub(at, 0.024, 0.3, 5700, 0)
  }
  switch (name) {
    case 'tram-bell':
      // Two strikes of the same bell. Non-harmonic modes decay separately.
      for (const at of [0, .197]) {
        rub(at, .037, .51, 3430, .27)
        ring(at, 786, .26, .159)
        ring(at, 1967, .151, .124)
        ring(at, 2994, .11, .112)
        ring(at, 5071, .104, .082)
      }
      break
    case 'metro':
      // Pneumatic slide, rollers and the door latch.
      rub(.008, .671, .317, 4960, .062)
      rub(.128, .606, .811, 522, .415)
      ring(.192, 369, .163, .137, 296, 15)
      ring(.648, 117, .459, .038, -611)
      rub(.624, .087, .781, 2401, .38)
      ring(.693, 351, .181, .042)
      break
    case 'chirrup':
      for (const at of [0, .104, .323, .435]) {
        ring(at, 2387, .234, .038, at > .3 ? -4231 : 6940, 317)
        ring(at, 4788, .067, .028, 6388, 391)
        rub(at, .074, .093, 5400, .146)
      }
      break
    case 'tumbler':
      for (const at of [.01, .177, .203]) {
        ring(at, 1409, .25, .065)
        ring(at, 2730, .176, .052)
        ring(at, 4511, .13, .029)
        rub(at, .028, .49, 4743, .4)
      }
      break
    case 'spatula':
      for (const at of [.01, .292]) {
        rub(at, .233, .49, 3830, .317)
        rub(at + .032, .159, .48, 1832, .217)
        ring(at + .157, 545, .178, .047, -.48)
        ring(at + .201, 1480, .139, .05)
      }
      break
    case 'rustle':
      for (const at of [.013, .127, .226, .539]) {
        rub(at, .187, .368, 4891, 1.732)
        rub(at + .015, .113, .449, 927, .929)
      }
      break
    case 'concrete':
      sole(157, 3350, 0.74, 0.09)
      ring(0.015, 611, 0.06, 0.017)
      break
    case 'asphalt':
      sole(109, 2340, 1.9, 0.118)
      break
    case 'sand':
      sole(85, 1740, 1.9, 0.22)
      rub(0.035, 0.186, 0.21, 3700, 1)
      break
    case 'grass':
      sole(89, 2950, 2, 0.16)
      rub(0.011, 0.18, 0.23, 5850, 2.5)
      break
    case 'wood':
      sole(132, 1760, 0.36, 0.079)
      ring(0, 289, 0.29, 0.049)
      ring(0.005, 431, 0.1, 0.03)
      break
    case 'lift':
      rub(0, 0.24, 0.54, 1390, 0.16)
      ring(0.01, 112, 0.22, 0.05, 1400)
      break
    case 'skid':
      rub(0, 0.28, 0.55, 2200, 0.9)
      rub(0.042, 0.15, 0.37, 900, 0.5)
      break
    case 'tap':
      ring(0, 650, 0.3, 0.012, -3411)
      ring(0.008, 325, 0.26, 0.011)
      rub(0, 0.027, 0.39, 4600, 0)
      break
    case 'incorrect':
      ring(0, 285, 0.33, 0.06, -416)
      ring(0.044, 340, 0.15, 0.04, -508)
      break
    case 'select':
      ring(0, 468, 0.28, 0.05, 2200)
      ring(0.033, 930, 0.124, 0.038, 1150)
      break
    case 'mission':
      rub(0, 0.22, 1, 1700, 0.2)
      ring(0.076, 317, 0.33, 0.039)
      glint(0.095, 968)
      break
    case 'lesson':
      rub(0, 0.153, 0.87, 3200, 0.54)
      rub(0.056, 0.138, 0.76, 1470, 0.52)
      ring(0.114, 434, 0.23, 0.044, 120)
      break
    case 'correct':
      ring(0, 792, 0.21, 0.065, 870)
      ring(0.012, 1569, 0.117, 0.056)
      rub(0.003, 0.054, 0.17, 3900, 0)
      break
    case 'xp':
      ring(0, 321, 0.23, 0.058, 3580)
      rub(0.02, 0.147, 0.39, 2050, 0.43)
      break
    case 'coin':
      glint(0, 1640)
      glint(0.058, 1955)
      glint(0.15, 1661)
      break
    case 'chest':
      ring(0.01, 172, 0.37, 0.047, -85)
      rub(0.009, 0.26, 0.96, 650, 0.82)
      ring(0.079, 573, 0.13, 0.072, 1055, 46)
      glint(0.19, 1695)
      glint(0.244, 2320)
      break
    case 'finish':
      ring(0.004, 222, 0.4, 0.107, -189)
      rub(0.002, 0.3, 1.2, 1567, 0.37)
      glint(0.082, 1150)
      break
    case 'achievement':
      glint(0.012, 1210)
      ring(0.014, 624, 0.18, 0.132, 117)
      ring(0.02, 1852, 0.08, 0.12)
      break
    case 'level':
      rub(0.005, 0.4, 1.12, 2200, 0.35)
      ring(0.031, 246, 0.29, 0.14, 1663)
      glint(0.184, 1701)
      glint(0.267, 2378)
      break
    default: {
      // Small vocal gestures, not a repeating tune.
      const [start, sweep, repeat] = {
        hint: [974, 3650, 0],
        encourage: [864, 2560, 0.159],
        celebrate: [1321, 4420, 0.117],
        discover: [1087, 5210, 0.156],
        follow: [1191, -1610, 0],
        hop: [1035, 5750, 0],
        treat: [1387, -2830, 0.107],
      }[name]
      function squeak(at: number, hz: number, bend: number) {
        ring(at, hz, 0.25, 0.043, bend, 89)
        ring(at, hz * 2, 0.051, 0.028, bend * 2, 185)
        rub(at, 0.112, 0.24, 3610, 1)
      }
      squeak(0.004, start, sweep)
      if (repeat) squeak(repeat, start * 1.18, -sweep * 0.64)
    }
  }
  for (let i = 0; i < data.length; i++)
    data[i] = 0.79 * Math.tanh(data[i] * 1.33) * Math.min(1, i / 34, (data.length - 1 - i) / 360)
  return out
}
