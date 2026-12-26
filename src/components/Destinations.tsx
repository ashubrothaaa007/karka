import { useState, useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, Check, MapPin, Compass, ArrowRightLeft } from 'lucide-react'
import { courses, destinations, type Course } from '../data/destinations'
import { progressFor, type Game } from '../services/game'
import { Kili } from './Art'
import { cue } from '../audio/cues'
import { Postcard } from './Postcard'
import '../styles/destinations.css'

function courseSummary(game: Game, course: Course) {
  const { words, lessons, completed } = progressFor(game, course)
  const count = (value: number, label: string) => value + ' ' + label + (value === 1 ? '' : 's')
  return [
    count(Object.values(words).filter((word) => word.correct > 0).length, 'word'),
    count(lessons.length, 'unit'),
    count(completed.length, 'mission'),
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
          if (selected) choose(selected)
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
              <label className="kd-option" key={id}>
                <input
                  type="radio"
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
                      <MapPin size={16} /> {d.city}, {d.region}
                    </span>
                    {first ? <p>{d.description}</p> : <p>{courseSummary(game, id)}</p>}
                  </div>
                </div>
              </label>
            )
          })}
        </div>
        <footer>
          <button type="submit" className="kp-submit" disabled={!selected}>
            {first ? 'Continue' : selected === game.course ? 'Continue learning' : 'Switch destination'}{' '}
            <ArrowRight size={20} />
          </button>
        </footer>
      </form>
    </div>
  )
}

export function Arrival({ game }: { game: Game }) {
  const d = destinations[game.course]
  return (
    <div className="k-shade kp-shade">
      <div className="kd-arrival" role="status">
        <Postcard course={game.course} />
        <Kili size={106} mood="celebrating" scarf={game.scarf} flower={game.accessory === 'bloom'} />
        <h2>
          Welcome to {d.city}, {game.name}!
        </h2>
        <p>Your {d.name} adventure begins here.</p>
      </div>
    </div>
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
