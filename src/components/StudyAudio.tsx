import { destinations } from '../data/destinations'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { RotateCcw, Snail, Square, Volume2 } from 'lucide-react'
import { synthesize } from '../services/voice'
import { nativeText, type VoiceTarget } from '../../supabase/functions/tea/contract'
import { startSpeech, voiceMuted } from '../audio/focus'
import { subscribeSound } from '../audio/preferences'

export function useStudyAudio(live: boolean, mission?: number, course: VoiceTarget | 'en' = 'ml') {
  const language = course === 'en' ? 'English' : destinations[course].name
  const muted = useSyncExternalStore(subscribeSound, voiceMuted, voiceMuted)
  const [playing, setPlaying] = useState('')
  const [message, setMessage] = useState('')
  const [playbackStarted, setPlaybackStarted] = useState(false)
  const stop = useRef<(() => void) | null>(null)
  const cache = useRef(new Map<string, string>())

  useEffect(() => {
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
  }, [live, mission, course])

  async function speak(text: string, slow = false, onReady?: () => void) {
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
    const begin = () => {
      if (signal.aborted || started) return
      started = true
      setPlaybackStarted(true)
      setMessage(`Playing ${language}…`)
      onReady?.()
    }
    const done = (error = '') => {
      if (signal.aborted) return
      request.abort()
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
    const failure = () => done('Playback unavailable. Try again or read the pronunciation guide.')
    try {
      if (!nativeText(text, course)) return failure()
      if (!live) {
        const code = course === 'od' ? 'or' : course
        const voices = window.speechSynthesis?.getVoices().filter((v) => v.lang.toLowerCase().split(/[-_]/)[0] === code)
        const voice = voices?.find((v) => v.lang.replace('_', '-').toLowerCase() === code + '-in') ?? voices?.[0]
        if (!voice) return done(`${language} audio is unavailable. Follow the pronunciation guide instead.`)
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
      const key = course + '/' + mission + '/' + text
      const url = cache.current.get(key) ?? (await synthesize(text, signal, mission, course))
      if (signal.aborted) return
      if (cache.current.size >= 12) cache.current.delete(cache.current.keys().next().value!)
      cache.current.set(key, url)
      audio = new Audio(url)
      speech.attach(audio)
      audio.playbackRate = slow ? 0.72 : 1
      audio.onplaying = begin
      audio.onended = () => done()
      audio.onerror = failure
      await audio.play().catch(failure)
    } catch {
      failure()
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
