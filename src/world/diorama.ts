import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, Euler, Float32BufferAttribute,
  IcosahedronGeometry, Matrix4, Quaternion, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type XYZ = [number, number, number]
const wood = '#854322'
const dark = '#482b24'
const teal = '#0a8175'
const cream = '#fff1b7'
const leaf = ['#318853', '#5aad3b', '#8ac73a', '#207843']
const clay = ['#ed6538', '#d74527', '#f57739', '#d6512b']
const pi = Math.PI

// Bake the static pieces into one vertex-coloured mesh for the whole neighbourhood.
export function buildShop() {
  const parts: BufferGeometry[] = []
  const cube = new BoxGeometry()
  const rock = new IcosahedronGeometry(1, 0)
  const templates = new Map<string, BufferGeometry>()
  function cylinder(top: number, sides: number) {
    const key = top + '/' + sides
    if (!templates.has(key)) templates.set(key, new CylinderGeometry(top, 1, 1, sides))
    return templates.get(key)!
  }
  let frame = new Matrix4()
  function transform(pos: XYZ, size: XYZ, rotation: XYZ) {
    return new Matrix4().compose(new Vector3(...pos), new Quaternion().setFromEuler(new Euler(...rotation)), new Vector3(...size))
  }
  function group(pos: XYZ, yaw: number, draw: () => void) {
    const previous = frame
    frame = frame.clone().multiply(transform(pos, [1, 1, 1], [0, yaw, 0]))
    draw()
    frame = previous
  }
  function add(base: BufferGeometry, tint: string, pos: XYZ, scale: XYZ, rotation: XYZ) {
    const part = base.index ? base.toNonIndexed() : base.clone()
    part.deleteAttribute('uv')
    part.applyMatrix4(frame.clone().multiply(transform(pos, scale, rotation)))
    const colour = new Color(tint)
    const count = part.getAttribute('position').count
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) colour.toArray(colors, i * 3)
    part.setAttribute('color', new Float32BufferAttribute(colors, 3))
    parts.push(part)
  }
  function box(color: string, pos: XYZ, size: XYZ, rot: XYZ = [0, 0, 0]) {
    add(cube, color, pos, size, rot)
  }
  function gem(color: string, pos: XYZ, size: XYZ, rot: XYZ = [0, 0, 0]) {
    add(rock, color, pos, size, rot)
  }
  function tube(color: string, pos: XYZ, radius: number, height: number, top = 1, sides = 10, rot: XYZ = [0, 0, 0]) {
    add(cylinder(top, sides), color, pos, [radius, height, radius], rot)
  }

  // A cutaway of red earth, grass, and a sandy lane.
  tube('#a35b32', [0, -.46, 0], 3.82, .5, 1.09, 32)
  tube('#d88d44', [0, -.25, 0], 4.12, .28, 1.035, 32)
  tube('#87be35', [0, -.1, 0], 4.28, .2, .99, 32)
  add(cylinder(1, 24), '#f6cc7a', [.05, .004, 1.37], [3.52, .018, 2.12], [0, -.1, 0])
  for (let i = 0; i < 6; i++) {
    add(cylinder(1, 7), i % 2 ? '#ffe09a' : '#ffe7ae', [-.38 + i * .19, .04, 1.9 + i * .4],
      [.53 - .03 * i, .06, .2], [0, .08 * i, 0])
  }
  function bush(x: number, z: number, size: number) {
    for (let j = 0; j < 5; j++) {
      gem(leaf[j % 4], [x + Math.sin(j * 4) * size * .5, size * .24, z + Math.cos(j * 4) * size * .4],
        [size * .65, size * (.9 - j * .1), size * .63], [0, j, .2])
    }
  }
  for (let i = 0; i < 28; i++) {
    const angle = i * 2 * pi / 28
    if (i > 4 && i < 24) bush(Math.sin(angle) * 3.58, Math.cos(angle) * 3.58, .55 + .23 * Math.sin(i * 5))
  }
  for (const [x, z] of [[-2.3, 2.65], [-1.6, 3.35], [1.88, 3.23], [3, 2.42], [-3.5, 1.55]]) {
    bush(x, z, .53)
    for (let j = 0; j < 6; j++) {
      gem(j % 2 ? '#ff9521' : '#ffdb22', [x + Math.sin(j * 5) * .44, .36 + .12 * Math.cos(j), z + .22], [.105, .12, .11])
    }
  }

  function palm(x: number, z: number, h: number, lean: number) {
    for (let j = 0; j < 10; j++) {
      const t = j / 10
      tube(j % 2 ? '#98532e' : '#ac6536', [x + lean * t * t, h * (t + .05), z],
        .22 - .1 * t, h * .11, .86, 8, [0, 0, -2 * t * lean / h])
    }
    group([x + lean, h, z], x, () => {
      for (let j = 0; j < 11; j++) {
        group([0, 0, 0], j * 2.4, () => {
          const lift = j % 2 ? .45 : .05
          const length = h / 5
          for (let k = 0; k < 7; k++) {
            const t = k / 7
            const y = (.4 + lift) * Math.sin(t * 2.8) - t * t * .68
            const width = (.18 + .32 * Math.sin(t * pi)) * (1 - t * .6)
            gem(leaf[(j + 1) % 4], [0, y * length, (k + .4) * .28 * length],
              [width * length, .115 * length, .36 * length], [t * 1.8 - .8 - lift * .4, 0, .14])
          }
        })
      }
      for (let j = 0; j < 4; j++) gem('#935317', [.19 * Math.sin(j * 2), -.22, .2 * Math.cos(j * 2)], [.18, .23, .18])
    })
  }
  palm(-3, -.38, 4.58, -.44)
  palm(2.83, -1.24, 4.03, .5)
  palm(-1.27, -2.79, 3.74, -.45)

  // Tea shop, tiled roof, serving hatch and striped awning.
  box('#c88647', [0, .13, -.32], [4.52, .26, 3.66])
  box(cream, [0, .26, -.32], [4.56, .1, 3.7])
  box('#f6bd58', [0, 1.42, -.72], [3.95, 2.32, 2.46])
  box(teal, [0, .65, -.71], [4, .72, 2.51])
  box(dark, [0, 1.59, .53], [3.37, 1.56, .12])
  box('#264237', [0, 1.57, .6], [3.15, 1.28, .04])
  for (const side of [-1, 1]) {
    box(wood, [side * 1.91, 1.4, 1.29], [.13, 2.36, .13])
    box(teal, [side * 1.99, 1.63, -.7], [.09, 1.06, 1.33])
    for (let j = 0; j < 6; j++) box('#185b50', [side * 2.04, 1.61, -1.22 + j * .21], [.06, .85, .09])
    box(dark, [0, 2.93, -.74 + side * .86], [4.72, .17, 2.03], [side * .5, 0, 0])
    for (let j = 0; j < 22; j++) {
      tube(clay[(j * 7) % 4], [-2.28 + j * .217, 3.035, -.74 + side * .86],
        .143, 2.06, 1, 8, [pi / 2 + side * .5, 0, 0])
    }
  }
  tube('#e75527', [0, 3.56, -.74], .16, 4.94, 1, 10, [0, 0, pi / 2])
  box(wood, [0, 2.4, 1.25], [4.25, .15, .19])
  for (let j = 0; j < 15; j++) {
    const color = j % 2 ? '#fff0bf' : '#e94e26'
    box(color, [(j - 7) * .28, 2.49, 1.09], [.281, .09, 1.09], [.14, 0, 0])
    box(color, [(j - 7) * .28, 2.34, 1.61], [.28, .21, .08])
    tube(color, [(j - 7) * .28, 2.24, 1.61], .14, .08, 1, 10, [pi / 2, 0, 0])
  }
  box(wood, [0, 2.97, .98], [2.83, .67, .17])
  box('#104839', [0, 2.97, 1.08], [2.7, .55, .06])
  box(teal, [0, .67, 1.02], [3.48, .77, .49])
  for (let j = 0; j < 16; j++) box('#149485', [-1.62 + j * .215, .68, 1.27], [.18, .65, .05])
  box(wood, [0, 1.06, 1.03], [3.67, .115, .76])
  for (let j = 0; j < 3; j++) {
    tube(['#eb912c', '#c6612a', '#f3c24a'][j], [-1.43 + j * .32, 1.3, 1.1], .14, .35)
    tube(cream, [-1.43 + j * .32, 1.5, 1.1], .15, .058)
    tube(cream, [.55 + j * .225, 1.23, 1.17], .073, .21, 1.26)
  }
  tube('#b5c9c4', [1.39, 1.34, 1.03], .22, .46, .8)
  tube(dark, [1.39, 1.61, 1.03], .085, .09)
  // Biju
  tube('#fda52a', [-.13, 1.26, .78], .33, .47, .74)
  gem('#b96033', [-.13, 1.65, .86], [.33, .36, .33])
  gem('#31241e', [-.13, 1.87, .805], [.36, .21, .35])
  for (const side of [-1, 1]) {
    gem(dark, [-.13 + side * .117, 1.67, 1.145], [.035, .052, .04])
    gem(dark, [-.13 + side * .069, 1.542, 1.144], [.09, .04, .04], [0, 0, -side * .28])
    gem('#bc6035', [-.13 + side * .29, 1.19, 1.05], [.11, .1, .13])
  }
  // Wooden bench
  group([-2.13, .02, 1.85], .56, () => {
    for (const side of [-1, 1]) box(wood, [side * .58, .23, 0], [.13, .46, .38])
    box('#a65122', [0, .47, 0], [1.54, .12, .51])
    box('#b26128', [0, .8, -.22], [1.54, .23, .09])
  })
  // Yellow and black auto-rickshaw
  group([2.57, .04, 1.45], -.42, () => {
    for (const [x, z] of [[-.63, -.52], [.63, -.52], [0, .8]]) {
      tube('#252d2a', [x, .28, z], .28, .19, 1, 12, [0, 0, pi / 2])
      tube('#a2a9a1', [x, .28, z], .14, .205, 1, 12, [0, 0, pi / 2])
    }
    box('#242f31', [0, .57, -.02], [1.27, .52, 1.65])
    box('#ffc21a', [0, .83, .68], [1.25, .58, .54])
    box('#324442', [0, 1.31, .68], [1.2, .58, .26], [-.23, 0, 0])
    box('#83c4c9', [0, 1.31, .81], [1.05, .44, .04], [-.23, 0, 0])
    box('#253431', [0, 1.18, -.61], [1.28, .8, .43])
    box('#152622', [0, 1.62, -.05], [1.37, .19, 1.63])
    box('#293530', [0, 1.73, -.08], [1.19, .12, 1.41])
    box('#ffc21a', [0, 1.84, 0], [.42, .12, .21])
    box('#222c29', [0, .75, .973], [.53, .14, .05])
    for (const side of [-1, 1]) {
      tube('#fff7bb', [side * .45, .83, .96], .107, .08, 1, 10, [pi / 2, 0, 0])
      box('#29332f', [side * .73, 1.28, .62], [.15, .18, .09])
    }
  })

  const scene = mergeGeometries(parts)
  scene.computeVertexNormals()
  return scene
}
