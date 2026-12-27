import { useContext } from 'react'
import { ActivityContext } from './ActivityLink'
import { ToolButton } from './ToolButton'
import { useRef, useState, useSyncExternalStore, type PointerEvent } from 'react'
import {
  ArrowBigUp,
  Backpack,
  BookOpen,
  ChartNoAxesColumn,
  ChevronLeft,
  ChevronRight,
  CirclePause,
  Coins,
  Compass,
  Footprints,
  Flame,
  Flag,
  Gamepad2,
  Map as MapIcon,
  MapPin,
  Menu,
  Mic,
  Moon,
  Navigation,
  Radio,
  Route,
  ScrollText,
  Settings2,
  Star,
  Sun,
  X,
  Coffee,
  CarTaxiFront,
  ShoppingBasket,
  BusFront,
  TrainFront,
  Utensils,
  Camera,
  MessagesSquare,
  LockKeyhole,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { getSound, setSound, subscribeSound } from '../audio/preferences'
import { locationLabel, type Course } from '../data/destinations'
import { storyPapers } from '../../supabase/functions/tea/story'
import { inStory, routeFor, routeMissions } from '../data/missions'
import { cityStoryFocus, level, rewarded, streak, unlocked, type Game } from '../services/game'
import type { Input } from '../world/motion'
import { Avatar, Kili } from './Art'

export type Page =
  | 'Explore'
  | 'Story Mode'
  | 'Learning Path'
  | 'Mini Games'
  | 'Missions'
  | 'Progress'
  | 'Inventory'
  | 'Map'
  | 'Kili'
  | 'Paused'
  | 'Welcome'
  | 'Destinations'
  | 'Arriving'
  | 'Talk'
  | 'Practice'
export type Navigate = (page: Page) => void
export const symbols = [
  Coffee,
  CarTaxiFront,
  ShoppingBasket,
  BusFront,
  TrainFront,
  Utensils,
  Camera,
  MessagesSquare,
]
const tabs = [
  ['Explore', Compass, ''],
  ['Story Mode', BookOpen, ''],
  ['Learning Path', Route, ''],
  ['Mini Games', Gamepad2, ''],
  ['Missions', Flag, 'J'],
  ['Progress', ChartNoAxesColumn, ''],
  ['Inventory', Backpack, 'I'],
] as const

export function Brand({ location, course = 'ml' }: { location?: string; course?: Course }) {
  return (
    <div className="k-brand">
      <div className="k-mark">
        <img src="/karka.svg" alt="" />
      </div>
      <div>
        <b>
          KARKA <span lang={course}>{course === 'ta' ? 'கற்க' : course === 'ml' ? 'കർക്ക' : ''}</span>
        </b>
        <small>{location ?? locationLabel(course)}</small>
      </div>
    </div>
  )
}
export function Rail({ page, go, wide = false }: { page: Page; go: Navigate; wide?: boolean }) {
  const [narrow, setNarrow] = useState(false)
  const [mobile, setMobile] = useState(false)
  return (
    <>
      <button
        className="k-hamburger k-glass"
        aria-label={mobile ? 'Hide menu' : 'Open menu'}
        aria-expanded={mobile}
        onClick={() => setMobile(!mobile)}
      >
        {mobile ? <X /> : <Menu />}
      </button>
      <nav className={'k-rail k-glass' + (narrow && !wide ? ' compact' : '') + (mobile ? ' expanded' : '')}>
        {tabs.map(([label, Icon, key]) => (
          <button
            key={label}
            title={label}
            aria-label={label}
            aria-current={page === label ? 'page' : undefined}
            onClick={() => {
              setMobile(false)
              go(label)
            }}
          >
            <Icon />
            <span>{label}</span>
            {key && <kbd>{key}</kbd>}
          </button>
        ))}
        <button className="k-mobile-item" onClick={() => go('Map')}>
          <MapIcon />
          Map
        </button>
        <button className={wide ? 'k-settings-link' : 'k-mobile-item'} onClick={() => go('Paused')}>
          <Settings2 />
          Settings
        </button>
        {!wide && (
          <button
            className="k-collapse"
            aria-label={narrow ? 'Expand navigation' : 'Collapse navigation'}
            onClick={() => setNarrow(!narrow)}
          >
            {narrow ? <ChevronRight /> : <ChevronLeft />}
          </button>
        )}
      </nav>
    </>
  )
}
function Joystick({ input }: { input: Input }) {
  const nub = useRef<HTMLSpanElement>(null)
  function move(e: PointerEvent<HTMLDivElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const b = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2
    const r = Math.max(Math.hypot(x, y), b.width * 0.33)
    input.side = x / r
    input.forward = -y / r
    nub.current!.style.transform = 'translate(' + (x / r) * 31 + 'px,' + (y / r) * 31 + 'px)'
  }
  return (
    <div className="k-touch">
      <div
        className="k-stick"
        role="group"
        aria-label="Movement joystick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          move(e)
        }}
        onPointerMove={move}
        onLostPointerCapture={() => {
          input.side = input.forward = 0
          nub.current!.style.transform = 'none'
        }}
      >
        <span ref={nub} />
      </div>
      <button
        aria-label="Sprint"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          input.sprint = true
        }}
        onLostPointerCapture={() => {
          input.sprint = false
        }}
      >
        <Footprints />
      </button>
      <button
        aria-label="Jump"
        onPointerDown={() => {
          input.jump = true
        }}
      >
        <ArrowBigUp />
      </button>
    </div>
  )
}

type Props = {
  available: boolean | null
  game: Game
  go: Navigate
  input: Input
  walking: boolean
  walk: () => void
  startStory: () => void
  near: number
  talk: () => void
  minutes: number
  saved: boolean
}
function SoundToggle() {
  const { muted, master } = useSyncExternalStore(subscribeSound, getSound)
  return (
    <button
      type="button"
      className="k-glass k-mute"
      data-sound-toggle
      aria-label="Mute all sounds"
      aria-pressed={muted}
      title={muted ? 'Unmute' : 'Mute all sounds'}
      onClick={() => setSound({ muted: !muted })}
    >
      {muted || !master ? <VolumeX /> : <Volume2 className="live" />}
    </button>
  )
}

export function Hud({ game: g, go, input, near, talk, minutes, saved, available, walking, walk, startStory }: Props) {
  const activities = useContext(ActivityContext)
  const missions = routeMissions(g)
  const route = routeFor(g)
  const m = missions[g.target],
    done = g.completed.includes(g.target),
    local = missions[near]
  const Symbol = symbols[g.target]
  const connected = inStory(g, g.target)
  const paper = local && inStory(g, near) && unlocked(g, near)
    ? storyPapers(g.course)[near === 0 ? 4 : near] : undefined
  const hour = Math.floor(minutes / 60) % 24
  const Day = hour >= 6 && hour < 19 ? Sun : Moon
  const [fold, setFold] = useState(false)
  return (
    <div className="k-hud">
      <div className="k-northwest">
        <div className="k-glass">
          <Brand course={g.course} location={local?.place} />
        </div>
        <div className="k-signals">
          <div className="k-clock">
            <button className="k-glass" onClick={() => go('Paused')} aria-label="Time and settings">
              <Day />
              {hour % 12 || 12}:{String(minutes % 60).padStart(2, '0')} {hour < 12 ? 'AM' : 'PM'}
            </button>
            <SoundToggle />
            <ToolButton className="k-glass k-tools" />
          </div>
          <button className="k-glass" onClick={() => go('Paused')}>
            <Radio className={g.live ? 'live' : ''} />
            {available === null ? 'Checking voice…' : g.live ? 'Voice ready' : 'Offline practice'}
          </button>
        </div>
      </div>
      <Rail page="Explore" go={go} />
      <div className="k-northeast">
        <div className="k-top">
          <button className="k-stats k-glass" onClick={() => go('Progress')} aria-label="Player progress">
            <span className="k-avatar">
              <Avatar shirt={g.shirt} avatar={g.avatar} />
            </span>
            <div className="k-level">
              <strong>Player Lv. {level(g)}</strong>
              <small>{g.xp % 250} / 250 XP</small>
              <span>
                <i style={{ width: (g.xp % 250) / 2.5 + '%' }} />
              </span>
            </div>
            <span className="k-counter">
              <Coins />
              {g.coins}
            </span>
            <span className="k-counter">
              <Flame />
              {streak(g)}
            </span>
          </button>
          <button className="k-pause k-glass" aria-label="Pause and settings" onClick={() => go('Paused')}>
            <CirclePause />
          </button>
        </div>
        <div className={'k-objective k-glass' + (fold ? ' folded' : '') + (connected ? ' k-city-goal' : '')}>
          <button onClick={() => setFold(!fold)} className="k-banner" aria-expanded={!fold}>
            <ScrollText />
            {connected ? 'City Story — Level ' + (route.indexOf(g.target) + 1) + ' of 6' : done ? 'Mission replay' : 'Current mission'}
            <ChevronRight />
          </button>
          <button onClick={() => go('Missions')} className="k-objective-body">
            <strong>{m.title}</strong>
            <span>
              <MapPin />
              {m.npc} · {m.place}
            </span>
            <p>{connected ? m.turns[g.steps[g.target]].goal : m.objective}</p>
          </button>
          <button onClick={() => go('Map')} className="k-amounts">
            <span>
              <Navigation />
              <b data-range /> m
            </span>
            {rewarded(g, g.target) ? (
              <span>{done ? 'Completed' : 'Reward claimed'}</span>
            ) : (
              <>
                <span>
                  <Star />
                  {m.xp} XP
                </span>
                <span>
                  <Coins />
                  {m.coins}
                </span>
              </>
            )}
          </button>
          {!fold && !connected && (
            <button className="k-story-link" onClick={startStory}>
              <Route size={16} /> {cityStoryFocus(g).finished ? 'Replay City Story' : g.adventure ? 'Continue City Story' : 'Start City Story'} <ChevronRight size={16} />
            </button>
          )}
          {!fold && connected && (
            <button className="k-story-link" onClick={near === g.target ? talk : walk}>
              {near === g.target ? <Mic size={16}/> : <Footprints size={16}/>}
              {near === g.target ? 'Speak with ' + m.npc : walking ? 'Stop walking' : 'Walk with Kili'}
              <ChevronRight size={16} />
            </button>
          )}
        </div>
      </div>
      {!g.simplified && (
        <>
          <div id="k-destination" hidden>
            <Symbol /> {m.place}{' '}
            <span>
              <b data-range /> m
            </span>
          </div>
          <button id="k-friend" hidden aria-label="Talk to Kili" onClick={() => activities?.open('talk')} />
        </>
      )}
      <div className="k-southeast">
        <button className="k-kili k-glass" aria-label="Kili’s hints" onClick={() => go('Kili')}>
          <Kili scarf={g.scarf} flower={g.accessory === 'bloom'} />
          <span>?</span>
        </button>
        <button className="k-mini k-glass" aria-label="Open city map" onClick={() => go('Map')}>
          <canvas id="k-map" width={400} height={400} />
          <b>N</b>
          <span>
            <MapIcon /> M
          </span>
        </button>
      </div>
      <div className="k-keys k-glass">
        {[
          'WASD Move',
          'Shift Sprint',
          'Space Jump',
          'E Talk',
          'M Map',
          'J Missions',
          'I Bag',
          'Esc Pause',
        ].map((pair) => {
          const [key, label] = pair.split(' ')
          return (
            <span key={key}>
              <kbd>{key}</kbd>
              {label}
            </span>
          )
        })}
        <span>Drag to look</span>
      </div>
      <Joystick input={input} />
      {!saved && (
        <span role="alert" className="k-toast">
          Can’t save in this browser
        </span>
      )}
      {local && (
        <div className="k-proximity k-glass">
          <small>
            {local.place} · {paper ? paper.title : local.role}
          </small>
          <strong>
            {local.npc} <i>·</i> {local.title}
          </strong>
          {unlocked(g, near) ? (
            <button
              className="k-cta"
              onClick={talk}
              onPointerUp={(e) => {
                // Chrome may suppress the compatibility click after a touch camera drag.
                // Only activate on release inside this control, never on a cancelled swipe.
                if (
                  e.pointerType === 'touch' &&
                  e.currentTarget.contains(document.elementFromPoint(e.clientX, e.clientY))
                )
                  talk()
              }}
            >
              <Mic />
              <span>
                Press <kbd>E</kbd> to Talk
              </span>
              <b>Talk to {local.npc}</b>
            </button>
          ) : (
            <button onClick={() => go('Missions')}>
              <LockKeyhole size={16} /> Finish {missions[route[route.indexOf(near) - 1]].title} first
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function Note({ children }: { children: string }) {
  return (
    <div className="k-toast k-glass" role="status">
      <BookOpen size={18} />
      {children}
    </div>
  )
}
