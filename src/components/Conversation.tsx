import { ActivityLink } from './ActivityLink'
import { chapterGames } from '../data/arcade'
import { cityRoute } from '../data/missions'
import { ToolButton } from './ToolButton'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Award,
  Bookmark,
  Check,
  Coins,
  FileText,
  Flag,
  Headphones,
  Keyboard,
  Languages,
  Lightbulb,
  Mic,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Star,
  Volume2,
  X,
} from 'lucide-react'
import { difficulties, hasUtterance, type Assessment } from '../../supabase/functions/tea/contract'
import { destinations, type Course } from '../data/destinations'
import { inStory, matchesTurn, routeFor, routeMissions, type Line } from '../data/missions'
import { storyLead, storyPapers, type StoryPaper } from '../../supabase/functions/tea/story'
import { retryHint } from '../services/assistance'
import { mentionedIn, unitsFor, vocabularyFor } from '../data/vocabulary'
import { achievements, studyWord } from '../services/study'
import { continueTurn, recordAttempt, storyCount, unlocked, type Game, type HistoryEntry, type Update } from '../services/game'
import { capture } from '../services/recording'
import { evaluate, getTip, recordingIssue, replyIssue, transcribe, unclear, unavailable, voiceIssue } from '../services/voice'
import { Listen, useStudyAudio } from './StudyAudio'
import { RecordingDuration } from './RecordingDuration'
import { useVoiceStatus } from './VoiceStatus'
import { Kili } from './Art'
import { Portrait } from './NpcPortrait'
import { cue } from '../audio/cues'
import '../styles/conversation.css'

type Props = {
  index: number
  game: Game
  update: Update
  onClose: () => void
  onComplete: () => void
  onSuccess: () => void
  onTrack?: (mission: number) => void
  onLearn?: (mission: number) => void
  onRetryVoice?: () => Promise<boolean>
}

type Result = {
  entry: HistoryEntry
  response: Line
}

const dimensions = {
  intent: 'Intent & meaning',
  grammar: 'Grammar',
  vocabulary: 'Vocabulary',
  context: 'Context',
  politeness: 'Naturalness & politeness',
}

type AudioPlayer = ReturnType<typeof useStudyAudio>

// Highlighting a line only reveals the course pronunciation. The separate
// review keeps its own upload consent and never touches the learner's reply.
function StoryDocument({ paper, mission, step, course, busy }: {
  paper: StoryPaper; mission: number; step: number; course: Course; busy: boolean
}) {
  const [selected, select] = useState<number>()
  const line = selected ?? (mission === 4 ? step : paper.focus)
  const label = mission === 4 ? 'Scan order'
    : mission === 3 ? (paper.title.includes('timetable') ? 'Scan timetable' : 'Scan ticket')
    : mission === 5 ? 'Scan menu'
    : paper.title === 'Market receipt' ? 'Scan receipt' : 'Scan shopping list'
  return (
    <section className="kc-document" aria-label={paper.title} data-ticket={mission === 3}>
      <div className="kc-doc-title">
        <FileText aria-hidden="true" size={21} />
        <div><b>{paper.title}</b><small>{destinations[course].city}</small></div>
      </div>
      <div className="kc-doc-lines">
        {paper.lines.map((row, i) => (
          <button type="button" key={i} lang={course} data-line={i} aria-pressed={line === i} disabled={busy}
            title="Show pronunciation" onClick={() => select(i)}>
            <span aria-hidden="true">0{i + 1}</span>{row.native}
          </button>
        ))}
      </div>
      <ToolButton tab={1} disabled={busy} className="kc-paper" label={label}
        help={{ mission, step, purpose: 'paper', paperLine: line }} />
      <p aria-live="polite">{selected === undefined ? 'Tap a line for pronunciation.' : paper.lines[line].roman}</p>
    </section>
  )
}

function marketCue(goal: string) {
  if (goal.includes('lower price')) return 'Try a polite counteroffer. Which amount fits your budget?'
  if (goal.includes('and ask the price')) return 'Pair the quantity with the item, then ask how much it costs.'
  if (/price|costs/.test(goal)) return 'Listen for the selling unit. Ask how much that amount costs.'
  if (/whether|about/.test(goal)) return 'Name the item and ask whether the seller has it.'
  if (goal.includes('ripe')) return 'How should the tomatoes look? Describe the ones you want.'
  if (/Add|too|as well/.test(goal)) return 'Check the next item. How would you add it to your order?'
  return 'Check the quantity and the unit. Say them together when you order.'
}

function Score({ score }: { score: number }) {
  return (
    <div className="kc-score" aria-label={`Score ${score} out of 100`}>
      <svg aria-hidden="true" viewBox="0 0 110 110">
        <circle cx="55" cy="55" r="48" fill="none" stroke="#e4e8df" strokeWidth="9" />
        <circle
          className="kc-arc"
          cx="55"
          cy="55"
          r="48"
          fill="none"
          stroke={score >= 80 ? '#16816a' : '#e89d27'}
          strokeWidth="9"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - score}
          transform="rotate(-90 55 55)"
        />
      </svg>
      <div>
        <strong>{score}</strong>
        <span>/ 100</span>
      </div>
    </div>
  )
}

type FeedbackProps = {
  game: Game
  entry: HistoryEntry
  mission: number
  step: number
  audio: AudioPlayer
  retry: () => void
  next: () => void
  nextLabel: string
  ask: () => void
  tip: string
}

export function Feedback({
  game,
  entry,
  mission: index,
  step,
  audio,
  retry,
  next,
  nextLabel,
  ask,
  tip,
}: FeedbackProps) {
  const { assessment: result, passed } = entry
  const mission = routeMissions(game)[index]
  const turn = mission.turns[step]
  const response = result ?? (passed ? (mission.turns[step + 1]?.owner ?? mission.goodbye) : turn.owner)
  const { language } = game
  const ta = language === 'ta'
  const spoken = entry.spoken ? 'Spoken reply' : entry.transcript ? 'Edited transcript' : 'Text reply'
  const excellent = result && result.score >= 90 && passed
  const Suggestion = entry.story && !passed ? 'details' : 'div'
  return (
    <section className="kc-feedback" aria-label="Reply feedback">
      <div className="kc-columns">
        <div className="kc-performance">
          {result ? (
            <Score score={result.score} />
          ) : (
            <div className="kc-offline-mark">{passed ? <Check /> : <RotateCcw />}</div>
          )}
          <div>
            <small>
              {result
                ? excellent
                  ? 'Excellent'
                  : passed
                    ? 'Goal reached'
                    : 'Keep practising'
                : 'Scripted practice'}
            </small>
            <h3>
              {passed ? 'Nice work' : 'Give it another go'}, {game.name}!
            </h3>
            <p>
              {entry.story && index === 2 && !passed
                ? <><strong>Kili’s market tip</strong> · {marketCue(turn.goal)}</>
                : !result
                ? passed
                  ? 'You matched a practice reply.'
                  : 'Try one of the suggested phrases.'
                : passed
                  ? 'You got your message across.'
                  : 'Let’s add the missing detail.'}
            </p>
          </div>
          <Kili
            size={112}
            mood={excellent ? 'celebrating' : passed ? 'happy' : 'encouraging'}
            scarf={game.scarf}
            flower={game.accessory === 'bloom'}
          />
          {result && (
            <p className="kc-disclaimer">
              This score reflects the words you submitted. Pronunciation isn’t graded.
            </p>
          )}
        </div>
        <div className="kc-feedback-copy">
          <div>
            <small>
              {spoken} · {entry.spoken ? 'You said' : 'You wrote'}
            </small>
            <b lang={game.course}>{entry.reply}</b>
            {entry.transcript && entry.transcript !== entry.reply && <p>Heard · <span lang={game.course}>{entry.transcript}</span></p>}
            {result?.learnerMl && result.learnerMl !== entry.reply && <p lang={game.course}>{result.learnerMl}</p>}
            {result?.learnerRoman && result.learnerRoman.toLowerCase() !== entry.reply.toLowerCase() && (
              <i>{result.learnerRoman}</i>
            )}
            {result && <p lang={language}>{ta ? result.meaningTa : result.meaningEn}</p>}
          </div>
          <div className="kc-reply-box">
            <small>{mission.npc} replies</small>
            <b lang={game.course}>{response.ml}</b>
            <i>{response.roman}</i>
            <p lang={language}>{response[language]}</p>
            <Listen audio={audio} text={response.ml} short />
          </div>
          <div>
            <small>{result ? 'Grammar' : 'Language tip'}</small>
            <p lang={result ? language : 'en'}>
              {result ? (ta ? result.explanationTa : result.explanationEn) : turn.tip}
            </p>
          </div>
          {result && (
            <div>
              <small>Useful vocabulary</small>
              <p lang={language}>{ta ? result.vocabularyTa : result.vocabularyEn}</p>
            </div>
          )}
        </div>
        <div className="kc-feedback-copy">
          {result ? (
            <div className="kc-rubric">
              {result.parts.map((part) => (
                <div key={part.name}>
                  <div>
                    <strong>{dimensions[part.name]}</strong>
                    <span className={part.value === part.max ? '' : 'kc-deduction'}>
                      {part.value} / {part.max}
                    </span>
                  </div>
                  <p lang={language}>{ta ? part.reasonTa : part.reasonEn}</p>
                  {part.issue !== 'none' && (
                    <p className="kc-advice" lang={language}>
                      {ta ? part.correctionTa : part.correctionEn}
                    </p>
                  )}
                </div>
              ))}
              {!passed && (
                <div>
                  <strong>What’s missing</strong>
                  <p lang={language}>{ta ? result.missingTa : result.missingEn}</p>
                </div>
              )}
            </div>
          ) : (
            <div>
              <small>What to say</small>
              <p>{turn.goal}</p>
              {!entry.story && <p lang={language}>{turn.reply[language]}</p>}
            </div>
          )}
          <Suggestion className="kc-reply-box kc-natural">
            {entry.story && !passed && <summary>Compare phrasing</summary>}
            <small>
              <Sparkles />
              {result ? (result.score === 100 ? 'Natural phrasing' : 'Suggested correction') : 'Suggested phrase'}
            </small>
            <b lang={game.course}>{result?.suggestion ?? turn.reply.ml}</b>
            <i>{result?.suggestionRoman ?? turn.reply.roman}</i>
            {result && <p lang={language}>{ta ? result.suggestionTa : result.suggestionEn}</p>}
            <Listen audio={audio} text={result?.suggestion ?? turn.reply.ml} short />
            <ToolButton tab={0} seed={result?.suggestion ?? turn.reply.ml} className="kc-plain" />
          </Suggestion>
        </div>
      </div>
      {tip && (
        <div className="kc-tip" role="status">
          <Lightbulb />
          {tip}
        </div>
      )}
      <div className="kc-feedback-actions">
        <button type="button" onClick={ask}>
          <Lightbulb />
          Ask Kili
        </button>
        <span role="status">
          {audio.playbackStarted && audio.playing === response.ml
            ? `${mission.npc} is speaking…`
            : audio.message}
        </span>
        <button type="button" className={passed ? '' : 'kc-main'} onClick={retry}>
          <RotateCcw />
          Try again
        </button>
        {passed && (
          <button type="button" className="kc-main" onClick={next}>
            {nextLabel} <ArrowRight />
          </button>
        )}
      </div>
    </section>
  )
}

function reportWords(index: number, records: Result[], game: Game) {
  const seen = records
    .flatMap(({ entry, response }) => [
      entry.prompt,
      entry.reply,
      entry.assessment?.suggestion ?? '',
      response.ml,
    ])
    .join(' ')
  const cards = inStory(game, index) ? vocabularyFor(game.course) : unitsFor(game.course)[index].words
  return cards.filter(mentionedIn(seen))
}

type SummaryProps = Pick<Props, 'index' | 'game' | 'onClose' | 'onLearn' | 'onTrack'> & {
  previous: Game
  records: Result[]
  replay: () => void
  audio: AudioPlayer
}

function Summary({ index, game, previous, records, replay, audio, onClose, onLearn, onTrack }: SummaryProps) {
  const missions = routeMissions(game)
  const units = unitsFor(game.course)
  const mission = missions[index]
  const next = routeFor(game).find(i => !game.completed.includes(i) && unlocked(game, i)) ?? -1
  const assessments = records.flatMap(({ entry }) => entry.assessment ?? [])
  const average = assessments.length
    ? Math.round(assessments.reduce((sum, a) => sum + a.score, 0) / assessments.length)
    : undefined
  const skills = assessments.length
    ? assessments[0].parts
        .map(({ name, max }, i) => ({
          name,
          rate: assessments.reduce((sum, a) => sum + a.parts[i].value, 0) / (max * assessments.length),
        }))
        .sort((a, b) => b.rate - a.rate)
    : []
  const weak = skills.at(-1)
  const challenge = assessments.length
    ? records.reduce((a, b) => ((a.entry.score ?? Infinity) <= (b.entry.score ?? Infinity) ? a : b))
    : records.find((r) => !r.entry.passed)
  const revise = challenge && (!challenge.entry.passed || (challenge.entry.score ?? 100) < 100)
  const corrections = assessments.flatMap((assessment) =>
    assessment.parts.filter((part) => part.value < part.max),
  )
  const correction = corrections.find((part) => part.name === weak?.name) ?? corrections.at(0)
  const lesson = revise || next < 0 ? index : next
  const priorBadges = achievements(previous)
  const badges = achievements(game).filter((a, i) => a.earned && !priorBadges[i].earned)
  const words = reportWords(index, records, game)
  const priorText = previous.history
    .flatMap((entry) => [
      entry.prompt,
      entry.reply,
      entry.assessment?.ml ?? '',
      entry.assessment?.suggestion ?? '',
    ])
    .join(' ')
  const known = mentionedIn(priorText)
  const fresh = words.filter(word => !previous.words[word.id] && !known(word))
  const xp = game.xp - previous.xp
  const coins = game.coins - previous.coins
  const ta = game.language === 'ta'
  return (
    <section className="kc-report">
      <div className="kc-banner">
        <Kili mood="celebrating" size={128} scarf={game.scarf} flower={game.accessory === 'bloom'} />
        <div>
          <small>
            {previous.completed.includes(index) ? 'Replay complete' : 'Mission complete'} · {mission.npc}
          </small>
          <h2>{mission.title}</h2>
          <p>
            Great work, {game.name}! {inStory(game, index) && index === 5
              ? 'You negotiated a ride, explained the order, paid at the counter, caught the bus, shopped, ordered a meal and asked for directions.'
              : 'You completed all ' + mission.turns.length + ' steps.'}
          </p>
          <div className="kc-bounty">
            {xp > 0 || coins > 0 ? (
              <>
                <Star /> +{xp} XP <Coins /> +{coins} coins
              </>
            ) : (
              'Rewards already collected'
            )}
            {badges.map((badge) => (
              <span key={badge.label}>
                <Award />
                {badge.label}
              </span>
            ))}
          </div>
        </div>
        {average !== undefined && (
          <div className="kc-average">
            <Score score={average} />
            <small>Average · {assessments.length} scored</small>
          </div>
        )}
      </div>
      <div className="kc-recap">
        <section>
          <h3>Review your replies</h3>
          <p>
            {average === undefined
              ? 'Scripted practice has no score.'
              : 'All scored replies this visit count, including retries.'}
          </p>
          {records.map(({ entry, response }, i) => {
            const turn = mission.turns[entry.step ?? 0]
            const result = entry.assessment
            return (
              <details key={i}>
                <summary>
                  <span>{entry.passed ? <Check /> : <RotateCcw />}</span>
                  <strong>{turn.goal}</strong>
                  <b>{entry.score === undefined ? 'Practice' : entry.score + '/100'}</b>
                </summary>
                <p>
                  {mission.npc} · {entry.prompt}
                </p>
                <p>You · {entry.reply}</p>
                <p>
                  {mission.npc} · {response.ml}
                </p>
                <p>{entry.feedback}</p>
                {result &&
                  result.parts
                    .filter((part) => part.value < part.max)
                    .map((part) => (
                      <p key={part.name}>
                        <strong>{dimensions[part.name]}</strong> · {ta ? part.reasonTa : part.reasonEn}
                      </p>
                    ))}
                <div className="kc-reply-box kc-natural">
                  <small>Natural phrasing</small>
                  <b lang={game.course}>{result?.suggestion ?? turn.reply.ml}</b>
                  <i>{result?.suggestionRoman ?? turn.reply.roman}</i>
                  <p lang={game.language}>
                    {result ? (ta ? result.suggestionTa : result.suggestionEn) : turn.reply[game.language]}
                  </p>
                  <Listen audio={audio} text={result?.suggestion ?? turn.reply.ml} short />
                </div>
              </details>
            )
          })}
          <p role="status">{audio.message}</p>
        </section>
        <section>
          <small>What went well</small>
          <p>
            {skills.length
              ? dimensions[skills[0].name] +
                ' · ' +
                Math.round(skills[0].rate * 100) +
                '% of available points'
              : records.filter((r) => r.entry.passed).length + ' scripted replies matched'}
          </p>
          <small>Next time</small>
          <p>
            {correction
              ? dimensions[correction.name] + ' · ' + (ta ? correction.correctionTa : correction.correctionEn)
              : revise
                ? challenge.entry.feedback
                : 'Try the same conversation with fewer hints.'}
          </p>
          {words.length > 0 && (
            <>
              <small>{fresh.length ? 'New vocabulary' : 'Vocabulary to revisit'}</small>
              <div className="kc-terms">
                {(fresh.length ? fresh : words).map((word) => (
                  <span key={word.id}>
                    <strong lang={game.course}>{word.ml}</strong> · {word[game.language]}
                  </span>
                ))}
              </div>
            </>
          )}
          {inStory(game,index) && <div className="ka-opportunities">
            {chapterGames[cityRoute.indexOf(index)].map(id=><ActivityLink key={id} id={id}/>)}
          </div>}
          <small>Up next</small>
          {next >= 0 && inStory(game, next) && <p>{storyLead(game.course, next)}</p>}
          {onLearn && (
            <button className="kc-plain" onClick={() => onLearn(lesson)}>
              Lesson · {units[lesson].title}
              <ArrowRight />
            </button>
          )}
          {next >= 0 && onTrack && (
            <button className="kc-plain" onClick={() => onTrack(next)}>
              Mission · {missions[next].title}
              <ArrowRight />
            </button>
          )}
          {next < 0 && <p>You’ve finished all the conversations in {destinations[game.course].city}.</p>}
        </section>
      </div>
      <div className="kc-feedback-actions">
        {inStory(game, index) && index === 2 && (
          <ToolButton tab={2} className="kc-diary" label="Add a diary note"
            help={{ mission: index, step: 0, purpose: 'diary' }} />
        )}
        <button onClick={replay}>
          <RotateCcw />
          Replay conversation
        </button>
        <button className="kc-main" onClick={onClose}>
          Keep exploring <ArrowRight />
        </button>
      </div>
    </section>
  )
}

function resume(game: Game, index: number, step: number) {
  const missions = routeMissions(game)
  const recent: Result[] = []
  if (!step) return recent
  for (let i = game.history.length - 1; i >= 0; i--) {
    const entry = game.history[i]
    if (entry.mission !== index || entry.source !== 'conversation' || entry.step === undefined ||
        !!entry.story !== inStory(game, index)) continue
    if (entry.finished || entry.step > step) break
    const turns = missions[index].turns
    const response =
      entry.assessment ?? turns[entry.step + Number(entry.passed)]?.owner ?? missions[index].goodbye
    recent.unshift({ entry, response })
  }
  return recent
}

export function Conversation(props: Props) {
  return <Dialogue key={props.game.course + '/' + props.index} {...props} />
}

function Dialogue({
  index,
  game,
  update,
  onClose,
  onComplete,
  onSuccess,
  onLearn,
  onTrack,
  onRetryVoice,
}: Props) {
  const { language, difficulty, live, course } = game
  const mission = routeMissions(game)[index]
  const story = inStory(game, index)
  const paper = story ? storyPapers(course)[index] : undefined
  const languageName = destinations[course].name
  const step = game.steps[index]
  const turn = mission.turns[step]
  const audio = useStudyAudio(live, index, course)
  const service = useVoiceStatus()
  const [previous, setPrevious] = useState(game)
  const [records, setRecords] = useState(() => resume(game, index, step))
  const [prompt, setPrompt] = useState<Line>(() => {
    const last = records.at(-1)
    return last?.entry.step === step - 1 ? last.response : turn.owner
  })
  const [text, setText] = useState('')
  const [transcript, setTranscript] = useState('')
  const [answer, setAnswer] = useState<Result>()
  const [pending, setPending] = useState<Assessment>()
  const [phase, setPhase] = useState('')
  const [levels, setLevels] = useState<number[]>([])
  const [error, setError] = useState('')
  const [hint, setHint] = useState(false)
  const [spent, setSpent] = useState(false)
  const [translate, setTranslate] = useState(false)
  const [finished, setFinished] = useState(false)
  const [tip, setTip] = useState('')
  const [textOnly, setTextOnly] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const operation = useRef<AbortController | null>(null)
  const advice = useRef<AbortController | null>(null)
  const stopMic = useRef<(() => void) | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const intro = useRef(0)
  const beginner = difficulty === 'Beginner'
  const guided = difficulty === 'Guided'
  const recording = phase === 'Recording'
  const busy = !!phase || !!pending
  const last = step + 1 === mission.turns.length
  const turnLabel = `Conversation — Turn ${step + 1} of ${mission.turns.length}`
  const independent = story && (index !== 1 || records.at(-1)?.entry.passed === false)
  const showExample = (beginner && !independent) || (beginner || guided ? hint : spent)
  const dialogue = mentionedIn(prompt.ml + ' ' + turn.reply.ml)
  const cards = story ? vocabularyFor(course) : unitsFor(course)[index].words
  const words = cards.filter(w => w.example === turn.owner || w.example === turn.reply || (story && dialogue(w)))
  const saved = words.every((w) => game.words[w.id])
  const speaking = !!audio.playing && audio.playbackStarted
  const failedAudio = !!audio.message && !audio.playing && !audio.muted
  const status =
    phase ||
    (speaking
      ? audio.playing === prompt.ml
        ? `${mission.npc} is speaking`
        : 'Playing example'
      : audio.playing
        ? 'Preparing audio'
        : pending
          ? 'Playback paused'
          : transcript
            ? 'Check your transcript before sending'
            : textOnly || !live
              ? 'Type your reply'
              : step
                ? 'Ready for your next reply'
                : 'Ready to listen')
  const mood = recording
    ? 'listening'
    : error || failedAudio
      ? 'concerned'
      : speaking
        ? 'speaking'
        : busy
          ? 'thinking'
          : transcript
            ? 'encouraging'
            : 'curious'

  function cancel() {
    operation.current?.abort()
    operation.current = null
    advice.current?.abort()
    advice.current = null
    stopMic.current = null
    setPhase('')
    setPending(undefined)
    audio.stop()
    window.clearTimeout(intro.current)
  }

  async function ask() {
    if (advice.current) return
    if (!live) {
      cue('hint')
      setTip(turn.tip)
      return
    }
    const request = new AbortController()
    advice.current = request
    setTip('Kili is thinking…')
    try {
      // The authored retry cues are English. Keep the tutor for Tamil coaching.
      const result = story && language === 'en' && answer && !answer.entry.passed
        ? await retryHint(course, index, step, request.signal, story)
        : await getTip(index, step, request.signal, language, course, story)
      if (!request.signal.aborted) {
        cue('hint')
        setTip(result)
      }
    } catch (cause) {
      if (!request.signal.aborted) setTip(voiceIssue(cause, 'Kili is unavailable.') + ' Practice tip · ' + turn.tip)
    } finally {
      if (!request.signal.aborted) advice.current = null
    }
  }

  async function retryVoice() {
    if (retrying || !onRetryVoice) return
    cancel()
    setRetrying(true)
    const ok = await onRetryVoice().catch(() => false)
    setRetrying(false)
    setError(ok ? '' : unavailable)
    if (ok) setTextOnly(false)
  }

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    // Let the camera settle. Clearing the timer also avoids a second billable
    // greeting when StrictMode checks cleanup on mount.
    if (live) intro.current = window.setTimeout(() => void audio.speak(prompt.ml), 300)
    window.addEventListener('pagehide', cancel)
    const interrupt = () => {
      if (!document.hidden || !operation.current) return
      cancel()
      setError('Practice paused when you left this tab. Your draft is here. Try again when ready.')
    }
    document.addEventListener('visibilitychange', interrupt)
    return () => {
      window.removeEventListener('pagehide', cancel)
      document.removeEventListener('visibilitychange', interrupt)
      cancel()
      element.close()
    }
  }, [])

  useEffect(() => {
    if (error || failedAudio || recording) {
      dialog.current?.querySelector('.kc-bottom')?.scrollIntoView({ block: 'nearest' })
    }
  }, [error, failedAudio, recording])

  async function run(record: boolean) {
    if (operation.current || busy || (record && !live)) return
    const issue = record ? '' : replyIssue(text, course)
    if (issue) {
      setError(issue)
      return
    }
    cancel()
    setTip('')
    setError('')
    const task = new AbortController()
    const { signal } = task
    operation.current = task
    try {
      if (record) {
        setTextOnly(false)
        // Replace the current draft only once the new transcript is usable.
        setLevels(Array(32).fill(0))
        setPhase('Requesting microphone')
        const clip = await capture(
          signal,
          (stop) => {
            stopMic.current = stop
            setPhase('Recording')
          },
          (level) => setLevels((samples) => [...samples.slice(-31), level]),
          () => setPhase('Preparing recording'),
        )
        if (signal.aborted) return
        setPhase('Processing your speech')
        const spoken = await transcribe(clip, signal, course)
        if (signal.aborted) return
        setText(spoken)
        setTranscript(spoken)
      } else if (live) {
        setPhase('Preparing feedback')
        const history = records
          .slice(-4)
          .map(({ entry, response }) => ({ learner: entry.reply, biju: response.ml }))
        const result = await evaluate(index, step, text.trim(), history, signal, difficulty, course, story)
        if (signal.aborted) return
        if (textOnly) {
          assess(text.trim(), result)
          return
        }
        setPending(result)
        playReply(result)
      } else {
        assess(text.trim())
      }
    } catch (cause) {
      if (!signal.aborted) setError(record ? recordingIssue(cause) : voiceIssue(cause, unavailable))
    } finally {
      if (!signal.aborted) {
        operation.current = null
        stopMic.current = null
        setPhase('')
      }
    }
  }

  function playReply(result: Assessment) {
    // A validated response is ready when playback starts or the player
    // chooses to mute voices and receive the response as text.
    // A retry after a TTS error only repeats playback, never the chat call.
    let started = false
    void audio.speak(result.ml, false, () => {
      if (started) return
      started = true
      setPending(undefined)
      assess(text.trim(), result)
    })
  }

  function assess(reply: string, result?: Assessment) {
    if (!hasUtterance(reply)) {
      setError(unclear)
      return
    }
    const passed = result ? result.intent === 'met' : matchesTurn(turn, reply)
    // A live spoken reply already has the NPC's voice as feedback.
    if (!result || textOnly) cue(passed ? 'correct' : 'incorrect')
    const response = result ?? (passed ? (mission.turns[step + 1]?.owner ?? mission.goodbye) : turn.owner)
    const entry: HistoryEntry = {
      time: Date.now(),
      mission: index,
      prompt: prompt.ml,
      reply,
      live: !!result,
      spoken: !!result && transcript === reply,
      passed,
      score: result?.score,
      ratings: result?.ratings,
      source: 'conversation',
      story,
      step,
      transcript: transcript || undefined,
      assessment: result,
      feedback: result ? (language === 'ta' ? result.explanationTa : result.explanationEn) : turn.tip,
    }
    update((g) => recordAttempt(g, entry))
    setRecords((items) => [...items, { entry, response }])
    setAnswer({ entry, response })
    dialog.current?.scrollTo(0, 0)
    if (passed) onSuccess()
  }

  function advance(next: boolean) {
    if (!answer || (next && !answer.entry.passed)) return
    cancel()
    setTip('')
    dialog.current?.scrollTo(0, 0)
    if (next && last) {
      setFinished(true)
      onComplete()
      return
    }
    if (next) update((g) => continueTurn(g, index, step))
    // Retain the tutor's actual question when moving on, and its clarification
    // on an incomplete turn. A voluntary retry uses the original prompt.
    if (next || !answer.entry.passed) setPrompt(answer.response)
    setText(next ? '' : answer.entry.reply)
    setTranscript('')
    setAnswer(undefined)
    setTranslate(false)
    setHint(false)
    if (next) setSpent(false)
    dialog.current?.scrollTo(0, 0)
  }

  function offline() {
    cancel()
    setError('')
    setTranscript('')
    setPrompt(turn.owner)
    service.offline()
  }

  function typing() {
    cancel()
    setError('')
    setTextOnly(true)
    if (pending) {
      assess(text.trim(), pending)
      return
    }
    requestAnimationFrame(() => field.current?.focus())
  }

  function replay() {
    cancel()
    setFinished(false)
    setPrevious(game)
    setAnswer(undefined)
    setPrompt(mission.turns[0].owner)
    setText('')
    setTranscript('')
    setTip('')
    setSpent(false)
    setHint(false)
    setRecords([])
    dialog.current?.scrollTo(0, 0)
    if (live && !textOnly) void audio.speak(mission.turns[0].owner.ml)
  }

  return (
    <dialog
      ref={dialog}
      className="kc-dialog"
      aria-label={mission.title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onPointerDown={() => window.clearTimeout(intro.current)}
      onKeyDown={() => window.clearTimeout(intro.current)}
    >
      {finished ? (
        <Summary
          index={index}
          game={game}
          previous={previous}
          records={records}
          audio={audio}
          replay={replay}
          onClose={onClose}
          onLearn={onLearn}
          onTrack={onTrack}
        />
      ) : (
        <>
          <div className="kc-top">
            <Portrait index={index} course={course} />
            <div className="kc-name">
              <h2>{mission.npc}</h2>
              <p>
                {mission.role} · {mission.place}
              </p>
            </div>
            {!live && <span className="kc-mode">Scripted practice</span>}
            {answer && course !== 'ml' ? (
              <span className="kc-mode kc-language" lang={course}>{destinations[course].native}</span>
            ) : answer ? (
              <button
                className="kc-plain kc-language"
                aria-label="Change feedback language"
                onClick={() => update((g) => ({ ...g, language: language === 'en' ? 'ta' : 'en' }))}
              >
                <Languages />
                {language === 'en' ? 'தமிழ்' : 'English'}
              </button>
            ) : (
              <div className="kc-modes" aria-label="Conversation difficulty">
                {difficulties.map((mode) => (
                  <button
                    key={mode}
                    disabled={busy}
                    aria-pressed={difficulty === mode}
                    onClick={() => {
                      setTranslate(false)
                      update((g) => ({ ...g, difficulty: mode }))
                    }}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            )}
            <button className="kc-exit" aria-label="Leave conversation" onClick={onClose}>
              <X />
            </button>
          </div>
          <div className={story ? 'kc-strip kc-story' : 'kc-strip'}>
            {story && <b className="kc-level">City Story — Level {routeFor(game).indexOf(index) + 1} of {storyCount}</b>}
            <span>
              <Flag />
              {mission.title}
            </span>
            <strong>{turn.goal}</strong>
            <div className="kc-steps" aria-label={story ? turnLabel : `Step ${step + 1} of ${mission.turns.length}`}>
              {mission.turns.map((t, i) => (
                <i key={t.goal} className={i === step ? 'here' : i < step ? 'past' : ''} />
              ))}
              {story ? turnLabel : `${step + 1}/${mission.turns.length}`}
            </div>
          </div>
          {answer ? (
            <Feedback
              game={game}
              entry={answer.entry}
              mission={index}
              step={step}
              audio={audio}
              tip={tip}
              ask={ask}
              retry={() => advance(false)}
              next={() => advance(true)}
              nextLabel={last ? 'Finish mission' : 'Continue conversation'}
            />
          ) : (
            <>
              {story && (step === 0 || index === 0) && <div className="kc-chapter">
                {step === 0 && <span>{storyLead(course, index)}</span>}
                {index === 0 && <ToolButton tab={1} disabled={busy} className="kc-paper"
                  label="Recall order slip"
                  help={{ mission: index, step, purpose: 'paper' }} />}
              </div>}
              {paper && <StoryDocument key={step} paper={paper} mission={index} step={step} course={course} busy={busy} />}
              <div className="kc-lines">
                <section className="kc-npc">
                  <div className="kc-row kc-prompt-title">
                    <small>{mission.npc} says</small>
                    <ToolButton tab={0} seed={prompt.ml} className="kc-plain" label="What does this mean?"
                      disabled={busy} help={{ mission: index, step, purpose: 'meaning' }} />
                    <div className="kc-row">
                      {!beginner && (
                        <button
                          className="kc-plain"
                          aria-pressed={translate}
                          onClick={() => setTranslate(!translate)}
                        >
                          <Languages />
                          {translate ? 'Hide' : 'Translate'}
                        </button>
                      )}
                      {course === 'ml' && (translate || beginner) && (
                        <button
                          className="kc-plain"
                          title="Change translation language"
                          onClick={() => update((g) => ({ ...g, language: language === 'en' ? 'ta' : 'en' }))}
                        >
                          <Languages />
                          {language === 'en' ? 'தமிழ்' : 'English'}
                        </button>
                      )}
                    </div>
                  </div>
                  <b lang={game.course}>{prompt.ml}</b>
                  {(beginner || guided || translate) && <i>{prompt.roman}</i>}
                  {(beginner || translate) && <p lang={language}>{prompt[language]}</p>}
                  <Listen audio={audio} text={prompt.ml} disabled={busy} />
                </section>
                <section className="kc-you">
                  <div className="kc-row kc-prompt-title">
                    <small>{showExample ? 'Your turn · suggested reply' : 'Your turn'}</small>
                    <ToolButton tab={0} label="How do I say this?" disabled={busy} className="kc-say"
                      help={{ mission: index, step, purpose: 'reply' }} />
                  </div>
                  {(showExample || guided) && (
                    <p lang={language} className="kc-meaning">
                      {turn.reply[language]}
                    </p>
                  )}
                  {showExample ? (
                    <>
                      <b lang={game.course}>{turn.reply.ml}</b>
                      <i>{turn.reply.roman}</i>
                      <div className="kc-row">
                        <Listen audio={audio} text={turn.reply.ml} short disabled={busy} />
                        <button
                          className="kc-example"
                          disabled={busy}
                          onClick={() => {
                            cancel()
                            setError('')
                            setTranscript('')
                            setText(turn.reply.ml)
                            field.current?.focus()
                          }}
                        >
                          Use example <ArrowRight />
                        </button>
                      </div>
                    </>
                  ) : beginner && independent ? (
                    <>
                      <p>{index === 0 && step < 2
                        ? 'Recall the team’s order. Check the slip if you need it.'
                        : paper && step === 0 ? paper.question : 'Try answering in your own words.'}</p>
                      <button className="kc-example" disabled={busy} onClick={() => setHint(true)}>
                        <Lightbulb /> Reveal reply
                      </button>
                    </>
                  ) : guided ? (
                    <>
                      <b lang={game.course}>{turn.reply.ml.split(' ')[0]}…</b>
                      <p>{turn.tip}</p>
                      <button className="kc-example" onClick={() => {
                        cue('hint')
                        setHint(true)
                      }}>
                        <Lightbulb /> Reveal reply
                      </button>
                    </>
                  ) : (
                    <>
                      <p>Reply in {languageName}. Switch to Guided for a sentence starter.</p>
                      <button
                        className="kc-example"
                        disabled={!game.hints}
                        onClick={() => {
                          if (!game.hints || spent) return
                          cue('hint')
                          update((g) => ({ ...g, hints: Math.max(0, g.hints - 1) }))
                          setSpent(true)
                        }}
                      >
                        <Lightbulb /> Use a hint · {game.hints} left
                      </button>
                    </>
                  )}
                </section>
              </div>
              <section className="kc-bottom">
                <div className="kc-stage">
                  <Kili size={65} mood={mood} scarf={game.scarf} flower={game.accessory === 'bloom'} />
                  <div>
                    <strong role="status">{error === unavailable && service.issue ? service.issue : error || (failedAudio ? audio.message : status)}
                      {recording && <> · <RecordingDuration/></>}
                      {audio.muted && !phase && !error ? ' · Voice muted' : ''}
                    </strong>
                    {recording ? (
                      <div role="img" aria-label="Microphone waveform" className="kc-wave">
                        {levels.map((level, i) => (
                          <i key={i} style={{ height: Math.max(3, level * 0.33) }} />
                        ))}
                      </div>
                    ) : (
                      <p>
                        {error || failedAudio
                          ? 'No attempt was recorded. You can try again or type your reply.'
                          : live
                            ? transcript
                              ? 'Correct the text if needed. Send it when you’re ready.'
                              : 'Record sends up to 15 seconds of audio to Sarvam for transcription. Only text and feedback enter your history.'
                            : 'Voice is off. Type your reply and press Send for scripted practice.'}
                      </p>
                    )}
                  </div>
                </div>
                {pending ? (
                  <div className="kc-options">
                    <button onClick={cancel}>Cancel</button>
                    {!audio.playing && (
                      <>
                        <button className="kc-main" onClick={() => playReply(pending)}>
                          <Volume2 />
                          Retry audio
                        </button>
                        <button onClick={typing}>
                          <Keyboard />
                          Continue with text
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        void run(false)
                      }}
                    >
                      {live && (
                        <button
                          type="button"
                          className={recording ? 'kc-stop' : 'kc-mic'}
                          disabled={busy && !recording}
                          onClick={() => (recording ? stopMic.current?.() : void run(true))}
                        >
                          {recording ? (
                            <>
                              <Square />
                              Stop
                            </>
                          ) : (
                            <>
                              <Mic />
                              {error ? 'Retry recording' : 'Record'}
                            </>
                          )}
                        </button>
                      )}
                      <input
                        ref={field}
                        aria-label="Your reply"
                        placeholder={transcript ? 'Edit transcript' : `Type in ${languageName} or Roman letters`}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        maxLength={240}
                        disabled={busy}
                      />
                      {busy ? (
                        <button type="button" onClick={(event) => {
                          event.preventDefault()
                          cancel()
                        }}>
                          Cancel
                        </button>
                      ) : (
                        <button
                          type="submit"
                          className="kc-main"
                          disabled={!hasUtterance(text)}
                          aria-label="Send reply"
                        >
                          <Send />
                          <span>Send</span>
                        </button>
                      )}
                    </form>
                    {live && (error || failedAudio) && (
                      <div className="kc-options kc-recover">
                        <button
                          onClick={() => {
                            setError('')
                            void audio.speak(turn.reply.ml)
                          }}
                        >
                          <Headphones />
                          Listen to example
                        </button>
                        <button onClick={typing}>
                          <Keyboard />
                          Type instead
                        </button>
                      </div>
                    )}
                  </>
                )}
                {tip && (
                  <div className="kc-tip">
                    <Lightbulb />
                    {tip}
                  </div>
                )}
              </section>
            </>
          )}
          <div className="kc-links">
            {!!words.length && (showExample || !!answer) && (
              <button
                className="kc-plain"
                disabled={saved}
                onClick={() => {
                  const now = Date.now()
                  update((g) => words.reduce((value, word) => studyWord(value, word.id, undefined, now), g))
                }}
              >
                <Bookmark /> {saved ? 'In vocabulary' : 'Save vocabulary'}
              </button>
            )}
            {!answer && (
              <button className="kc-plain" disabled={busy} onClick={ask}>
                <Lightbulb />
                Ask Kili
              </button>
            )}
            {!answer && <ToolButton tab={2} disabled={busy} label="Useful phrases" className="kc-plain"
              help={{ mission: index, step, purpose: 'phrases' }} />}
            {!!records.length && (
              <details>
                <summary>Conversation history ({records.length})</summary>
                {records.map(({ entry, response }, i) => (
                  <div key={i}>
                    <p>
                      {mission.npc} · {entry.prompt}
                    </p>
                    <p>
                      You · {entry.reply}
                      {entry.score !== undefined && ' · ' + entry.score + '/100'}
                    </p>
                    <p>
                      {mission.npc} · {response.ml}
                    </p>
                  </div>
                ))}
              </details>
            )}
            {live && !answer && (error || failedAudio) && (
              <button className="kc-plain" onClick={offline}>
                Practise offline
              </button>
            )}
            {!live && !answer && onRetryVoice && (
              <button className="kc-plain" disabled={retrying} onClick={retryVoice}>
                <Mic />
                {retrying ? 'Checking…' : 'Retry voice practice'}
              </button>
            )}
          </div>
        </>
      )}
    </dialog>
  )
}
