import { ActivityLink } from './ActivityLink'
import { unitGames } from '../data/arcade'
import { ToolButton } from './ToolButton'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  Coins,
  Crown,
  Flame,
  Headphones,
  LockKeyhole,
  MapPin,
  MessagesSquare,
  Mic,
  Puzzle,
  RotateCcw,
  Star,
  Target,
  Trophy,
  X,
} from 'lucide-react'
import { destinations } from '../data/destinations'
import { cityRoute, inStory, routeMissions } from '../data/missions'
import { storyMission } from '../../supabase/functions/tea/story'
import { unitsFor } from '../data/vocabulary'
import { cityStoryFocus, followCityStory, level, streak, type Game } from '../services/game'
import {
  bestStreak,
  dailyGoals,
  dailyMission,
  dailyNode,
  dailyCoins,
  dailyXp,
  lessonCoins,
  lessonXp,
  pathNodes,
  recentDays,
  recommended,
  speakingReview,
  type JourneyProps,
  type PathNode,
} from '../services/study'
import { Avatar, Kili } from './Art'
import { symbols } from './Hud'
import { Landscape } from './Scenery'
import '../styles/journey.css'

function Chest() {
  return (
    <svg viewBox="0 0 96 90" className="kj-chest" aria-hidden>
      <path d="M10 40V25Q10 12 24 12H72Q86 12 86 25V40Z" fill="#ffbc3b" stroke="#713f1f" strokeWidth="4" />
      <path d="M16 30Q20 16 26 17H71Q80 17 81 30Z" fill="#ffec7a" />
      <path d="M14 40H82V66Q82 75 73 75H23Q14 75 14 66Z" fill="#df7035" stroke="#733825" strokeWidth="4" />
      <path d="M22 15H30V71H22ZM66 15H74V71H66Z" fill="#ffda58" />
      <rect x="9" y="34" width="78" height="10" rx="3" fill="#ffe064" stroke="#763f18" strokeWidth="3" />
      <rect x="37" y="30" width="22" height="24" rx="6" fill="#fff18d" stroke="#9c592c" strokeWidth="3" />
      <path d="M48 36a4 4 0 0 0-2 8l-2 5h8l-2-5a4 4 0 0 0-2-8" fill="#824126" />
    </svg>
  )
}

const nodeIcon = {
  words: BookOpen,
  listen: Headphones,
  build: Puzzle,
  speak: Mic,
  npc: MessagesSquare,
  challenge: Trophy,
  chest: Chest,
  review: RotateCcw,
}
const names = {
  current: 'Start',
  available: 'Available',
  progress: 'Continue',
  completed: 'Completed',
  mastered: 'Mastered',
  locked: 'Locked',
  review: 'Review',
}
const positions = [46, 66, 58, 34, 43, 64, 48, 32]
const goalsIcons = [BookOpen, Mic, MessagesSquare, Trophy]
function Daybook({
  game: g,
  daily,
  start,
  close,
}: {
  game: Game
  daily: () => void
  start: (n: PathNode) => void
  close: () => void
}) {
  const goals = dailyGoals(g),
    completed = goals.filter((goal) => goal.count >= goal.target).length
  const days = streak(g),
    suggestion = recommended(g),
    quiz = dailyNode(g)
  const stops = pathNodes(g)[suggestion.index].filter((n) => n.kind !== 'review')
  const cleared = stops.filter((n) => n.done).length
  const missions = routeMissions(g)
  const route = missions[dailyMission(g)]
  const destination = destinations[g.course]
  return (
    <div className="kj-book" aria-label="Daily activities">
      <div className="kj-smallhead">
        <h2>Today in {destination.city}</h2>
        <button onClick={close} aria-label="Close daily goals">
          <X />
        </button>
      </div>
      <section className="kj-daily">
        <div className="kj-label">
          <Trophy />
          Daily challenge
        </div>
        <h3>{route.title}</h3>
        <p>Choose what to say to {route.npc} in {destination.name}.</p>
        <div className="kj-between kj-prize">
          {goals[3].count ? (
            <span>
              <CircleCheck /> Bonus collected
            </span>
          ) : (
            <>
              <span>
                <Star /> +{dailyXp} XP
              </span>
              <span>
                <Coins /> +{dailyCoins} coins
              </span>
            </>
          )}
        </div>
        <button className="kj-go" onClick={daily}>
          {quiz.done ? 'Practise again' : quiz.step ? 'Continue challenge' : 'Take the challenge'}{' '}
          <ArrowRight />
        </button>
      </section>
      <section>
        <div className="kj-between">
          <h3>
            <Flame className="kj-fire" />
            {days} day streak
          </h3>
          <small>Best {bestStreak(g)}</small>
        </div>
        <div className="kj-week">
          {recentDays(g.activity).map(({ key, label, count }, i) => (
            <div
              key={key}
              className={(i === 6 ? 'today ' : '') + (count ? 'active' : '')}
              title={key + ' · ' + count + ' activities'}
            >
              <b>{count ? <Check /> : ''}</b>
              {label}
            </div>
          ))}
        </div>
      </section>
      <section>
        <div className="kj-between">
          <h3>Today’s goals</h3>
          <b>{completed} / 4</b>
        </div>
        <div className="kj-meter">
          <i style={{ width: completed * 25 + '%' }} />
        </div>
        {goals.map(({ count, label, id, target }, i) => {
          const Icon = goalsIcons[i]
          return (
            <div key={id} className={'kj-goal ' + (count >= target ? 'is-done' : '')}>
              {count >= target ? <CircleCheck /> : <Icon />}
              <span>{label}</span>
              <b>
                {count}/{target}
              </b>
            </div>
          )
        })}
      </section>
      <button className="kj-next" onClick={() => start(suggestion)}>
        <span>
          <small>Up next for you</small>
          <b>{suggestion.title}</b>
          <span>{missions[suggestion.index].place}</span>
          <span className="kj-reward-progress">
            <Chest />{' '}
            {cleared === 7 ? 'Unit reward collected' : cleared + ' / 7 stops · ' + lessonCoins + ' coins'}
          </span>
        </span>
        <ChevronRight />
      </button>
    </div>
  )
}

function Trail({
  nodes,
  game,
  start,
  next,
}: {
  next: PathNode
  nodes: PathNode[]
  game: Game
  start: JourneyProps['start']
}) {
  const index = nodes[0].index
  const units = unitsFor(game.course)
  const mission = routeMissions(game)[index],
    Icon = symbols[index]
  const [locked, setLocked] = useState<PathNode>()
  const count = nodes.filter((n) => n.done && n.kind !== 'review').length
  const points = positions
    .slice(0, nodes.length)
    .map((x, i) => ({ x: (index % 2 ? 100 - x : x) * 9, y: i * 146 + 105 }))
  const segments = points.slice(1).map((p, i) => {
    const a = points[i],
      y = (p.y + a.y) / 2
    return (
      'M' + a.x + ' ' + a.y + 'C' + a.x + ' ' + (y + 18) + ' ' + p.x + ' ' + (y - 18) + ' ' + p.x + ' ' + p.y
    )
  })
  const h = nodes.length * 146 + 58
  return (
    <section
      className="kj-unit"
      data-unit={index}
      aria-label={'Unit ' + (index + 1) + ' · ' + units[index].title}
    >
      <div className="kj-banner">
        <div className="kj-sign">
          <Icon />
        </div>
        <div>
          <div className="kj-label">
            Unit {index + 1} <i /> {mission.place}
          </div>
          <h2>{units[index].title}</h2>
          <p>{inStory(game,index) && <b>Level {cityRoute.indexOf(index)+1} · {mission.title} — </b>}{mission.objective}</p>
        </div>
        <div className="kj-unit-count" aria-label={count + ' of 7 stops complete'}>
          {count === 7 ? <Check /> : count + '/7'}
        </div>
      </div>
      <div className="ka-opportunities"><span>Optional</span>{unitGames[index].map(id=><ActivityLink key={id} id={id}/>)}</div>
      <div className="kj-trail" style={{ '--height': h } as CSSProperties}>
        <Landscape variant={index} course={game.course} />
        <span aria-hidden className="kj-leaf" />
        <span aria-hidden className="kj-leaf second" />
        <svg className="kj-road" aria-hidden preserveAspectRatio="none" viewBox={'0 0 900 ' + h}>
          {segments.map((d, i) => (
            <g key={i} strokeLinecap="round" fill="none">
              <path d={d} stroke="#0d3537" strokeWidth="29" />
              <path d={d} stroke={nodes[i].done ? '#4d985e' : '#3a655a'} strokeWidth="23" />
              <path
                d={d}
                stroke={nodes[i].done ? '#c6fb97' : '#a0bda0'}
                strokeWidth="5"
                strokeDasharray="3 17"
              />
            </g>
          ))}
        </svg>
        {nodes.map((n, i) => {
          const active = n.index === next.index && n.kind === next.kind
          const Icon = nodeIcon[n.kind]
          const label =
            n.state === 'progress' ? 'Continue' : n.done ? 'Replay' : n.kind === 'review' ? 'Review' : 'Start'
          const pt = points[i]
          const state = names[n.state]
          return (
            <div
              className={'kj-stop ' + (active ? 'focus-stop ' : '') + 'is-' + n.state}
              key={n.kind}
              data-node={n.kind}
              style={{ top: (pt.y * 100) / h + '%', left: pt.x / 9 + '%' }}
            >
              {active && (
                <>
                  <span className={'kj-guide ' + (pt.x > 465 ? 'left' : '')}>
                    <Kili
                      size={114}
                      mood={n.kind === 'chest' ? 'celebrating' : 'happy'}
                      scarf={game.scarf}
                      flower={game.accessory === 'bloom'}
                    />
                  </span>
                  <strong className="kj-start">{label}</strong>
                </>
              )}
              <button
                className="kj-node"
                aria-label={n.title + ' · ' + state}
                aria-current={active ? 'step' : undefined}
                onClick={() => (n.lock ? setLocked(n) : start(n))}
                title={n.lock || n.description}
              >
                <Icon />
                {n.state === 'locked' && (
                  <span>
                    <LockKeyhole />
                  </span>
                )}
                {n.done && <span>{n.state === 'mastered' ? <Crown /> : <Check />}</span>}
                <b>
                  {n.title}
                  {n.state === 'progress' && ' · ' + n.step + '/' + n.total}
                  {n.kind === 'chest' && !n.done && (
                    <small>
                      +{lessonXp} XP · {lessonCoins} coins
                    </small>
                  )}
                  {n.state === 'mastered' && <small>Mastered</small>}
                </b>
              </button>
            </div>
          )
        })}
      </div>
      {locked && (
        <div className="kj-popup" onClick={() => setLocked(undefined)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Unlock activity"
            onClick={(e) => e.stopPropagation()}
          >
            <Kili mood="thinking" size={90} scarf={game.scarf} flower={game.accessory === 'bloom'} />
            <h2>{locked.title}</h2>
            <p>{locked.lock}</p>
            <button autoFocus className="kj-go" onClick={() => setLocked(undefined)}>
              Got it
            </button>
          </section>
        </div>
      )}
    </section>
  )
}

export function Journey(props: JourneyProps) {
  const { game: g, initialUnit, onClose, start, review } = props
  const revisit = speakingReview(g)
  const units = unitsFor(g.course)
  const focus = cityStoryFocus(g)
  const chapter = storyMission(g.course, focus.index)
  const [book, setBook] = useState(false)
  const [unit, setUnit] = useState(initialUnit ?? (g.adventure?.active ? g.target : recommended(g).index))
  const scroll = useRef<HTMLDivElement>(null)
  const target = useRef(unit)
  const paths = pathNodes(g),
    next = recommended(g)
  useEffect(() => {
    const wide = matchMedia('(min-width:1181px) and (min-height:601px) and (pointer:fine)')
    const resize = () => {
      if (wide.matches) setBook(false)
    }
    wide.addEventListener('change', resize)
    return () => wide.removeEventListener('change', resize)
  }, [])
  useEffect(() => {
    const region = scroll.current!
    const section = region.children[target.current] as HTMLElement
    if (!section) return
    const node = section.querySelector<HTMLElement>('.focus-stop')
    region.scrollTop =
      section.offsetTop + (node ? Math.max(0, node.offsetTop - region.clientHeight * 0.39) : 0)
    region.focus({ preventScroll: true })
  }, [])
  useEffect(() => {
    if (book) document.querySelector<HTMLButtonElement>('.kj-smallhead button')?.focus()
  }, [book])
  useEffect(() => {
    function close(e: KeyboardEvent) {
      if (e.key !== 'Escape' || e.target instanceof HTMLSelectElement) return
      const dialog = scroll.current?.querySelector<HTMLButtonElement>('.kj-popup button')
      if (dialog || book) {
        e.preventDefault()
        e.stopPropagation()
        dialog?.click()
        setBook(false)
      }
    }
    window.addEventListener('keydown', close, true)
    return () => window.removeEventListener('keydown', close, true)
  }, [book])
  return (
    <main className={'kj-main' + (book ? ' show-book' : '')}>
      <div className="kj-center" inert={book}>
        <header className="kj-top">
          <div className="kj-heading">
            <div className="kj-label">
              <div className="kj-chooser">
                <MapPin />
                <span>{destinations[g.course].name} path · Unit {unit + 1}</span>
                <select
                  aria-label="Go to unit"
                  value={unit}
                  onChange={(e) => {
                    const next = Number(e.target.value)
                    const el = scroll.current!.children[next] as HTMLElement
                    scroll.current!.scrollTop = el.offsetTop
                    setUnit(next)
                  }}
                >
                  {units.map((u, i) => (
                    <option value={i} key={i}>
                      Unit {i + 1} · {u.title}
                    </option>
                  ))}
                </select>
                <ChevronDown />
              </div>
            </div>
            <h1 title={g.name + '’s journey'}>
              {g.name}
              <span>’s journey</span>
            </h1>
            {revisit && review && <button className="kj-revisit"
              onClick={()=>review(revisit.mission,revisit.step)}>Rehearse with {revisit.npc}</button>}
          </div>
          <div className="kj-level">
            <Avatar shirt={g.shirt} avatar={g.avatar} />
            <div>
              <b>Lv. {level(g)}</b> <small>{g.xp % 250} / 250 XP</small>
              <div className="kj-meter">
                <i style={{ width: (g.xp % 250) / 2.5 + '%' }} />
              </div>
            </div>
            <span>
              <Coins />
              {g.coins}
            </span>
          </div>
          <ToolButton className="kj-close kj-tools" />
          <button className="kj-today" aria-label="Daily goals" onClick={() => setBook(true)}>
            <Target />
            <span>Today</span>
          </button>
          <button className="kj-close" aria-label="Close learning path" onClick={onClose}>
            <X />
          </button>
        </header>
        <div className="kj-city">
          <div>
            <small>{focus.finished ? 'City Story complete' : 'City Story — Level ' + (cityRoute.indexOf(focus.index)+1) + ' of 6'}</small>
            <strong>{chapter.title} · {chapter.npc}</strong>
          </div>
          <button className="kj-go" onClick={() => {
            props.update(followCityStory)
            onClose()
          }}>{!g.adventure ? 'Start City Story' : focus.finished ? 'Revisit City Story' : 'Continue City Story'} <ArrowRight /></button>
        </div>
        <div
          className="kj-scroll"
          ref={scroll}
          tabIndex={-1}
          aria-label="Learning journey"
          onScroll={(e) => {
            const region = e.currentTarget
            const i = Math.max(
              0,
              Array.from(region.children).filter(
                (el) => (el as HTMLElement).offsetTop <= region.scrollTop + 100,
              ).length - 1,
            )
            if (i !== unit) setUnit(i)
          }}
        >
          {paths.map((nodes, i) => (
            <Trail next={next} key={i} nodes={nodes} game={g} start={start} />
          ))}
        </div>
      </div>
      {book && <button className="kj-backdrop" aria-label="Return to map" onClick={() => setBook(false)} />}
      <Daybook game={g} daily={props.daily} start={start} close={() => setBook(false)} />
    </main>
  )
}
