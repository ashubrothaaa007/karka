import { Maker, pi, type XYZ } from '../townArt'

export const ivory = '#fff1cb', amber = '#ffbc38', brass = '#dc8936'
export const teak = '#64342b', dark = '#283641', glass = '#234860'
export const sides = [-1, 1]

// All fronts use local +Z so a room, sign and counter always turn together.
export function board(a: Maker, id: number, w: number, y: number, z: number, h = w / 4) {
  a.box(teak, [0, y, z], [w + .17, h + .18, .16])
  a.box(ivory, [0, y, z + .084], [w + .08, h + .08, .072])
  a.sign(id, 0, y, z + .131, w, h)
}

export function arch(a: Maker, color: string, p: XYZ, r: number, rise: number, width: number, depth: number,
  pointed = false) {
  // Voussoirs follow an elliptical or pointed opening. The opening itself is
  // empty, so a landmark can frame trees, distant streets or the skyline.
  const count = 12
  let x = -r, y = 0
  for (let j = 1; j <= count; j++) {
    const t = j / count * pi
    const u = -r * Math.cos(t)
    const v = rise * Math.sin(t) * (pointed ? 1 - .31 * Math.abs(Math.cos(t)) : 1)
    const length = Math.hypot(u - x, v - y)
    a.box(color, [p[0] + (u + x) / 2, p[1] + (v + y) / 2, p[2]],
      [length + width * .27, width, depth], [0, 0, Math.atan2(v - y, u - x)])
    x = u
    y = v
  }
}

export function finial(a: Maker, x: number, y: number, z: number, r: number, color: string) {
  a.tube(color, [x, y + r * .15, z], r, .32 * r, 1.16, 12)
  a.tube(color, [x, y + r * .57, z], 1.17 * r, .57 * r, .85, 12)
  a.tube(color, [x, y + r * 1.12, z], r, .56 * r, .35, 12)
  a.tube(brass, [x, y + 1.44 * r, z], .45 * r, r * .13)
  a.gem(amber, [x, y + 1.65 * r, z], [.23 * r, .23 * r, .23 * r])
  a.tube(amber, [x, y + 1.93 * r, z], .11 * r, .76 * r, 0)
}

export function clock(a: Maker, x: number, y: number, z: number, r: number) {
  a.tube(teak, [x, y, z], r, .13, 1, 20, [pi / 2, 0, 0])
  a.tube(ivory, [x, y, z + .071], r * .89, .09, 1, 20, [pi / 2, 0, 0])
  for (let i = 0; i < 12; i++) {
    const t = i * pi / 6
    a.box(brass, [x - Math.sin(t) * r * .74, y + Math.cos(t) * r * .74, z + .123],
      [.057 * r, r * (i % 3 ? .1 : .22), .033], [0, 0, t])
  }
  a.box(dark, [x - .2 * r, y + .1 * r, z + .144], [.55 * r, .086 * r, .049], [0, 0, -.5])
  a.box(dark, [x + .204 * r, y + .232 * r, z + .147], [.061 * r, .68 * r, .055], [0, 0, -.72])
}

// Broad, high canopies keep signs visible between the pavement and branches.
// One baked tree is instanced along the avenues, sharing the palm colliders.
export function avenue(low: boolean, blossom: string, broad: boolean) {
  const a = new Maker()
  a.tube('#765343', [0, 2.18, 0], .3, 4.36, .66)
  a.tube('#fef3ce', [0, .46, 0], .313, .91, .93)
  a.tube('#b1492a', [0, 1, 0], .296, .19)
  const leaves = ['#339259', '#2f7241', '#6aa63b', '#92c532']
  for (let j = 0; j < 6; j++) {
    const r = broad ? 1.94 : 1.41
    a.group([0, 3.6 + Math.sin(j * 7) * .3, 0], pi * j / 3, () => {
      a.tube('#886046', [0, .98, r / 2], .143, Math.hypot(r, 2.23), .53, 6, [Math.atan(r / 1.96), 0, 0])
      a.gem(leaves[j % 3], [0, 2.38, r], [r * 1.04, 1.33, 1.45], [.15, .17 * j, -.2])
      a.gem(leaves[2 + j % 2], [.61, 3.15, r * .68], [1.63, 1.45, 1.76], [.35, 0, .27])
      for (let i = 0; i < (low ? 1 : 3); i++) {
        a.gem(blossom, [.71 * (i - 1), 2.8 + .3 * Math.sin(i + j), r + 1.02 - i * .11],
          [.73 - .09 * i, .59, .64], [.2, .54, -.3 * j])
      }
    })
  }
  a.gem('#86b638', [0, 7.39, 0], [2.12, broad ? 1.16 : 1.6, 2.28])
  return a.bake()
}

export function ride(a: Maker, black: boolean) {
  // A short, rounded cab with the same 1.63 x 2.46 m collision envelope as an auto.
  const paint = black ? '#232736' : '#ffbf0b'
  const stripe = black ? amber : '#204d82'
  for (const s of sides) {
    for (const end of sides) {
      a.tube('#232432', [s * .669, .295, end * .792], .284, .211, 1, 12, [0, 0, pi / 2])
      a.tube('#c7cbc9', [s * .669, .295, end * .792], .157, .223, 1, 10, [0, 0, pi / 2])
    }
    a.box(ivory, [0, .478, s * 1.173], [1.45, .096, .108])
    a.box(stripe, [s * .738, .743, .01], [.042, .087, 2.21])
    a.box('#698faf', [s * .638, 1.104, -.054], [.097, .507, 1.38], [0, 0, s * .146])
    a.box(paint, [s * .673, 1.114, -.039], [.068, .509, .081], [0, 0, s * .146])
    a.box(paint, [s * .75, 1.032, .536], [.129, .09, .114])
    a.box('#e33b24', [s * .55, .714, -1.161], [.211, .158, .06])
    a.tube('#fffbd6', [s * .515, .664, 1.17], .14, .084, 1, 10, [pi / 2, 0, 0])
  }
  a.box(paint, [0, .619, 0], [1.475, .532, 2.302])
  a.box(paint, [0, .87, .743], [1.403, .139, .736], [.14, 0, 0])
  a.box(glass, [0, 1.115, -.07], [1.304, .522, 1.266])
  for (const s of sides) {
    a.box('#80b9d0', [0, 1.108, -.056 + s * .684], [1.228, .52, .114], [-.345 * s, 0, 0])
  }
  a.box('#ffbc13', [0, 1.43, -.06], [1.337, .152, 1.371])
  a.box('#ffda5c', [0, 1.533, -.06], [1.24, .086, 1.26])
  a.box(ivory, [0, 1.656, .13], [.45, .181, .211])
  a.box(dark, [0, .704, 1.168], [.586, .222, .061])
  for (let i = -2; i <= 2; i++) a.box(ivory, [i * .112, .7, 1.211], [.034, .211, .026])
}

// Draw distant profile and water glitter without textures or additional draws.
export function waterfront(a: Maker, sea: boolean) {
  a.box(sea ? '#239eb8' : '#259e9e', [78, -.14, 0], [88, .26, 164])
  for (let i = -45; i <= 45; i++) {
    a.box(i % 2 ? '#86ded6' : '#6cc9c9', [50 + Math.sin(i * 3.79) * 14, .008, i * .85],
      [.13, .011, 1.2 + Math.cos(i * 1.8) * .87])
  }
  for (let i = -10; i <= 10; i++) {
    const h = (sea ? 15 : 6) + Math.sin(i * 1.358) * (sea ? 10 : 3)
    const x = 66 + 4 * Math.cos(i * 2.15), z = i * 5.5
    a.box(i % 2 ? '#70a1ae' : '#88b1b8', [x, h / 2, z], [6, h, 5.46])
    for (let j = 0; j < Math.floor(h / 2.6); j++) {
      a.box('#c8ecdf', [x - 3.06, h - .86 - j * 2.6, z], [.18, .42, 4.92])
    }
  }
}

export function park(a: Maker, path: string) {
  a.box('#8bba4c', [72, -.112, 0], [76, .21, 151])
  a.box(path, [42, .009, -12], [16, .018, 6])
  a.box(path, [38, .01, 0], [2.9, .022, 68])
  for (let i = -15; i < 16; i++) {
    const z = i * 3.1
    const x = 56 + Math.sin(i * 4.37) * 3.4
    const y = 5 + Math.sin(i * 3.23) * 2.27
    a.tube('#855f3f', [x, y / 2, z], .33, y)
    a.gem(i % 2 ? '#44954f' : '#8db739', [x, y, z], [4.4, y * .63, 3.76])
    if (Math.abs(z + 12) < 4) continue
    a.box('#47943d', [35.6, .65, z], [1.2, 1.3, 3.1])
    a.gem(i % 2 ? '#eb6348' : '#ffbf23', [35.34, 1.25, z], [.42, .42, .55])
  }
}

export function ferry(a: Maker, x: number, z: number, color: string) {
  a.group([x, 0, z], -.24, () => {
    a.box('#472b2d', [0, .382, 0], [2.68, .94, 7.15])
    a.box(ivory, [0, .926, 0], [2.79, .27, 7.4])
    a.box(color, [0, 1.51, -.26], [2.378, 1.21, 5.28])
    a.box(ivory, [0, 2.19, -.26], [2.91, .18, 5.77])
    a.box('#233848', [0, 2.47, -.94], [.218, .4, .212])
    for (const s of sides) {
      a.box(color, [0, .457, s * 3.76], [2.68, .78, .89], [s * -.52, 0, 0])
      for (let j = -2; j <= 2; j++) {
        a.box(glass, [s * 1.21, 1.62, j * .98 - .26], [.16, .72, .72])
      }
      for (let j = -1; j <= 1; j++) {
        a.tube('#323640', [s * 1.41, .83, j * 2.41], .259, .114, 1, 10, [0, 0, pi / 2])
      }
    }
  })
}
