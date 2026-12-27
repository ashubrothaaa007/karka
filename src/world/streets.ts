import { avenues, beds, benches, bound, cart, chalkboard, lamps, lane, streets } from './layout'
import { Maker, pi, type XYZ } from './townArt'

const leaves = ['#3e963e', '#67b62d', '#1c7851', '#87be36', '#299249']
const bark = ['#9c622f', '#b17349', '#875134']
const steel = '#234054'
const wood = '#aa5026'
const ivory = '#fff5cb'

export function auto(a: Maker, color: string, tamil = false) {
  const glass = '#26424d', teak = '#60302a', red = '#e74830'
  const black = '#202733'
  const chrome = '#c2d2d0'
  for (const [x, z] of [[0, .9], [-.65, -.72], [.65, -.72]]) {
    a.tube('#242231', [x, .31, z], .304, .2, 1, 12, [0, 0, pi / 2])
    a.tube('#677780', [x, .31, z], .185, .217, 1, 10, [0, 0, pi / 2])
    a.tube(chrome, [x, .31, z], .097, .226, 1, 8, [0, 0, pi / 2])
    a.tube('#343744', [x, .31, z], .248, .208, 1, 12, [0, 0, pi / 2])
  }
  a.box(tamil ? color : black, [0, .61, -.1], [1.39, .46, 2.03])
  a.bevel(color, [0, .92, .82], [1.38, .53, .52])
  a.box(color, [0, .91, -.59], [1.41, .42, 1.02])
  a.box(black, [0, 1.36, -.95], [1.46, .87, .32])
  a.box(glass, [0, 1.42, -1.12], [.92, .36, .035])
  a.box(black, [0, 1.42, .82], [1.34, .72, .23], [-.29, 0, 0])
  a.box('#5fadc4', [0, 1.43, .932], [1.21, .59, .06], [-.29, 0, 0])
  // Reflected sky, a slim sun visor and a single wiper on the sloped glass.
  a.box('#95d4da', [0, 1.609, .915], [1.18, .164, .019], [-.29, 0, 0])
  a.box('#314351', [0, 1.714, .91], [1.331, .052, .169])
  a.box(black, [.281, 1.286, 1.018], [.482, .031, .029], [-.29, 0, .31])
  a.bevel(black, [0, 1.8, -.12], [1.53, .18, 1.95])
  a.bevel('#353540', [0, 1.916, -.14], [1.42, .12, 1.79])
  a.box(color, [0, 2.031, .5], [.43, .138, .24])
  a.box(teak, [0, .97, -.56], [1.23, .18, .47])
  a.box(black, [0, 1.17, -.77], [1.24, .37, .16])
  a.gem('#327780', [0, 1.12, .27], [.3, .38, .27])
  a.gem('#ae6139', [0, 1.47, .28], [.204, .23, .21])
  a.gem('#352533', [0, 1.6, .247], [.228, .15, .23])
  a.box(black, [0, .77, 1.09], [.55, .17, .04])
  a.box(color, [0, .64, .97], [.39, .12, .61], [.16, 0, 0])
  a.box('#ffb91f', [0, .73, -1.12], [.48, .17, .03])
  if (tamil) {
    a.box(color, [0, 1.78, -.12], [1.55, .064, 1.98])
    a.box('#e64428', [0, .94, -1.11], [1.41, .067, .054])
    a.box('#ef542a', [0, 1.135, .959], [1.27, .064, .063])
    a.box('#2f3343', [0, 1.46, .976], [.038, .61, .051], [-.29, 0, 0])
    a.tube('#d73223', [0, 1.51, 1], .052, .084)
    for (const s of [-1, 1]) {
      a.box(color, [s * .713, .65, 0], [.037, .175, 2.07])
      a.box('#ca3926', [s * .715, .94, -.6], [.03, .076, 1])
      a.box('#fbc51e', [s * .727, 1.25, -.78], [.034, .32, .53])
    }
  }
  for (const s of [-1, 1]) {
    a.tube(chrome, [s * .48, .92, 1.083], .149, .1, 1, 10, [pi / 2, 0, 0])
    a.tube('#fff5bf', [s * .48, .92, 1.14], .102, .05, 1, 10, [pi / 2, 0, 0])
    a.box(red, [s * .54, .82, -1.12], [.21, .19, .05])
    a.box('#ffb22e', [s * .54, .878, -1.151], [.173, .056, .018])
    a.box('#80b6c4', [s * .81, 1.355, .823], [.125, .167, .027])
    a.box(black, [s * .81, 1.35, .88], [.16, .22, .1])
    a.box(chrome, [s * .74, 1.28, .88], [.2, .055, .06])
    a.box(black, [s * .65, 1.33, -.26], [.079, .89, .11])
    a.box(chrome, [s * .7, .61, -.1], [.045, .069, 1.9])
  }
}

export function palm(low: boolean) {
  const a = new Maker()
  for (let i = 0; i < 11; i++) {
    const t = (i + .5) / 11
    a.tube(bark[i % 3], [.97 * t * t, 7 * t, 0], .242 - t * .1, .69, .91, 7, [0, 0, -.28 * t])
    if (!low) a.tube('#674133', [.97 * t * t - .069 * t, 7 * t - .251, 0], .249 - t * .1, .047, 1, 7, [0, 0, -.28 * t])
  }
  // A folded frond with notches on each side, built once for the entire avenue.
  for (let j = 0; j < 12; j++) {
    a.group([.95, 7, 0], 2.4 * j, () => {
      const length = 3.7 - .047 * j
      const lift = .63 + (j % 3) * .42
      const droop = 1.92 - .13 * j
      const count = low ? 6 : 10
      function spine(t: number): XYZ {
        return [0, Math.sin(t * pi * .89) * lift - droop * t * t, t * length]
      }
      function edge(t: number, s: number): XYZ {
        const width = .47 * Math.pow(Math.max(.018, Math.sin(t * pi)), .56)
        const [, y, z] = spine(t)
        return [width * s, y - width * .75, z + width * .64]
      }
      for (let i = 0; i < count; i++) {
        const t = i / count
        const next = (i + 1) / count
        for (const s of [-1, 1]) {
          const color = leaves[(j + (s > 0 ? 0 : 1)) % leaves.length]
          const points = [spine(t), spine(next), edge(next, s), edge(t + (i % 3 ? .01 : .047), s)]
          a.facet(color, s === 1 ? points : points.reverse(), true)
        }
      }
    })
  }
  for (let i = 0; i < 6; i++) {
    a.gem(i % 2 ? '#a07026' : '#9b8b28', [.95 + Math.cos(i) * .31, 6.7 + (i % 2) * .16, Math.sin(i) * .31],
      [.235, .287, .23], [0, i, .24])
  }
  return a.bake()
}

export function lamp() {
  const a = new Maker()
  a.tube(steel, [0, .26, 0], .188, .52, .76)
  a.tube(steel, [0, 2.4, 0], .082, 4.12, .7)
  for (const y of [.53, 3.71, 4.5]) a.tube('#e0aa53', [0, y, 0], .125, .125)
  a.tube(steel, [0, 4.23, .59], .061, 1.32, 1, 7, [1.36, 0, 0])
  a.tube(steel, [0, 3.98, .32], .036, .85, 1, 7, [.84, 0, 0])
  a.tube(steel, [0, 4.21, 1.21], .038, .47)
  a.tube(steel, [0, 3.96, 1.21], .38, .22, .3, 12)
  a.tube('#ffdf77', [0, 3.84, 1.21], .39, .059, 1, 12)
  a.tube('#fff4b6', [0, 3.72, 1.21], .125, .22, 2.15)
  return a.bake()
}

// The raised sill remains entirely inside the existing station footprint.
export function platform(a: Maker, trim: string) {
  a.box('#6c6470', [0, .062, 2.257], [17.89, .124, .824])
  a.box(trim, [0, .066, 2.673], [17.835, .075, .029])
  a.box('#f6c044', [0, .129, 2.563], [17.727, .014, .138])
  for (let i = -8; i <= 8; i++) {
    a.box(i % 3 ? '#e6cfb2' : '#d8b993', [i * 1.05, .129, 2.328], [1.021, .014, .309])
    a.box('#fff0be', [i * 1.05, .138, 2.563], [.124, .009, .124])
  }
}

export function roadPaint(a: Maker, chennai: boolean, paint?: [string, string]) {
  // A painted stripe is a single top face, kept at the same height as the
  // original marking. No buried faces under every kerb and crossing.
  function stripe(tint: string, x: number, y: number, z: number, w: number, d: number) {
    const l = x - w / 2, r = x + w / 2, back = z - d / 2, front = z + d / 2
    a.facet(tint, [[l, y, front], [r, y, front], [r, y, back], [l, y, back]])
  }
  const curb = (x: number, z: number, length: number, yaw: number) => {
    a.group([x, 0, z], yaw, () => {
      stripe('#ffdc8a', 0, .011, -.31, length, .069)
      stripe('#bd8265', 0, .0125, .25, length, .331)
      const count = Math.ceil(length / 1.3)
      for (let i = 0; i < count; i++) {
        const t = length * ((i + .5) / count - .5)
        const color = paint?.[i % 2] ?? (chennai ? i % 2 ? '#ffcf28' : '#282e45' : i % 2 ? '#fff0c4' : '#716158')
        stripe(color, t, .0165, 0, length / count - .013, chennai ? .24 : .156)
      }
    })
  }
  for (const z of streets) {
    for (let x = -52; x <= 35; x += 3) {
      if (avenues.every(ax => Math.abs(x - ax) >= 7.3) && Math.abs(x) >= 2.2) {
        stripe('#ffefcf', x, .009, z, 1.37, .117)
      }
    }
    for (const direction of [-1, 1]) {
      const edges = [-55, avenues[0] - lane, avenues[0] + lane, avenues[1] - lane, avenues[1] + lane, bound]
      for (let i = 0; i < edges.length; i += 2) {
        curb((edges[i] + edges[i + 1]) / 2, z + direction * lane, edges[i + 1] - edges[i], direction > 0 ? 0 : pi)
      }
    }
  }
  for (const x of avenues) {
    for (let z = -54; z <= 54; z += 3) {
      if (streets.every(sz => Math.abs(z - sz) >= 7.3)) stripe('#ffefcf', x, .009, z, .117, 1.46)
    }
    for (const direction of [-1, 1]) {
      for (const z of [-41, -11, 11, 41]) {
        curb(x + direction * lane, z, Math.abs(z) === 41 ? 31 : 15, direction * pi / 2)
      }
    }
  }
  function zebra(x: number, z: number, yaw: number) {
    a.group([x, 0, z], yaw, () => {
      for (let i = -4; i <= 4; i++) stripe('#fff5df', 0, .015, i * .687, 2.37, .374)
    })
  }
  for (const z of streets) {
    for (const x of avenues) {
      for (const d of [-1, 1]) {
        if (z || x !== -9 || d < 0) zebra(x + d * 5.25, z, 0)
        zebra(x, z + d * 5.25, pi / 2)
      }
    }
  }
  zebra(0, 0, 0)
}

function bunting(a: Maker, x: number, z: number, yaw: number, span: number) {
  a.group([x, 0, z], yaw, () => {
    const n = Math.round(span * 2.26)
    const colors = ['#fa543d', '#ffce24', '#2aac94', '#faf3d0', '#f66c8b']
    function y(t: number) { return 4.48 - Math.sin(t * pi) * .87 }
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n
      const x = (t - .5) * span
      const dy = y((i + 1) / n) - y(i / n)
      a.box('#574943', [x, y(t), 0], [Math.hypot(span / n, dy) + .01, .019, .02], [0, 0, Math.atan2(dy, span / n)])
      a.facet(colors[i % colors.length], [
        [x - .18, y(t) - dy * .4, 0], [x + .066, y(t) - .44, Math.cos(i) * .11], [x + .18, y(t) + dy * .4, 0],
      ], true)
    }
  })
}

export function furniture(a: Maker, low: boolean, chennai: boolean, paint?: [string, string]) {
  for (const [x, z, yaw] of benches) {
    a.group([x, 0, z], yaw, () => {
      for (const s of [-1, 1]) {
        a.box(steel, [s * .78, .23, 0], [.13, .46, .39])
        a.box(steel, [s * .78, .7, -.26], [.086, .51, .11], [-.16, 0, 0])
      }
      for (let i = -1; i <= 1; i++) a.box(i ? wood : '#bb5c2c', [0, .473, i * .183], [2.02, .086, .169])
      for (const y of [.71, .91]) {
        a.bevel(wood, [0, y, -.237], [2.02, .169, .1], [-.16, 0, 0])
        for (const x of [-.78, .78]) a.box('#e2b080', [x, y, -.182], [.045, .042, .018])
      }
    })
  }
  for (const [x, z, w, d] of beds) {
    a.box('#b55d42', [x, .137, z], [w, .274, d])
    a.box('#f6c78c', [x, .266, z], [w + .074, .108, d + .074])
    a.box('#529840', [x, .313, z], [w - .16, .048, d - .16])
    const count = Math.ceil(w * d * (low ? .96 : 1.62))
    for (let i = 0; i < count; i++) {
      const bx = x + (w - .49) * (i * .614 % 1 - .5)
      const bz = z + (d - .49) * (i * .736 % 1 - .5)
      const tall = .25 + .19 * Math.sin(i + 8)
      a.gem(leaves[i % leaves.length], [bx, .426, bz], [.49, tall + .17, .51], [0, i * .76, -.16])
      if (i % 3 === 0) continue
      const color = ['#ffca27', '#ff496e', '#fe9040'][i % 3]
      a.gem(color, [bx + .11, .59 + tall, bz + .1], [.16, .149, .18])
      if (!low) a.gem(color, [bx, .657 + tall, bz - .067], [.129, .14, .133])
    }
  }
  a.group([cart.x, 0, cart.z], .09, () => {
    for (const s of [-1, 1]) {
      a.tube('#263a46', [s * .73, .32, 0], .326, .12, 1, 14, [0, 0, pi / 2])
      a.tube('#ce904c', [s * .73, .32, 0], .223, .145, 1, 14, [0, 0, pi / 2])
      a.tube(steel, [s * .73, .32, 0], .091, .151, 1, 9, [0, 0, pi / 2])
    }
    a.box(paint?.[0] ?? (chennai ? '#ba403b' : '#16856e'), [0, .71, 0], [1.75, .71, .96])
    a.box(wood, [0, .96, 0], [1.81, .18, 1.01])
    for (let i = -3; i <= 3; i++) a.box(paint?.[1] ?? (chennai ? '#eb634c' : '#269d79'), [i * .236, .653, .5], [.19, .53, .066])
    a.tube(wood, [0, 1.97, 0], .048, 2.05)
    a.tube('#fecc33', [0, 2.57, 0], 1.45, .42, .036, 12)
    for (let i = 0; i < 12; i++) {
      const c = i % 2 ? ivory : paint?.[0] ?? (chennai ? '#008587' : '#f26333')
      const r = i * pi / 6
      const r2 = r + pi / 6
      const b: XYZ = [1.46 * Math.sin(r), 2.36, 1.46 * Math.cos(r)]
      const f: XYZ = [1.46 * Math.sin(r2), 2.36, 1.46 * Math.cos(r2)]
      a.facet(c, [b, f, [0, 2.81, 0]], true)
      a.facet(c, [b, [b[0], 2.21, b[2]], [f[0], 2.21, f[2]], f], true)
    }
    a.tube(wood, [0, 2.84, 0], .058, .19)
    for (let i = -3; i <= 3; i++) {
      for (const z of [-.29, 0, .29]) {
        const color = chennai ? i < 0 ? '#ffe9b3' : '#ff6a28' : i < 0 ? '#79b927' : '#ffad1e'
        a.gem(color, [i * .242, 1.223 + .032 * Math.sin(i), z], [.157, .19, .174])
      }
    }
  })
  a.group([chalkboard.x, 0, chalkboard.z], -.39, () => {
    for (const s of [-1, 1]) {
      a.box(wood, [s * .46, .72, 0], [.09, 1.5, .12])
      a.box(wood, [s * .46, .5, -.178], [.09, 1.1, .1], [.34, 0, 0])
    }
    a.box(wood, [0, .815, 0], [1.01, 1.13, .14])
    a.box('#214a42', [0, .816, .079], [.86, .992, .033])
    a.sign(13, 0, .727, .101, .83, .49)
    a.tube(ivory, [0, 1.105, .074], .094, .139, 1.3)
    a.tube(ivory, [0, 1.037, .074], .157, .023)
  })
  for (const [left, right] of [[0, 4], [6, 8], [7, 9], [10, 8], [11, 9], [12, 16], [13, 17], [14, 0], [15, 11]]) {
    const [x0, z0] = lamps[left], [x1, z1] = lamps[right]
    // Preserve the view of Central's sign and clock across the south road.
    if ((chennai || paint) && x0 < 0 && x1 > 0 && z0 > 0 && z1 > 0) continue
    bunting(a, (x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(z0 - z1, x1 - x0), Math.hypot(z0 - z1, x1 - x0))
  }
  // The beach has low rope bollards, the quay has a steel rail.
  for (let i = -17; i <= 17; i++) {
    if (chennai) {
      a.tube('#b96542', [bound + .12, .36, i * 2], .113, .72)
      a.tube(ivory, [bound + .12, .68, i * 2], .121, .066)
      if (i < 17) for (const s of [-1, 1])
        a.box('#b98356', [bound + .12, .454, i * 2 + 1 + s * .5], [.04, .047, 1.06], [-.27 * s, 0, 0])
    } else {
      a.box(steel, [bound + .12, .67, i * 2], [.12, 1.33, .12])
      a.tube('#e9b350', [bound + .12, 1.37, i * 2], .115, .148)
    }
  }
  if (!chennai) for (const y of [.48, 1.16]) a.box(steel, [bound + .12, y, 0], [.1, .092, 68])
  for (const [x, z, yaw] of [[0, -bound, 0], [0, bound, pi], [-bound, 0, pi / 2]]) {
    a.group([x, 0, z], yaw, () => {
      const gaps = x ? streets : z < 0 ? avenues : avenues.map(v => -v)
      for (let i = -33; i < 34; i += 2) {
        if (gaps.some(v => Math.abs(v - i) < 4.4)) continue
        a.box('#e3b87e', [i, .38, -.14], [2, .76, .28])
        a.box('#fff1cc', [i, .8, -.14], [2, .13, .39])
        a.gem(leaves[Math.abs(i) % leaves.length], [i, 1.15, -.61], [1.79, .85, .71])
      }
    })
  }
}
