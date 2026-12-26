import { OpenTool, type ToolRequest } from './components/ToolButton'
import { cancelVoice } from './audio/focus'
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Brand, Hud, Note, Rail, type Page } from './components/Hud'
import { installAudio, useCityAudio } from './audio/cues'
import { FlatCity, mapDrawing } from './components/Atlas'
import { Companion, Inventory, Journal } from './components/Panels'
import { Profile } from './components/Profile'
import { Arrival, DestinationPicker } from './components/Destinations'
import type { Course } from './data/destinations'
import { voiceReady } from './services/voice'
import {
  complete,
  progressFor,
  readGame,
  saveGame,
  switchCourse,
  unlocked,
  type Update,
} from './services/game'
import { actor, controls, distance, nearby, release } from './world/motion'
import { spots } from './world/layout'
import './styles/game.css'
import './styles/mobile.css'

const Tools = lazy(() => import('./components/Tools'))
const City = lazy(() => import('./world/City'))
const Classic = lazy(() => import('./Classic'))
const Learning = lazy(() => import('./components/Learning').then((m) => ({ default: m.Learning })))
const Progress = lazy(() => import('./components/Progress').then((m) => ({ default: m.Progress })))
const Conversation = lazy(() =>
  import('./components/Conversation').then((m) => ({ default: m.Conversation })),
)

class SceneBoundary extends Component<{ children: ReactNode; failed: () => void }> {
  state = { error: false }
  static getDerivedStateFromError() {
    return { error: true }
  }
  componentDidCatch() {
    this.props.failed()
  }
  render() {
    return this.state.error ? null : this.props.children
  }
}

const motionKeys = [
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'ArrowLeft',
  'ArrowRight',
  'ArrowDown',
  'ArrowUp',
  'ShiftLeft',
  'ShiftRight',
  'Space',
]
const shortcuts: Record<string, Page> = { KeyM: 'Map', KeyJ: 'Missions', KeyI: 'Inventory' }
const loader = (
  <div className="k-load">
    <Brand location="10 languages · 10 cities" />
    <span>Opening KARKA…</span>
  </div>
)

function Journey() {
  const [initial] = useState(readGame)
  const [game, update] = useState(initial.game)
  const [page, setPage] = useState<Page>(
    initial.returning && initial.game.profileReady ? 'Explore' : 'Welcome',
  )
  const [player] = useState(() => actor(game.position))
  useCityAudio(game, page)
  const [input] = useState(controls)
  const [near, setNear] = useState(-1)
  const [talking, setTalking] = useState(-1)
  const [cheer, setCheer] = useState(0)
  const [failed, setFailed] = useState(false)
  const [saved, setSaved] = useState(true)
  const [available, setAvailable] = useState<boolean | null>(null)
  const [note, setNote] = useState(
    initial.returning && game.profileReady ? 'Welcome back, ' + game.name + '!' : '',
  )
  const [unit, setUnit] = useState<number>()
  const pickerOrigin = useRef<Page>('Explore')
  const previous = useRef<Page>('Explore')
  const checking = useRef<AbortController | null>(null)
  const [minutes, setMinutes] = useState(16 * 60 + 12)
  const drag = useRef<{ x: number; y: number; id: number } | null>(null)
  const pageRef = useRef(page)
  const gameRef = useRef(game)
  const [tool, setTool] = useState<ToolRequest>()
  const active = page === 'Explore' && !tool
  const showTool = (request: ToolRequest) => {
    release(input)
    drag.current = null
    player.speed = 0
    cancelVoice()
    setTool(request)
  }
  const flat = game.simplified || failed
  const arrived = useRef(-1)
  const lastPosition = useRef('')
  const previousRange = useRef('')
  const previousMap = useRef('')
  // A late callback from a closed lesson cannot mutate another course.
  const change: Update = useCallback(
    (fn) => update((prev) => (prev.course === game.course ? fn(prev) : prev)),
    [game.course],
  )
  const save = useCallback(() => {
    if (pageRef.current === 'Welcome') return
    const { x, z, yaw } = player
    const loc = [x, z, yaw].join()
    const ok = saveGame({ ...gameRef.current, position: { x, z, yaw } })
    lastPosition.current = loc
    setSaved(ok)
  }, [player])
  const go = useCallback(
    (next: Page) => {
      if (next === 'Destinations') pickerOrigin.current = pageRef.current
      if (next === 'Paused' && pageRef.current !== 'Destinations' && pageRef.current !== 'Paused')
        previous.current = pageRef.current
      if (next !== 'Learning Path' && next !== 'Paused') setUnit(undefined)
      release(input)
      drag.current = null
      if (next !== 'Talk') setTalking(-1)
      setNote('')
      if (next === 'Explore') {
        previousMap.current = previousRange.current = ''
        setNear(nearby(player))
      }
      if (next !== 'Explore') player.speed = 0
      if (next === 'Progress')
        change((g) => ({ ...g, position: { x: player.x, z: player.z, yaw: player.yaw } }))
      setPage(next)
      pageRef.current = next
    },
    [input, player, change],
  )
  const travel = (next: Course) => {
    cancelVoice()
    if (next === game.course && page !== 'Welcome') {
      go('Explore')
      return
    }
    const { x, z, yaw } = player
    const position = { x, z, yaw }
    const destination = progressFor(game, next)
    update((g) => switchCourse({ ...g, position }, next))
    Object.assign(player, actor(destination.position))
    arrived.current = -1
    previous.current = 'Explore'
    previousRange.current = previousMap.current = lastPosition.current = ''
    setNear(-1)
    setCheer(0)
    go('Arriving')
  }
  useEffect(() => {
    if (page !== 'Arriving') return
    const handle = window.setTimeout(
      () => go('Explore'),
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 750 : 1700,
    )
    return () => window.clearTimeout(handle)
  }, [page, go])
  const talk = useCallback(() => {
    const index = nearby(player)
    if (pageRef.current !== 'Explore' || index < 0 || !unlocked(gameRef.current, index)) return
    setTalking(index)
    go('Talk')
  }, [player, go])
  const track = (target: number) => {
    if (!unlocked(game, target)) return
    update((g) => ({ ...g, target }))
    go('Explore')
  }
  const sample = useCallback(() => {
    if (pageRef.current !== 'Explore') return
    const g = gameRef.current
    const index = nearby(player)
    if (index !== arrived.current) {
      arrived.current = index
      setNear(index)
      if (index !== -1 && !g.discovered.includes(index)) {
        change((old) =>
          old.discovered.includes(index) ? old : { ...old, discovered: [...old.discovered, index] },
        )
      }
    }
    const range = String(Math.round(distance(player, spots[g.target])))
    if (previousRange.current !== range) {
      const labels = document.querySelectorAll('[data-range]')
      labels.forEach((label) => (label.textContent = range))
      if (labels.length) previousRange.current = range
    }
    const marker = [g.course, player.x, player.z, player.yaw, g.target, g.completed.length].join()
    if (previousMap.current !== marker) {
      const canvas = document.querySelector<HTMLCanvasElement>('#k-map')
      if (canvas) {
        mapDrawing(canvas.getContext('2d')!, g, player, 'mini')
        previousMap.current = marker
      }
    }
  }, [player, change])
  useEffect(() => {
    gameRef.current = game
    save()
    sample()
  }, [game, page, save, sample])
  const retry = useCallback(async () => {
    checking.current?.abort()
    const c = new AbortController()
    checking.current = c
    setAvailable(null)
    const ready = await voiceReady(AbortSignal.any([c.signal, AbortSignal.timeout(6000)])).catch(() => false)
    if (c.signal.aborted) return false
    setAvailable(ready)
    change((g) => ({ ...g, live: ready }))
    return ready
  }, [change])
  useEffect(() => {
    void retry()
    return () => checking.current?.abort()
  }, [retry])
  useEffect(() => {
    if (!note) return
    const id = setTimeout(() => setNote(''), 3600)
    return () => clearTimeout(id)
  }, [note])
  useEffect(() => {
    const clear = () => {
      release(input)
      drag.current = null
      save()
    }
    const timer = setInterval(() => {
      if (pageRef.current !== 'Explore') return
      if ([player.x, player.z, player.yaw].join() !== lastPosition.current) save()
    }, 900)
    const clock = setInterval(() => {
      if (pageRef.current === 'Explore') setMinutes((n) => n + 1)
    }, 15000)
    function down(e: KeyboardEvent) {
      if (tool) {
        if (e.code === 'Escape') {
          e.preventDefault()
          setTool(undefined)
        }
        return
      }
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.defaultPrevented ||
        pageRef.current === 'Welcome' ||
        pageRef.current === 'Arriving'
      )
        return
      if (e.code === 'Escape') {
        if (pageRef.current === 'Destinations') {
          if (!e.repeat) go(pickerOrigin.current)
          return
        }
        if (!e.repeat)
          go(
            pageRef.current === 'Explore'
              ? 'Paused'
              : pageRef.current === 'Paused'
                ? previous.current
                : 'Explore',
          )
        return
      }
      if (e.target instanceof HTMLElement && e.target.matches('input,select,textarea,[contenteditable=true]'))
        return
      if (pageRef.current !== 'Explore') {
        if (!e.repeat && shortcuts[e.code] === pageRef.current) go('Explore')
        return
      }
      if (motionKeys.includes(e.code)) {
        if (e.code === 'Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))
          return
        e.preventDefault()
        input.keys.add(e.code)
        if (e.code === 'Space' && !e.repeat) input.jump = true
      } else if (!e.repeat && e.code === 'KeyE') talk()
      else if (!e.repeat && shortcuts[e.code]) go(shortcuts[e.code])
    }
    const up = (e: KeyboardEvent) => input.keys.delete(e.code)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    window.addEventListener('pagehide', clear)
    return () => {
      clearInterval(timer)
      clearInterval(clock)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
      window.removeEventListener('pagehide', clear)
    }
  }, [talk, go, input, player, save, tool])
  const world = {
    input,
    game,
    player,
    active,
    talking,
    cheer,
    sample,
    frozen: !active && page !== 'Talk' && page !== 'Welcome',
    failed: () => {
      setFailed(true)
      setNote('3D is unavailable. Explore with the overhead map.')
    },
  }
  const panels = { game, go, update: change }
  const study = { game, update: change, track, onClose: () => go('Explore') }
  return (
    <OpenTool.Provider value={showTool}>
    <div className="k-game" data-course={game.course}>
      <div
        key={game.course}
        className="k-world"
        aria-hidden={!active}
        inert={!active}
        onPointerDown={(e) => {
          if (!active || drag.current) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d || d.id !== e.pointerId) return
          input.dx += e.clientX - d.x
          input.dy += e.clientY - d.y
          d.x = e.clientX
          d.y = e.clientY
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.id === e.pointerId) drag.current = null
        }}
      >
        {flat ? (
          <FlatCity {...world} />
        ) : (
          <SceneBoundary failed={world.failed}>
            <Suspense fallback={loader}>
              <City {...world} />
            </Suspense>
          </SceneBoundary>
        )}
      </div>
      {page === 'Explore' && (
        <Hud
          available={available}
          game={game}
          go={go}
          input={input}
          near={near}
          talk={talk}
          minutes={minutes}
          saved={saved}
        />
      )}
      {note && <Note>{note}</Note>}
      {(page === 'Welcome' || page === 'Paused') && (
        <Profile
          {...panels}
          first={page === 'Welcome'}
          returning={initial.returning}
          available={available}
          retry={retry}
          failed={failed}
          close={() => go(previous.current)}
          changeLanguage={() => go('Destinations')}
          saved={(course) => {
            if (page === 'Welcome') return travel(course)
            go(previous.current)
            setNote('Your changes are saved.')
          }}
        />
      )}
      {page === 'Destinations' && (
        <DestinationPicker
          game={game}
          initial={game.course}
          choose={travel}
          back={() => go(pickerOrigin.current)}
        />
      )}
      {page === 'Arriving' && <Arrival game={game} />}
      {page === 'Kili' && <Companion near={near} {...panels} />}
      {page === 'Inventory' && <Inventory {...panels} />}
      {(page === 'Missions' || page === 'Map') && (
        <Journal {...panels} player={player} track={track} map={page === 'Map'} />
      )}
      <Suspense fallback={loader}>
        {(page === 'Learning Path' || page === 'Practice' || page === 'Progress') && (
          <div className={page === 'Learning Path' ? 'k-study k-journey-screen' : 'k-study'}>
            <aside>
              <Brand course={game.course} />
              <Rail page={page === 'Practice' ? 'Learning Path' : page} go={go} wide />
            </aside>
            {page === 'Progress' ? (
              <Progress
                {...study}
                onChangeLanguage={() => go('Destinations')}
                onEditProfile={() => go('Paused')}
              />
            ) : (
              <Learning
                {...study}
                initialUnit={unit}
                practice={page === 'Practice' ? game.target : undefined}
              />
            )}
          </div>
        )}
        {page === 'Talk' && talking >= 0 && (
          <Conversation
            key={talking}
            index={talking}
            {...study}
            onRetryVoice={retry}
            onTrack={track}
            onLearn={(id: number) => {
              setUnit(id)
              go('Learning Path')
            }}
            onSuccess={() => setCheer(performance.now() + 1600)}
            onComplete={() => {
              update((g) => complete(g, talking))
              setCheer(performance.now() + 4000)
            }}
            onClose={() => {
              go('Explore')
              if (game.completed.includes(talking)) setCheer(performance.now() + 1750)
            }}
          />
        )}
      </Suspense>
      {tool && <Suspense fallback={loader}>
        <Tools game={game} update={change} request={tool} close={() => setTool(undefined)} />
      </Suspense>}
    </div>
    </OpenTool.Provider>
  )
}
export default function App() {
  useEffect(installAudio, [])
  return new URLSearchParams(location.search).has('classic') ? (
    <Suspense fallback={loader}>
      <Classic />
    </Suspense>
  ) : (
    <Journey />
  )
}
