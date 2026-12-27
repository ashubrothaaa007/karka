import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Mic, RotateCcw, Send, Square, Volume2, X } from 'lucide-react'
import { meetsGoal, type Answer, type Exchange } from '../../supabase/functions/tea/contract'
import { tea } from '../data/tea'
import { advance, type Progress } from '../services/storage'
import { capture } from '../services/recording'
import { recordingIssue, reply, synthesize, transcribe, voiceIssue } from '../services/voice'
import { RecordingDuration } from './RecordingDuration'
import { startSpeech, voiceMuted } from '../audio/focus'

type Props = {
  progress: Progress
  update: (patch: Partial<Progress>) => void
  leave: () => void
  demo: () => void
}

type Phase = 'Ready' | 'Requesting microphone' | 'Recording' | 'Preparing recording' | 'Transcribing' | 'Thinking' | 'Preparing audio' | 'Speaking'

export default function VoiceLesson({ progress, update, leave, demo }: Props) {
  const { step, language } = progress
  const turn = tea[step]
  const [text, setText] = useState('')
  const [history, setHistory] = useState<Exchange[]>([])
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [last, setLast] = useState<Answer | null>(null)
  const [phase, setPhase] = useState<Phase>('Ready')
  const [error, setError] = useState('')
  const [level, setLevel] = useState(0)
  const [slow, setSlow] = useState(false)
  const [review, setReview] = useState(false)
  const active = useRef<AbortController | null>(null)
  const player = useRef<HTMLAudioElement | null>(null)
  const speech = useRef<ReturnType<typeof startSpeech>>(undefined)
  const stopMic = useRef<(() => void) | null>(null)
  const audioCache = useRef(new Map<string, string>())
  const current = answer ?? last ?? turn.owner
  const success = answer && meetsGoal(step, text, answer)
  const busy = phase !== 'Ready'
  const audioBusy = phase === 'Speaking' || phase === 'Preparing audio'

  function cancel() {
    active.current?.abort()
    active.current = null
    const audio = player.current
    if (audio) {
      audio.onplaying = audio.onended = audio.onerror = null
      audio.pause()
    }
    player.current = null
    speech.current?.release()
    speech.current = undefined
    stopMic.current = null
  }
  useEffect(() => {
    function interrupt() {
      cancel()
      setPhase('Ready')
    }
    const hidden = () => { if (document.hidden) interrupt() }
    window.addEventListener('pagehide', interrupt)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('pagehide', interrupt)
      document.removeEventListener('visibilitychange', hidden)
      cancel()
    }
  }, [])

  function begin(next: Phase) {
    cancel()
    const operation = new AbortController()
    active.current = operation
    setError('')
    setPhase(next)
    return operation.signal
  }

  function fail(signal: AbortSignal, cause: unknown, mic = false) {
    if (signal.aborted) return
    setError(mic ? recordingIssue(cause) : voiceIssue(cause, 'Please try again.'))
    setPhase('Ready')
  }

  async function speak(line: string) {
    const signal = begin('Preparing audio')
    const end = (message = '') => {
      if (signal.aborted) return
      cancel()
      setError(message)
      setPhase('Ready')
    }
    const session = startSpeech(reason => end(reason === 'muted' ? 'Voice muted'
      : reason === 'timeout' ? 'Playback timed out. Try Replay.' : ''))
    if (!session) return end(voiceMuted() ? 'Voice muted' : '')
    speech.current = session
    try {
      const cache = audioCache.current
      // The legacy Biju lesson teaches Malayalam. "language" selects only
      // the coaching language, never the spoken language.
      const url = cache.get(line) ?? await synthesize(line, signal, undefined, 'ml')
      if (signal.aborted) return
      if (cache.size >= 8) cache.delete(cache.keys().next().value!)
      cache.set(line, url)
      const audio = new Audio(url)
      player.current = audio
      session.attach(audio)
      audio.playbackRate = slow ? .75 : 1
      audio.onplaying = () => { if (!signal.aborted) setPhase('Speaking') }
      audio.onended = () => end()
      audio.onerror = () => { cache.delete(line); end('Playback failed. Try Replay.') }
      await audio.play()
    } catch (cause) { end(voiceIssue(cause, 'Allow sound and tap Replay to hear Biju.')) }
  }

  async function record() {
    if (busy) return
    const signal = begin('Requesting microphone')
    try {
      const recording = await capture(signal, stop => {
        stopMic.current = stop
        setPhase('Recording')
      }, setLevel, () => setPhase('Preparing recording'))
      if (signal.aborted) return
      setPhase('Transcribing')
      const transcript = await transcribe(recording, signal, 'ml')
      if (!signal.aborted) {
        setText(transcript)
        setReview(true)
        setPhase('Ready')
      }
    } catch (cause) { fail(signal, cause, true) }
  }

  async function submit() {
    if (busy || !text.trim()) return
    const signal = begin('Thinking')
    try {
      const result = await reply(step, text.trim(), history, signal)
      if (signal.aborted) return
      setAnswer(result)
      setReview(false)
      void speak(result.ml)
    } catch (cause) { fail(signal, cause) }
  }

  function reset(next: boolean) {
    cancel()
    if (answer && next && success) {
      setHistory(previous => [...previous, { learner: text.trim(), biju: answer.ml }])
      setLast(answer)
      update(advance(progress))
    }
    setPhase('Ready')
    setAnswer(null)
    setText('')
    setError('')
    setReview(false)
  }

  return (
    <section className="lesson voice">
      <div className="flex items-center justify-between">
        <strong>Live voice · {step + 1} of {tea.length}</strong>
        <button className="icon" aria-label="Leave lesson" onClick={leave}><X size={20} /></button>
      </div>
      <progress value={step} max={tea.length} aria-label="Completed turns" />
      <h2>{turn.goal}</h2>
      <div className="my-3 rounded-2xl bg-[#eff5dc] p-4">
        <strong className="block text-xs uppercase tracking-widest">Biju · Shopkeeper</strong>
        <b lang="ml" className="text-xl">{current.ml}</b>
        <p>{current.roman}</p>
        <p lang={language}>{current[language]}</p>
        <div className="mt-2 flex items-center gap-4 text-sm font-extrabold">
          <button disabled={busy && !audioBusy} onClick={() => {
            if (audioBusy) { cancel(); setPhase('Ready') }
            else void speak(current.ml)
          }}>{audioBusy ? <Square size={16} /> : <Volume2 size={18} />}{audioBusy ? 'Stop audio' : 'Replay'}</button>
          <label className="flex items-center gap-1"><input type="checkbox" checked={slow} onChange={event => {
            setSlow(event.target.checked)
            if (player.current) player.current.playbackRate = event.target.checked ? .75 : 1
          }} /> Slow</label>
        </div>
      </div>
      <div role="status" className="mb-2 text-sm font-bold">
        {busy && <p>{phase}… {phase === 'Recording' && <RecordingDuration/>}</p>}
        {error && <p className="text-red-800">{error}</p>}
      </div>
      {answer ? (
        <>
          <p><strong>You</strong> · {text}</p>
          <div className="my-3 rounded-xl bg-amber-50 p-3">
            <strong>{success ? 'Goal reached' : 'Try this phrase'}</strong>
            <p lang="ml">{answer.suggestion}</p>
            <p>{answer.suggestionRoman}</p>
            <p className="my-2" lang={language}>{language === 'ta' ? answer.explanationTa : answer.explanationEn}</p>
            <button disabled={busy} onClick={() => speak(answer.suggestion)}><Volume2 size={16} /> Hear suggestion</button>
          </div>
          <div className="flex gap-4">
            {success && <button className="primary" onClick={() => reset(true)}>
              {step === tea.length - 1 ? 'Finish' : 'Next'} <ArrowRight size={18} />
            </button>}
            <button onClick={() => reset(false)}><RotateCcw size={16} /> Retry</button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm">Record up to 15 seconds. Sarvam processes your audio and submitted text. Review the transcript before sending.</p>
          {phase === 'Recording' && <meter aria-label="Microphone level" value={level} max={100} className="mt-2 w-full" />}
          <div className="my-3 flex items-center gap-4">
            {phase === 'Recording'
              ? <button className="primary" onClick={() => stopMic.current?.()}><Square size={16} /> Stop recording</button>
              : <button className="primary" disabled={busy} onClick={record}><Mic size={19} /> Record</button>}
            {busy && !audioBusy ? <button onClick={() => { cancel(); setPhase('Ready') }}>Cancel</button> :
              <button disabled={busy} onClick={() => { setText(turn.reply.ml); setReview(false) }}>Use example</button>}
          </div>
          {review && <p className="mb-1 text-sm font-bold">Review your transcript</p>}
          <form className="flex gap-2" onSubmit={event => { event.preventDefault(); void submit() }}>
            <input className="min-w-0 flex-1 rounded-xl border border-green-900/30 px-3"
              aria-label="Your reply" placeholder="Type or edit your reply" value={text} maxLength={240}
              disabled={busy} onChange={event => setText(event.target.value)} />
            <button className="icon" disabled={busy || !text.trim()} aria-label="Send reply"><Send size={18} /></button>
          </form>
        </>
      )}
      {history.length > 0 && <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-bold">Previous turns</summary>
        {history.map((entry, index) => <div key={index} className="mt-2"><p>You · {entry.learner}</p><p>Biju · {entry.biju}</p></div>)}
      </details>}
      <button className="mt-5 text-sm underline" onClick={demo}>Practise offline with scripted replies</button>
    </section>
  )
}
