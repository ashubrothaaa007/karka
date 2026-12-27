import { destinations } from '../data/destinations'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { RotateCcw, Snail, Square, Volume2 } from 'lucide-react'
import { synthesize, voiceIssue } from '../services/voice'
import type { KiliSession } from '../services/kiliSession'
import { nativeText, type VoiceTarget } from '../../supabase/functions/tea/contract'
import { startSpeech, voiceMuted } from '../audio/focus'
import { subscribeSound } from '../audio/preferences'

// A browser's list of installed speakers can be empty on first access. Wait
// briefly for voiceschanged without guessing a language from the default voice.
async function deviceVoice(code: string, localOnly: boolean, signal: AbortSignal) {
  const engine = window.speechSynthesis
  if (!engine) return
  if (!engine.getVoices().length) {
    await new Promise<void>(resolve => {
      const done = () => {
        clearTimeout(timer)
        engine.removeEventListener('voiceschanged', done)
        signal.removeEventListener('abort', done)
        resolve()
      }
      const timer = setTimeout(done, 750)
      engine.addEventListener('voiceschanged', done, { once: true })
      signal.addEventListener('abort', done, { once: true })
    })
  }
  signal.throwIfAborted()
  const voices = engine.getVoices().filter(v => (!localOnly || v.localService)
    && v.lang.toLowerCase().split(/[-_]/)[0] === code)
  return voices.find(v => v.lang.replace('_', '-').toLowerCase() === code + '-in') ?? voices[0]
}

export function useStudyAudio(live: boolean, mission: number | undefined, course: VoiceTarget | 'en', localOnly = false) {
  const language = course === 'en' ? 'English' : destinations[course].name
  const muted = useSyncExternalStore(subscribeSound, voiceMuted, voiceMuted)
  const [playing, setPlaying] = useState('')
  const [message, setMessage] = useState('')
  const [playbackStarted, setPlaybackStarted] = useState(false)
  const stop = useRef<(() => void) | null>(null)
  const cache = useRef(new Map<string, string>())

  useEffect(() => {
    setMessage('')
    const interrupt = () => stop.current?.()
    const hide = () => {
      if (document.hidden) interrupt()
    }
    window.addEventListener('pagehide', interrupt)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.removeEventListener('pagehide', interrupt)
      document.removeEventListener('visibilitychange', hide)
      interrupt()
    }
  }, [live, mission, course, localOnly])

  async function speak(text: string, slow = false, onReady?: () => void,
    observe?: (audio: HTMLAudioElement) => () => void, session?: KiliSession) {
    // A muted NPC can still present an approved reply as text. Keep the
    // separate playbackStarted flag reserved for actual listening exercises.
    if (voiceMuted()) {
      stop.current?.()
      setMessage('')
      onReady?.()
      return
    }
    const request = new AbortController()
    const { signal } = request
    let audio: HTMLAudioElement | undefined
    let native: SpeechSynthesisUtterance | undefined
    let started = false
    let releaseObserver: (() => void) | undefined
    const begin = () => {
      if (signal.aborted || started) return
      started = true
      if (audio && observe) {
        try { releaseObserver = observe(audio) }
        catch { /* Mouth animation is optional. Playback still counts. */ }
      }
      setPlaybackStarted(true)
      setMessage(`Playing ${language}…`)
      onReady?.()
    }
    const done = (error = '') => {
      if (signal.aborted) return
      request.abort()
      try { releaseObserver?.() } catch { /* Still release the audio session. */ }
      if (audio) {
        audio.onplaying = audio.onended = audio.onerror = null
        audio.pause()
      }
      if (native) {
        native.onstart = native.onend = native.onerror = null
        window.speechSynthesis.cancel()
      }
      stop.current = null
      setMessage(error)
      setPlaying('')
      setPlaybackStarted(false)
      speech?.release()
    }
    const speech = startSpeech(reason => {
      done(reason === 'timeout' ? 'Playback timed out. Try again.' : '')
      if (reason === 'muted' && !started) onReady?.()
    })
    if (!speech) return
    stop.current = () => done()
    setPlaying(text)
    setMessage('Preparing audio…')
    const failure = (cause?: unknown) => {
      if (signal.aborted) return
      const blocked = (cause instanceof Error && cause.name === 'NotAllowedError')
        || (typeof SpeechSynthesisErrorEvent !== 'undefined' && cause instanceof SpeechSynthesisErrorEvent && cause.error === 'not-allowed')
      const detail = blocked ? 'Allow sound in this browser, then tap Listen or Replay.'
        : voiceIssue(cause, 'Try again or read the pronunciation guide.')
      done('Playback unavailable. ' + detail)
    }
    try {
      if (!nativeText(text, course)) return failure()
      if (!live) {
        const code = course === 'od' ? 'or' : course
        const voice = await deviceVoice(code, localOnly, signal)
        if (signal.aborted) return
        if (!voice) return done(`No ${language} voice is available on this device. Read the pronunciation guide or retry voice practice.`)
        const line = new SpeechSynthesisUtterance(text)
        line.voice = voice
        line.lang = voice.lang
        line.rate = slow ? 0.7 : 1
        line.onstart = begin
        line.onend = () => done()
        line.onerror = failure
        native = line
        speech.attach(line)
        window.speechSynthesis.speak(line)
        return
      }
      // Allow a superseded play request (including a development effect
      // remount) to release focus before dispatching any billable synthesis.
      await Promise.resolve()
      if (signal.aborted) return
      const key = (session?.id ?? '') + course + '/' + mission + '/' + text
      const url = cache.current.get(key) ?? (await synthesize(text, signal, mission, course, session))
      if (signal.aborted) return
      if (!cache.current.has(key) && cache.current.size >= 12) cache.current.delete(cache.current.keys().next().value!)
      cache.current.set(key, url)
      audio = new Audio(url)
      speech.attach(audio)
      audio.playbackRate = slow ? 0.72 : 1
      audio.onplaying = begin
      audio.onended = () => done()
      audio.onerror = () => {
        if (!signal.aborted) cache.current.delete(key)
        failure()
      }
      await audio.play().catch(failure)
    } catch (cause) {
      failure(cause)
    }
  }
  return {
    playing,
    playbackStarted,
    muted,
    message: muted ? 'Voice muted' : message,
    speak,
    stop: () => {
      stop.current?.()
      setMessage('')
    },
  }
}

export function Listen({
  audio,
  text,
  short = false,
  disabled,
}: {
  audio: ReturnType<typeof useStudyAudio>
  text: string
  short?: boolean
  disabled?: boolean
}) {
  const busy = audio.playing === text
  return (
    <div className="ks-actions">
      <button
        type="button"
        className="ks-btn ks-bright"
        onClick={() => (busy ? audio.stop() : void audio.speak(text))}
        disabled={disabled}
      >
        {busy ? (
          <>
            <Square /> Stop
          </>
        ) : (
          <>
            <Volume2 /> Listen
          </>
        )}
      </button>
      {!short && (
        <button type="button" className="ks-btn" disabled={disabled} onClick={() => void audio.speak(text)}>
          <RotateCcw /> Replay
        </button>
      )}
      <button
        type="button"
        className="ks-btn"
        disabled={disabled}
        onClick={() => void audio.speak(text, true)}
      >
        <Snail /> Slow
      </button>
    </div>
  )
}
