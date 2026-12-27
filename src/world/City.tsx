import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef, useState } from 'react'
import { governor, initialDetail, scale, type Detail, type Graphics } from '../services/graphics'
import * as T from 'three'
import type { Game } from '../services/game'
import { person, squirrel, disposeRig } from './characters'
import { soundFrame } from '../audio/cues'
import { createTown, type District } from './town'
import { solids, spots, trafficSolids, walks, type Point } from './layout'
import {
  advance,
  canStand,
  clamp,
  clear,
  distance,
  facing,
  hit,
  pathTo,
  slide,
  turn,
  type Actor,
  type Input,
} from './motion'

export type WorldProps = {
  player: Actor
  input: Input
  game: Game
  active: boolean
  talking: number
  cheer: number
  sample: () => void
  frozen: boolean
  mode: Graphics
  ready: () => void
  rendering: () => void
  failed: () => void
}
let supported: boolean | undefined
function supportsWebGL() {
  if (!supported) {
    const gl = document.createElement('canvas').getContext('webgl2')
    supported = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return supported
}

function cameraRange(p: Point, end: Point, y: number, elevation: number) {
  let ratio = 1
  for (const boxes of [solids, trafficSolids]) {
    for (const b of boxes) {
      if (b.h + 0.12 < y) continue
      const t = hit(p, end, b, 0.2)
      if (t < ratio && y + t * elevation < b.h + 0.18) ratio = t
    }
  }
  return Math.max(0.08, ratio)
}

function makeActors(scene: T.Scene, game: Game) {
  const hero = person(-1, game),
    pet = squirrel(game)
  scene.add(hero.root, pet.root)
  return {
    hero,
    pet,
    dispose: () => {
      disposeRig(hero.root)
      disposeRig(pet.root)
    },
  }
}
function makeStreets(scene: T.Scene, detail: Detail, district: District) {
  const town = createTown(scene, detail === 'low', district, detail === 'high')
  const locals = spots.map((s, i) => {
    const npc = person(i, undefined, district.course)
    npc.root.position.set(s.x, 0, s.z)
    npc.root.rotation.y = s.yaw
    const marker = new T.Mesh(new T.OctahedronGeometry(0.194), new T.MeshBasicMaterial({ color: '#fffdde' }))
    marker.scale.y = 1.45
    marker.position.set(s.x, 2.4, s.z)
    scene.add(npc.root, marker)
    return { ...npc, marker }
  })
  const crowd = walks.map(([a, b], i) => {
    const walker = person(i + 10, undefined, district.course)
    walker.root.scale.setScalar(0.85 + (i % 4) * 0.04)
    scene.add(walker.root)
    return { ...walker, a, b, length: distance(a, b), progress: 0.24 + 0.099 * (i % 6), sign: i % 2 ? 1 : -1 }
  })
  const arrow = new T.Group()
  for (const s of [-1, 1]) {
    const strip = new T.Mesh(new T.BoxGeometry(0.59, 0.047, 0.174), new T.MeshBasicMaterial({ color: '#c3ff64' }))
    strip.rotation.y = s * 0.58
    strip.position.set(0.214 * s, 0, 0)
    arrow.add(strip)
  }
  scene.add(arrow)
  return {
    town,
    locals,
    crowd,
    arrow,
    dispose: () => {
      for (const l of locals) {
        disposeRig(l.root)
        disposeRig(l.marker)
      }
      for (const w of crowd) disposeRig(w.root)
      disposeRig(arrow)
      town.dispose()
    },
  }
}
function World(props: WorldProps & {
  district: District; initial: Detail; detail: Detail; adjust: (level: Detail) => void
}) {
  const { player: p, input, game, active, talking, cheer } = props
  const { scene, gl, camera } = useThree()
  const streets = useRef<ReturnType<typeof makeStreets> | null>(null)
  const models = useRef<ReturnType<typeof makeActors> | null>(null)
  const [adapt] = useState(governor)
  const runtime = useRef({
    time: 0,
    tick: 0,
    fresh: true,
    talk: 0,
    shoulder: 0,
    ratio: 1,
    nextShadow: 0,
    look: new T.Vector3(),
    pos: new T.Vector3(),
    screen: new T.Vector3(),
    pet: { x: p.x, z: p.z },
    route: [] as Point[],
    target: -1,
    lastPath: -1,
    offset: 0,
    companionRoute: [] as Point[],
    lastFollow: -1,
  })
  useLayoutEffect(() => {
    const start = performance.now()
    props.rendering()
    const env = makeStreets(scene, props.initial, props.district)
    streets.current = env
    performance.measure('karka:streets', { start })
    const canvas = gl.domElement
    const onFail = () => props.failed()
    canvas.addEventListener('webglcontextlost', onFail)
    const previous = scene.onAfterRender
    let frame = 0, submitted = false
    let fence: WebGLSync | null = null
    // R3F invokes useFrame BEFORE issuing draws. Observe the renderer's
    // completed scene pass, including camera placement and the first poses.
    scene.onAfterRender = function (...args) {
      previous.apply(this, args)
      const rigs = models.current
      if (submitted || !rigs || runtime.current.fresh || !canvas.isConnected ||
          props.district.course !== game.course || !env.locals.length ||
          !canvas.width || !canvas.height || gl.info.render.triangles === 0 ||
          !rigs.hero.root.parent || !rigs.pet.root.parent || !Number.isFinite(camera.matrixWorld.elements[12])) return
      submitted = true
      performance.measure('karka:first-pass', { start })
      const context = gl.getContext() as WebGL2RenderingContext
      fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0)
      const check = () => {
        if (!canvas.isConnected || context.isContextLost()) return
        if (fence) {
          const status = context.clientWaitSync(fence, 0, 0)
          if (status === context.TIMEOUT_EXPIRED) {
            frame = requestAnimationFrame(check)
            return
          }
          context.deleteSync(fence)
          fence = null
          if (status === context.WAIT_FAILED) return onFail()
        }
        performance.measure('karka:first-frame', { start })
        props.ready()
      }
      frame = requestAnimationFrame(check)
    }
    return () => {
      cancelAnimationFrame(frame)
      if (fence) (gl.getContext() as WebGL2RenderingContext).deleteSync(fence)
      scene.onAfterRender = previous
      canvas.removeEventListener('webglcontextlost', onFail)
      env.dispose()
      streets.current = null
    }
  }, [scene, gl, camera, props.district, props.initial, props.ready, props.failed, props.rendering])
  useLayoutEffect(() => {
    streets.current?.town.setQuality(props.detail)
    gl.domElement.dataset.detail = props.detail
    gl.shadowMap.autoUpdate = props.detail === 'high'
    gl.shadowMap.needsUpdate = true
  }, [gl, props.detail])
  useLayoutEffect(() => {
    const start = performance.now()
    const rigs = makeActors(scene, game)
    models.current = rigs
    performance.measure('karka:actors', { start })
    return () => {
      rigs.dispose()
      models.current = null
    }
  }, [scene, game.shirt, game.bag, game.scarf, game.accessory, game.avatar])

  useFrame(({ size }, delta) => {
    const env = streets.current,
      rigs = models.current
    if (!env || !rigs) return
    const { hero, pet } = rigs,
      r = runtime.current
    const dt = Math.min(delta, 0.1)
    const inChat = talking >= 0
    r.time += dt
    const t = r.time
    if (active || (inChat && (p.y > 0 || p.land > 0))) advance(p, input, dt)
    env.town.update(t, p)
    const target = spots[game.target]
    const subject = inChat ? spots[talking] : target
    const range = distance(p, subject)
    if (inChat) p.facing = turn(p.facing, facing(p, subject), dt * 10)

    hero.root.position.set(p.x, 0, p.z)
    hero.root.rotation.y = p.facing
    hero.pose(t, p.stride, active ? p.speed : 0, p.y, p.land)
    for (let i = 0; i < env.locals.length; i++) {
      const npc = env.locals[i],
        spot = spots[i]
      const d = distance(p, spot)
      npc.root.visible = d < 38
      if (npc.root.visible) npc.setRange(d)
      if (d < 22) {
        npc.root.rotation.y = turn(npc.root.rotation.y, d < 3.5 ? facing(spot, p) : spot.yaw, dt * 6)
        const reading = !!game.adventure?.active && (i === game.target || talking === i)
        npc.pose(t, 0, 0, 0, 0, d < 4 && !inChat && t % 4 < 1.4, reading)
      }
      const selected = i === game.target
      npc.marker.visible = !inChat && (selected || d < 11) && d > 2.55
      npc.marker.material.color.set(selected ? '#bcff59' : '#fff3b5')
      npc.marker.position.y = 2.46 + Math.sin(t * 2.6 + i) * 0.09
      npc.marker.rotation.y = t
    }
    env.crowd.forEach((w, i) => {
      const next = w.progress + (dt * w.sign * (0.88 + 0.097 * (i % 5))) / w.length
      const x = w.a.x + (w.b.x - w.a.x) * next,
        z = w.a.z + (w.b.z - w.a.z) * next
      if (next >= 1 || next <= 0 || !canStand({ x, z }, 0.22)) w.sign *= -1
      else if (Math.hypot(p.x - x, p.z - z) < 1.9) {
        if (Math.hypot(p.x - x, p.z - z) < distance(p, w.root.position)) w.sign *= -1
        else w.progress = next
      } else w.progress = next
      const v = w.root.position
      v.set(w.a.x + (w.b.x - w.a.x) * w.progress, 0, w.a.z + (w.b.z - w.a.z) * w.progress)
      const d = distance(v, p)
      w.root.visible = d < 31 && d > 0.78 && canStand(v, 0.18) && (!inChat || d > 4)
      if (w.root.visible) w.setRange(d)
      if (d < 31) {
        w.root.rotation.y = turn(w.root.rotation.y, facing(w.a, w.b) + (w.sign < 0 ? Math.PI : 0), dt * 11)
        w.pose(t, w.progress * w.length * 4.6, 2)
      }
    })

    const c = r.pet
    const side = size.width / size.height < 0.6 ? 0.83 : 1.04
    const flank = {
      x: p.x - side * Math.cos(p.yaw) + 0.49 * Math.sin(p.yaw),
      z: p.z + side * Math.sin(p.yaw) + 0.49 * Math.cos(p.yaw),
    }
    if (r.fresh) {
      if (canStand(flank, 0.25)) Object.assign(c, flank)
      pet.root.rotation.y = p.facing - 0.59
    }
    const gap = distance(c, p)
    const running = p.speed > 1 && active
    let petSpeed = 0
    if (
      gap < 2.1 &&
      canStand(flank, 0.28) &&
      clear(c, flank, 0.25) &&
      !trafficSolids.some((b) => hit(c, flank, b, 0.25) < 1)
    ) {
      const drift = distance(c, flank)
      if (drift > 0.048) {
        const look = facing(c, flank)
        petSpeed = Math.min(8, drift * 5 + (running ? p.speed * 0.6 : 0))
        const travel = Math.min(petSpeed * dt, drift)
        slide(c, Math.sin(look) * travel, Math.cos(look) * travel, 0.195)
      }
      pet.root.rotation.y = turn(pet.root.rotation.y, running ? p.facing : facing(c, p), dt * 6)
    } else if (gap > 1.24 || (running && gap > 1)) {
      if (t - r.lastFollow > 0.32 || r.companionRoute.length === 0) {
        r.companionRoute = pathTo(c, p, 0.26)
        r.lastFollow = t
      }
      if (r.companionRoute.length > 1 && distance(c, r.companionRoute[0]) < 0.27) r.companionRoute.shift()
      const next = r.companionRoute.length > 1 ? r.companionRoute[0] : p
      const angle = facing(c, next)
      petSpeed = Math.min(9, (gap - 1) * 5 + (running ? p.speed : 0))
      const move = Math.min(dt * petSpeed, distance(c, next))
      slide(c, Math.sin(angle) * move, Math.cos(angle) * move, 0.195)
      pet.root.rotation.y = turn(pet.root.rotation.y, angle, dt * 12)
    } else if (!running) pet.root.rotation.y = turn(pet.root.rotation.y, facing(c, p), dt * 3)
    pet.root.position.set(c.x, 0, c.z)
    pet.pose(t, petSpeed, performance.now() < cheer)

    if (active && (t - r.lastPath > 0.35 || game.target !== r.target)) {
      r.route = pathTo(p, target, 0.41)
      r.target = game.target
      r.lastPath = t
    }
    const arrow = env.arrow
    arrow.visible = active && range > 2.7
    if (arrow.visible) {
      if (r.route.length > 1 && distance(p, r.route[0]) < 0.45) r.route.shift()
      const dir = facing(p, r.route[0] ?? target)
      const step = 1.15 + 0.11 * Math.sin(4 * t)
      const offset = Math.max(0, 1 - Math.abs(Math.sin(dir - p.yaw)) * 1.6) * 1.03
      arrow.position.set(
        p.x + step * Math.sin(dir) + offset * Math.cos(p.yaw),
        0.12,
        p.z + step * Math.cos(dir) - offset * Math.sin(p.yaw),
      )
      arrow.rotation.y = dir
    }

    // Follow a horizontal orbit, with a short side dolly for conversations.
    r.talk += ((inChat ? 1 : 0) - r.talk) * (1 - Math.exp(-dt * 6))
    const wide = size.width / size.height > 1.25
    const zoom = r.talk
    const len = (wide ? 6.45 : 7.35) - zoom * (wide ? 3.15 : 2.1)
    const pitch = p.pitch * (1 - zoom) + 0.28 * zoom
    const boom = len * Math.cos(pitch)
    const h = Math.sin(pitch) * len
    const pivot = 1.94 + p.y * 0.53 - zoom * 1.37
    const aim = r.look.set(p.x, pivot, p.z)
    const contact = inChat ? subject : spots.find((s) => distance(s, p) < 4.2)
    const align = contact ? Math.cos(p.yaw - facing(contact, p)) : 0
    const offset =
      contact && !inChat ? clamp((4.2 - distance(p, contact)) * 0.7, 0, 1) * clamp((align - 0.77) * 5, 0, 1) : 0
    r.shoulder += (offset - r.shoulder) * (1 - Math.exp(-dt * 5))
    if (contact) {
      const focus = (zoom + (1 - zoom) * r.shoulder) * 0.5
      aim.x += (contact.x - p.x) * focus
      aim.z += (contact.z - p.z) * focus
    }
    r.offset = turn(r.offset, inChat ? facing(subject, p) + 1.27 - p.yaw : r.shoulder * 0.85, dt * 7)
    const yaw = p.yaw + r.offset
    const pos = r.pos.set(aim.x + Math.sin(yaw) * boom, pivot + h, aim.z + Math.cos(yaw) * boom)
    const safe = cameraRange(aim, pos, pivot, h)
    r.ratio = Math.min(safe, r.ratio + (safe - r.ratio) * (1 - Math.exp(-dt * 9)))
    pos.lerp(aim, 1 - r.ratio)
    if (r.fresh) camera.position.copy(pos)
    camera.position.lerp(pos, 1 - Math.exp(-dt * (safe < 1 ? 80 : 17)))
    camera.lookAt(aim)
    camera.updateMatrixWorld()
    if (active || inChat)
      soundFrame(game.course, p, t, trafficSolids, camera.matrixWorld.elements, c, petSpeed)
    hero.root.visible = camera.position.distanceTo(aim) > 0.84
    const tag = document.getElementById('k-destination')
    if (tag && active) {
      const tagHeight = game.course === 'ta' && game.target === 0 ? 6.27 : 5.91
      const pt = r.screen.set(target.x, tagHeight, target.z).project(camera)
      const maxX = ((1 - pt.y) * size.height) / 2 < 330 ? 1 - 820 / size.width : 1 - 240 / size.width
      const show =
        size.width > 800 &&
        range > 2.65 &&
        Math.abs(pt.x) < maxX &&
        (1 - pt.y) * size.height > 96 &&
        pt.z < 1 &&
        pt.z > 0 &&
        clear(p, target)
      tag.hidden = !show
      if (show)
        tag.style.transform =
          'translate(' +
          Math.round(((pt.x + 1) * size.width) / 2) +
          'px,' +
          Math.round(((1 - pt.y) * size.height) / 2) +
          'px) translate(-50%,-100%)'
    }
    const button = document.getElementById('k-friend')
    if (button && active) {
      const pt = r.screen.set(c.x, 0.45, c.z).project(camera)
      button.hidden = !(pt.z < 1 && pt.z > 0 && clear(p, c))
      button.style.transform =
        'translate(' +
        Math.round(((pt.x + 1) * size.width) / 2) +
        'px,' +
        Math.round(((1 - pt.y) * size.height) / 2) +
        'px) translate(-50%,-50%)'
    }
    if (t >= r.tick) {
      props.sample()
      r.tick = t + 0.08
    }
    r.fresh = false
    if (props.detail === 'medium' && t >= r.nextShadow) {
      gl.shadowMap.needsUpdate = true
      r.nextShadow = t + (p.speed > 0 ? 1 / 30 : 1 / 18)
    }
    if (props.mode === 'auto' && active && !document.hidden) {
      const next = adapt(props.detail, delta)
      if (next !== props.detail) props.adjust(next)
    }
  })
  return null
}

export default function City(props: WorldProps & { district: District }) {
  if (!supportsWebGL()) throw Error('WebGL unavailable')
  const { district } = props
  const [initial] = useState(() => initialDetail(props.mode, innerWidth, navigator.hardwareConcurrency,
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory))
  const [detail, adjust] = useState(initial)
  return (
    <Canvas
      frameloop={props.frozen ? 'demand' : 'always'}
      camera={{ fov: 52, near: 0.045, far: 180 }}
      dpr={Math.min(devicePixelRatio, props.mode === 'auto' && initial === 'low' && detail === 'low' ? 1 : scale[detail])}
      shadows={detail === 'low' ? false : 'percentage'}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: T.NoToneMapping }}
      fallback="WebGL unavailable"
    >
      <World key={district.course} {...props} district={district} initial={initial} detail={detail} adjust={adjust} />
    </Canvas>
  )
}
