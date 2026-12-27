import { ActivityLink } from './ActivityLink'
import { unitGames } from '../data/arcade'
import { ToolButton } from './ToolButton'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Gift, Headphones, MapPin, Mic, Play, RotateCcw, Square, Volume2, X } from 'lucide-react'
import { inStory, routeMissions, missionsFor } from '../data/missions'
import { unitsFor, type Vocab } from '../data/vocabulary'
import { activity, dateKey, logDay, unlocked } from '../services/game'
import { wordPractice, type WordPractice } from '../services/wordPractice'
import { cue } from '../audio/cues'
import {
  advanceNode,
  buildPhrases,
  dailyCoins,
  dailyNode,
  dailyXp,
  dueWords,
  finishLesson,
  lessonCoins,
  lessonXp,
  pathNodes,
  recommended,
  shuffle,
  status,
  studyWord,
  type PathNode,
  type StudyProps,
} from '../services/study'
import { Kili } from './Art'
import { Journey } from './Journey'
import { CityIntro } from './ChennaiIntro'
import { Rehearsal } from './Rehearsal'
import { Listen, useStudyAudio } from './StudyAudio'
import { RecordingDuration } from './RecordingDuration'
import { RetryVoice } from './VoiceStatus'
import '../styles/study.css'

type Drill = Pick<StudyProps, 'game' | 'update'> & { next: () => void }
type Session = {
  node: PathNode
  step: number
  daily?: boolean
  practice?: boolean
  words: Vocab[]
  result?: 'done' | 'chest' | 'daily'
}

function Card({ game, update, next, word, position }: Drill & { word: Vocab; position: string }) {
  const audio = useStudyAudio(game.live, undefined, game.course)
  const [phase, setPhase] = useState<WordPractice>('idle')
  const [problem, setProblem] = useState('')
  const [local] = useState(() => wordPractice(setPhase, undefined, setProblem))
  const failed = phase === 'error' || phase === 'playbackError'
  const busy = phase !== 'idle' && phase !== 'ready' && !failed
  useEffect(() => {
    const clear = () => {
      local.clear()
      setProblem('')
      setPhase('idle')
    }
    const hide = () => { if (document.hidden) clear() }
    window.addEventListener('pagehide', clear)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.removeEventListener('pagehide', clear)
      document.removeEventListener('visibilitychange', hide)
      local.clear()
    }
  }, [local])
  const { example } = word
  const { language } = game
  const seen = !!game.words[word.id]
  useEffect(() => {
    if (!seen) update((g) => studyWord(g, word.id))
  }, [seen, word.id, update])
  return (
    <div className="ks-flash">
      <div className="ks-white">
        <p className="ks-label">
          Word {position} · {status(game.words[word.id])}
        </p>
        <b className="ks-script" lang={game.course}>
          {word.ml}
        </b>
        <i>{word.roman}</i>
        <strong lang={language}>{word[language]}</strong>
        <Listen audio={audio} text={word.ml} disabled={busy} />
        <div className="ks-actions">
          {busy ? (
            <button className="ks-btn ks-bright" onClick={local.stop}>
              <Square /> {phase === 'recording' ? 'Stop recording' : phase === 'playing' ? 'Stop replay' : 'Cancel'}
            </button>
          ) : (
            <button className="ks-btn" onClick={() => {
              audio.stop()
              void local.record()
            }}>
              <Mic /> {phase === 'ready' ? 'Record again' : failed ? 'Retry recording' : 'Record & compare'}
            </button>
          )}
          {phase === 'recording' && <button className="ks-btn" onClick={local.cancel}>Cancel recording</button>}
          {phase === 'ready' && (
            <button className="ks-btn ks-bright" disabled={!!audio.playing} onClick={() => {
              audio.stop()
              local.play()
            }}>
              <Play /> Hear mine
            </button>
          )}
        </div>
        <small role="status">
          {problem || (phase === 'error' ? 'Check microphone access and try again, or say it aloud without recording.'
            : phase === 'playbackError' ? 'Your clip couldn’t play. Try recording again or continue without it.'
            : phase === 'permission' ? 'Allow microphone access to start.'
            : phase === 'recording' ? 'Listening… Say the word, then stop.'
            : phase === 'processing' ? 'Preparing your recording…'
            : phase === 'playing' ? 'Playing your recording…'
            : phase === 'ready' ? 'Compare with Listen. Your clip clears when you leave.'
            : 'Your clip stays on this device until you leave this word.')}
          {phase === 'recording' && <> <RecordingDuration/></>}
        </small>
        {!game.live && !busy && <RetryVoice/>}
      </div>
      <div className="ks-side">
        <Kili
          mood={phase === 'recording' ? 'listening' : audio.playbackStarted ? 'speaking' : 'curious'}
          size={110}
          scarf={game.scarf}
          flower={game.accessory === 'bloom'}
        />
        <p className="ks-label">{inStory(game, word.mission) ? 'Example from ' : 'At '}{missionsFor(game.course)[word.mission].place}</p>
        <b className="ks-example" lang={game.course}>
          {example.ml}
        </b>
        <i>{example.roman}</i>
        <p lang={language}>{example[language]}</p>
        <button type="button" className="ks-btn" disabled={busy} onClick={() => void audio.speak(example.ml)}>
          <Volume2 /> Hear phrase
        </button>
        <ToolButton tab={0} seed={word.ml} disabled={busy} className="ks-btn" />
      </div>
      <div className="ks-between ks-span">
        <p role="status">
          {audio.message ||
            (game.live ? 'Say it aloud, then try the example.' : 'Offline practice · Read the phrase aloud.')}
        </p>
        <button className="ks-btn ks-bright" onClick={next}>
          Next <ArrowRight />
        </button>
      </div>
    </div>
  )
}

function Match({ game, update, next, word, position }: Drill & { word: Vocab; position: string }) {
  const audio = useStudyAudio(game.live, undefined, game.course)
  const [show, setShow] = useState(!game.live)
  const [heard, setHeard] = useState(false)
  useEffect(() => {
    if (audio.playbackStarted) setHeard(true)
  }, [audio.playbackStarted])
  const [choice, setChoice] = useState<Vocab>()
  const [choices] = useState(() =>
    shuffle([
      word,
      ...shuffle(unitsFor(game.course)[word.mission].words.filter((w) => w.id !== word.id)).slice(
        0,
        word.mission <= 1 ? 2 : 3,
      ),
    ]),
  )
  const correct = choice?.id === word.id
  const visible = show || !!choice
  function choose(w: Vocab) {
    if (choice) return
    cue(w.id === word.id ? 'correct' : 'incorrect')
    setChoice(w)
    update((g) => activity(studyWord(g, word.id, w.id === word.id)))
  }
  return (
    <div className="ks-drill">
      <p className="ks-label">Word check {position}</p>
      <h3>{visible || heard ? 'Choose the meaning' : 'Listen, then choose the meaning'}</h3>
      {visible ? (
        <div>
          <b lang={game.course} className="ks-example">
            {word.ml}
          </b>
          <p>
            <i>{word.roman}</i>
          </p>
        </div>
      ) : (
        <Headphones className="ks-headphones" size={56} />
      )}
      <Listen audio={audio} text={word.ml} />
      <p role="status">{audio.message}</p>
      {!visible && (
        <button className="ks-link" onClick={() => setShow(true)}>
          Show written word
        </button>
      )}
      <div className="ks-options">
        {choices.map((w) => (
          <button
            key={w.id}
            disabled={!!choice || (!heard && !show)}
            className={'ks-btn ' + (!choice ? '' : w === word ? 'ks-right' : choice === w ? 'ks-wrong' : '')}
            onClick={() => choose(w)}
            lang={game.language}
          >
            {choice && w === word && <Check />}
            {w[game.language]}
          </button>
        ))}
      </div>
      {choice && (
        <div role="status">
          <strong>
            {correct ? 'That’s right!' : 'Try again'} · {word.roman} —{' '}
            <span lang={game.language}>{word[game.language]}</span>
          </strong>
          <p lang={game.course}>{word.example.ml}</p>
          <ToolButton tab={0} seed={word.example.ml} className="ks-btn" />
          <div className="ks-actions">
            {correct ? (
              <button className="ks-btn ks-bright" onClick={next}>
                Next <ArrowRight />
              </button>
            ) : (
              <button className="ks-btn ks-bright" onClick={() => setChoice(undefined)}>
                <RotateCcw /> Retry
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function Arrange({ game, next, index, phrase }: Drill & { index: number; phrase: number }) {
  const turn = routeMissions(game)[index].turns[phrase]
  const parts = turn.reply.ml.split(' ')
  const [order] = useState(() => {
    const ids = shuffle(parts.map((_, i) => i))
    if (ids.every((id, i) => id === i)) ids.reverse()
    return ids
  })
  const [selected, setSelected] = useState<number[]>([])
  const done = selected.length === parts.length
  const inOrder = (selection: number[]) => selection.every((id, i) => parts[id] === parts[i])
  const correct = done && inOrder(selected)
  const audio = useStudyAudio(game.live, undefined, game.course)
  return (
    <div className="ks-drill">
      <p className="ks-label">Build a sentence</p>
      <h3 lang={game.language}>{turn.reply[game.language]}</h3>
      <p>Put the words in order. Tap a word again to return it.</p>
      <div className="ks-answer" lang={game.course}>
        {selected.map((id) => (
          <button
            className="ks-btn"
            key={id}
            onClick={() => setSelected((old) => old.filter((item) => item !== id))}
          >
            {parts[id]}
          </button>
        ))}
      </div>
      <div className="ks-actions" lang={game.course}>
        {order.map((id) => (
          <button
            className="ks-btn"
            key={id}
            disabled={selected.includes(id)}
            onClick={() => {
              const answer = [...selected, id]
              if (answer.length === parts.length) cue(inOrder(answer) ? 'correct' : 'incorrect')
              setSelected(answer)
            }}
          >
            {parts[id]}
          </button>
        ))}
      </div>
      <p role="status">
        {done
          ? correct
            ? 'Exactly! ' + turn.tip
            : 'A different order fits this example. Try ‘' + turn.reply.roman + '’.'
          : ''}
      </p>
      <Listen audio={audio} text={turn.reply.ml} short />
      <p role="status">{audio.message}</p>
      {correct ? (
        <button className="ks-btn ks-bright" onClick={next}>
          Continue <ArrowRight />
        </button>
      ) : (
        <button className="ks-link" onClick={() => setSelected([])} disabled={!selected.length}>
          Start over
        </button>
      )}
    </div>
  )
}

function Challenge({ game, index, step, next }: Drill & { index: number; step: number }) {
  const mission = routeMissions(game)[index]
  const turn = mission.turns[step]
  const audio = useStudyAudio(game.live, index, game.course)
  const [answer, setAnswer] = useState<number>()
  const [options] = useState(() => shuffle(mission.turns.map((_, i) => i)))
  const correct = answer === step
  return (
    <div className="ks-drill">
      <p className="ks-label">
        {mission.npc} · {mission.place}
      </p>
      <h3 lang={game.course}>{turn.owner.ml}</h3>
      <i>{turn.owner.roman}</i>
      {game.difficulty === 'Beginner' && <p lang={game.language}>{turn.owner[game.language]}</p>}
      <Listen audio={audio} text={turn.owner.ml} short />
      <p role="status">{audio.message}</p>
      <strong>Which reply fits?</strong>
      <div className="ks-replies">
        {options.map((i) => {
          const reply = mission.turns[i].reply
          return (
            <button
              key={i}
              disabled={answer !== undefined}
              className={'ks-btn ' + (answer !== i ? '' : correct ? 'ks-right' : 'ks-wrong')}
              onClick={() => {
                cue(i === step ? 'correct' : 'incorrect')
                setAnswer(i)
              }}
            >
              <span lang={game.course}>{reply.ml}</span>
              {game.difficulty !== 'Immersive' && <i>{reply.roman}</i>}
            </button>
          )
        })}
      </div>
      {answer !== undefined && (
        <div className="ks-respond" role="status">
          <strong>{correct ? 'That fits!' : 'Try a different reply.'}</strong>
          <p lang={game.language}>“{mission.turns[answer].reply[game.language]}”</p>
          <p>{correct ? turn.tip : turn.goal + '.'}</p>
          <div className="ks-actions">
            {correct ? (
              <button className="ks-btn ks-bright" onClick={next}>
                Continue <ArrowRight />
              </button>
            ) : (
              <button className="ks-btn" onClick={() => setAnswer(undefined)}>
                <RotateCcw /> Retry
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

type Props = StudyProps & { practice?: number; initialUnit?: number; reviewStep?: number }

export function Learning(props: Props) {
  // A revision opened from the path needs a fresh session, even in the same city.
  const sessionKey = [props.game.course, props.practice, props.reviewStep].join('/')
  return <CourseLearning key={sessionKey} {...props} />
}

function CourseLearning({ game, update, track, onClose, practice, initialUnit, review, reviewStep }: Props) {
  const units = unitsFor(game.course)
  const [session, setSession] = useState<Session | null>(() => {
    if (practice === undefined) return null
    const node = pathNodes(game)[practice].find((n) => n.kind === 'speak')!
    return {
      node: { ...node, title: 'Kili’s phrase', step: 0, total: 1 },
      words: [],
      step: 0,
      practice: true,
    }
  })
  const [unit, setUnit] = useState(initialUnit)
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    scroller.current?.scrollTo(0, 0)
    scroller.current?.focus({ preventScroll: true })
  }, [session])

  function start(node: PathNode, daily = false) {
    if (node.lock || node.course !== game.course) return
    if (node.kind === 'npc') return track(node.index)
    if (node.kind !== 'chest') cue('lesson')
    setUnit(node.index)
    const words =
      node.kind === 'review'
        ? dueWords(game).filter((w) => w.mission === node.index)
        : units[node.index].words
    setSession({ node, step: node.done ? 0 : node.step, words, daily })
  }

  if (!session)
    return (
      <Journey
        game={game}
        update={update}
        track={track}
        onClose={onClose}
        initialUnit={unit}
        review={review}
        start={(n) => start(n)}
        daily={() => start(dailyNode(game), true)}
      />
    )

  const { node, step, words, result, daily } = session
  const { index, kind, total } = node
  const mission = routeMissions(game)[index]
  const position = step + 1 + ' of ' + total
  const back = () => setSession(null)
  const follow = recommended(game)
  const canVisit = unlocked(game, index) && !game.completed.includes(index)
  const bonusAvailable = !game.daily[dateKey()]?.challenge && !node.done
  const outfit = { scarf: game.scarf, flower: game.accessory === 'bloom' }

  function next() {
    if (!session || result) return
    if (kind === 'chest') {
      if (!node.done) {
        cue('chest')
        update((g) => g.course === node.course ? finishLesson(g, index) : g)
      }
      setSession({ ...session, result: node.done ? 'done' : 'chest' })
      return
    }
    if (!session.practice) {
      if (node.done && kind === 'build') update((g) => activity(logDay(g, 'sentences')))
      else if (!node.done) update((g) => advanceNode(g, node, step, daily))
    }
    if (step + 1 < total) setSession({ ...session, step: step + 1 })
    else {
      if (kind === 'words') cue('encourage')
      if (kind === 'review') cue('celebrate')
      setSession({ ...session, result: kind === 'challenge' && bonusAvailable ? 'daily' : 'done' })
    }
  }

  const drill = { game, update, next }
  return (
    <div ref={scroller} tabIndex={-1} className="ks-page">
      <div className={'ks-paper ' + (kind === 'speak' ? 'ks-wide' : '')}>
        <div className="ks-between">
          <button type="button" className="ks-btn" onClick={back}>
            <ArrowLeft /> Path
          </button>
          <div>
            <p className="ks-label">{inStory(game, index) && ['words', 'listen', 'review'].includes(kind)
              ? 'City vocabulary · ' + units[index].title : mission.title}</p>
            <h2>{node.title}</h2>
          </div>
          <button type="button" aria-label="Close lesson" className="ks-btn" onClick={onClose}>
            <X />
          </button>
        </div>
        <div className="ks-steps" aria-label={'Step ' + position}>
          {Array.from({ length: total }, (_, i) => (
            <i key={i} className={i <= step ? 'is-active' : ''} />
          ))}
        </div>
        {!result && kind === 'words' && step === 0 && !daily && <CityIntro course={game.course} unit={index} />}
        {result ? (
          <div className="ks-drill ks-win" role="status">
            <Kili size={135} mood="celebrating" {...outfit} />
            <h3>Great work, {game.name}!</h3>
            {result === 'chest' && game.lessons.includes(units[index].id) && (
              <p>
                <strong>
                  +{lessonXp} XP · +{lessonCoins} coins
                </strong>
              </p>
            )}
            {result === 'daily' && !!game.daily[dateKey()]?.challenge && (
              <p>
                <strong>
                  +{dailyXp} XP · +{dailyCoins} coins
                </strong>
              </p>
            )}
            <p>
              {kind === 'words' && canVisit
                ? inStory(game, index)
                  ? 'Story task with ' + mission.npc + ' · ' + mission.objective
                  : 'Meet ' + mission.npc + ' at ' + mission.place + ' to use your new words.'
                : kind === 'review'
                  ? 'Check your next review date in Progress.'
                  : follow.description}
            </p>
            {(kind === 'words' || kind === 'review') && <div className="ka-opportunities">
              {unitGames[index].map(id=><ActivityLink key={id} id={id}/>)}
            </div>}
            <div className="ks-actions">
              <button className="ks-btn" onClick={back}>
                Back to path
              </button>
              {canVisit && follow.kind !== 'npc' && (
                <button className="ks-btn" onClick={() => track(index)}>
                  <MapPin /> Find {mission.npc}
                </button>
              )}
              <button className="ks-btn ks-bright" onClick={() => start(follow)}>
                {follow.title} <ArrowRight />
              </button>
            </div>
          </div>
        ) : kind === 'chest' ? (
          <div className="ks-drill ks-win">
            <Kili size={115} mood="happy" {...outfit} />
            <h3>{node.done ? 'Reward collected' : 'Your reward is ready!'}</h3>
            <p>{node.description}</p>
            <div className="ks-actions">
              <button className="ks-btn ks-bright" onClick={node.done ? back : next}>
                <Gift />
                {node.done ? 'Back to path' : 'Open chest'}
              </button>
            </div>
          </div>
        ) : kind === 'words' ? (
          <Card key={step} {...drill} word={words[step]} position={position} />
        ) : kind === 'listen' || kind === 'review' ? (
          <Match key={step} {...drill} word={words[step]} position={position} />
        ) : kind === 'build' ? (
          <Arrange key={step} {...drill} index={index} phrase={buildPhrases(index, game.course, game.adventure)[step]} />
        ) : kind === 'challenge' ? (
          <Challenge key={step} {...drill} index={index} step={step} />
        ) : (
          <Rehearsal
            game={game}
            update={update}
            index={index}
            step={session.practice ? reviewStep ?? game.steps[index] : units[index].phrase}
            finish={next}
          />
        )}
      </div>
    </div>
  )
}
