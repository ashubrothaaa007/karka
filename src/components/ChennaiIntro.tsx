import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Headphones, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { getFocus, startSpeech, subscribeFocus, voiceMuted } from '../audio/focus'
import { subscribeSound } from '../audio/preferences'
import { destinations, type Course } from '../data/destinations'
import { welcomeCaption, welcomes, type Welcome } from '../data/narration/welcomes'
import '../styles/chennai-intro.css'

const languages = ['english', 'local'] as const
type Language = typeof languages[number]
const failure = 'Couldn’t play the welcome. You can read it below.'

export function CityIntro({ course, unit }: { course: Course; unit?: number }) {
  const welcome = welcomes[course]
  if (!welcome || (unit !== undefined && !welcome.prompts[unit])) return null
  return <Player key={course + '/' + unit} course={course} welcome={welcome}
    prompt={unit === undefined ? undefined : welcome.prompts[unit]} />
}

function Player({ course, welcome, prompt }: { course: Course; welcome: Welcome; prompt?: string }) {
  const { city, name, native } = destinations[course]
  const labels = {
    english: { lang: 'en', name: 'English', label: 'English' },
    local: { lang: course === 'od' ? 'or' : course, name, label: native },
  }
  const muted = useSyncExternalStore(subscribeSound, voiceMuted, voiceMuted)
  const recording = useSyncExternalStore(subscribeFocus, getFocus, getFocus) === 'recording'
  const disabled = muted || recording
  const [silent, setSilent] = useState(false)
  const [caption, setCaption] = useState('')
  const [active, setActive] = useState<Language>()
  const [paused, setPaused] = useState<Language>()
  const [message, setMessage] = useState('')
  const offset = useRef(0)
  const media = useRef<HTMLAudioElement | null>(null)
  const stop = useRef<(() => void) | null>(null)

  useEffect(() => {
    const pause = () => stop.current?.()
    const hide = () => { if (document.hidden) pause() }
    window.addEventListener('pagehide', pause)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.removeEventListener('pagehide', pause)
      document.removeEventListener('visibilitychange', hide)
      pause()
    }
  }, [])

  function play(language: Language, restart = false) {
    const resume = !restart && paused === language ? offset.current : 0
    stop.current?.()
    if (active === language && !restart) return
    if (typeof Audio === 'undefined') return setMessage(failure)
    const track = welcome[language]
    const player = new Audio()
    // Use the media clock so buffering, seeking and resuming never advance
    // the subtitles independently of the recording.
    const sync = () => setCaption(welcomeCaption(track, player.currentTime))
    function finish(keep: boolean, issue = '') {
      if (stop.current !== pause) return
      stop.current = null
      media.current = null
      offset.current = keep ? player.currentTime : 0
      if (keep) sync()
      player.onended = player.onerror = player.onloadedmetadata = null
      player.ontimeupdate = player.onseeked = player.onpause = null
      player.pause()
      player.removeAttribute('src')
      player.load()
      focus?.release()
      setPaused(keep ? language : undefined)
      setActive(undefined)
      setMessage(issue)
    }
    const pause = () => finish(true)
    const failed = () => finish(false, failure)
    const focus = startSpeech(pause)
    if (!focus) return setMessage('Finish recording and turn on voice sound to listen.')
    stop.current = pause
    media.current = player
    player.muted = silent
    setCaption(welcomeCaption(track, resume))
    setMessage('')
    setActive(language)
    setPaused(undefined)
    player.onerror = failed
    player.onended = () => finish(false)
    player.onpause = () => { if (!player.ended) pause() }
    player.ontimeupdate = player.onseeked = sync
    player.onloadedmetadata = () => { if (resume && resume < player.duration) player.currentTime = resume }
    focus.attach(player)
    player.src = track.url
    void player.play().catch(failed)
  }

  const current = active ?? paused
  const playable = !!welcome.english.url && !!welcome.local.url
  return <section className="chennai-intro" aria-label={city + ' introduction'}>
    {playable && <div className="ci-row">
      <b><Headphones size={17}/> Kili’s welcome · {Math.round(welcome.seconds)}s</b>
      <div className="ci-buttons">
        {languages.map(id => {
          const verb = active === id ? 'Pause' : paused === id ? 'Resume' : 'Play'
          const Icon = active === id ? Pause : Play
          return <button type="button" key={id} disabled={disabled} data-playing={active === id}
            aria-label={verb + ' ' + labels[id].name + ' introduction'} onClick={() => play(id)}>
            <Icon size={15}/><span lang={labels[id].lang}>{labels[id].label}</span>
          </button>
        })}
        {current && <button type="button" disabled={disabled} aria-label="Restart introduction"
          onClick={() => play(current, true)}><RotateCcw size={16}/></button>}
        <button type="button" disabled={disabled} aria-label={(silent ? 'Unmute' : 'Mute') + ' introduction'}
          onClick={() => {
            if (media.current) media.current.muted = !silent
            setSilent(!silent)
          }}>{silent ? <VolumeX size={17}/> : <Volume2 size={17}/>}</button>
      </div>
    </div>}
    {prompt && <div className="ci-prompt">{playable ? prompt : prompt.replace(/^Listen for /, 'Find ')}</div>}
    {current && <div className="ci-caption" lang={labels[current].lang}>{caption}</div>}
    {playable && (disabled || message) && <div role="status">{muted ? 'Voice muted' : recording ? 'Finish recording to listen.' : message}</div>}
    <details>
      <summary>{playable ? 'Read the welcome' : 'Read Kili’s welcome in English and ' + name}</summary>
      {languages.map(id => <div key={id} lang={labels[id].lang}>
        {welcome[id].cues.map(([, text]) => text).join(' ')}
      </div>)}
      {playable && <div className="ci-credit">{welcome.credit}</div>}
    </details>
  </section>
}
