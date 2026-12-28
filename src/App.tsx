import type { WorldProps } from './world/City'
import { claimCity } from './world/start'
import { graphics, saveGraphics } from './services/graphics'
import { ActivityContext } from './components/ActivityLink'
import { gameUnlocked } from './services/arcade'
import type { GameId } from './data/arcade'
import { OpenTool, type ToolRequest } from './components/ToolButton'
import { cancelVoice } from './audio/focus'
import { AccountContext } from './components/Account'
import { Component, useContext, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Brand, Hud, Note, Rail, type Page } from './components/Hud'
import { installAudio, useCityAudio } from './audio/cues'
import { FlatCity, mapDrawing } from './components/Atlas'
import { Profile } from './components/Profile'
import { Arrival, DestinationPicker } from './components/Destinations'
import type { Course } from './data/destinations'
import { devicePractice, voiceHealth, voiceIssue, unavailable } from './services/voice'
import { VoiceStatus, prefersOffline, rememberOffline } from './components/VoiceStatus'
import './styles/voice-status.css'
import {
  complete,
  followCityStory,
  progressFor,
  readGame,
  saveGame,
  switchCourse,
  unlocked,
  type Update,
} from './services/game'
import { actor, controls, distance, nearby, release, walkWithKili } from './world/motion'
import { spots } from './world/layout'
import './styles/game.css'
import './styles/mobile.css'

const panelsChunk = () => import('./components/Panels')
const Companion = lazy(() => panelsChunk().then(m => ({ default: m.Companion })))
const Inventory = lazy(() => panelsChunk().then(m => ({ default: m.Inventory })))
const Journal = lazy(() => panelsChunk().then(m => ({ default: m.Journal })))
const Arcade = lazy(() => import('./components/Arcade'))
const Play = lazy(() => import('./components/Play'))
const Tools = lazy(() => import('./components/Tools'))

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

type Opening = { initial: ReturnType<typeof readGame> }

function Journey({ initial }: Opening) {
  const owner = useContext(AccountContext)?.id ?? devicePractice?.owner
  const [game, update] = useState(() => ({ ...initial.game, live: false }))
  const [page, setPage] = useState<Page>(
    initial.returning && initial.game.profileReady ? 'Arriving' : 'Welcome',
  )
  const [player] = useState(() => actor(game.position))
  const [activity, setActivity] = useState<GameId>()
  useCityAudio(game, activity ? 'Mini Games' : page)
  const [input] = useState(controls)
  const [walking, setWalking] = useState(false)
  const walkingRef = useRef(false)
  const [near, setNear] = useState(-1)
  const [talking, setTalking] = useState(-1)
  const [cheer, setCheer] = useState(0)
  const [failed, setFailed] = useState(false)
  const [mode, setMode] = useState(graphics)
  const [returning, setReturning] = useState(initial.returning)
  const [stage, setStage] = useState('Preparing your city…')
  const generation = useRef(0)
  const [visit, setVisit] = useState(0)
  // React.lazy memoizes a rejected module. A retry needs a new boundary and promise.
  const City = useMemo(() => lazy(async () => {
    const [{ default: Scene }, district] = await claimCity(game.course)
    if (district.course !== game.course) throw Error('Destination mismatch')
    return { default: (props: WorldProps) => <Scene {...props} district={district} /> }
  }), [visit, game.course])
  const [saved, setSaved] = useState(true)
  const [available, setAvailable] = useState<boolean | null>(null)
  const [note, setNote] = useState('')
  const [unit, setUnit] = useState<number>()
  const [revision, setRevision] = useState<{ mission:number; step:number }>()
  const pickerOrigin = useRef<Page>('Explore')
  const previous = useRef<Page>('Explore')
  const intentional = useRef(prefersOffline())
  const [voiceError, setVoiceError] = useState('')
  const [languageTools, setLanguageTools] = useState(false)
  const checking = useRef<AbortController | null>(null)
  const [minutes, setMinutes] = useState(16 * 60 + 12)
  const drag = useRef<{ x: number; y: number; id: number } | null>(null)
  const pageRef = useRef(page)
  const gameRef = useRef(game)
  const [tool, setTool] = useState<ToolRequest>()
  const active = page === 'Explore' && !tool && !activity
  const openActivity = (id: GameId) => {
    if (activity || tool || !gameUnlocked(game,id)) return
    release(input)
    player.speed = 0
    drag.current = null
    cancelVoice()
    setActivity(id)
  }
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
    const ok = saveGame({ ...gameRef.current, position: { x, z, yaw } }, owner)
    lastPosition.current = loc
    setSaved(ok)
  }, [player, owner])
  const go = useCallback(
    (next: Page) => {
      if (next === 'Destinations') pickerOrigin.current = pageRef.current
      if (next === 'Paused' && pageRef.current !== 'Destinations' && pageRef.current !== 'Paused')
        previous.current = pageRef.current
      if (next !== 'Learning Path' && next !== 'Paused') setUnit(undefined)
      if (next !== 'Practice') setRevision(undefined)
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
  const arrive = (resume: boolean) => {
    setVisit(++generation.current)
    setReturning(resume)
    setStage('Preparing your city…')
    setFailed(false)
    go('Arriving')
  }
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
    arrive(!!game.parked[next])
  }
  const ready = useCallback(() => {
    if (generation.current !== visit || pageRef.current !== 'Arriving') return
    go('Explore')
  }, [go, visit])
  const rendering = useCallback(() => {
    if (generation.current === visit && pageRef.current === 'Arriving') setStage('Bringing Kili into the world…')
  }, [visit])
  const fallback = useCallback(() => {
    if (generation.current !== visit) return
    ++generation.current
    setFailed(true)
    if (pageRef.current === 'Arriving') go('Explore')
    setNote('3D is unavailable. Explore with the overhead map.')
  }, [go, visit])
  useEffect(() => {
    if (page !== 'Arriving') return
    if (flat) {
      // The accessible canvas draws synchronously in its mount effect.
      const frame = requestAnimationFrame(ready)
      return () => cancelAnimationFrame(frame)
    }
    // This watchdog only exits to the functioning map. It can never signal 3D readiness.
    const handle = window.setTimeout(fallback, 18000)
    return () => window.clearTimeout(handle)
  }, [page, flat, ready, fallback])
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
    if (walkingRef.current !== !!input.walk) {
      walkingRef.current = !!input.walk
      setWalking(walkingRef.current)
    }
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
  }, [player, change, input])
  useEffect(() => {
    gameRef.current = game
    save()
    sample()
  }, [game, page, save, sample])
  // Stored game.live is a previous observation, never authority for a new session.
  // A user-requested offline session survives navigation and automatic reconnects.
  const offline = useCallback(() => {
    intentional.current = true
    rememberOffline(true)
    checking.current?.abort()
    checking.current = null
    setAvailable(false)
    setLanguageTools(false)
    setVoiceError('You chose offline practice.')
    update(g => g.live ? {...g, live:false} : g)
  }, [])
  const probe = useCallback(async (manual: boolean) => {
    if (manual) {
      rememberOffline(false)
      intentional.current = false
    }
    if (intentional.current) { offline(); return false }
    checking.current?.abort()
    const c = new AbortController()
    checking.current = c
    if (manual) setAvailable(null)
    const signal = AbortSignal.any([c.signal, AbortSignal.timeout(6000)])
    const { ready, issue, languageTools: tools } = await voiceHealth(signal).catch(cause => ({
      languageTools: false,
      ready: false,
      issue: cause instanceof Error && cause.name === 'TimeoutError'
        ? 'The voice gateway timed out. Retry when connected.' : voiceIssue(cause, unavailable),
    }))
    if (c.signal.aborted) return false
    checking.current = null
    setAvailable(ready)
    setVoiceError(issue)
    setLanguageTools(ready && tools === true)
    update(g => g.live === ready ? g : {...g, live:ready})
    return ready
  }, [offline])
  const retry = useCallback(() => probe(true),[probe])
  useEffect(() => {
    // Coalesce StrictMode's setup/teardown pair before starting a health request.
    const firstProbe = window.setTimeout(() => { if (!checking.current) void probe(false) }, 0)
    const reconnect = () => {
      if (!intentional.current && !document.hidden && !checking.current) void probe(false)
    }
    const resume = () => { if (!gameRef.current.live) reconnect() }
    const recover = window.setInterval(resume, 30_000)
    window.addEventListener('online', reconnect)
    window.addEventListener('pageshow', resume)
    document.addEventListener('visibilitychange', resume)
    return () => {
      clearTimeout(firstProbe)
      clearInterval(recover)
      checking.current?.abort()
      window.removeEventListener('online', reconnect)
      window.removeEventListener('pageshow', resume)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [probe])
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
      if (activity) return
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
  }, [talk, go, input, player, save, tool, activity])
  const world = {
    input,
    game,
    player,
    active,
    talking,
    cheer,
    sample,
    mode, ready, rendering,
    frozen: !!activity || !active && page !== 'Talk' && page !== 'Arriving',
    failed: fallback,
  }
  const panels = { game, go, update: change }
  const review = (mission:number, step:number) => {
    setRevision({mission,step})
    go('Practice')
  }
  const study = { game, update: change, track, review, onClose: () => go('Explore') }
  return (
    <VoiceStatus.Provider value={{ready:available,retry,offline,issue:voiceError,languageTools}}>
    <ActivityContext.Provider value={{open:openActivity,cinema:gameUnlocked(game,'cinema')}}>
    <OpenTool.Provider value={showTool}>
    <div className="k-game" data-course={game.course} data-screen={page}>
      <div
        key={game.course + visit}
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
        {page === 'Welcome' ? null : flat ? (
          <FlatCity {...world} />
        ) : (
          <SceneBoundary failed={world.failed}>
            <Suspense fallback={null}>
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
          walking={walking}
          walk={() => {
            if (input.walk) release(input)
            else if (unlocked(game, game.target))
              walkWithKili(input, player, game.target, !flat && !matchMedia('(prefers-reduced-motion: reduce)').matches)
            sample()
          }}
          startStory={() => {
            release(input)
            change(followCityStory)
          }}
          near={near}
          talk={talk}
          minutes={minutes}
          saved={saved}
        />
      )}
      {active && failed && (
        <button type="button" className="kd-retry" onClick={() => arrive(true)}>Retry 3D</button>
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
          mode={mode}
          saved={(course, quality, simplified) => {
            if (page === 'Welcome') return travel(course)
            saveGraphics(quality)
            setMode(quality)
            if (!simplified && !failed && (game.simplified || quality !== mode)) return arrive(true)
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
      {page === 'Arriving' && <Arrival game={game} returning={returning} stage={stage} fallback={fallback} />}
      <Suspense fallback={loader}>
        {page === 'Kili' && <Companion near={near} review={review} {...panels} />}
        {page === 'Inventory' && <Inventory {...panels} />}
        {(page === 'Missions' || page === 'Map') && (
          <Journal {...panels} player={player} track={track} map={page === 'Map'} />
        )}
        {(page === 'Learning Path' || page === 'Practice' || page === 'Progress' || page === 'Mini Games' || page === 'Story Mode') && (
          <div className={page === 'Learning Path' ? 'k-study k-journey-screen' : 'k-study'}>
            <aside>
              <Brand course={game.course} />
              <Rail page={page === 'Practice' ? 'Learning Path' : page} go={go} wide />
            </aside>
            {page === 'Mini Games' || page === 'Story Mode' ? (
              <Arcade game={game} go={go} story={page==='Story Mode'} start={(target,walk)=>{
                const story = followCityStory(game)
                if (!unlocked(story,target)) return
                change(g=>({...followCityStory(g),target}))
                go('Explore')
                if(walk && nearby(player)!==target)
                  walkWithKili(input,player,target,!flat && !matchMedia('(prefers-reduced-motion: reduce)').matches)
              }}/>
            ) : page === 'Progress' ? (
              <Progress
                {...study}
                onChangeLanguage={() => go('Destinations')}
                onEditProfile={() => go('Paused')}
              />
            ) : (
              <Learning
                {...study}
                initialUnit={unit}
                practice={page === 'Practice' ? revision?.mission ?? game.target : undefined}
                reviewStep={revision?.step}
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
      {activity && <Suspense fallback={loader}>
        <Play key={game.course + '/' + activity} id={activity} game={game} update={change} close={()=>setActivity(undefined)}
          fromCollection={page==='Mini Games'}/>
      </Suspense>}
      {tool && <Suspense fallback={loader}>
        <Tools game={game} update={change} request={tool} close={() => setTool(undefined)} />
      </Suspense>}
    </div>
    </OpenTool.Provider>
    </ActivityContext.Provider>
    </VoiceStatus.Provider>
  )
}
export default function App({ initial }: Opening) {
  useEffect(installAudio, [])
  return new URLSearchParams(location.search).has('classic') ? (
    <Suspense fallback={loader}>
      <Classic />
    </Suspense>
  ) : (
    <Journey initial={initial} />
  )
}
