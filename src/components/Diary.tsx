import { useEffect, useRef, useState } from 'react'
import { BookOpen, Check, Mic, Play, Square } from 'lucide-react'
import { maxAudioSeconds } from '../../supabase/functions/tea/contract'
import { destinations, type Course } from '../data/destinations'
import { assistanceReady, dictate } from '../services/assistance'
import { changeDiary, noteLength, noteLimit, readDiary } from '../services/diary'
import { wordPractice, type WordPractice } from '../services/wordPractice'
import { voiceIssue } from '../services/voice'
import { RecordingDuration } from './RecordingDuration'

export function Diary({ target }: { target: Course }) {
  const [open, setOpen] = useState(false)
  return <>
    <button aria-expanded={open} onClick={() => setOpen(!open)}>
      <BookOpen /> {open ? 'Close learning diary' : 'Learning diary'}
    </button>
    {open && <Notebook key={target} target={target} />}
  </>
}

export function Notebook({ target }: { target: Course }) {
  const [notes, setNotes] = useState(() => readDiary(target))
  const [deleting, confirm] = useState<number>()
  const [draft, setDraft] = useState('')
  const [message, tell] = useState('')
  const [ready, enable] = useState<boolean>()
  const [probe, retry] = useState(0)
  const [problem, report] = useState('')
  const [consent, allow] = useState(false)
  const [phase, setPhase] = useState<WordPractice | 'sending'>('idle')
  const upload = useRef<AbortController | null>(null)
  const clip = useRef<Blob | null>(null)
  const [audio] = useState(() => wordPractice(next => {
    if (next === 'permission' || next === 'error' || next === 'playbackError') {
      // Consent for a discarded or unplayable recording never carries forward.
      clip.current = null
      allow(false)
    }
    setPhase(next)
  }, blob => { clip.current = blob }, report))

  function discardAudio() {
    upload.current?.abort()
    upload.current = null
    audio.clear()
    report('')
    clip.current = null
    allow(false)
    setPhase('idle')
  }

  useEffect(() => {
    const request = new AbortController()
    void assistanceReady(request.signal, probe > 0)
      .then(flags => { if (!request.signal.aborted) enable(flags.dictate) })
      .catch(() => { if (!request.signal.aborted) enable(false) })
    const hide = () => { if (document.hidden) discardAudio() }
    window.addEventListener('pagehide', discardAudio)
    document.addEventListener('visibilitychange', hide)
    return () => {
      request.abort()
      window.removeEventListener('pagehide', discardAudio)
      document.removeEventListener('visibilitychange', hide)
      discardAudio()
    }
  }, [audio, probe])

  async function send() {
    if (!ready || phase !== 'ready' || !clip.current || !consent || upload.current) return
    const request = new AbortController()
    upload.current = request
    setPhase('sending')
    tell('')
    try {
      const result = await dictate(clip.current, target, request.signal)
      if (request.signal.aborted) return
      discardAudio()
      setDraft(result.text)
      tell(result.degraded ? 'Only a raw transcript came back. Check it before saving.' : 'Check the transcript before saving.')
    } catch (cause) {
      if (request.signal.aborted) return
      upload.current = null
      allow(false)
      setPhase('ready')
      tell('Couldn’t transcribe. ' + voiceIssue(cause, 'Try again later, or discard the clip and type.'))
    }
  }

  function save(remove?: number) {
    const next = changeDiary(target, remove == null ? { add: draft } : { remove })
    confirm(undefined)
    if (!next) {
      tell('Couldn’t update this diary. Check browser storage and try again.')
      return
    }
    setNotes(next)
    if (remove == null) setDraft('')
    tell(remove == null ? 'Note saved on this browser.' : 'Note deleted.')
  }

  const preview = phase === 'ready' || phase === 'playing'
  const recording = phase === 'recording'
  const failed = phase === 'error' || phase === 'playbackError'
  const idle = phase === 'idle' || failed
  const full = notes?.length === noteLimit
  const course = destinations[target]
  return <section className="ku-entry" aria-label="Learning diary">
    <h3>What did you learn in {course.city}?</h3>
    <small>Ungraded. Saved text stays in this browser, visible to anyone using this profile. It won’t sync.</small>
    {idle ? <>
      <textarea aria-label="Diary note" placeholder="Today I learned how to…" maxLength={noteLength}
        autoComplete="off" value={draft} onChange={e => { setDraft(e.target.value); tell('') }} />
      <div className="ku-row">
        {ready && !draft && <button onClick={() => { tell(''); void audio.record() }}>
          <Mic /> Record note · {maxAudioSeconds}s
        </button>}
        <button className="ku-cta" disabled={!draft.trim() || !notes || full} onClick={() => save()}>
          <Check /> Save note
        </button>
        {draft && <button onClick={() => { setDraft(''); tell(''); discardAudio() }}>Discard note</button>}
      </div>
      {!notes && <p role="alert">This browser’s diary can’t be read. Your saved notes are unchanged.</p>}
      {full && <small>Diary full. Delete a note to make room.</small>}
      {ready === false && <>
        <small>Voice notes are unavailable. You can still type a note.</small>
        <button onClick={() => { enable(undefined); retry(n => n + 1) }}>Retry dictation</button>
      </>}
      {ready === undefined && <small role="status">Checking dictation…</small>}
      {ready && !draft && <small>Record in English or {course.name}. Listen on this device before deciding whether to send.</small>}
      {failed && <p role="alert">{phase === 'error'
        ? 'No clear recording. ' + problem
        : 'Couldn’t play the clip. Record again or type.'}</p>}
    </> : <>
      <p role="status">{recording ? <>Recording… <RecordingDuration/></> : phase === 'permission' ? 'Allow microphone access to begin.'
        : phase === 'processing' ? 'Preparing your clip…' : phase === 'sending' ? 'Transcribing…'
        : phase === 'playing' ? 'Playing on this device…' : 'Your clip is ready.'}</p>
      {preview && problem && <p role="alert">{problem}</p>}
      {preview && <label className="ku-consent">
        <input type="checkbox" checked={consent} onChange={e => allow(e.target.checked)} />
        <span>I agree to send this clip to Sarvam for transcription. Sarvam may retain it. Avoid personal details.</span>
      </label>}
      <div className="ku-row">
        {recording && <button onClick={audio.stop}><Square /> Stop recording</button>}
        {preview && <>
          {phase === 'playing' ? <button onClick={audio.stop}><Square /> Stop preview</button>
            : <button onClick={audio.play}><Play /> Preview clip</button>}
          <button className="ku-cta" disabled={!consent || phase !== 'ready'} onClick={send}>Send to Sarvam</button>
        </>}
        <button onClick={() => { discardAudio(); tell('') }}>
          {phase === 'sending' ? 'Cancel and discard' : preview ? 'Discard clip' : 'Cancel recording'}
        </button>
      </div>
    </>}
    {message && <p className="ku-note" role="status">{message}</p>}
    {notes?.map(note => <article key={note.time}>
      <div className="ku-row">
        <small>{new Date(note.time).toLocaleString()}</small>
        {deleting === note.time ? <>
          <button onClick={() => save(note.time)}>Confirm deletion</button>
          <button onClick={() => confirm(undefined)}>Keep</button>
        </> : <button onClick={() => confirm(note.time)}>Delete note</button>}
      </div>
      <p>{note.text}</p>
    </article>)}
  </section>
}
