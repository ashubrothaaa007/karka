import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, Euler, Float32BufferAttribute,
  IcosahedronGeometry, Matrix3, Matrix4, Quaternion, SRGBColorSpace, Vector3,
} from 'three'
import { destinations, type Course } from '../data/destinations'

export type XYZ = [number, number, number]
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

  shape(geometry: BufferGeometry, color: string, pos: XYZ, size: XYZ, rot: XYZ) {
    const m = matrix(pos, rot, size).premultiply(this.frame)
    normal.getNormalMatrix(m)
    const tint = ink(color)
    const { position, normal: normals } = geometry.attributes
    const offset = this.positions.length / 3
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(m)
      n.fromBufferAttribute(normals, i).applyNormalMatrix(normal)
      this.positions.push(p.x, p.y, p.z)
      this.normals.push(n.x, n.y, n.z)
      this.colors.push(tint.r, tint.g, tint.b)
    }
    const indices = geometry.index
    if (indices) {
      for (let i = 0; i < indices.count; i++) this.indices.push(offset + indices.getX(i))
    } else {
      for (let i = 0; i < position.count; i++) this.indices.push(offset + i)
    }
  }

  box(color: string, pos: XYZ, size: XYZ, rot = zero) {
    this.shape(cube, color, pos, size, rot)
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
      this.normals.push(n.x, n.y, n.z)
      this.colors.push(tint.r, tint.g, tint.b)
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
    geo.setAttribute('normal', new Float32BufferAttribute(this.normals, 3))
    geo.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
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
  if (document.fonts) {
    void Promise.all([
      document.fonts.load(script, labels[0][1]),
      document.fonts.load('950 92px "Nunito Variable"', 'ABC'),
    ]).then(() => {
      draw(texture.image.getContext('2d')!)
      texture.needsUpdate = true
    }).catch(() => { /* Keep the original platform fonts. */ })
  }
  return texture
}
