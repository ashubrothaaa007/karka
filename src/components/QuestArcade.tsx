import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, Check, Lightbulb, Mic, ScanLine, Square } from 'lucide-react'
import { cue } from '../audio/cues'
import { destinations } from '../data/destinations'
import { matchesTurn } from '../data/missions'
import type { Game } from '../services/game'
import { assistanceReady, dictate } from '../services/assistance'
import { crystal, detectiveClue, interpretOrder, magicOrder } from '../services/quests'
import { capture } from '../services/recording'
import { matchesPaper, paperSample, paperText, readPage, translate } from '../services/tools'
import { evaluate, recordingIssue, replyIssue, transcribe, voiceIssue } from '../services/voice'
import { hasUtterance, sourceLimit, type Assessment } from '../../supabase/functions/tea/contract'
import { storyPapers } from '../../supabase/functions/tea/story'
import { Chest, Crystal, Table } from './QuestArt'
import { Listen, useStudyAudio } from './StudyAudio'
import { RecordingDuration } from './RecordingDuration'
import { RetryVoice, useLanguageTools } from './VoiceStatus'
import '../styles/quest-arcade.css'

type Props = { game: Game; id: 'magic' | 'glass' | 'detective'; onWin: (perfect: boolean) => void }
type Round = { game: Game; round: number; next: (mistakes: number) => void }

// One operation per challenge. Cancelling a recording, a scan, or an upload
// never submits an answer. Ignore late results after skip, hide or course change.
function useTask() {
  const task = useRef<AbortController | null>(null)
  const [phase, setPhase] = useState('')
  const [error, showError] = useState('')
  function cancel() {
    task.current?.abort()
    task.current = null
    setPhase('')
  }
  useEffect(() => {
    const hide = () => { if (document.hidden) cancel() }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', cancel)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', cancel)
      cancel()
    }
  }, [])
  async function run(name: string, work: (signal: AbortSignal) => Promise<void>, fallback?: string) {
    if (task.current) return
    const current = new AbortController()
    task.current = current
    setPhase(name)
    showError('')
    try { await work(current.signal) }
    catch (e) {
      if (!current.signal.aborted)
        showError(fallback ? voiceIssue(e, fallback) : recordingIssue(e))
    } finally {
      if (current === task.current) {
        task.current = null
        setPhase('')
      }
    }
  }
  return { phase, run, cancel, setPhase, error, showError }
}

function Attempts({ errors }: { errors: number }) {
  return <span className="kq-tries">{errors >= 3 ? 'Guided practice' :
    <>{3 - errors} {errors === 2 ? 'try' : 'tries'} before guidance</>}</span>
}

function SpeechGame({ game, round, next, magic }: Round & { magic: boolean }) {
  const { course } = game
  const city = destinations[course]
  const fruit = round === 1
  const order = magicOrder(course, fruit)
  const { turn, mission, step, place } = crystal(course, game.difficulty, round)
  const [dictation, setDictation] = useState<boolean>()
  const [practiceOffline, setOffline] = useState(false)
  const live = game.live && !practiceOffline
  const ready = magic ? dictation === true : live
  const [clip, keep] = useState<Blob>()
  const [consent, allow] = useState(false)
  const [text, edit] = useState('')
  const [level, meter] = useState(0)
  const stop = useRef<(() => void) | null>(null)
  const [notice, tell] = useState('')
  const [errors, miss] = useState(0)
  const [example, reveal] = useState(false)
  const [assessment, show] = useState<Assessment>()
  const [counts, serve] = useState([0, 0])
  const [won, solve] = useState(false)
  const { phase, run, cancel, setPhase, error, showError } = useTask()
  const audio = useStudyAudio(live, magic ? undefined : mission, course)
  const busy = !!phase
  const recording = phase === 'Recording'
  const native = magic ? order.native : turn.reply.ml
  const roman = magic ? order.roman : turn.reply.roman
  const title = magic ? order.request : turn.reply.en
  const guided = errors >= 3

  useEffect(() => {
    const check = new AbortController()
    if (magic && game.live) void assistanceReady(check.signal).then(flags => {
      if (!check.signal.aborted) setDictation(flags.dictate)
    }).catch(() => { if (!check.signal.aborted) setDictation(false) })
    else if (magic) setDictation(false)
    return () => check.abort()
  }, [magic, game.live])

  useEffect(() => {
    const drop = () => { stop.current = null; keep(undefined); allow(false) }
    const hide = () => { if (document.hidden) drop() }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', drop)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', drop)
      stop.current = null
    }
  }, [])

  function change(value: string) {
    edit(value)
    show(undefined)
    serve([0, 0])
    showError('')
    tell('')
  }

  function record() {
    audio.stop()
    tell('')
    allow(false)
    meter(0)
    void run('Requesting microphone', async signal => {
      const wav = await capture(signal, finish => {
        stop.current = finish
        setPhase('Recording')
      }, meter, () => setPhase('Preparing clip'))
      signal.throwIfAborted()
      stop.current = null
      keep(wav)
    })
  }

  function upload() {
    if (!clip || !consent || !ready) return
    allow(false)
    void run('Transcribing', async signal => {
      const result = magic ? await dictate(clip, course, signal)
        : { text: await transcribe(clip, signal, course), degraded: false }
      signal.throwIfAborted()
      if (!hasUtterance(result.text)) throw Error()
      keep(undefined)
      change(result.text)
      tell((result.degraded ? 'Raw transcript. ' : '') + 'Check the words and correct them before confirming.')
    }, 'Couldn’t read the clip clearly. Retry, or discard the recording and type your reply.')
  }

  function check() {
    if (busy || clip || won) return
    const issue = replyIssue(text, course)
    if (issue) return showError(issue)
    audio.stop()
    tell('')
    void run('Checking your reply', async signal => {
      let correct = false
      if (magic) {
        const result = interpretOrder(course, fruit, text)
        serve(result?.amounts ?? [0, 0])
        correct = !!result?.correct
        tell(correct ? 'Just right! Look at what you ordered.' : result
          ? 'Count what arrived. Check both amounts, then try again.'
          : 'Start with a number, then an item. Use only the two items above.')
      } else if (live) {
        const result = await evaluate(mission, step, text.trim(), [], signal, game.difficulty, course, true)
        signal.throwIfAborted()
        show(result)
        correct = result.intent === 'met'
        tell(correct ? 'You cleared the crystal!' : 'The crystal is still standing. Try a different phrase.')
      } else {
        correct = matchesTurn(turn, text)
        tell(correct ? 'You cleared the crystal!' : 'That didn’t match a practice reply. ' + turn.tip)
      }
      if (correct) {
        solve(true)
        cue(magic ? 'treat' : 'correct')
      } else {
        miss(n => n + 1)
        cue('encourage')
      }
    }, 'Couldn’t check this reply. Retry or switch to offline practice. You still have all your remaining tries.')
  }

  const scene = { game, won, listening: recording, thinking: busy && !recording }
  return <>
    {magic ? <Table {...scene} foods={order.foods} counts={counts} /> : <Crystal {...scene}/>}
    <div className="kq-content">
      <div className="kq-meta">
        <span>{magic ? fruit ? 'Fruit basket' : city.city + ' breakfast' : place}</span>
        {!won && <Attempts errors={errors}/>}
      </div>
      <p>{magic ? 'Help Kili order in ' : 'Say this in '}{city.name}</p>
      <h2>{title}</h2>
      {magic ? <p className="kq-words">{order.guide}</p>
        : <p className="kq-words">Reply to <strong lang={course === 'od' ? 'or' : course}>{turn.owner.ml}</strong> · {turn.owner.en}</p>}
      {magic && counts.some(Boolean) && <p role="status">You ordered {counts[0]} × {order.terms[0].split('|')[0]} · {counts[1]} × {order.terms[1].split('|')[0]}</p>}
      {!won && <>
        {!clip && !busy && <div className="kq-row">
          {!guided && <button aria-expanded={example} onClick={() => reveal(!example)}>
            <Lightbulb/>{example ? 'Hide example' : 'Show example'}
          </button>}
          <Listen audio={audio} text={native} short/>
        </div>}
        {audio.message && <small role="status">{audio.message}</small>}
        {!clip && !busy && (example || guided) && <div className="kq-guide">
          <strong lang={course === 'od' ? 'or' : course}>{native}</strong>
          <i>{roman}</i>
          <button onClick={() => change(native)}>Use example</button>
        </div>}
        {!busy && !clip && <>
          <textarea aria-label={magic ? 'Your order' : 'Your answer'} autoComplete="off" maxLength={240} rows={2}
            placeholder={city.name + ' or Roman letters'} value={text} onChange={e => change(e.target.value)}/>
          <div className="kq-row">
            {ready && <button className="kq-record" onClick={record}><Mic/> Record</button>}
            <button disabled={!hasUtterance(text)} className="kq-primary" onClick={check}>
              <Check/>{magic ? 'Confirm order' : 'Check answer'}
            </button>
          </div>
          <small>{magic
            ? (ready ? 'You choose whether to send a recording. ' : dictation === undefined
              ? 'Checking dictation… ' : 'Voice orders unavailable. Type your order. ') +
              'Only the items and quantities count.'
            : live ? 'Sarvam checks the words you submit. No mission progress will change.'
              : 'Offline practice · Checks course examples and known variations.'}</small>
          {magic && dictation === false && <button onClick={() => void run('Checking dictation', async signal => {
            const flags = await assistanceReady(signal, true)
            signal.throwIfAborted()
            setDictation(flags.dictate)
            if (!flags.dictate) tell('Dictation is still unavailable. Complete your order by typing.')
          })}>Retry dictation</button>}
          {!magic && game.live && practiceOffline && <button onClick={() => setOffline(false)}>Resume voice practice</button>}
          {!game.live && <RetryVoice/>}
        </>}
        {clip && !busy && <>
          <label className="kq-consent"><input type="checkbox" checked={consent} onChange={e => allow(e.target.checked)}/>
            Send this recording to Sarvam for transcription. Sarvam may retain it. Avoid personal details.</label>
          <div className="kq-row">
            <button className="kq-primary" disabled={!consent} onClick={upload}>Transcribe</button>
            <button onClick={() => { keep(undefined); allow(false); showError('') }}>Discard recording</button>
          </div>
        </>}
        {busy && <div className="kq-row" role="status">
          {phase}… {recording && <>
            <RecordingDuration/>
            <meter aria-label="Microphone level" max={100} value={level}/>
            <button className="kq-primary" onClick={() => stop.current?.()}><Square/> Stop</button>
          </>}
          <button onClick={() => { cancel(); stop.current = null; keep(undefined); allow(false) }}>Cancel</button>
        </div>}
        {error && <p role="alert">{error}</p>}
        {error && live && !magic && !clip && !busy && <button onClick={() => {
          setOffline(true); showError(''); audio.stop()
        }}>Practise offline</button>}
      </>}
      {notice && <p role="status" className={'kq-status' + (won ? ' right' : '')}>{notice}</p>}
      {assessment && <div className="kq-guide">
        <b>{assessment.score} / 100 · Practice feedback</b>
        <p>{assessment.meaningEn}</p>
        <p>{game.language === 'ta' && course === 'ml' ? assessment.explanationTa : assessment.explanationEn}</p>
        {assessment.missingEn && <p>{assessment.missingEn}</p>}
        <strong lang={course === 'od' ? 'or' : course}>{assessment.suggestion}</strong>
        <i>{assessment.suggestionRoman}</i>
      </div>}
      {won && <button className="kq-primary" onClick={() => next(errors)}>
        {round ? 'Finish challenge' : magic ? 'Pack a fruit basket' : 'Next crystal'}<ArrowRight/>
      </button>}
    </div>
  </>
}

function Detective({ game, onWin }: Omit<Props, 'id'>) {
  const { course } = game
  const tools = useLanguageTools() && game.live
  const field = useId()
  const paper = storyPapers(course)[3]!
  const [round, advance] = useState(0)
  const [consent, allow] = useState(false)
  const [ticket, remember] = useState('')
  const [text, edit] = useState('')
  const [scan, report] = useState('')
  const [source, read] = useState<'scan' | 'offline'>()
  const [translated, explain] = useState('')
  const [choice, choose] = useState('')
  const [errors, miss] = useState(0)
  const [perfect, setPerfect] = useState(true)
  const { phase, run, cancel, error, showError } = useTask()
  const clue = detectiveClue(course, round)
  const right = choice === clue.correct
  const final = round === 2
  const matches = matchesPaper(text, paper)
  const busy = !!phase
  const rows = source === 'scan' ? text.trim().split(/\s+/u) : []
  const lines = paper.lines.map(l => source === 'scan'
    ? rows.splice(0, l.native.split(/\s+/u).length).join(' ') : l.native)

  function upload() {
    if (!consent || !tools || source) return
    void run('Scanning the sample', async signal => {
      const file = await paperSample(course, paper)
      signal.throwIfAborted()
      const result = await readPage(file, course, signal, remember, ticket)
      signal.throwIfAborted()
      edit(result.text)
      report(result.truncated || result.status === 'partial' ? 'Partial scan. Check for missing details.' : 'Scan received. Check each line against the print.')
    }, 'The scan didn’t finish. Retry or use the offline clues.')
  }
  function select(value: string) {
    if (right || busy || !source || value === choice) return
    choose(value)
    if (value !== clue.correct) {
      miss(n => n + 1)
      setPerfect(false)
      cue('encourage')
    } else cue(final ? 'chest' : 'correct')
  }
  return <>
    <Chest key={round} game={game} won={right && final} thinking={busy}/>
    <div className="kq-content">
      <div className="kq-meta">
        <span>{destinations[course].city} · {paper.title}</span>
        {source && <span>Clue {round + 1} / 3</span>}
      </div>
      <h2>{source ? clue.question : 'Which bus has Kili’s lost chest?'}</h2>
      <div className="kq-ticket" aria-label="Course sample">
        {lines.map((line, i) => <div key={i} className={source && i === clue.row ? 'selected' : ''}>
          <small>0{i+1}</small><strong lang={course === 'od' ? 'or' : course}>{line}</strong>
        </div>)}
      </div>
      {!source && !scan && tools && <>
        <label className="kq-consent"><input type="checkbox" checked={consent} disabled={busy || !!ticket}
          onChange={e => allow(e.target.checked)}/>
          Send only this printed course sample to Sarvam for reading. Sarvam may retain documents and results. Its stated default is 45 days.</label>
        <button className="kq-primary" disabled={busy || !consent} onClick={upload}>
          <ScanLine/>{ticket ? 'Check scan' : 'Scan document'}
        </button>
      </>}
      {!source && scan && <>
        <p>{scan}</p>
        <label htmlFor={field}>Review extracted text</label>
        <textarea id={field} lang={course === 'od' ? 'or' : course} rows={4} value={text} maxLength={sourceLimit}
          onChange={e => edit(e.target.value)}/>
        {!matches && <p role="status">The scan differs from the print. Correct it or use the offline clues.</p>}
        <button className="kq-primary" disabled={!matches} onClick={() => read('scan')}>Confirm reviewed text</button>
      </>}
      {!source && <>
        {!tools && <small>Scanning unavailable. Solve the case with the printed sample.</small>}
        <button onClick={() => { cancel(); showError(''); edit(paperText(paper)); read('offline') }}>Use offline clues</button>
      </>}
      {source && <>
        <small>{source === 'scan' ? 'Reviewed scan' : 'Offline clues · Printed course sample'} · {clue.line.roman}</small>
        <div className="kq-row">
          {clue.choices.map(label => <button disabled={right || busy || choice === label} key={label}
            className={choice === label ? right ? 'kq-primary' : 'kq-missed' : ''} onClick={() => select(label)}>{label}</button>)}
        </div>
        {choice && <p className={'kq-status' + (right ? ' right' : '')} role="status">
          {right ? final ? 'Case solved! Kili found the chest.' : 'Clue found! ' + clue.line.meaning
            : errors >= 3 ? 'Kili’s guide · ' + clue.line.meaning : 'Look at the highlighted line again. You can do this!'}
        </p>}
        {!right && <div className="kq-row">
          <Attempts errors={errors}/>
          {tools && !translated && <button disabled={busy} onClick={() => void run('Translating', async signal => {
            const meaning = await translate(lines[clue.row], course, 'toEnglish', signal)
            signal.throwIfAborted()
            explain(meaning)
          }, 'Translation unavailable. Try reading the highlighted clue again.')}>Translate clue</button>}
        </div>}
        {translated && <p>Machine translation · {translated}</p>}
        {right && <button className="kq-primary" onClick={() => {
          if (final) onWin(perfect)
          else { choose(''); miss(0); explain(''); showError(''); advance(round + 1) }
        }}>{final ? 'Finish challenge' : 'Next clue'} <ArrowRight/></button>}
      </>}
      {busy && <div className="kq-row" role="status">{phase}… <button onClick={cancel}>Cancel</button></div>}
      {error && <p role="alert">{error}</p>}
    </div>
  </>
}

export default function QuestArcade({ game, id, onWin }: Props) {
  const [round, advance] = useState(0)
  const [perfect, setPerfect] = useState(true)
  return <section className={'kq kq-' + id}>
    {id === 'detective' ? <Detective game={game} onWin={onWin}/> : <>
      <div className="kq-progress" aria-label={'Challenge ' + (round + 1) + ' of 2'}>
        <span className="current"/><span className={round ? 'current' : ''}/>
      </div>
      <SpeechGame key={round} game={game} magic={id === 'magic'} round={round} next={errors => {
        if (round) onWin(perfect && errors === 0)
        else { setPerfect(errors === 0); advance(1) }
      }}/>
    </>}
  </section>
}
