import { missionsFor } from '../../data/missions'
import type { Course } from '../../data/destinations'
import { bookshop, busStop, garden, hotel, lawns, market, shelter, station, tea, waterfront, type Rect } from '../layout'
import { auto, platform } from '../streets'
import { pi, type Maker } from '../townArt'
import type { District } from '../town'
import { amber, arch, avenue, board, brass, clock, dark, glass, ivory, ride, sides, teak } from './craft'

type ColorSet = [string, string, string, string, string]
type Plan = {
  course: Exclude<Course, 'ml' | 'ta'>
  native: [string, string, string, string, string, string, string, string]
  shops: [[string, string], [string, string], [string, string], [string, string], [string, string]]
  drink: string
  food: [string, string]
  walls: ColorSet
  sky: [string, string]
  trim: string
  canopy: string
  blossom: string
  landmark(a: Maker): void
  teaRoof(a: Maker): void
  stall?(a: Maker): void
  boats?(a: Maker): void
}
const taxicab = (c: Course) => c === 'mr' || c === 'bn'
const colonnade = (c: Course) => c === 'te' || c === 'pa' || c === 'hi'

function vehicle(a: Maker, c: Course) {
  if (taxicab(c)) ride(a, c === 'mr')
  else {
    auto(a, '#ffb915')
    if (c === 'hi' || c === 'kn' || c === 'gu') {
      const green = c === 'kn' ? '#17765c' : '#1b9654'
      a.box(green, [0, .655, -.1], [1.416, .373, 2.046])
      a.box(green, [0, .925, .871], [1.404, .476, .436])
      a.box('#ffd43d', [0, 1.846, -.12], [1.558, .17, 2.037])
      a.box('#ffc312', [0, 1.977, -.13], [1.48, .123, 1.864])
    }
  }
}

function shade(a: Maker, w: number, y: number, z: number, ink: string, scallops = false) {
  const count = Math.round(w * 1.92) | 1
  const step = w / count
  for (let i = 0; i < count; i++) {
    const x = (i + .5) * step - w / 2, color = i % 2 ? ivory : ink
    a.box(color, [x, y + .173, z - .5], [step + .002, .08, 1.27], [.32, 0, 0])
    a.box(color, [x, y - .102, z + .085], [step, .177, .116])
    if (scallops) a.tube(color, [x, y - .157, z + .085], step * .5, .087, 1, 10, [pi / 2, 0, 0])
  }
}

function windows(a: Maker, spec: Plan, width: number, y: number, front: boolean) {
  const c = spec.course
  const count = Math.max(2, Math.round(width / 2.27))
  const wood = c === 'gu' ? '#8c3e23' : spec.trim
  for (let i = 0; i < count; i++) {
    const x = width * ((i + .5) / count - .5)
    a.box(wood, [x, y, .056], [1.4, 1.75, .145])
    a.box(glass, [x, y, .135], [1.21, 1.57, .071])
    a.box('#5f9eac', [x, y + .287, .182], [1.18, .923, .036])
    a.box(wood, [x, y, .208], [.086, 1.65, .067])
    a.box(ivory, [x, y - .91, .093], [1.65, .128, .38])
    if (!front) continue
    if (colonnade(c)) {
      arch(a, ivory, [x, y + .67, .17], .692, c === 'hi' ? .53 : .68, .137, .186, c !== 'hi')
      for (const s of sides) a.box(ivory, [x + s * .688, y - .095, .162], [.127, 1.58, .18])
    } else if (c === 'bn') {
      for (const s of sides) {
        a.box('#247256', [x + s * .708, y, .225], [.332, 1.64, .109], [0, s * .53, 0])
        for (let j = -2; j <= 2; j++)
          a.box('#48906b', [x + s * .708, y + .269 * j, .29], [.316, .08, .084], [.33, s * .54, 0])
      }
    } else if (c === 'gu') {
      a.box(wood, [x, y + .946, .321], [1.74, .16, .89], [.118, 0, 0])
      for (let j = -3; j <= 3; j++) a.box(wood, [x + j * .197, y - .5, .23], [.076, .792, .095])
      a.box(wood, [x, y - .128, .244], [1.36, .099, .149])
      for (const s of sides) a.box(wood, [x + s * .64, y + .711, .437], [.108, .75, .09], [.83, 0, 0])
    } else {
      a.box(ivory, [x, y + .96, .211], [1.72, .146, .73], [.105, 0, 0])
      if (c === 'kn') {
        a.box('#ac5332', [x, y - .72, .326], [1.32, .272, .35])
        for (let j = -1; j <= 1; j++) {
          a.gem('#489442', [x + .44 * j, y - .51, .32], [.31, .287, .22])
          a.gem(spec.blossom, [x + .39 * j, y - .36, .41], [.139, .138, .144])
        }
      }
    }
  }
}

// Shops are built to the same footprint as the collision rectangles. All
// counters, stock and display trays sit behind the facade's walking line.
function storefront(a: Maker, spec: Plan, sign: number, w: number) {
  const c = spec.course
  a.box(teak, [0, 1.451, -.37], [w - .53, 2.842, .128])
  a.box('#1b3942', [0, 1.617, -.275], [w - .96, 2.24, .105])
  for (const s of sides) {
    a.box(spec.trim, [s * (w / 2 - .341), 1.54, -.125], [.373, 3.08, .34])
    a.box(brass, [s * (w / 2 - .341), 2.29, -.125], [.395, .11, .401])
  }
  a.box(spec.trim, [0, .462, -.166], [w - .83, .912, .422])
  a.box('#e59847', [0, .964, -.123], [w - .727, .115, .598])
  if (sign === 5) {
    a.sign(15, -1.41, 1.752, -.189, 2.16, .659)
    for (let i = 0; i < 3; i++) {
      const x = .45 + .74 * i
      const lidded = c === 'te' || c === 'bn' || c === 'od'
      a.tube('#bbd0c8', [x, 1.17, .025], .198, .283, 1.5, 12)
      a.tube(lidded ? ivory : '#e79723', [x, 1.332, .025], .312, .091, .65, 12)
      if (lidded) a.tube(teak, [x, 1.45, .025], .072, .154)
      else for (let k = -1; k <= 1; k++)
        a.gem(k ? '#fac558' : '#58a140', [x + .163 * k, 1.427, .05], [.13, .126, .12])
    }
  } else if (sign === 7 && spec.stall) spec.stall(a)
  else {
    for (let row = 0; row < 2; row++) {
      a.box('#b67a44', [0, 1 + row * .65, -.042], [w - 1, .083, .396])
      for (let i = -5; i <= 5; i++) {
        const x = (w - 1.72) * i / 10
        const color = [ivory, spec.canopy, '#ea9230', '#7fbb75'][(i + row + 7) % 4]
        if (sign === 7) a.box(color, [x, 1.28 + row * .65, -.032], [.285, .44 - .096 * Math.cos(i), .26])
        else a.gem(color, [x, 1.206 + row * .65, -.041], [.214, .185, .176])
      }
    }
  }
  shade(a, w - .12, 2.58, .694, sign === 5 ? spec.canopy : spec.trim)
  board(a, sign, w - .67, 3.425, .22, 1.028)
}

function home(a: Maker, spec: Plan, rect: Rect, yaw: number, tint: number, shop?: number) {
  const { course: c, trim } = spec
  const { x, z, w, d, h } = rect
  const floors = Math.round(h / 3.44)
  const color = spec.walls[tint]
  a.group([x, 0, z], yaw, () => {
    const inset = shop === undefined ? 0 : .47
    a.box(color, [0, h / 2, -inset / 2], [w, h, d - inset])
    a.box(trim, [0, .307, -inset / 2], [w + .04, .614, d + .03 - inset])
    for (let f = 0; f < floors; f++) {
      const base = f * h / floors, roof = (f + 1) * h / floors, y = .5 * (base + roof) - .104
      a.box(ivory, [0, roof - .156, 0], [w + .194, .184, d + .194])
      a.box(trim, [0, roof - .05, 0], [w + .26, .088, d + .261])
      for (const s of sides) {
        a.group([s * w / 2, 0, -inset / 2], s * pi / 2, () => windows(a, spec, d - inset, y, false))
        a.box(ivory, [s * (w / 2 - .08), y + .096, d / 2 - .31], [.181, h / floors - .2, .6])
      }
      a.group([0, 0, -d / 2], pi, () => windows(a, spec, w, y, false))
      a.group([0, 0, d / 2], 0, () => {
        if (f === 0 && shop !== undefined) return storefront(a, spec, shop, w)
        if (inset) a.box(color, [0, y + .08, -.249], [w, h / floors - .191, .497])
        windows(a, spec, w, y, true)
        if (f === 0) {
          a.box(ivory, [0, 1.152, .242], [1.618, 2.34, .346])
          a.box(trim, [0, 1.125, .424], [1.312, 2.25, .131])
          a.gem(amber, [.47, .95, .52], [.077, .071, .061])
          a.box(teak, [0, 2.466, .416], [1.836, .143, .949], [.22, 0, 0])
        } else if (c === 'mr' || c === 'bn' || c === 'pa') {
          a.box(ivory, [0, base + .435, .417], [w - .38, .116, .95])
          a.box(trim, [0, base + 1.071, .873], [w - .477, .108, .116])
          for (let i = -6; i <= 6; i++)
            a.box(trim, [i * (w - .65) / 12, base + .749, .87], [.053, .61, .064])
        }
      })
    }
    a.box(ivory, [0, h + .091, 0], [w + .368, .18, d + .37])
    if (c === 'od') {
      for (let j = 0; j < 3; j++)
        a.box(j % 2 ? '#ce6739' : '#a54b27', [0, h + .27 + .27 * j, 0], [w + .59 - j * .96, .294, d + .59 - j * .96])
    } else if (c === 'gu' || c === 'bn') {
      for (const s of sides) {
        a.box(c === 'bn' ? '#a8402e' : '#c9532f', [0, h + .718, s * d / 4], [w + .736, .182, d * .623], [.317 * s, 0, 0])
        a.facet(color, [[s * w / 2, h, -d / 2], [s * w / 2, h + 1.255, 0], [s * w / 2, h, d / 2]], true)
      }
    } else {
      for (const s of sides) a.box(color, [s * (w / 2 - .096), h + .412, 0], [.215, .477, d])
      a.box(trim, [0, h + .355, -d / 2], [w, .38, .151])
      if (colonnade(c)) {
        for (let i = -5; i <= 5; i++) a.box(trim, [i * w / 11, h + .413, d / 2], [.311, .501, .22])
        a.box(ivory, [0, h + .653, d / 2], [w, .106, .286])
      } else {
        a.tube(dark, [-1.58, h + .962, -1], .646, 1.42)
        a.tube('#547181', [-1.58, h + 1.653, -1], .722, .122, .96)
        a.box(color, [0, h + .347, d / 2], [w, .311, .184])
      }
    }
  })
}

function cafe(a: Maker, spec: Plan) {
  const { course: c, trim, canopy } = spec
  const metal = c === 'kn' || c === 'mr' ? '#b9d4d5' : '#dc8f3c'
  a.group([tea.x, 0, tea.z], 0, () => {
    a.box(spec.walls[0], [0, 1.924, -.692], [8.23, 3.848, 5.664])
    a.box(trim, [0, .46, -.692], [8.28, .92, 5.71])
    a.box(teak, [0, .084, 0], [8.394, .168, 7.13])
    a.box(ivory, [0, .184, 0], [8.445, .097, 7.131])
    for (const s of sides) {
      a.group([s * 4.116, 0, -.712], s * pi / 2, () => windows(a, spec, 5.64, 1.864, true))
      a.box(trim, [s * 3.901, 1.911, 3.21], [.261, 3.49, .26])
      for (const y of [.279, .678, 2.33, 2.428]) a.box(amber, [s * 3.9, y, 3.21], [.31, .07, .318])
      a.box(teak, [s * 3.512, 2.42, 3.211], [.122, 1.107, .14], [0, 0, .84 * s])
      a.tube(amber, [s * 3.53, 3.528, 3.657], .181, .492, 1, 9)
      a.tube(teak, [s * 3.53, 3.808, 3.657], .265, .172, .42)
    }
    a.group([0, 0, -3.533], pi, () => windows(a, spec, 8, 1.827, false))
    a.box(teak, [0, 1.755, 2.186], [7.03, 2.45, .156])
    a.box('#1a343b', [0, 1.829, 2.31], [6.62, 2.181, .101])
    a.box(trim, [0, .711, 3.025], [6.858, .967, .9])
    for (let j = -8; j <= 8; j++) {
      const glam = j % 2 ? canopy : amber
      if (c === 'gu' || c === 'pa' || c === 'od') {
        a.box(glam, [j * .391, .688, 3.484], [.261, .261, .043], [0, 0, pi / 4])
      } else {
        a.box(glam, [j * .39, .66, 3.484], [.101, .694, .038])
      }
    }
    a.box(teak, [0, 1.144, 3.044], [7.164, .195, 1.109])
    a.bevel('#f3b677', [0, 1.262, 3.062], [7.21, .08, 1.097])
    a.box('#af6937', [0, 1.922, 2.565], [6.441, .084, .411])
    for (let j = -5; j <= 5; j++) {
      a.tube([canopy, trim, '#cb4b34', brass][(j + 5) % 4], [j * .566, 2.19, 2.58], .185, .465)
      a.tube(ivory, [j * .566, 2.44, 2.58], .195, .072)
      a.box(ivory, [j * .566, 2.198, 2.76], [.193, .136, .024])
      a.box(teak, [j * .566, 2.214, 2.781], [.124, .034, .022])
    }
    for (let j = 0; j < 5; j++) {
      a.gem(j % 2 ? amber : '#ff9842', [-2.86 + j * .342, 1.44, 3.288], [.197, .146, .166])
      const cup = .419 + .304 * j
      a.tube(c === 'kn' ? '#78949e' : teak, [cup, 1.319, 3.341], .13, .034, 1.079)
      a.tube(c === 'bn' || c === 'hi' ? '#cf6733' : c === 'kn' ? metal : ivory, [cup, 1.462, 3.341], .092, .321, 1.46)
      a.tube('#a86227', [cup, 1.626, 3.341], .104, .017)
    }
    a.box('#cb8043', [-2.2, 1.34, 3.228], [1.974, .083, .593])
    a.tube(dark, [2.54, 1.395, 3.28], .368, .179)
    a.tube(metal, [2.54, 1.843, 3.28], .342, .717, 1.044, 12)
    for (const y of [1.534, 1.89, 2.118]) a.tube(ivory, [2.54, y, 3.28], .37, .049)
    a.tube(metal, [2.54, 2.28, 3.28], .394, .162, .3)
    a.tube(teak, [2.54, 2.394, 3.28], .074, .1)
    a.tube(metal, [2.54, 1.769, 3.688], .049, .32, 1, 8, [pi / 2, 0, 0])
    a.tube(metal, [2.54, 1.702, 3.834], .065, .179)
    a.box(trim, [0, 3.824, 0], [8.814, .255, 7.72])
    shade(a, 8.45, 2.851, 3.816, canopy, c !== 'mr')
    board(a, 0, 6.195, 3.738, 3.936, 1.268)
    spec.teaRoof(a)
  })
}

function bazaar(a: Maker, spec: Plan) {
  const { course: c, canopy, trim } = spec
  a.group([market.x, 0, market.z], pi, () => {
    a.box(spec.walls[1], [0, 1.588, -.93], [10.864, 3.176, 4.65])
    a.box(teak, [0, 1.58, 1.42], [10.5, 3.121, .138])
    for (const x of [-5.261, -1.751, 1.751, 5.261]) a.box(trim, [x, 1.653, 3.02], [.18, 3.31, .18])
    a.box(trim, [0, 3.252, .037], [11.357, .298, 7.173])
    for (let j = -1; j <= 1; j++) {
      a.group([3.54 * j, 0, 0], 0, () => shade(a, 3.539, 2.563, 3.613, j ? canopy : trim, true))
      if (colonnade(c)) arch(a, ivory, [3.51 * j, 3.22, 2.47], 1.648, 1.51, .265, 1.231, c !== 'hi')
    }
    board(a, 2, 6.67, 3.514, 3.721, 1.254)
    // Woven cover strips, small shop lights and hanging fabric.
    for (let i = -4; i <= 4; i++) {
      const x = i * 1.1
      a.box(i % 2 ? trim : canopy, [x, 3.445, 0], [1.104, .118, 6.88])
      a.box(i % 2 ? brass : '#a86232', [x, .477, 2.615], [1.068, .937, 1.164])
      a.box(teak, [x, .971, 2.615], [1.092, .189, 1.237], [.215, 0, 0])
      for (const y of [.115, .398, .698]) a.box('#e09b58', [x, y, 3.209], [1.039, .078, .058])
      a.box('#f4bc74', [x, .862, 3.224], [1.054, .087, .074])
      for (let j = 0; j < 9; j++) {
        const produce = ['#e73723', '#96ca31', '#66a435', '#ce643a', '#762768', '#ffbf21'][(i + 5) % 6]
        a.gem(produce, [x + ((j % 3) - 1) * .334 + .053 * Math.sin(j + i), 1.17 + j * .018,
          3.022 - Math.floor(j / 3) * .362], [.178, .2, .19], [i, j, .15])
      }
      if (c === 'pa' || c === 'gu' || c === 'od') {
        a.box([trim, '#dd3868', amber][(i + 5) % 3], [x, 1.884, 1.563], [.93, 1.367, .06])
        for (let k = -1; k < 2; k++) a.box(ivory, [x + k * .283, 2.21, 1.607], [.152, .152, .03], [0, 0, .785])
      }
      a.tube(dark, [x, 2.904, 2.322], .034, .77)
      a.tube('#ffdf6f', [x, 2.483, 2.322], .213, .382, .419)
      a.tube('#fff3cb', [x, 2.292, 2.322], .171, .099, .86)
    }
  })
}

function transit(a: Maker, spec: Plan) {
  const { trim, course: c } = spec
  a.group([shelter.x, 0, shelter.z], 0, () => {
    for (const x of [-3, 0, 3]) {
      for (const s of sides) a.box(dark, [x, 1.491, s * 2.167], [.156, 2.982, .17])
    }
    a.box(spec.walls[0], [0, 1.445, -2.3], [6.1, 2.89, .21])
    a.box(amber, [0, 2.949, 0], [6.751, .199, 5.22])
    a.box(dark, [0, 3.083, 0], [6.8, .118, 5.29])
    board(a, 1, 5.24, 3.214, 2.65, 1.028)
    for (const s of sides) a.group([s * 1.545, 0, .759], -.257, () => vehicle(a, c))
  })
  a.group([busStop.x, 0, busStop.z], -pi / 2, () => {
    a.box(trim, [0, 1.289, -.546], [5.039, 2.59, .156])
    a.box(ivory, [0, 1.275, -.449], [4.664, 2.251, .116])
    a.box(trim, [0, .46, .067], [4.448, .199, .619])
    for (const s of sides) a.box(dark, [s * 1.914, .212, .028], [.136, .421, .48])
    a.box(trim, [0, 2.594, 0], [5.52, .198, 2.11], [.107, 0, 0])
    board(a, 3, 4.53, 2.932, 1.024, .965)
    a.sign(14, 0, 1.575, -.373, 3.99, .929)
  })
  a.group([station.x, 0, station.z], pi, () => {
    const metro = c === 'hi' || c === 'kn'
    const stripe = c === 'hi' ? '#d9243a' : c === 'kn' ? '#773d9e' : trim
    platform(a, stripe)
    if (c === 'bn') return tram(a)
    a.box(metro ? '#367595' : spec.walls[0], [0, 2.209, -.252], [17.823, 4.418, 4.826])
    for (let i = -3; i <= 3; i++) {
      const x = 2.454 * i
      a.box(ivory, [x, 1.556, 2.21], [2.23, 3.117, .237])
      a.box(glass, [x, 1.47, 2.34], [1.968, 2.94, .152])
      a.box('#4d92af', [x, 2.129, 2.435], [1.814, 1.331, .043])
      a.box(stripe, [x, 1.469, 2.471], [.117, 2.924, .087])
      a.box(amber, [x, 1.21, 2.513], [1.912, .083, .043])
      for (const s of sides) a.box(ivory, [x + s * .216, 1.042, 2.472], [.049, .463, .09])
      if (!metro) arch(a, ivory, [x, 2.918, 2.381], 1.02, .71, .186, .217, true)
    }
    a.box(stripe, [0, 4.227, .087], [18.416, .509, 5.721])
    a.box(ivory, [0, 4.524, 0], [18.611, .161, 5.76])
    board(a, 4, 7.795, 3.779, 3.074, 1.263)
    if (metro) {
      // Curved metal barrel roof with narrow illuminated ribs.
      for (let j = -4; j <= 4; j++) {
        const angle = j * .31
        a.box(j % 2 ? '#70aaca' : '#478aa3', [0, 4.215 + 2.372 * Math.cos(angle), 2.693 * Math.sin(angle)],
          [17.991, .172, .86], [angle, 0, 0])
      }
      a.tube(stripe, [0, 5.495, 2.805], .906, .236, 1, 20, [pi / 2, 0, 0])
      for (const s of sides) {
        a.box(ivory, [.44 * s, 5.489, 2.941], [.133, .873, .071])
        a.box(ivory, [.22 * s, 5.705, 2.941], [.133, .62, .071], [0, 0, -.813 * s])
      }
    } else {
      a.box(spec.walls[2], [0, 5.155, .68], [4.523, 2.872, 3.877])
      a.box(trim, [0, 6.574, .61], [4.935, .281, 4.385])
      clock(a, 0, 5.401, 2.679, .787)
      for (const s of sides) {
        a.box(trim, [s * 7.48, 4.85, -.13], [2.925, 1.576, 4.973])
        a.box(ivory, [s * 7.48, 5.658, -.13], [3.275, .192, 5.246])
      }
    }
  })
}

// Inside the station footprint. The lines continue down the south avenue
// to tie the stop to the surrounding tram streets.
function tram(a: Maker) {
  const teal = '#177c74'
  for (const s of sides) {
    a.box('#737585', [0, .013, -.38 + s * .741], [17.998, .023, .094])
    a.box('#a7aba3', [0, .019, 9.31 + s * .743], [60, .019, .09])
    a.tube(dark, [s * 8, 2.63, -.383], .104, 5.26)
    a.box(dark, [s * 8, 5.22, -.383], [.079, .119, 3.637])
    a.box(dark, [0, 5.21, -.38 + s * .49], [16, .044, .048])
    for (let i = -1; i <= 1; i++)
      a.tube(dark, [i * 4.57, .433, -.38 + s * .948], .415, .294, 1, 10, [pi / 2, 0, 0])
    a.box(teal, [s * 6.94, 1.781, -.372], [.457, 2.156, 2.137])
    a.box(ivory, [s * 6.973, 2.981, -.372], [.717, .33, 2.309])
    a.box(dark, [.63 * s, 3.782, .058], [.089, 1.564, .088], [0, 0, -.926 * s])
    a.box(dark, [.63 * s, 4.717, .058], [.089, 1.564, .088], [0, 0, .926 * s])
  }
  a.box(teal, [0, 1.782, -.38], [13.802, 2.416, 2.627])
  a.box(amber, [0, 1.393, -.38], [13.816, .139, 2.687])
  a.box(ivory, [0, 3.104, -.38], [14.241, .272, 2.902])
  for (let i = -6; i <= 6; i++) {
    const door = Math.abs(i) === 5
    a.box(ivory, [i, door ? 1.822 : 2.266, .975], [.928, door ? 2.182 : 1.142, .123])
    a.box(glass, [i, 2.266, 1.061], [.742, .972, .082])
    a.box('#80b9cd', [i, 2.547, 1.113], [.692, .359, .039])
  }
  for (const s of sides) a.box(dark, [s * 3.119, 1.759, 2.36], [.123, 3.519, .14])
  board(a, 4, 6.534, 3.662, 2.398, 1.161)
}

// District art and language packs arrive independently. Reading mission text
// while evaluating a module could fail permanently when the art arrived first.
function shopLabels(spec: Plan) {
  const { course: c, trim, native } = spec
  const places = missionsFor(c)
  const labels = native.map((name, index) => [
    places[index].place.toUpperCase(), name,
    [trim, dark, '#964123', '#155886', '#ffd440', '#9f3233', '#175e58', '#743563'][index],
    index === 4 ? dark : '#ffe691',
  ])
  for (const [english, local] of spec.shops) labels.push([english, local, trim, ivory])
  const price = c === 'hi' ? '10' : '20'
  labels.push([(c === 'kn' ? 'COFFEE' : 'CHAI') + '  ₹' + price, spec.drink, '#193c36', ivory])
  labels.push([places[6].place.toUpperCase(), native[6], ivory, trim])
  labels.push([...spec.food, '#fff8da', '#743a21'])
  return labels
}

export function district(spec: Plan): District {
  const { course: c, trim } = spec
  let labels: string[][] | undefined
  const cool = c === 'mr' || c === 'bn' || c === 'kn'
  return {
    course: c,
    get labels() { return labels ??= shopLabels(spec) },
    style: {
      walls: spec.walls, sky: spec.sky,
      paint: [trim, c === 'bn' || c === 'kn' ? ivory : '#ffcb52'],
      pavement: cool ? ['#d8bfad', '#deceab', '#ecd4b1', '#efd5bb', '#e9c0a3']
        : ['#fac886', '#e8b87e', '#f6d3a2', '#ffc18b', '#f8bc86'],
      tree: low => avenue(low, spec.blossom, c === 'kn' || c === 'bn'),
      vehicle: a => vehicle(a, c),
    },
    landmarks(a) {
      cafe(a, spec)
      bazaar(a, spec)
      transit(a, spec)
      home(a, spec, hotel, pi, 0, 5)
      // All street signs occupy existing bollard colliders.
      for (const [x, z, id, yaw] of [[33.78, -10.4, 6, -pi / 2], [26.84, 8.83, 7, pi]]) {
        a.group([x, 0, z], yaw, () => {
          a.tube(trim, [0, 1.244, 0], .089, 2.493)
          if (id === 6 || c === 'mr') board(a, id, 3.875, 2.322, .084, .956)
          else a.tube(amber, [0, 2.475, 0], .168, .152)
        })
      }
    },
    building(a, rect, yaw, tint, sign) {
      home(a, spec, rect, yaw, tint, rect === bookshop ? 7 : sign)
    },
    coast: spec.landmark,
    boats: spec.boats,
    decorateGround(ctx) {
      ctx.fillStyle = waterfront(c) ? c === 'mr' ? '#239eb8' : '#259e9e' : '#8bba4c'
      ctx.fillRect(34.2, -56, 22, 112)
      if (garden(c)) {
        for (const { x, z, w, d, path, width } of lawns) {
          ctx.fillStyle = c === 'hi' ? '#a1c653' : '#86bf51'
          ctx.fillRect(x, z, w, d)
          ctx.fillStyle = '#ebbc86'
          ctx.fillRect(x, z + path, w, width)
        }
      }
    },
  }
}
