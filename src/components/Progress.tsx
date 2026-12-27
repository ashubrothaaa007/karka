import { completedStops } from '../services/game'
import { cloudTarget as cloud } from '../services/cloudTarget'
import { Stickers } from './Stickers'
import { lazy, Suspense, useState } from 'react'
import {
  Award,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Coins,
  Flame,
  Gift,
  Keyboard,
  Footprints,
  LockKeyhole,
  MapPin,
  Medal,
  MessageCircle,
  Mic,
  Pencil,
  Route,
  ScrollText,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  Volume2,
  X,
} from 'lucide-react'
import { destinations } from '../data/destinations'
import { CourseOverview } from './Destinations'
import { missionsFor, routeFor, routeMissions } from '../data/missions'
import { storyMission } from '../../supabase/functions/tea/story'
import { hasUtterance } from '../../supabase/functions/tea/contract'
import { vocabularyFor, unitsFor, type Vocab } from '../data/vocabulary'
import { level, streak, type Game } from '../services/game'
import {
  achievements,
  bestStreak,
  dailyGoals,
  dueWords,
  nextReview,
  recentDays,
  skills,
  speakingReview,
  status,
  type StudyProps,
} from '../services/study'
import { Kili } from './Art'
import { Listen, useStudyAudio } from './StudyAudio'
import '../styles/study.css'

const CloudSave = lazy(() => import('./CloudSave'))

function Vocabulary({ game, saved }: { game: Game; saved: Vocab[] }) {
  const missions = missionsFor(game.course)
  const [filter, setFilter] = useState('All')
  const [selected, setSelected] = useState<Vocab | null>(null)
  const audio = useStudyAudio(game.live, undefined, game.course)
  const show = (value: string) => saved.filter((w) => value === 'All' || status(game.words[w.id]) === value)
  const list = show(filter)
  return (
    <section className="ks-panel">
      <div className="ks-between">
        <h3>My vocabulary</h3>
        <div className="ks-filters">
          {['All', 'New', 'Learning', 'Review', 'Mastered'].map((value) => (
            <button
              key={value}
              aria-pressed={filter === value}
              onClick={() => {
                audio.stop()
                setFilter(value)
                setSelected(null)
              }}
            >
              {value} {show(value).length}
            </button>
          ))}
        </div>
      </div>
      {selected && (
        <div className="ks-entry">
          <div className="ks-between">
            <strong>
              {missions[selected.mission].place} · <span lang={game.course}>{selected.ml}</span> ·{' '}
              {selected[game.language]}
            </strong>
            <button
              className="ks-btn"
              aria-label="Close word"
              onClick={() => {
                audio.stop()
                setSelected(null)
              }}
            >
              <X />
            </button>
          </div>
          <p className="ks-row">
            <b lang={game.course}>{selected.example.ml}</b>
            <button
              aria-label="Hear example"
              className="ks-btn"
              onClick={() => void audio.speak(selected.example.ml)}
            >
              <Volume2 />
            </button>
          </p>
          <p>
            <i>{selected.example.roman}</i> ·{' '}
            <span lang={game.language}>{selected.example[game.language]}</span>
          </p>
          <p className="ks-note">
            Last studied {new Date(game.words[selected.id].last).toLocaleDateString()} · Next review{' '}
            {new Date(nextReview(game.words[selected.id])).toLocaleDateString()}
          </p>
          <Listen audio={audio} text={selected.ml} />
          <p role="status">{audio.message}</p>
        </div>
      )}
      {list.length ? (
        <div className="ks-vocab">
          {list.map((w) => (
            <button
              key={w.id}
              onClick={() => {
                audio.stop()
                setSelected(selected === w ? null : w)
              }}
              aria-pressed={selected === w}
            >
              <span className="ks-fill">
                <b lang={game.course}>{w.ml}</b>
                <span>
                  {w.roman} · <span lang={game.language}>{w[game.language]}</span>
                </span>
              </span>
              <span className="ks-note">
                {status(game.words[w.id])}
                <br />
                {game.words[w.id].correct}/{game.words[w.id].attempts} correct
              </span>
            </button>
          ))}
        </div>
      ) : (
        <p className="ks-note">
          {saved.length ? 'No words in this group yet.' : 'Open a word in the Learning Path to add it here.'}
        </p>
      )}
    </section>
  )
}

function Performance({ game }: { game: Game }) {
  const missions = routeMissions(game)
  const [spoken, setSpoken] = useState(true)
  const history = game.history.filter((h) => h.spoken === spoken && h.live)
  const scores = history.flatMap((h) => (h.score !== undefined ? [h.score] : [])).slice(-12)
  const week = recentDays(game.activity)
  const maximum = Math.max(1, ...week.map((d) => d.count))
  const points = scores.map((n, i) => ({
    x: scores.length === 1 ? 165 : (i * 280) / (scores.length - 1) + 25,
    y: 111 - n,
    n,
  }))
  const ratings = skills(history)
  const tips: Record<string, string> = {
    grammar: 'Compare word endings with the suggested phrase.',
    intent: 'Name the item or destination you need.',
    vocabulary: 'Revisit words marked for review.',
    context: 'Listen for the question before replying.',
    politeness: game.course === 'ml' ? 'Try “tharaamo?” to soften a request.' : 'Listen for polite endings in the suggested phrase.',
  }
  return (
    <div className="ks-duo">
      <section className="ks-panel">
        <div className="ks-between">
          <h3>{spoken ? 'Speaking progress' : 'Text practice'}</h3>
          {!!scores.length && (
            <strong className="ks-accent">
              {Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}/100 avg
            </strong>
          )}
        </div>
        <div className="ks-filters">
          <button aria-pressed={spoken} onClick={() => setSpoken(true)}>
            Voice
          </button>
          <button aria-pressed={!spoken} onClick={() => setSpoken(false)}>
            Text &amp; edits
          </button>
        </div>
        <p className="ks-note">
          {spoken
            ? 'Scores reflect transcript meaning. Pronunciation isn’t scored.'
            : 'Typed replies and edited transcripts only.'}
        </p>
        {scores.length ? (
          <svg
            className="ks-chart"
            role="img"
            aria-label={'Recent scores ' + scores.join(', ')}
            viewBox="0 0 315 127"
          >
            {[100, 50, 0].map((n) => (
              <g key={n}>
                <line x1="25" x2="305" y1={111 - n} y2={111 - n} stroke="#ffffff24" />
                <text x="0" y={115 - n} fontSize="10" fill="currentColor">
                  {n}
                </text>
              </g>
            ))}
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              points={points.map((p) => p.x + ',' + p.y).join(' ')}
            />
            {points.map((p, i) => (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r="3.4"
                fill="#102c32"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <title>{p.n}/100</title>
              </circle>
            ))}
          </svg>
        ) : (
          <div className="ks-blank">
            <Kili size={84} mood="listening" scarf={game.scarf} flower={game.accessory === 'bloom'} />
            {spoken
              ? 'Record and submit a reply to see your first speaking score.'
              : 'Submit a written reply for coaching to see your first text score.'}
          </div>
        )}
      </section>
      <section className="ks-panel">
        <div className="ks-between">
          <h3>Last 7 days</h3>
          <strong className="ks-accent">{week[6].count} today</strong>
        </div>
        <p className="ks-note">Word checks, sentence practice, challenges and conversations</p>
        <div className="ks-bars">
          {week.map((day) => (
            <div key={day.key}>
              <b>{day.count}</b>
              <i style={{ height: (day.count * 70) / maximum + '%' }} />
              <span>{day.label}</span>
              <small>{Number(day.key.slice(-2))}</small>
            </div>
          ))}
        </div>
      </section>
      <section className="ks-panel">
        <h3>{spoken ? 'Speaking' : 'Writing'} skills</h3>
        {!ratings.length ? (
          <p className="ks-note">Coaching shows your strengths and where to focus next.</p>
        ) : (
          <>
            {ratings.map(({ skill, score }) => (
              <div key={skill} className="ks-skill">
                <span>{skill}</span>
                <progress max={100} value={score} aria-label={skill} />
                <b>{score}%</b>
              </div>
            ))}
            <p className="ks-note">
              {ratings[0].score === 100
                ? 'Try the same conversation with fewer hints.'
                : tips[ratings[0].skill]}
            </p>
          </>
        )}
      </section>
      <section className="ks-panel">
        <div className="ks-between">
          <h3>Completed missions · {game.adventure?.active?'City Story':'Original route'}</h3>
          <ScrollText size={20} />
        </div>
        {!game.completed.length && <p className="ks-note">Your first stop is {missions[routeFor(game)[0]].place}.</p>}
        {game.completed.map((index) => (
          <p key={index} className="ks-row ks-finished">
            <Trophy size={17} />
            {missions[index].title}
          </p>
        ))}
      </section>
    </div>
  )
}

function History({ game, update }: Pick<StudyProps, 'game' | 'update'>) {
  const missions = missionsFor(game.course)
  const [clear, setClear] = useState(false)
  const [count, setCount] = useState(8)
  return (
    <section className="ks-panel">
      <div className="ks-between">
        <h3>Conversation history</h3>
        {!!game.history.length && !clear && (
          <button className="ks-link" onClick={() => setClear(true)}>
            <Trash2 size={15} /> Clear history
          </button>
        )}
      </div>
      {clear && (
        <div className="ks-entry">
          <p>
            Remove {destinations[game.course].name} replies, scores and feedback from this device? Your XP and
            rewards stay. {cloud && 'Save to cloud again to replace an older cloud copy.'}
          </p>
          <div className="ks-actions">
            <button className="ks-btn" onClick={() => setClear(false)}>
              Cancel
            </button>
            <button
              className="ks-btn ks-wrong"
              onClick={() => {
                update((g) => ({ ...g, history: [] }))
                setClear(false)
              }}
            >
              Delete history
            </button>
          </div>
        </div>
      )}
      {!game.history.length && (
        <p className="ks-note">Replies and coaching will appear here. Recordings are never saved.</p>
      )}
      {game.history
        .slice(-count)
        .reverse()
        .map((entry, i) => {
          const assessment = entry.assessment ?? entry.archivedAssessment
          return (
            <details className="ks-history" key={entry.time + '-' + i}>
              <summary>
                <span>
                  {entry.story ? storyMission(game.course,entry.mission).title : missions[entry.mission]?.title ?? 'Practice'}
                  <small>{new Date(entry.time).toLocaleString()}</small>
                </span>
                <span>
                  {entry.reply}
                  <small>
                    {entry.source === 'practice' ? 'Practice' : 'Conversation'} ·{' '}
                    {entry.live
                      ? entry.spoken
                        ? 'Voice'
                        : entry.transcript
                          ? 'Edited transcript'
                          : 'Typed'
                      : 'Offline practice'}
                  </small>
                </span>
                <b>{entry.score !== undefined ? entry.score + '/100' : entry.passed ? 'Met' : 'Retry'}</b>
                <ChevronDown size={16} />
              </summary>
              <p lang={game.course}>{entry.prompt}</p>
              <p className="ks-note">{entry.feedback}</p>
              {assessment && (
                <>
                  <p lang={game.course}>{assessment.suggestion}</p>
                  <i>{assessment.suggestionRoman}</i>
                  <p className="ks-note" lang={game.language}>
                    {game.language === 'ta' ? assessment.suggestionTa : assessment.suggestionEn}
                  </p>
                </>
              )}
            </details>
          )
        })}
      {count < game.history.length && (
        <button className="ks-link" onClick={() => setCount((n) => n + 10)}>
          Show older replies <ChevronRight size={14} />
        </button>
      )}
    </section>
  )
}

const badgeIcons = [MessageCircle, Trophy, Flame, Mic, Footprints, Route, Gift, BookOpen]

export function Progress({
  game,
  update,
  review,
  onClose,
  onEditProfile,
  onChangeLanguage,
}: StudyProps & { onEditProfile?: () => void; onChangeLanguage: () => void }) {
  const missions = missionsFor(game.course)
  const vocabulary = vocabularyFor(game.course)
  const units = unitsFor(game.course)
  const destination = destinations[game.course]
  // An older save may contain a recognizer's silence marker. Keep it out of
  // both the score charts and the recent-attempt denominator.
  game = { ...game, history: game.history.filter((h) => hasUtterance(h.reply)) }
  const saved = vocabulary
    .filter((w) => game.words[w.id])
    .sort((a, b) => game.words[b.id].last - game.words[a.id].last)
  const learned = saved.filter((w) => game.words[w.id].correct > 0).length
  const mastered = saved.filter((w) => game.words[w.id].mastered).length
  const due = dueWords(game)
  const revisit = speakingReview(game)
  const goals = dailyGoals(game)
  const spoken = game.history.filter((h) => h.spoken).length
  const sentences = game.sentences
  const days = streak(game)
  const badges = achievements(game).map((b, i) => ({ ...b, Icon: badgeIcons[i] }))
  return (
    <div className="ks-page">
      <div className="ks-inner">
        <div className="ks-between">
          <div>
            <p className="ks-label">
              {destination.city} · {destination.name}
            </p>
            <h2>Progress</h2>
          </div>
          <button aria-label="Close progress" className="ks-btn" onClick={onClose}>
            <X />
          </button>
        </div>
        <div className="ks-banner">
          <Kili
            size={112}
            mood={game.xp > 0 ? 'happy' : 'curious'}
            scarf={game.scarf}
            flower={game.accessory === 'bloom'}
          />
          <div className="ks-fill">
            <div className="ks-row">
              <h3>{game.name}</h3>
              {onEditProfile && (
                <button className="ks-link" aria-label="Edit profile" onClick={onEditProfile}>
                  <Pencil size={16} />
                </button>
              )}
            </div>
            <div className="ks-between">
              <strong>Level {level(game)}</strong>
              <span>{game.xp % 250} / 250 XP</span>
            </div>
            <progress aria-label="Level progress" max={250} value={game.xp % 250} />
          </div>
          <div className="ks-wallet">
            <div>
              <Coins />
              {game.coinsEarned}
              <small>Coins earned</small>
              <small>{game.coins} left</small>
            </div>
            <div>
              <Flame />
              {days}
              <small>Day streak</small>
              <small>Best · {bestStreak(game)}</small>
            </div>
            <div>
              <Award />
              {game.xp}
              <small>Total XP</small>
            </div>
          </div>
        </div>
        <CourseOverview game={game} open={onChangeLanguage} />
        {revisit && review && <section className="ks-panel ks-between">
          <div><small>One more try with {revisit.npc}</small><h3>{revisit.goal}</h3></div>
          <button className="ks-btn ks-bright" onClick={()=>review(revisit.mission,revisit.step)}>
            <Mic/> Rehearse reply
          </button>
        </section>}
        <p className="ks-label">{destination.name} progress</p>
        <div className="ks-stats">
          {[
            { label: 'Words learned', Icon: BookOpen, value: learned },
            { label: 'Sentences practised', Icon: Keyboard, value: Math.max(sentences, game.history.length) },
            { label: 'Conversations finished', Icon: MessageCircle, value: game.conversations },
            { label: 'Missions', Icon: Target, value: completedStops(game) + '/' + missions.length },
            { label: 'Places found', Icon: MapPin, value: game.discovered.length + '/' + missions.length },
            { label: 'Rewards collected', Icon: Medal, value: game.lessons.length + '/' + units.length },
          ].map(({ label, Icon, value }) => (
            <div key={label}>
              <Icon />
              <span>
                <b>{value}</b>
                <small>{label}</small>
              </span>
            </div>
          ))}
        </div>
        <div className="ks-duo">
          <section className="ks-panel">
            <div className="ks-between">
              <h3>Today’s goals · All destinations</h3>
              <strong className="ks-accent">
                {goals.filter((g) => g.count >= g.target).length} / {goals.length}
              </strong>
            </div>
            {goals.map(({ id, label, count, target }) => (
              <div key={id} className="ks-goal">
                <span className="ks-row">
                  {count >= target && <Check size={15} />}
                  {label}
                </span>
                <progress value={count} max={target} aria-label={label} />
                <b>
                  {count}/{target}
                </b>
              </div>
            ))}
          </section>
          <section className="ks-panel">
            <h3>Vocabulary mastery</h3>
            <div className="ks-mastery">
              <div
                className="ks-dial"
                style={{
                  backgroundImage:
                    'conic-gradient(#a8ed82 ' + (mastered / vocabulary.length) * 100 + '%, #ffffff1f 0)',
                }}
              >
                <strong>
                  {mastered}/{vocabulary.length}
                </strong>
              </div>
              <div className="ks-fill">
                <b>
                  {mastered} mastered · {due.length} for review
                </b>
                <p className="ks-note">
                  {due.length
                    ? 'Revisit these on your path'
                    : 'Recall a word correctly twice with at least two-thirds accuracy to master it.'}
                </p>
                {!!due.length && (
                  <p className="ks-accent" lang={game.course}>
                    {due
                      .slice(0, 4)
                      .map((w) => w.ml)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
        {cloud && (
          <Suspense fallback={<p>Opening cloud saves…</p>}>
            <CloudSave game={game} update={update} />
          </Suspense>
        )}
        <Performance game={game} />
        <Vocabulary game={game} saved={saved} />
        <section className="ks-panel">
          <div className="ks-between">
            <h3>Achievements</h3>
            <span className="ks-row ks-accent">
              <Sparkles size={18} /> {badges.filter((b) => b.earned).length} / {badges.length}
            </span>
          </div>
          <div className="ks-badges">
            {badges.map(({ label, Icon, earned }) => (
              <div key={label} className={earned ? 'earned' : ''}>
                <span aria-label={earned ? 'Earned' : 'Locked'}>{earned ? <Icon /> : <LockKeyhole />}</span>
                {label}
              </div>
            ))}
          </div>
        </section>
        <Stickers game={game}/>
        <History game={game} update={update} />
        <p className="ks-note">
          Recent replies · {spoken} voice · {game.history.length - spoken} text or edited. Scores use the
          latest 12 evaluated replies for each mode.
        </p>
      </div>
    </div>
  )
}
