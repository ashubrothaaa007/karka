import { ActivityLink } from './ActivityLink'
import { useEffect, useRef, useState } from 'react'
import { Check, Keyboard, Mic, Square } from 'lucide-react'
import { hasUtterance } from '../../supabase/functions/tea/contract'
import { destinations } from '../data/destinations'
import { inStory, matchesTurn, routeMissions } from '../data/missions'
import { recordAttempt, type HistoryEntry } from '../services/game'
import type { StudyProps } from '../services/study'
import { capture } from '../services/recording'
import { evaluate, getTip, recordingIssue, replyIssue, transcribe, unavailable, voiceIssue } from '../services/voice'
import { RecordingDuration } from './RecordingDuration'
import { RetryVoice, useVoiceStatus } from './VoiceStatus'
import { Listen, useStudyAudio } from './StudyAudio'
import { Kili } from './Art'
import { cue } from '../audio/cues'
import { Feedback } from './Conversation'

type Props = Pick<StudyProps, 'game' | 'update'> & { index: number; step: number; finish: () => void }
type Action = 'record' | 'evaluate' | 'tip'

export function Rehearsal(props: Props) {
  return <Practice key={[props.game.course, props.index, props.step].join('/')} {...props} />
}

function Practice({ game, update, index, step, finish }: Props) {
  const { language, live, course } = game
  const languageName = destinations[course].name
  const turn = routeMissions(game)[index].turns[step]
  const story = inStory(game, index)
  const audio = useStudyAudio(live, index, course)
  const service = useVoiceStatus()
  const [text, setText] = useState('')
  const [recorded, setRecorded] = useState('')
  const [feedback, setFeedback] = useState<HistoryEntry>()
  const [phase, setPhase] = useState('')
  const [error, setError] = useState('')
  const [tip, setTip] = useState('')
  const [level, setLevel] = useState(0)
  const request = useRef<AbortController | null>(null)
  const stop = useRef<(() => void) | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const busy = !!phase
  const recording = phase === 'Listening'

  function cancel() {
    request.current?.abort()
    request.current = null
    stop.current = null
    setPhase('')
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) cancel()
    }
    window.addEventListener('pagehide', cancel)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.removeEventListener('pagehide', cancel)
      document.removeEventListener('visibilitychange', hide)
      cancel()
    }
  }, [])

  async function run(action: Action) {
    if (request.current || (action === 'record' && !live)) return
    audio.stop()
    setError('')
    request.current = new AbortController()
    const { signal } = request.current
    try {
      if (action === 'record') {
        setPhase('Requesting microphone')
        setLevel(0)
        const clip = await capture(
          signal,
          (end) => {
            if (signal.aborted) return
            stop.current = end
            setPhase('Listening')
          },
          setLevel,
          () => setPhase('Preparing recording'),
        )
        if (signal.aborted) return
        setPhase('Processing your speech')
        const value = (await transcribe(clip, signal, course)).trim()
        if (signal.aborted) return
        if (!hasUtterance(value)) throw Error()
        setText(value)
        setRecorded(value)
      } else if (action === 'tip') {
        setTip('Kili is thinking…')
        const hint = live ? await getTip(index, step, signal, language, course, story) : turn.tip
        if (!signal.aborted) {
          cue('hint')
          setTip(hint)
        }
      } else {
        const reply = text.trim()
        const issue = replyIssue(reply, course)
        if (issue) {
          setError(issue)
          return
        }
        setPhase('Preparing feedback')
        const result = live ? await evaluate(index, step, reply, [], signal, game.difficulty, course, story) : undefined
        if (signal.aborted) return
        const entry: HistoryEntry = {
          time: Date.now(),
          mission: index,
          source: 'practice',
          story,
          step,
          prompt: turn.owner.ml,
          reply,
          live,
          spoken: !!result && recorded === reply,
          transcript: recorded || undefined,
          passed: result ? result.intent === 'met' : matchesTurn(turn, reply),
          score: result?.score,
          ratings: result?.ratings,
          assessment: result,
          feedback: result ? (language === 'ta' ? result.explanationTa : result.explanationEn) : turn.tip,
        }
        cue(entry.passed ? 'correct' : 'incorrect')
        setFeedback(entry)
        update((g) => recordAttempt(g, entry))
      }
    } catch (cause) {
      if (signal.aborted) return
      if (action === 'tip') setTip(voiceIssue(cause, 'Kili couldn’t get a new tip.') + ' ' + turn.tip)
      else setError(action === 'record' ? recordingIssue(cause) : voiceIssue(cause, unavailable))
    } finally {
      if (!signal.aborted) {
        request.current = null
        stop.current = null
        setPhase('')
      }
    }
  }

  if (feedback)
    return (
      <Feedback
        game={game}
        entry={feedback}
        mission={index}
        step={step}
        audio={audio}
        retry={() => {
          audio.stop()
          request.current?.abort()
          request.current = null
          setTip('')
          setFeedback(undefined)
          setText('')
          setRecorded('')
        }}
        next={finish}
        nextLabel="Finish practice"
        ask={() => void run('tip')}
        tip={tip}
      />
    )

  return (
    <div className="ks-rehearsal">
      <Kili
        size={100}
        scarf={game.scarf}
        flower={game.accessory === 'bloom'}
        mood={
          recording
            ? 'listening'
            : busy
              ? 'thinking'
              : audio.playbackStarted
                ? 'speaking'
                : error
                  ? 'concerned'
                  : 'encouraging'
        }
      />
      <p className="ks-label">{live ? 'Speaking practice' : 'Offline practice'}</p>
      <h3>{turn.goal}</h3>
      <b lang={game.course} className="ks-example">
        {turn.reply.ml}
      </b>
      <p>
        <i>{turn.reply.roman}</i>
      </p>
      <p lang={language}>{turn.reply[language]}</p>
      <Listen audio={audio} text={turn.reply.ml} disabled={busy} />
      <p role="status">{audio.message}</p>
      <form
        className="ks-respond"
        onSubmit={(e) => {
          e.preventDefault()
          void run('evaluate')
        }}
      >
        <p>
          {live
            ? 'Sarvam processes your recording and reply. Review the text before sending.'
            : 'Say the phrase aloud, then type it from memory. Offline practice checks a set of sample replies.'}
        </p>
        <div className="ks-actions">
          {live && (
            <button
              type="button"
              className="ks-btn"
              disabled={busy && !recording}
              onClick={() => (recording ? stop.current?.() : void run('record'))}
            >
              {recording ? (
                <>
                  <Square /> Stop
                </>
              ) : (
                <>
                  <Mic /> {error ? 'Retry recording' : 'Record'}
                </>
              )}
            </button>
          )}
          {busy && <button className="ks-btn" type="button" onClick={cancel}>Cancel</button>}
          <input
            ref={input}
            aria-label={`Type or edit your ${languageName} reply`}
            maxLength={240}
            placeholder={`${languageName} or Roman letters`}
            disabled={busy}
            value={text}
            onChange={(e) => { setText(e.target.value); setError('') }}
          />
          <button type="submit" className="ks-btn ks-bright" disabled={!hasUtterance(text) || busy}>
            <Check /> Check reply
          </button>
        </div>
        {recording && <meter aria-label="Microphone level" max="100" value={level} />}
        <p role="status">{error || (busy ? phase + '…' : recorded && 'Edit the transcript if needed.')}
          {recording && <> <RecordingDuration/></>}
        </p>
        {!live && !busy && <RetryVoice/>}
        {error && live && (
          <div className="ks-actions">
            <button
              type="button"
              className="ks-btn"
              onClick={() => {
                setError('')
                input.current?.focus()
              }}
            >
              <Keyboard /> Type instead
            </button>
            <button
              type="button"
              className="ks-btn"
              onClick={() => {
                setError('')
                setRecorded('')
                service.offline()
              }}
            >
              Continue offline
            </button>
          </div>
        )}
      </form>
      <ActivityLink id="talk" disabled={busy}/>
    </div>
  )
}
