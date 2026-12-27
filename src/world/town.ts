import {
  BackSide, Color, DirectionalLight, Float32BufferAttribute, Fog, Group, HemisphereLight,
  InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry,
  SphereGeometry, type BufferGeometry, type Scene,
} from 'three'
import type { Course } from '../data/destinations'
import { avenues, lamps, lane, lots, palms, solids, streets, tea, trafficSolids, waterfront, type Point, type Rect } from './layout'
import { routes } from './traffic'
import { auto, furniture, lamp, palm, roadPaint } from './streets'
import { Maker, makeSigns, paint, pi, type Hull } from './townArt'
import { contact, streetMaterials, tide, type Quality } from './surfaces'

// The cities share walkable lots and street physics. Only load the selected
// architecture, waterfront and sign art, and only bake one city's meshes.
export type District = {
  course: Course
  labels: string[][]
  landmarks(a: Maker): void
  building(a: Maker, rect: Rect, yaw: number, tint: number, sign?: number): void
  coast(a: Maker): void
  boats?(a: Maker): void
  style?: {
    walls: string[]
    sky: [string, string]
    pavement: string[]
    tree(low: boolean): BufferGeometry
    vehicle(a: Maker): void
    paint: [string, string]
  }
  decorateGround?(ctx: CanvasRenderingContext2D): void
}
export { loadDistrict } from './districts'

const groundSize = 112
function paving(low: boolean, district: District, high: boolean) {
  const chennai = district.course === 'ta'
  const size = low ? 1280 : high ? 3072 : 2048
  let seed = 73
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  return paint(size, ctx => {
    ctx.translate(size / 2, size / 2)
    ctx.scale(size / groundSize, size / groundSize)
    ctx.fillStyle = '#95c858'
    ctx.fillRect(-56, -56, 112, 112)
    ctx.fillStyle = chennai ? '#b47170' : '#be8d6d'
    ctx.fillRect(-34, -34, 68.4, 68)
    const colors = district.style?.pavement ?? (chennai ? ['#efa994', '#ffd2a6', '#f6b292', '#ffc596', '#fbb799']
      : ['#edc189', '#ecc391', '#efc992', '#f4cc94', '#eac392'])
    for (let i = -50; i <= 50; i++) {
      for (let j = -50; j < 50; j++) {
        ctx.fillStyle = colors[Math.floor(rand() * colors.length)]
        ctx.fillRect(i * .68 + (j % 2 ? .34 : 0), j * .68, .655, .653)
      }
    }
    // Softer wheel tracks and the darker, dusty strip beside each kerb.
    // Fine stone and aggregate detail comes from the shared mipmapped tile.
    function asphalt(x: number, z: number, turn: number, length: number) {
      ctx.save()
      ctx.translate(x, z)
      ctx.rotate(turn)
      const surface = ctx.createLinearGradient(0, -lane, 0, lane)
      const track = chennai ? '#444b60' : '#494e60'
      const crown = chennai ? '#51596f' : '#585b6a'
      for (const t of [0, 1]) surface.addColorStop(t, '#363745')
      for (const t of [.044, .25, .5, .75, .956]) surface.addColorStop(t, crown)
      for (const t of [.16, .34, .66, .84]) surface.addColorStop(t, track)
      ctx.fillStyle = surface
      ctx.fillRect(0, -lane, length, lane * 2)
      ctx.restore()
    }
    for (const x of avenues) asphalt(x, -56, pi / 2, 112)
    for (const z of streets) asphalt(-56, z, 0, 90)
    for (const x of avenues) for (const z of streets) {
      const crossing = ctx.createRadialGradient(x, z, 0, x, z, 5)
      crossing.addColorStop(0, '#505566')
      crossing.addColorStop(.7, '#505566d9')
      crossing.addColorStop(1, '#50556600')
      ctx.fillStyle = crossing
      ctx.fillRect(x - lane, z - 5, lane * 2, 10)
    }
    ctx.fillStyle = '#28b6bd'
    ctx.fillRect(34.28, -56, 22, 112)
    district.decorateGround?.(ctx)
    // Baked contact shading stays visible even with mobile shadow maps disabled.
    for (const { x, z, w, d } of solids) {
      ctx.save()
      ctx.translate(x, z)
      ctx.scale(w * .74 + .42, d * .74 + .42)
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
      gradient.addColorStop(0, '#45212ba3')
      gradient.addColorStop(.51, '#4425364c')
      gradient.addColorStop(1, '#35203200')
      ctx.fillStyle = gradient
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
      if (w > 3 && d > 3) {
        // A broad radial alone misses the corners of a rectangular shop.
        for (let i = 1; i <= 5; i++) {
          const spread = i * .15
          ctx.fillStyle = '#38233310'
          ctx.fillRect(x - w / 2 - spread, z - d / 2 - spread, w + 2 * spread, d + 2 * spread)
        }
      }
    }
  })
}

function skyline(a: Maker, district: District) {
  const chennai = district.course === 'ta'
  const colors = district.style?.walls ?? (chennai ? ['#ee8355', '#fad966', '#47a4ba', '#f2a7aa', '#f8d4b7']
    : ['#ffae84', '#f6e6a5', '#78c6bc', '#e3bd99', '#e7f2ee'])
  for (const [x, z, yaw] of [[0, -46, 0], [0, 46, pi], [-46, 0, pi / 2]]) {
    a.group([x, -.4, z], yaw, () => {
      for (let i = -5; i < 5; i++) {
        const pos = i * 8 + 3
        const floors = 2 + ((i + 6) * 7 % 4)
        const height = floors * 2.6 + 1.3
        if (Math.abs(i) === 3) continue
        a.box(colors[(i + 7) % 5], [pos, height / 2, 0], [7.53, height, 7])
        a.box('#f5deaf', [pos, height, 0], [8, .33, 7.5])
        for (let j = 0; j < floors; j++) {
          for (let k = -1; k <= 1; k++) a.box('#235063', [pos + k * 2.26, 2.37 + j * 2.6, 3.56], [1.4, 1.67, .13])
        }
        for (let k = 0; k < 4; k++) a.gem(k % 2 ? '#329271' : '#76a942',
          [pos + k * 2.1, 1.5, 6.65], [2.8, 2.7 + k * .32, 2.4])
      }
    })
  }
  district.coast(a)
}

function sky(chennai: boolean, style?: District['style']) {
  const geometry = new SphereGeometry(108, 32, 24)
  const pos = geometry.getAttribute('position')
  const colors = new Float32Array(pos.count * 3)
  const blue = new Color(style?.sky[0] ?? (chennai ? '#518eee' : '#43acfa'))
  const horizon = new Color(style?.sky[1] ?? (chennai ? '#ffdfbe' : '#fff6d8'))
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, Math.min(1, pos.getY(i) / 41))
    horizon.clone().lerp(blue, t ** .66).toArray(colors, i * 3)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false, toneMapped: false }))
}

function steamAndClouds() {
  const a = new Maker()
  for (let i = 0; i < 23; i++) {
    const angle = i * 2.4
    const height = 12 + (i * 7 % 17)
    for (let j = 0; j < 5; j++) {
      a.gem(j % 2 ? '#fff9ea' : '#ffffff', [Math.cos(angle) * 54 + j * 2.7, height + Math.sin(j) * 1.37, Math.sin(angle) * 54],
        [4.28, 2.4 + Math.cos(j), 3.1], [.1, angle, 0])
    }
  }
  const vapor = new Maker()
  vapor.gem('#ffffff', [0, 0, 0], [1, 1, 1])
  return [a.bake(), vapor.bake()]
}

function vehicles(root: Group, material: MeshLambertMaterial, district: District) {
  const chennai = district.course === 'ta'
  const traffic = routes()
  trafficSolids.push(...traffic.bodies)
  const maker = new Maker()
  if (district.style) district.style.vehicle(maker)
  else auto(maker, chennai ? '#ffb300' : '#ffbf13', chennai)
  const cars = new InstancedMesh(maker.bake(), material, traffic.bodies.length)
  const footprint = contact(1.23, 1.81)
  const shade = new InstancedMesh(footprint.geo, footprint.material, traffic.bodies.length)
  cars.castShadow = cars.receiveShadow = true
  cars.frustumCulled = shade.frustumCulled = false
  root.add(cars, shade)
  const pose = new Object3D()
  return (dt: number, player: Point) => {
    traffic.advance(dt, player)
    for (let i = 0; i < traffic.bodies.length; i++) {
      const body = traffic.bodies[i]
      pose.position.set(body.x, 0, body.z)
      pose.rotation.y = body.yaw
      pose.updateMatrix()
      shade.setMatrixAt(i, pose.matrix)
      pose.matrix.elements[13] = .007 + Math.sin((body.x + body.z) * 3.6) * .007
      cars.setMatrixAt(i, pose.matrix)
    }
    cars.instanceMatrix.needsUpdate = shade.instanceMatrix.needsUpdate = true
  }
}

export function createTown(scene: Scene, low: boolean, district: District, high = false) {
  const chennai = district.course === 'ta'
  const root = new Group()
  const originalFog = scene.fog
  const originalBackground = scene.background
  scene.fog = district.style ? new Fog(district.style.sky[1], 22, 79)
    : chennai ? new Fog('#ffead7', 23, 84) : new Fog('#cae9ed', 20, 73)
  scene.background = new Color('#72c6f4')
  const sun = new DirectionalLight('#ffebcc', 2.67)
  sun.position.set(-18, 32, 15)
  const rim = new DirectionalLight('#d1efff', .46)
  rim.position.set(7, 6, -11)
  root.add(sun, sun.target, rim, new HemisphereLight('#dcedff', '#ffd3ab', 1.77))

  const { finish, detail } = streetMaterials()
  const material = finish(new MeshLambertMaterial({ vertexColors: true }))
  const signs = new Maker()
  function scenery(draw: (a: Maker) => void, cast = true) {
    const a = new Maker(signs)
    draw(a)
    const mesh = new Mesh(a.bake(), material)
    mesh.castShadow = cast
    mesh.receiveShadow = true
    root.add(mesh)
    return mesh
  }
  scenery(district.landmarks)
  scenery(a => furniture(a, low, chennai, district.style?.paint))
  scenery(a => roadPaint(a, chennai, district.style?.paint), false)
  scenery(a => skyline(a, district), false)
  const hulls: Hull[] = []
  const ferries = district.boats && scenery(a => {
    district.boats?.(a)
    hulls.push(...a.hulls)
  }, false)
  const houses = lots.map(lot => scenery(a => district.building(a, lot.rect, lot.yaw, lot.tint, lot.sign)))
  const labels = makeSigns(low, district.labels, district.course)
  root.add(new Mesh(signs.bake(), new MeshBasicMaterial({ map: labels, toneMapped: false })))

  function line(geo: BufferGeometry, poses: number[][], place: (o: Object3D, pose: number[]) => void) {
    const instance = new InstancedMesh(geo, material, poses.length)
    const o = new Object3D()
    poses.forEach((pose, i) => {
      place(o, pose)
      o.updateMatrix()
      instance.setMatrixAt(i, o.matrix)
    })
    instance.castShadow = instance.receiveShadow = true
    instance.computeBoundingSphere()
    root.add(instance)
  }
  line(district.style?.tree(low) ?? palm(low), palms, (o, [x, z, h]) => {
    o.position.set(x, 0, z)
    o.scale.setScalar(h / 7)
    o.rotation.y = x + 2.31 * z
  })
  line(lamp(), lamps, (o, [x, z]) => {
    o.position.set(x, 0, z)
    o.rotation.y = streets.reduce((a, b) => Math.abs(z - a) < Math.abs(z - b) ? a : b) > z ? 0 : pi
  })

  const ground = paving(low, district, high)
  const pavement = new Mesh(new PlaneGeometry(groundSize, groundSize), finish(new MeshLambertMaterial({ map: ground })))
  pavement.rotation.x = -pi / 2
  pavement.receiveShadow = true
  const dome = sky(chennai, district.style)
  const [skyPuffs, vapor] = steamAndClouds()
  const clouds = new Mesh(skyPuffs, new MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }))
  const steam = new InstancedMesh(vapor, new MeshBasicMaterial({ transparent: true, opacity: .53, depthWrite: false }), 4)
  const puff = new Object3D()
  steam.frustumCulled = false
  root.add(pavement, dome, clouds, steam)
  const sea = waterfront(district.course) ? tide(district.course, scene.fog.color, detail, hulls) : undefined
  if (sea) root.add(sea.mesh)
  const traffic = vehicles(root, material, district)
  scene.add(root)
  let lastTime = 0
  let range = 0
  function setQuality(quality: Quality) {
    const budget = quality === 'low', fine = quality === 'high'
    sun.castShadow = !budget
    const resolution = fine ? 2048 : 1024
    if (sun.shadow.map && (budget || sun.shadow.mapSize.x !== resolution)) {
      sun.shadow.map.dispose()
      sun.shadow.map = null
    }
    sun.shadow.mapSize.setScalar(resolution)
    const span = fine ? 20 : 15
    Object.assign(sun.shadow.camera, { left: -span, right: span, bottom: -span, top: span, near: .5, far: 74 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias = fine ? -.00018 : -.00026
    sun.shadow.normalBias = fine ? .021 : .031
    sun.shadow.radius = fine ? 2.05 : 1.38
    range = (budget ? 52 : fine ? 72 : 63) ** 2
    if (sea) sea.uniforms.sparkle.value = budget ? .58 : fine ? 1 : .84
    for (const texture of [detail, ground, labels]) {
      const anisotropy = texture === detail ? fine ? 2 : 1 : fine ? 8 : budget ? 2 : 4
      if (texture.anisotropy !== anisotropy) {
        texture.anisotropy = anisotropy
        texture.needsUpdate = true
      }
    }
  }
  setQuality(low ? 'low' : high ? 'high' : 'medium')
  return {
    setQuality,
    update(time: number, player: Point) {
      const dt = Math.max(0, Math.min(.1, time - lastTime))
      lastTime = time
      traffic(dt, player)
      clouds.rotation.y = time * .007
      dome.position.set(player.x, 0, player.z)
      if (sea) sea.uniforms.tideTime.value = time
      if (ferries) {
        ferries.position.y = Math.sin(time * 1.76) * .061
        ferries.position.z = Math.sin(time * .35) * .7
        if (sea) sea.uniforms.drift.value = ferries.position.z
      }
      for (let j = 0; j < 4; j++) {
        const t = (j / 4 + time * .76) % 1
        puff.position.set(tea.x + 2.54 + .11 * Math.sin(t * 8), 2.38 + t * .66, tea.z + 3.28)
        puff.scale.setScalar(.09 * Math.sin(t * pi))
        puff.updateMatrix()
        steam.setMatrixAt(j, puff.matrix)
      }
      steam.instanceMatrix.needsUpdate = true
      // Move the sun in coarse increments to avoid a crawling shadow edge.
      const x = Math.round(player.x / 4) * 4
      const z = Math.round(player.z / 4) * 4
      sun.position.set(x - 18, 32, z + 15)
      sun.target.position.set(x, 0, z)
      for (let i = 0; i < houses.length; i++) {
        const { x, z } = lots[i].rect
        houses[i].visible = (x - player.x) ** 2 + (z - player.z) ** 2 < range
      }
    },
    dispose() {
      scene.remove(root)
      scene.fog = originalFog
      scene.background = originalBackground
      sun.shadow.dispose()
      labels.dispose()
      ground.dispose()
      detail.dispose()
      sea?.uniforms.wake.value.dispose()
      const geometries = new Set<BufferGeometry>()
      const materials = new Set<Mesh['material']>()
      root.traverse(obj => {
        if (obj instanceof InstancedMesh) obj.dispose()
        if (obj instanceof Mesh) {
          geometries.add(obj.geometry)
          materials.add(obj.material)
        }
      })
      geometries.forEach(g => g.dispose())
      materials.forEach(m => Array.isArray(m) ? m.forEach(item => item.dispose()) : m.dispose())
      trafficSolids.length = 0
    },
  }
}
