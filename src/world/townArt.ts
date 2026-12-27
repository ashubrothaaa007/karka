import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, Euler, Float32BufferAttribute,
  IcosahedronGeometry, Int16BufferAttribute, Matrix3, Matrix4, Quaternion, SRGBColorSpace, Uint16BufferAttribute, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { destinations, type Course } from '../data/destinations'

export type XYZ = [number, number, number]
export type Hull = { x: number; z: number; cos: number; sin: number; w: number; d: number }
export const pi = Math.PI
const zero: XYZ = [0, 0, 0]
const unit: XYZ = [1, 1, 1]
const cube = new BoxGeometry()
const gem = new IcosahedronGeometry()
const drums = new Map<string, BufferGeometry>()
const pigments = new Map<string, Color>()
const p = new Vector3()
const n = new Vector3()
const q = new Quaternion()
const euler = new Euler()
const model = new Matrix4()
const normal = new Matrix3()

// RoundedBoxGeometry is a triangle list. Index each template once, welding
// matching positions and normals before copying them into all the rig parts and street props.
export function softened(segments: number, radius = .21) {
  const shape = new RoundedBoxGeometry(1, 1, 1, segments, radius)
  const { position, normal } = shape.attributes
  const lookup = new Map<string, number>()
  const positions: number[] = [], normals: number[] = [], index: number[] = []
  for (let i = 0; i < position.count; i++) {
    const p = [position.getX(i), position.getY(i), position.getZ(i)]
    const n = [normal.getX(i), normal.getY(i), normal.getZ(i)]
    const key = [...p, ...n].map(v => Math.round(v * 100000)).join()
    let j = lookup.get(key)
    if (j === undefined) {
      j = lookup.size
      lookup.set(key, j)
      positions.push(...p)
      normals.push(...n)
    }
    index.push(j)
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(index)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  return geometry
}
const bevelled = softened(1, .065)

function matrix(pos: XYZ, rot: XYZ, scale = unit) {
  return model.compose(p.set(...pos), q.setFromEuler(euler.set(...rot)), n.set(...scale))
}

function ink(color: string) {
  if (!pigments.has(color)) pigments.set(color, new Color(color))
  return pigments.get(color)!
}

// Build indexed meshes per block, instead of allocating a Mesh per tile, window or fruit.
// Sign quads share the same coordinate frames and a separate single-draw texture atlas.
export class Maker {
  readonly hulls: Hull[] = []
  private positions: number[] = []
  private normals: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private texcoords: number[] = []
  private frame = new Matrix4()
  private atlas?: Maker

  constructor(atlas?: Maker) { this.atlas = atlas }

  group(pos: XYZ, yaw: number, draw: () => void, scale = unit) {
    const parent = this.frame
    this.frame = parent.clone().multiply(matrix(pos, [0, yaw, 0], scale))
    draw()
    this.frame = parent
  }

  // Retain the waterline footprint of each boat in the combined ferry mesh.
  hull(w: number, d: number) {
    const m = this.frame.elements
    this.hulls.push({ x: m[12], z: m[14], cos: m[0], sin: m[8], w, d })
  }

  shape(geometry: BufferGeometry, color: string, pos: XYZ, size: XYZ, rot: XYZ) {
    const m = matrix(pos, rot, size).premultiply(this.frame)
    normal.getNormalMatrix(m)
    const tint = ink(color)
    const { position, normal: normals } = geometry.attributes
    const offset = this.positions.length / 3
    // These templates use uncompressed XYZ attributes and affine transforms.
    // Bake a soft gradient into plaster, clothes and foliage. A tall facade
    // darkens more towards its plinth than a small prop does around its base.
    const depth = Math.min(.155, .066 + size[1] * .04)
    const vertices = position.array, vectors = normals.array, b = m.elements, r = normal.elements
    const amount = geometry === gem || geometry.type === 'SphereGeometry' ? .5 : 1
    for (let i = 0; i < vertices.length; i += 3) {
      const x = vertices[i], y = vertices[i + 1], z = vertices[i + 2]
      this.positions.push(
        b[0] * x + b[4] * y + b[8] * z + b[12],
        b[1] * x + b[5] * y + b[9] * z + b[13],
        b[2] * x + b[6] * y + b[10] * z + b[14],
      )
      const u = vectors[i], v = vectors[i + 1], w = vectors[i + 2]
      const nx = r[0] * u + r[3] * v + r[6] * w
      const ny = r[1] * u + r[4] * v + r[7] * w
      const nz = r[2] * u + r[5] * v + r[8] * w
      const k = 32767 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
      this.normals.push(nx * k, ny * k, nz * k)
      const light = 65535 * (1 - depth * (.5 - y * amount))
      this.colors.push(tint.r * light, tint.g * light, tint.b * light)
    }
    const indices = geometry.index
    if (indices) {
      for (let i = 0; i < indices.count; i++) this.indices.push(offset + indices.array[i])
    } else {
      for (let i = 0; i < position.count; i++) this.indices.push(offset + i)
    }
  }

  box(color: string, pos: XYZ, size: XYZ, rot = zero) {
    this.shape(cube, color, pos, size, rot)
  }

  bevel(color: string, pos: XYZ, size: XYZ, rot = zero) {
    this.shape(bevelled, color, pos, size, rot)
  }

  gem(color: string, pos: XYZ, size: XYZ, rot = zero) {
    this.shape(gem, color, pos, size, rot)
  }

  tube(color: string, pos: XYZ, radius: number, h: number, top = 1, sides = 8, rot = zero) {
    const key = top + '/' + sides
    if (!drums.has(key)) drums.set(key, new CylinderGeometry(top, 1, 1, sides))
    this.shape(drums.get(key)!, color, pos, [radius, h, radius], rot)
  }

  facet(color: string, points: XYZ[], double = false) {
    const tint = ink(color)
    const offset = this.positions.length / 3
    const a = p.set(...points[0])
    n.set(...points[1]).sub(a).cross(new Vector3(...points[2]).sub(a)).normalize().transformDirection(this.frame)
    for (const point of points) {
      p.set(...point).applyMatrix4(this.frame)
      this.positions.push(p.x, p.y, p.z)
      this.normals.push(n.x * 32767, n.y * 32767, n.z * 32767)
      this.colors.push(tint.r * 65535, tint.g * 65535, tint.b * 65535)
    }
    for (let i = 1; i + 1 < points.length; i++) {
      this.indices.push(offset, offset + i, offset + i + 1)
      if (double) this.indices.push(offset, offset + i + 1, offset + i)
    }
  }

  sign(index: number, x: number, y: number, z: number, width: number, height: number) {
    const atlas = this.atlas!
    const u = index % 2 / 2 + .001
    const v = 1 - Math.floor(index / 2) / 8 - .001
    const du = .498
    const dv = .123
    atlas.frame = this.frame
    atlas.facet('#ffffff', [
      [x - width / 2, y - height / 2, z], [x + width / 2, y - height / 2, z],
      [x + width / 2, y + height / 2, z], [x - width / 2, y + height / 2, z],
    ])
    atlas.texcoords.push(u, v - dv, u + du, v - dv, u + du, v, u, v)
  }

  bake() {
    const geo = new BufferGeometry()
    geo.setIndex(this.indices)
    geo.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('normal', new Int16BufferAttribute(this.normals, 3, true))
    geo.setAttribute('color', new Uint16BufferAttribute(this.colors, 3, true))
    if (this.texcoords.length) geo.setAttribute('uv', new Float32BufferAttribute(this.texcoords, 2))
    geo.computeBoundingSphere()
    return geo
  }
}

export function paint(size: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  draw(ctx)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export function makeSigns(low: boolean, labels: string[][], course: Course) {
  const size = low ? 1024 : 2048
  const nativeFirst = course !== 'ml'
  const script = '850 ' + (nativeFirst ? 95 : 74) + 'px "' + destinations[course].font + '"'
  function draw(ctx: CanvasRenderingContext2D) {
    ctx.save()
    ctx.scale(size / 2048, size / 2048)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    labels.forEach(([english, local, bg, accent], i) => {
      const x = i % 2 * 1024
      const y = Math.floor(i / 2) * 256
      ctx.fillStyle = bg
      ctx.fillRect(x, y, 1024, 256)
      ctx.strokeStyle = accent
      ctx.lineWidth = 4
      ctx.strokeRect(x + 15, y + 15, 994, 226)
      ctx.font = nativeFirst ? '950 68px "Nunito Variable", sans-serif' : '950 92px "Nunito Variable", sans-serif'
      ctx.fillStyle = (i === 4 || i >= 14) ? accent : '#fffce6'
      ctx.fillText(english, x + 512, y + (nativeFirst ? 193 : 88), 945)
      ctx.font = script + ', sans-serif'
      ctx.fillStyle = accent
      ctx.fillText(local, x + 512, y + (nativeFirst ? 94 : 184), nativeFirst ? 932 : 860)
    })
    ctx.restore()
  }
  const texture = paint(size, draw)
  if (document.fonts && (!document.fonts.check(script, labels[0][1]) || !document.fonts.check('950 92px "Nunito Variable"', 'ABC'))) {
    let disposed = false
    texture.addEventListener('dispose', () => { disposed = true })
    void Promise.all([
      document.fonts.load(script, labels[0][1]),
      document.fonts.load('950 92px "Nunito Variable"', 'ABC'),
    ]).then(() => {
      if (disposed) return
      draw(texture.image.getContext('2d')!)
      texture.needsUpdate = true
    }).catch(() => { /* Keep the original platform fonts. */ })
  }
  return texture
}
