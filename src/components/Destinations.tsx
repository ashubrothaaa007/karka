import { prepareCity } from '../world/start'
import { loadCourse } from '../data/loadCourse'
import { useState, useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, Check, MapPin, Compass, ArrowRightLeft } from 'lucide-react'
import { courses, destinations, type Course } from '../data/destinations'
import { completedStops, progressFor, type Game } from '../services/game'
import { inStory, routeMissions } from '../data/missions'
import { Kili } from './Art'
import { cue } from '../audio/cues'
import { Postcard } from './Postcard'
import '../styles/destinations.css'

function courseSummary(game: Game, course: Course) {
  const progress = progressFor(game, course)
  const { words, lessons, phrases } = progress
  const count = (value: number, label: string) => value + ' ' + label + (value === 1 ? '' : 's')
  return [
    count(Object.values(words).filter((word) => word.correct > 0).length, 'word'),
    count(lessons.length, 'unit'),
    count(completedStops(progress), 'mission'),
    ...(phrases?.length ? [count(phrases.length, 'phrase')] : []),
  ].join(' · ')
}

type Choice = {
  game: Game
  first?: boolean
  initial?: Course
  choose: (course: Course) => void
  back: () => void
}

export function DestinationPicker({ game, first = false, initial, choose, back }: Choice) {
  const [selected, select] = useState<Course | undefined>(initial)
  const title = useRef<HTMLHeadingElement>(null)
  const [loading, setLoading] = useState<Course>()
  const [failed, setFailed] = useState(false)
  const start = async (id: Course) => {
    if (loading) return
    select(id)
    setLoading(id)
    setFailed(false)
    try {
      if (!game.simplified) prepareCity(id)
      await loadCourse(id)
      if (title.current) choose(id)
    } catch {
      setLoading(undefined)
      setFailed(true)
    }
  }
  const current = destinations[game.course]
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
  }, [])
  return (
    <div className="k-shade kp-shade">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="kd-title"
        className="kd-sheet"
        onSubmit={(e) => {
          e.preventDefault()
          if (selected) void start(selected)
        }}
      >
        <header className="kd-head">
          <button type="button" className="kd-back" onClick={back} aria-label="Back">
            <ArrowLeft size={22} />
          </button>
          <div>
            <small>
              <Compass size={16} /> {first ? 'YOUR JOURNEY · 2 OF 3' : 'YOUR DESTINATIONS'}
            </small>
            <h1 id="kd-title" ref={title} tabIndex={-1}>
              {first ? 'Where will your language journey begin?' : 'Change Language'}
            </h1>
            <p id="kd-question">
              {first
                ? 'Which language would you like to learn?'
                : 'Currently learning ' +
                  current.name +
                  ' in ' +
                  current.city +
                  '. Your progress in each city is saved.'}
            </p>
          </div>
          <Kili
            key={selected}
            size={88}
            mood={selected ? 'celebrating' : 'curious'}
            scarf={game.scarf}
            flower={game.accessory === 'bloom'}
          />
        </header>
        <div className="kd-options" role="radiogroup" aria-labelledby="kd-question">
          {courses.map((id) => {
            const d = destinations[id]
            return (
              <div className="kd-option" key={id}>
                <input
                  type="radio" disabled={!!loading}
                  name="course"
                  value={id}
                  checked={id === selected}
                  aria-label={d.name}
                  aria-describedby={'kd-' + id}
                  onChange={() => {
                    select(id)
                    cue('select')
                  }}
                />
                <div className="kd-choice">
                  <Postcard course={id} />
                  <span className="kd-tick" aria-hidden="true">
                    {selected === id && <Check size={20} strokeWidth={3.5} />}
                  </span>
                  {!first && game.course === id && <small className="kd-current">Current</small>}
                  <div className="kd-copy" id={'kd-' + id}>
                    <div>
                      <strong lang={id}>{d.native}</strong> <b>{d.name}</b>
                    </div>
                    <span>
                      <MapPin size={15} /> {d.city} · {d.landmark}
                    </span>
                    <p>{d.description}</p>
                    <small>{courseSummary(game, id)}</small>
                  </div>
                </div>
              <button type="button" className="kd-start" disabled={!!loading}
                  aria-label={'Travel to ' + d.city} onClick={() => void start(id)}>
                  {loading === id ? 'Loading…' : !first && (game.course === id || game.parked[id]) ? 'Continue' : 'Start'} <ArrowRight size={15}/>
                </button>
              </div>
            )
          })}
        </div>
        <footer>
          {failed && <p role="alert">Couldn’t load this city. Check your connection and try again.</p>}
          <button type="submit" className="kp-submit" disabled={!selected || !!loading}>
            {first ? 'Continue' : selected === game.course ? 'Continue learning' : 'Switch destination'}{' '}
            <ArrowRight size={20} />
          </button>
        </footer>
      </form>
    </div>
  )
}

export function Arrival({ game, stage, returning, fallback }: {
  game: Game; stage: string; returning: boolean; fallback?: () => void
}) {
  const d = destinations[game.course]
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 5500)
    return () => clearTimeout(timer)
  }, [])
  return (
    <main className="kd-landing">
      <svg className="kd-hills" viewBox="0 0 1440 840" preserveAspectRatio="none" aria-hidden="true">
        <path fill="#e3edcd" d="M0 288Q150 190 310 327T610 379L970 450Q1220 310 1440 260V840H0Z"/>
        <path fill="#c6e4be" d="M0 375Q258 262 508 498T981 490Q1270 521 1440 359V840H0Z"/>
        <path fill="#9dd4ab" d="M0 600Q270 428 579 631T1132 620Q1308 531 1440 548V840H0Z"/>
        <path fill="#79bc99" d="M0 735Q127 586 424 741T989 761Q1200 766 1440 645V840H0Z"/>
        <path fill="none" stroke="#fffcec" strokeWidth="4" strokeLinecap="round" strokeDasharray="3 12"
          d="M-12 750Q105 732 162 553C194 451 323 452 296 533S167 518 234 452Q329 380 423 424L1010 470C1210 585 1334 434 1253 399S1135 520 1274 589Q1385 645 1460 570"/>
        <path fill="none" stroke="#518c73" strokeWidth="4" strokeLinecap="round"
          d="M214 162q12-14 24 0q10-14 23-6M268 204q9-10 17 0q8-10 15-4M1168 226q11-14 21 0q12-15 21-6"/>
      </svg>
      <div className="kd-arrival">
        <Postcard course={game.course} />
        <Kili size={122} mood="celebrating" scarf={game.scarf} flower={game.accessory === 'bloom'} />
        <div className="kd-welcome">
          <h2>{returning ? <>Welcome back, {game.name}!</> : <>Welcome to {d.city}!</>}</h2>
          <p>{returning ? <>Continue your {d.name} adventure in {d.city}.</> :
            <>{game.name}, your {d.name} adventure begins here.</>}</p>
          {fallback && inStory(game, game.target) && <small>
            Meet {routeMissions(game)[game.target].npc} at {routeMissions(game)[game.target].place}
          </small>}
        </div>
        <div className="kd-stage" role="status"><i aria-hidden="true" />{stage}</div>
        {slow && <button className="kd-skip" onClick={fallback ?? (() => location.reload())}>
          {fallback ? 'Use the overhead map' : 'Retry loading lessons'}
        </button>}
      </div>
    </main>
  )
}

export function ChangeLanguage({ open }: { open: () => void }) {
  return (
    <button type="button" className="kd-change" onClick={open}>
      <ArrowRightLeft size={17} />
      Change Language
    </button>
  )
}

export function CourseOverview({ game, open }: { game: Game; open: () => void }) {
  return (
    <section className="kd-overview">
      <header className="ks-between">
        <h3>My destinations</h3>
        <ChangeLanguage open={open} />
      </header>
      <div>
        {courses.map((id) => {
          const d = destinations[id]
          return (
            <article key={id} className={id === game.course ? 'kd-active' : ''}>
              <Postcard course={id} />
              <div>
                <b>
                  {d.name} · {d.city}
                </b>
                {id === game.course && <small>Current</small>}
                <p>{courseSummary(game, id)}</p>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
