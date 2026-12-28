import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight, BookOpen, Captions, Check, Clock, Languages, Lightbulb, MapPin,
  Pause, Play, RotateCcw, Snail, Square, Star, Volume2,
} from 'lucide-react'
import { storyMission, storyOrder, storyPapers } from '../../supabase/functions/tea/story'
import { cue } from '../audio/cues'
import { startSpeech } from '../audio/focus'
import { cityRounds, shortFilm, type CityActivity, type ScriptLine } from '../data/cityArcade'
import { destinations, type Course } from '../data/destinations'
import { matchesTurn, type Line } from '../data/missions'
import { relatedPhrases, retryHint } from '../services/assistance'
import { dubPosition, validDub, type FilmDub } from '../services/cinema'
import type { Game } from '../services/game'
import { shuffle } from '../services/study'
import { translate } from '../services/tools'
import { Scene, Illustration } from './CityArcadeArt'
import { useStudyAudio } from './StudyAudio'
import { useLanguageTools } from './VoiceStatus'
import '../styles/city-arcade.css'

type Props = { game: Game; id: CityActivity; onWin: (perfect: boolean) => void }
type Film = ReturnType<typeof shortFilm>
type Audio = ReturnType<typeof useStudyAudio>

// Only the explicit, post-review publish command can supply a local track.
// Empty builds have no network lookup, fallback asset or provider job.
const sheets = import.meta.glob<FilmDub>('../data/dubs/*.json', { import: 'default' })
const recordings = import.meta.glob<string>('../data/dubs/*.wav', { query: '?url', import: 'default' })

function LineCard({ line, course, meaning = true }: { line: ScriptLine; course: Course; meaning?: boolean }) {
  return <div className="ca-line">
    <strong lang={destinations[course].locale}>{line.native}</strong>
    <i>{line.roman}</i>
    {meaning && <span>{line.meaning}</span>}
  </div>
}

function Playback({ audio, text, onStart }: { audio: Audio; text: string; onStart?: () => void }) {
  const busy = audio.playing === text
  return <>
    <div className="ca-tools">
      <button className="ca-primary" disabled={audio.muted}
        onClick={() => busy ? audio.stop() : void audio.speak(text, false, onStart)}>
        {busy ? <><Square /> Stop</> : <><Volume2 /> Listen</>}
      </button>
      <button disabled={audio.muted} onClick={() => void audio.speak(text, false, onStart)}><RotateCcw /> Replay</button>
      <button disabled={audio.muted} onClick={() => void audio.speak(text, true, onStart)}><Snail /> Slow</button>
    </div>
    {audio.message && <p className="ca-note" role="status">{audio.message}</p>}
  </>
}

function Script({ film, course, subtitles }: { film: Film; course: Course; subtitles: boolean }) {
  return <ol className="ca-dialogue">{film.frames.map((line, i) =>
    <li key={i}><b>{i + 1} · {line.speaker}</b><LineCard line={line} course={course} meaning={subtitles} /></li>,
  )}</ol>
}

function Cinema({ game, film, start }: { game: Game; film: Film; start: () => void }) {
  const { course } = game
  const [frame, setFrame] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [reading, setReading] = useState(false)
  const [subtitles, setSubtitles] = useState(game.difficulty !== 'Immersive')
  const [finished, setFinished] = useState(false)
  const [dub, setDub] = useState<{ sheet: FilmDub; url: string }>()
  const [dubPlaying, setDubPlaying] = useState(false)
  const [dubTime, setDubTime] = useState(0)
  const [notice, setNotice] = useState('')
  const stopDub = useRef<(() => void) | null>(null)
  const line = film.frames[frame]
  const audio = useStudyAudio(game.live, line.speaker === 'Kili' ? undefined : film.mission, course)

  useEffect(() => {
    const path = '../data/dubs/' + course
    const sheet = sheets[path + '.json']
    const recording = recordings[path + '.wav']
    if (!sheet || !recording) return
    let active = true
    const pause = () => stopDub.current?.()
    const hide = () => { if (document.hidden) pause() }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', pause)
    void Promise.all([sheet(), recording()]).then(([sheet, url]) => {
      if (active && validDub(sheet, course, film) && new URL(url, location.href).origin === location.origin)
        setDub({ sheet, url })
    }).catch(() => { if (active) setNotice('The local dub could not load. You can play or read the story.') })
    return () => {
      active = false
      pause()
      window.removeEventListener('pagehide', pause)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [course, film])

  function playDub(restart = false) {
    if (!dub || course !== dub.sheet.course) return
    stopDub.current?.()
    audio.stop()
    const player = new Audio()
    const close = (error = '') => {
      if (stopDub.current !== cancel) return
      stopDub.current = null
      player.onended = player.ontimeupdate = player.onerror = player.onloadedmetadata = null
      player.pause()
      player.removeAttribute('src')
      player.load()
      focus?.release()
      setDubPlaying(false)
      setNotice(error)
    }
    const cancel = () => close()
    const focus = startSpeech(reason => close(reason === 'timeout' ? 'Playback timed out. Try again.' : ''))
    if (!focus) { setNotice('Check your voice volume and stop any active recording first.'); return }
    stopDub.current = cancel
    const begin = restart || finished ? 0 : dubTime
    const sync = (seconds: number) => {
      setDubTime(seconds)
      setFrame(dubPosition(dub.sheet, seconds).frame)
    }
    setPlaying(false)
    setReading(false)
    setFinished(false)
    setDubPlaying(true)
    setNotice('')
    sync(begin)
    const failed = () => close('The local dub could not play. Retry or use Play story.')
    player.onerror = failed
    player.onloadedmetadata = () => {
      if (!Number.isFinite(player.duration) || Math.abs(player.duration - dub.sheet.duration) > .25) return failed()
      if (begin) player.currentTime = begin
    }
    player.ontimeupdate = () => sync(player.currentTime)
    player.onended = () => { close(); setFinished(true); setDubTime(dub.sheet.duration) }
    focus.attach(player)
    player.src = dub.url
    void player.play().catch(failed)
  }

  useEffect(() => {
    if (!playing) return
    const hide = () => { if (document.hidden) setPlaying(false) }
    document.addEventListener('visibilitychange', hide)
    const timer = window.setTimeout(() => {
      if (frame < film.frames.length - 1) setFrame(frame + 1)
      else { setPlaying(false); setFinished(true) }
    }, 5000)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [playing, frame, film.frames.length])

  function play(restart: boolean) {
    stopDub.current?.()
    setDubTime(0)
    setNotice('')
    audio.stop()
    if (restart || finished) { setFrame(0); setFinished(false) }
    setReading(false)
    setPlaying(true)
  }

  const caption = dub && dubPlaying ? dubPosition(dub.sheet, dubTime).text : undefined
  return <div className="ca-wrap ca-film">
    <div className="ca-art">
      <div className="ca-tag"><MapPin /> {film.place}</div>
      <Scene game={game} id="cinema" film={film} frame={frame} stage={0}
        mood={finished ? 'celebrating' : line.speaker === 'Kili' ? 'speaking' : 'listening'} />
      <div className="ca-filmstrip">{film.frames.map((_, i) =>
        <span className={i <= frame ? 'ca-lit' : ''} key={i} />)}</div>
      <div className="ca-tools">
        {!dubPlaying && <button className="ca-primary" onClick={() => playing ? setPlaying(false) : play(false)}>
          {playing ? <><Pause /> Pause</> : <><Play /> {finished ? 'Play again' : frame ? 'Resume' : 'Play story'}</>}
        </button>}
        {dub && <button disabled={audio.muted} onClick={() => dubPlaying ? stopDub.current?.() : playDub()}>
          {dubPlaying ? <><Pause /> Pause dub</> : <><Volume2 /> {dubTime && !finished ? 'Resume dub' : 'Play reviewed dub'}</>}
        </button>}
        <button onClick={() => dubPlaying || dubTime ? playDub(true) : play(true)}><RotateCcw /> {dubPlaying || dubTime ? 'Replay dub' : 'Replay'}</button>
        <button className="ca-read" aria-pressed={reading} onClick={() => {
          stopDub.current?.(); audio.stop(); setPlaying(false); setReading(!reading)
        }}><BookOpen /> {reading ? 'Back to scenes' : 'Read story'}</button>
        <button aria-pressed={subtitles} onClick={() => setSubtitles(!subtitles)}>
          <Captions /> {subtitles ? 'Hide' : 'Show'} English
        </button>
      </div>
      {notice && <p role="status">{notice}</p>}
    </div>
    <div className="ca-card">
      <div className="ca-tag">Kili’s short films · {film.frames.length * 5} seconds</div>
      <h3>{film.title}</h3>
      <p>{film.scene}</p>
      {reading ? <Script film={film} course={course} subtitles={subtitles} /> : <>
        <div className="ca-speech" aria-live="polite">
          <b>{line.speaker} · {frame + 1} / {film.frames.length}</b>
          {caption === undefined ? <LineCard course={course} line={line} meaning={subtitles} /> :
            <div className="ca-line"><strong lang={dub?.sheet.locale}>{caption}</strong>
              {caption && subtitles && <span>{line.meaning}</span>}</div>}
        </div>
        {!playing && !dubPlaying && <Playback audio={audio} text={line.native} />}
      </>}
      {(finished || reading) && <button className="ca-quiz ca-primary" onClick={start}>Try three questions <ArrowRight /></button>}
    </div>
  </div>
}

function Receipt({ game, stage }: { game: Game; stage: number }) {
  const { course } = game
  const { quantity, sugar, extra } = game.adventure?.order ?? storyOrder(course)
  const cups = stage ? quantity : quantity === 2 ? 3 : 2
  const customer = storyMission(course, 4).npc
  return <div className="ca-slip">
    <strong>{customer}’s {game.adventure?.order ? 'saved ' : ''}order</strong>
    {storyPapers(course)[4]!.lines.map((line, i) =>
      <div key={i} className={i === stage ? 'ca-highlight' : ''}>
        <span lang={destinations[course].locale}>{line.native}</span>
        {i < stage ? <Check /> : <span>{i === stage ? 'Fix next' : 'Waiting'}</span>}
      </div>)}
    <p>{stage === 3 ? 'Delivered to ' + customer : 'On the tray'} · {cups} cups · {stage > 1 ? sugar : 'Extra sugar'} · {stage === 3 ? extra : 'Apple'}</p>
  </div>
}

const instructions = {
  auto: 'Choose what to say to the driver.',
  bridge: 'Match the meaning to build a bridge.',
  catch: 'Listen or open the captions, then choose a picture.',
  order: 'Match the tray to the order slip.',
  cinema: 'What happened in the story?',
}
const finish = {
  auto: 'You got Kili to the shop!', bridge: 'Kili made it across!', catch: 'You caught all three!',
  order: 'The right order, delivered!', cinema: 'You followed the whole story!',
}
const levels = ['Single word', 'Quantity', 'Instruction']
const timeLimit = 15

function Challenge({ game, id, film, onWin }: Props & { film?: Film }) {
  const { course, live } = game
  const canTranslate = useLanguageTools() && live
  const locale = destinations[course].locale
  const rounds = useMemo(() => cityRounds(course, id).map(round => ({
    ...round, choices: shuffle(round.answers),
  })), [course, id])
  const [step, setStep] = useState(0)
  const [correct, setCorrect] = useState(false)
  const [mistakes, setMistakes] = useState(0)
  const [selected, setSelected] = useState('')
  const [perfect, setPerfect] = useState(true)
  const [clue, setClue] = useState('')
  const [phrase, setPhrase] = useState('')
  const [unmatched, setUnmatched] = useState(false)
  const [related, setRelated] = useState<Line[]>()
  const [translation, setTranslation] = useState('')
  const [pending, setPending] = useState(false)
  const [help, setHelp] = useState(false)
  const [captions, setCaptions] = useState(false)
  const [heard, setHeard] = useState(false)
  const [timed, setTimed] = useState(false)
  const [seconds, setSeconds] = useState(timeLimit)
  const audio = useStudyAudio(live, undefined, course)
  const won = useRef(false)
  const request = useRef<AbortController | null>(null)
  const question = useRef<HTMLHeadingElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const round = rounds[step]
  const stage = step + Number(correct)
  const last = step === rounds.length - 1
  const caught = id !== 'catch' || heard || captions
  const guided = mistakes >= 3

  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    if (correct) nextButton.current?.focus()
    else if (step) question.current?.focus()
  }, [correct, step])
  // A challenge clock is optional. It only runs after a caption or audible
  // playback. Timeouts and unavailable audio never count as a missed answer.
  useEffect(() => {
    if (!timed || !caught || correct || !seconds || audio.playing) return
    const timer = window.setTimeout(() => setSeconds(seconds - 1), 1000)
    return () => clearTimeout(timer)
  }, [timed, caught, correct, seconds, audio.playing])

  function startRequest() {
    request.current?.abort()
    request.current = new AbortController()
    return request.current.signal
  }

  async function assist() {
    if (help || related || translation) return setHelp(!help)
    setHelp(true)
    if (!live || (id !== 'auto' && !canTranslate)) {
      if (id === 'auto') setRelated(rounds.filter(r => r !== round).map(r => r.turn!.reply))
      else setTranslation(round.example.native)
      return
    }
    const signal = startRequest()
    setPending(true)
    try {
      if (id === 'auto') {
        const nearby = await relatedPhrases(course, 1, step, signal, true)
        if (!signal.aborted) setRelated(nearby)
      } else {
        const text = await translate(round.prompt, course, 'fromEnglish', signal)
        if (!signal.aborted) setTranslation(text)
      }
    } catch {
      if (signal.aborted) return
      if (id === 'auto') setRelated(rounds.filter(r => r !== round).map(r => r.turn!.reply))
      else setTranslation(round.example.native)
    } finally {
      if (!signal.aborted) setPending(false)
    }
  }

  function answer(value: string, typed = false) {
    if (correct || !caught || won.current) return
    // Embedding neighbours and machine translations are study aids only.
    const valid = round.turn ? matchesTurn(round.turn, value) : value === round.answers[0].label
    if (!valid && typed) {
      setUnmatched(true)
      return
    }
    setSelected(value)
    setUnmatched(false)
    if (valid) {
      audio.stop()
      setCorrect(true)
      cue(last ? 'celebrate' : 'correct')
    } else {
      cue('hint')
      setPerfect(false)
      setMistakes(n => n + 1)
      if (id === 'order' && live && !mistakes) {
        const signal = startRequest()
        void retryHint(course, 4, step, signal, true)
          .then(text => { if (!signal.aborted) setClue(text) })
          .catch(() => { /* The local tip is already visible. */ })
      }
    }
  }

  function advance() {
    if (!correct || won.current) return
    request.current?.abort()
    audio.stop()
    if (last) {
      won.current = true
      onWin(perfect)
      return
    }
    setStep(step + 1)
    setCorrect(false)
    setMistakes(0)
    setSelected('')
    setClue('')
    setHelp(false)
    setTranslation('')
    setRelated(undefined)
    setPending(false)
    setCaptions(false)
    setHeard(false)
    setSeconds(timeLimit)
    setPhrase('')
  }

  const frame = film?.checks[step][0]
  const target = round.example
  return <div className={'ca-wrap ca-' + id}>
    <div className="ca-art">
      <div className="ca-meter" aria-label={stage + ' of 3 checkpoints'}>
        {[1, 2, 3].map(n => <span key={n} className={n <= stage ? 'ca-lit' : ''}>
          {n <= stage ? <Check /> : n}
        </span>)}
        <b>{stage} / 3</b>
      </div>
      <Scene game={game} id={id} stage={stage} film={film} frame={frame}
        mood={correct ? 'celebrating' : audio.playbackStarted ? 'speaking' : mistakes ? 'encouraging' : 'curious'} />
      {id === 'order' && <Receipt game={game} stage={stage} />}
      {id === 'auto' && <div className="ca-speech">
        <b>{storyMission(course, 1).npc} · {destinations[course].city}</b>
        <LineCard course={course} line={{
          native: round.turn!.owner.ml, roman: round.turn!.owner.roman, meaning: round.turn!.owner.en,
        }} meaning={game.difficulty !== 'Immersive'} />
      </div>}
      {id === 'catch' && !correct && <>
        <Playback audio={audio} text={target.native} onStart={() => setHeard(true)} />
        <div className="ca-tools">
          <button aria-pressed={captions} className="ca-captions" onClick={() => setCaptions(!captions)}>
            <Captions /> {captions ? 'Hide captions' : 'Show captions'}
          </button>
          <button aria-pressed={timed} onClick={() => { setTimed(!timed); setSeconds(timeLimit) }}>
            <Clock /> {timed ? 'Turn off timer' : 'Try a 15s timer'}
          </button>
          {timed && <span role="timer">{seconds ? seconds + 's' : 'Take your time. Keep trying!'}</span>}
        </div>
        {captions && <LineCard course={course} line={target} meaning={false} />}
      </>}
      {film && <details><summary>Read {film.title}</summary><Script film={film} course={course} subtitles /></details>}
      {(id === 'auto' || id === 'bridge') && <div className="ca-helpbox">
        <button className="ca-help" aria-expanded={help} disabled={pending} onClick={() => void assist()}>
          {id === 'auto' ? <BookOpen /> : <Languages />}
          {pending ? 'Looking up phrases…' : help ? 'Hide help' : id === 'auto' ? 'Find related phrases' :
            canTranslate ? 'Translate with Kili' : 'See a course example'}
        </button>
        {help && related?.map(line => <div className="ca-related" key={line.ml}>
          <strong lang={locale}>{line.ml}</strong><span>{line.en}</span>
        </div>)}
        {help && translation && <div className="ca-related">
          <strong lang={locale}>{translation}</strong>
          {translation !== target.native && <span>Another local phrasing · <b lang={locale}>{target.native}</b></span>}
        </div>}
      </div>}
    </div>
    <div className="ca-card">
      <div className="ca-tag">{id === 'catch' ? levels[step] : film?.title ?? destinations[course].landmark} · {step + 1} of 3</div>
      <h3 ref={question} tabIndex={-1}>{round.prompt}</h3>
      <p>{instructions[id]}</p>
      <div className="ca-choices" key={step}>
        {round.choices.map((choice, i) => {
          const picked = correct ? choice === round.answers[0] : selected === choice.label
          return <button className={'ca-option' + (picked ? correct ? ' ca-right' : ' ca-retry' : '')}
            disabled={correct || !caught} key={choice.label} onClick={() => answer(choice.label)}>
            {choice.picture ? <Illustration course={course} choice={choice} /> :
              <span className="ca-letter" aria-hidden="true">{picked && correct ? <Check /> : 'ABC'[i]}</span>}
            <strong lang={id === 'catch' || id === 'cinema' ? 'en' : locale}>{choice.label}</strong>
            {guided && choice === round.answers[0] && !correct && <Lightbulb aria-label="Try this example" />}
          </button>
        })}
      </div>
      {id === 'bridge' && !correct && <details key={step}>
        <summary>Type a phrase instead</summary>
        <div className="ca-type">
          <input aria-label="Your translation" maxLength={260} value={phrase}
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && phrase.trim()) answer(phrase, true) }}
            onChange={e => { setPhrase(e.target.value); setUnmatched(false) }} />
          <button disabled={!phrase.trim()} onClick={() => answer(phrase, true)}>Check</button>
        </div>
        {unmatched && <p role="status">That wording is outside my phrase list. Try a choice above. No attempt used.</p>}
      </details>}
      <div aria-live="polite">
        {!correct && mistakes > 0 && <div className="ca-tip">
          <b><Lightbulb /> {guided ? 'Try it with Kili' : 'Kili’s clue · Try ' + (mistakes + 1) + ' of 3'}</b>
          {guided ? <LineCard course={course} line={target} /> :
            mistakes === 1 ? clue || round.clue : <p>{target.roman} · {target.meaning}</p>}
        </div>}
        {correct && <div className="ca-success">
          <b><Star fill="currentColor" /> {last ? finish[id] : 'That’s it!'}</b>
          <LineCard course={course} line={target} />
          <button className="ca-next ca-primary" ref={nextButton} onClick={advance}>
            {last ? 'Finish' : 'Continue'} <ArrowRight />
          </button>
        </div>}
      </div>
    </div>
  </div>
}

export default function CityArcade(props: Props) {
  const { game, id } = props
  const [quiz, setQuiz] = useState(false)
  const film = useMemo(() => id === 'cinema' ? shortFilm(game.course) : undefined, [game.course, id])
  if (film && !quiz) return <Cinema key={game.course} game={game} film={film} start={() => setQuiz(true)} />
  return <Challenge {...props} film={film} />
}
