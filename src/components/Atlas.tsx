import { useEffect, useRef } from 'react'
import { soundFrame } from '../audio/cues'
import { missionsFor, routeFor } from '../data/missions'
import { destinations } from '../data/destinations'
import { unlocked, type Game } from '../services/game'
import { bound, buildings, garden, lawns, roads, spots, solids, waterfront, type Point } from '../world/layout'
import { advance, distance, pathTo } from '../world/motion'
import type { WorldProps } from '../world/City'

const roof = {
  ta: '#cd5e50', ml: '#dc8b61', hi: '#ba5e43', te: '#ba8b5a', kn: '#40866d',
  bn: '#c6734f', mr: '#638cab', gu: '#b56947', pa: '#b45068', od: '#c5683d',
}

export function mapDrawing(
  ctx: CanvasRenderingContext2D,
  game: Game,
  player: Game['position'],
  mode: 'mini' | 'full' | 'city',
) {
  const { width: w, height: h } = ctx.canvas
  const missions = missionsFor(game.course)
  const c = game.course
  const chennai = c === 'ta'
  const river = waterfront(c)
  const full = mode === 'full',
    mini = mode === 'mini'
  const scale = full ? Math.min(w, h) / 74 : mini ? w / 47 : Math.min(w, h) / 26
  const x = full ? 0 : player.x,
    z = full ? 0 : player.z
  ctx.setTransform(scale, 0, 0, scale, w / 2 - x * scale, h / 2 - z * scale)
  function rect(x: number, z: number, w: number, d: number, c: string, r = 0) {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.roundRect(x - w / 2, z - d / 2, w, d, r)
    ctx.fill()
  }
  function dot(p: Point, color: string, size: number, stroke?: string, line = 0.27) {
    ctx.beginPath()
    ctx.arc(p.x, p.z, size, 0, 2 * Math.PI)
    ctx.fillStyle = color
    ctx.fill()
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = line
      ctx.stroke()
    }
  }
  rect(x, z, w / scale + 1, h / scale + 1, !river ? '#5d975c' : chennai || c === 'mr' ? '#398eb9' : '#56adbb')
  rect(0, 0, 2 * bound + 1, 2 * bound + 1, chennai ? '#c5c181' : garden(c) ? '#b6ce93' : '#93bf82', 1.4)
  if (chennai) {
    rect(32.1, 0, 7.2, 68, '#77dfd5')
    rect(31.4, 0, 6.6, 68, '#ffe1a3')
  }
  if (garden(c)) {
    for (const l of lawns) {
      rect(l.x + l.w / 2, l.z + l.d / 2, l.w, l.d, '#6eac52')
      rect(l.x + l.w / 2, l.z + l.path + l.width / 2, l.w, l.width, '#f3dbaf')
    }
  }
  if (c === 'mr') rect(42, 12, 16, 22, '#e4c38d', .7)
  if (c === 'gu') rect(46, -11, 24, 2.7, '#ffe47a', .4)
  if (c === 'bn') rect(48, -8, 4, 62, '#b4cfce', .4)
  for (const pass of [1, 0])
    for (const b of roads) {
      rect(b.x, b.z, b.w + pass * 2.3, b.d + pass * 2.3, pass ? '#f3dbaf' : '#52616a')
    }
  for (const b of roads) {
    const len = b.w > b.d
    for (let t = -bound; t < bound; t += 3.4)
      rect(len ? t : b.x, len ? b.z : t, len ? 1.5 : 0.135, len ? 0.135 : 1.5, '#b2baba')
  }
  if (c === 'bn') for (const d of [-.74, .74]) rect(0, 22 + d, 60, .13, '#e2ebe8')
  for (const b of solids) {
    if (buildings.includes(b)) {
      rect(b.x + 0.35, b.z + 0.5, b.w, b.d, '#356b58', 0.46)
      rect(b.x, b.z, b.w, b.d, chennai ? '#ffc78a' : '#f9e4bf', 0.46)
      rect(b.x, b.z, b.w - 0.7, b.d - 0.7, roof[c], 0.29)
    } else if (b.w < 1 && b.h > 4.5) dot(b, '#438361', 0.89, '#6b9b59')
    else if (!mini) rect(b.x, b.z, b.w, b.d, b.h < 0.8 ? '#56995c' : '#ad7844', 0.1)
  }
  const target = spots[game.target]
  const route = pathTo(player, target)
  ctx.strokeStyle = '#f5ff9b'
  ctx.lineWidth = 0.48
  ctx.setLineDash([0.81, 0.68])
  ctx.beginPath()
  ctx.moveTo(player.x, player.z)
  for (const point of route) ctx.lineTo(point.x, point.z)
  ctx.stroke()
  ctx.setLineDash([])
  spots.forEach((s, i) => {
    const chosen = i === game.target,
      open = unlocked(game, i)
    const marker = { ...s }
    if (mini && chosen && distance(s, player) > 20) {
      const factor = 20 / distance(s, player)
      marker.x = x + (s.x - x) * factor
      marker.z = z + (s.z - z) * factor
    }
    dot(
      marker,
      chosen ? '#baff73' : open ? '#fff5d4' : '#73908c',
      chosen ? 1.56 : mini ? 0.86 : 1.27,
      '#103238',
      0.38,
    )
    if (!mini) {
      ctx.font = '1000 1.65px "Nunito Variable", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillStyle = chosen || open ? '#103238' : '#ffffff'
      ctx.fillText(String(routeFor(game).indexOf(i) + 1), s.x, s.z + 0.55)
      if (!full) {
        ctx.font = '900 .8px "Nunito Variable", sans-serif'
        ctx.strokeStyle = '#0c3334'
        ctx.lineWidth = 0.23
        ctx.strokeText(missions[i].place, s.x, s.z - 1.9)
        ctx.fillStyle = '#fff'
        ctx.fillText(missions[i].place, s.x, s.z - 1.9)
      }
    }
  })
  ctx.save()
  ctx.translate(player.x, player.z)
  ctx.rotate(-player.yaw)
  ctx.scale(mini ? 1.3 : 0.83, mini ? 1.3 : 0.83)
  ctx.beginPath()
  ctx.moveTo(0, -2)
  ctx.lineTo(1.48, 1.65)
  ctx.lineTo(0, 1.07)
  ctx.lineTo(-1.48, 1.65)
  ctx.closePath()
  ctx.lineJoin = 'round'
  ctx.lineWidth = 0.49
  ctx.strokeStyle = '#102c32'
  ctx.fillStyle = 'white'
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

export function Atlas({ game, player }: { game: Game; player: Game['position'] }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => mapDrawing(ref.current!.getContext('2d')!, game, player, 'full'), [game, player])
  return <canvas className="k-atlas" width={980} height={980} ref={ref}
    aria-label={'Map of ' + destinations[game.course].city + ', north up'} />
}

export function FlatCity({ game, player, input, active, sample }: WorldProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let last = performance.now(),
      id = 0,
      drawAt = 0
    const ctx = ref.current!.getContext('2d')!
    function draw(now: number) {
      if (active) advance(player, input, (now - last) / 1000)
      if (active) soundFrame(game.course, player, now / 1000, [])
      last = now
      if (now >= drawAt) {
        if (ctx.canvas.width !== window.innerWidth) ctx.canvas.width = window.innerWidth
        if (ctx.canvas.height !== window.innerHeight) ctx.canvas.height = window.innerHeight
        mapDrawing(ctx, game, player, 'city')
        drawAt = now + 50
        sample()
      }
      id = requestAnimationFrame(draw)
    }
    draw(last)
    return () => cancelAnimationFrame(id)
  }, [game, player, input, active, sample])
  return <canvas ref={ref} aria-label="Accessible overhead exploration" />
}
