import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight, AudioLines, BookOpen, BriefcaseBusiness, Bus, Check, Coffee, Languages, Lightbulb,
  MessageCircle, Mic, PhoneOff, RotateCcw, Send, ShoppingBasket, Snail, Square, Sun, Utensils,
} from 'lucide-react'
import {
  conversationText, kiliModes, practiceMode, type KiliAnswer, type KiliLine, type KiliMode,
} from '../../supabase/functions/tea/kili'
import { destinations } from '../data/destinations'
import { goodbye, kiliCues, saysGoodbye, usefulWords } from '../data/kili'
import { type Game } from '../services/game'
import { askKili, speechEnvelope } from '../services/kili'
import { dailyLimit, kiliStatus, newKiliSession, type KiliSession } from '../services/kiliSession'
import { capture } from '../services/recording'
import { RetryVoice, useLanguageTools, useVoiceStatus } from './VoiceStatus'
import VoiceAgentCall from './VoiceAgentCall'
import { RecordingDuration } from './RecordingDuration'
import { translate as mayura } from '../services/tools'
import { recordingIssue, replyIssue, transcribe, voiceIssue } from '../services/voice'
import { Kili, type KiliMood } from './Art'
import { Postcard } from './Postcard'
import { useStudyAudio } from './StudyAudio'
import '../styles/kili-talk.css'

type Props = { game: Game; onClose: () => void; onWin: (perfect: boolean) => void }
type Turn = { prompt: KiliLine; learner: string; answer: KiliAnswer; online: boolean; session?: string }
type Phase = 'ready' | 'permission' | 'recording' | 'transcribing' | 'thinking'
const phaseText = {
  ready: 'Your turn', permission: 'Waiting for microphone', recording: 'Listening…',
  transcribing: 'Writing your words…', thinking: 'Thinking…',
}
const icons = {
  free:MessageCircle, daily:Coffee, shopping:ShoppingBasket, travel:Bus,
  restaurant:Utensils, interview:BriefcaseBusiness, revision:BookOpen, day:Sun,
}
const modes = Object.keys(kiliModes) as KiliMode[]

export default function KiliTalk({ game, onClose, onWin }: Props) {
  const { course } = game
  const { name, city } = destinations[course]
  const [mode, choose] = useState<KiliMode>()
  const { retry } = useVoiceStatus()
  const languageTools = useLanguageTools()
  const [consented, connect] = useState(false)
  const session = useRef<KiliSession | undefined>(undefined)
  const [quota, setQuota] = useState<Awaited<ReturnType<typeof kiliStatus>>>()
  const [limitIssue, setLimitIssue] = useState('')
  const [refresh, reload] = useState(0)
  const exhausted = quota?.remaining === 0 && !session.current
  const available = game.live && !!quota && !exhausted && !limitIssue
  const online = available && consented
  function releaseSession() {
    cancel()
    clearTranslation()
    confirm(false)
    audio.stop()
    session.current?.end()
    session.current = undefined
    connect(false)
  }
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    let unwatch:(()=>void)|undefined
    setQuota(undefined)
    setLimitIssue('')
    connect(false)
    if (game.live) kiliStatus(signal).then(value => {
      if (signal.aborted) return
      setQuota(value)
      unwatch=value.watchAccount?.(()=>{
        if (signal.aborted) return
        releaseSession()
        setQuota(undefined)
        setLimitIssue('Account changed. Check voice access again or practise offline.')
      })
    }).catch(cause => {
      if (!signal.aborted) setLimitIssue(voiceIssue(cause, 'Couldn’t check Kili voice sessions. Offline practice is available.'))
    })
    return () => {
      controller.abort()
      unwatch?.()
      releaseSession()
    }
  }, [game.live, course, refresh])
  function activate(topic: KiliMode) {
    if (!available || !quota) throw Error('Voice unavailable')
    return session.current ??= newKiliSession(quota.owner, course, topic, remaining => {
      setQuota(q => q && { ...q, remaining: Math.min(q.remaining, remaining) })
    }, message => {
      releaseSession()
      setLimitIssue(message)
    })
  }
  const [confirmMic, confirm] = useState(false)
  const permission = useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if (confirmMic) {
      permission.current?.scrollIntoView({block:'nearest'})
      permission.current?.querySelector('button')?.focus({preventScroll:true})
    }
  },[confirmMic])
  const [translation, setTranslation] = useState('')
  const translating = useRef<AbortController | null>(null)
  const [checking, setChecking] = useState(false)
  const [serviceFailure, failed] = useState(false)
  const [previousDraft, remember] = useState('')
  const [phase, setPhase] = useState<Phase>('ready')
  const [error, warn] = useState('')
  const [draft, edit] = useState('')
  const [review, setReview] = useState(false)
  const [turns, log] = useState<Turn[]>([])
  const [prompt, ask] = useState<KiliLine>()
  const [meaning, translate] = useState(false)
  const [example, reveal] = useState(false)
  const [summary, finish] = useState(false)
  const [count, progress] = useState(0)
  const [closed, closeLine] = useState(false)
  const operation = useRef<AbortController | null>(null)
  const stop = useRef<(() => void) | null>(null)
  const perfect = useRef(true)
  const face = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const meter = useRef<HTMLMeterElement>(null)
  const audio = useStudyAudio(online, undefined, course, true)
  const last = turns.at(-1)
  const practice = !!mode && practiceMode(mode)
  const won = practice && count === 3
  const busy = phase !== 'ready'
  const offlineReplies = turns.filter(t=>!t.online).map(t=>t.learner)
  const cues = mode ? kiliCues(course, mode, offlineReplies) : []
  const cue = cues[practice ? count : offlineReplies.length]
  const sample = !online || !last ? cue?.example : !last.answer.engaged ? last.answer.expression : undefined
  const mood: KiliMood = audio.playbackStarted ? 'speaking'
    : phase === 'recording' ? 'listening' : busy || audio.playing ? 'thinking'
    : won ? 'celebrating' : error || (practice && last && !last.answer.engaged && !closed) ? 'encouraging'
    : !mode || last || summary ? 'happy' : 'curious'
  const status = audio.playbackStarted ? 'Kili is speaking' : audio.playing ? 'Preparing audio…'
    : summary ? 'Conversation ended' : closed ? 'See you soon!' : !mode ? 'Ready to chat' : phaseText[phase]

  function clearTranslation() {
    translating.current?.abort()
    translating.current = null
    setChecking(false)
    setTranslation('')
  }
  async function checkTranslation() {
    if (!languageTools || !online || !prompt || !mode || translating.current || translation) return
    const request = new AbortController()
    translating.current = request
    setChecking(true)
    try {
      const value = await mayura(prompt.native, course, 'toEnglish', request.signal, activate(mode))
      if (!request.signal.aborted) setTranslation(value)
    } catch {
      if (!request.signal.aborted) setTranslation('Mayura is unavailable. The English guide above is still available.')
    } finally {
      if (!request.signal.aborted) {
        translating.current = null
        setChecking(false)
      }
    }
  }
  function cancel() {
    operation.current?.abort()
    operation.current = null
    stop.current = null
    setPhase('ready')
  }
  useEffect(()=>{
    const pause = () => {
      confirm(false)
      if (translating.current) clearTranslation()
      if (operation.current) {
        cancel()
        warn('Paused while you were away. You can try again.')
      }
    }
    const hidden = () => { if (document.hidden) pause() }
    window.addEventListener('pagehide', pause)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('pagehide', pause)
      document.removeEventListener('visibilitychange', hidden)
      operation.current?.abort()
      translating.current?.abort()
      stop.current = null
    }
  },[])
  useEffect(()=>{
    if (mode) {
      title.current?.focus({preventScroll:true})
      title.current?.closest('.ka-stage')?.scrollTo(0,0)
    }
  },[mode,summary])

  function observe(player: HTMLAudioElement) {
    const node = face.current
    const noop = () => {}
    if (!node || matchMedia('(prefers-reduced-motion: reduce)').matches) return noop
    let levels
    try { levels = speechEnvelope(player.src) } catch { return noop }
    if (!levels) return noop
    const read = levels
    let frame = 0
    node.classList.add('kt-wave')
    const measure = () => {
      node.style.setProperty('--mouth',String(.15+read(player.currentTime)*1.12))
      frame=requestAnimationFrame(measure)
    }
    measure()
    return () => {
      cancelAnimationFrame(frame)
      node.classList.remove('kt-wave')
      node.style.removeProperty('--mouth')
    }
  }
  function play(line: KiliLine, slow = false, topic = mode) {
    if (online && !topic) return
    void audio.speak(line.native, slow, undefined, observe, online ? activate(topic!) : undefined)
  }
  function begin(next: KiliMode) {
    const first = kiliCues(course,next)[0].line
    choose(next)
    ask(first)
    if (online) play(first, false, next)
  }
  function end() {
    releaseSession()
    remember('')
    failed(false)
    edit('')
    warn('')
    finish(true)
  }
  function reset() {
    reload(n => n + 1)
    choose(undefined)
    log([])
    connect(false)
    ask(undefined)
    translate(false)
    reveal(false)
    closeLine(false)
    setReview(false)
    progress(0)
    perfect.current=true
    finish(false)
  }
  function switchOffline() {
    releaseSession()
    failed(false)
    if (!cue || won) { end(); return }
    ask(cue.line)
    reveal(false)
    warn('Back to course practice. Your draft is here. Check it against this question before sending.')
  }

  async function record(granted = false) {
    if (!available || !mode || operation.current || closed) return
    if (!consented && !granted) {
      confirm(true)
      audio.stop()
      return
    }
    // "Agree and record" covers only this clip. Session-wide sharing
    // requires the separate, initially unchecked Sarvam voice option.
    confirm(false)
    failed(false)
    audio.stop()
    warn('')
    const request = new AbortController()
    const { signal } = request
    operation.current=request
    setPhase('permission')
    try {
      const wave = await capture(signal, done=>{
        stop.current=done
        setPhase('recording')
      },level=>{ if (meter.current) meter.current.value=level },()=>{
        if (!signal.aborted) setPhase('transcribing')
      })
      signal.throwIfAborted()
      stop.current=null
      setPhase('transcribing')
      const text=await transcribe(wave,signal,course,activate(mode))
      signal.throwIfAborted()
      if (!conversationText(text)) {
        warn('Try a shorter phrase without personal details.')
        return
      }
      if (draft && text !== draft) remember(draft)
      edit(text)
      setReview(true)
    } catch (cause) {
      if (!signal.aborted) {
        warn(recordingIssue(cause))
        failed(!stop.current && cause instanceof Error && !!voiceIssue(cause,''))
      }
    } finally {
      if (!signal.aborted) {
        operation.current=null
        stop.current=null
        setPhase('ready')
      }
    }
  }

  async function send() {
    if (!mode || !prompt || operation.current || closed) return
    const learner=draft.trim()
    const issue=replyIssue(learner,course)
    if (issue || !conversationText(learner))
      return warn(issue || 'Use a short phrase without links or contact details.')
    audio.stop()
    warn('')
    const request=new AbortController()
    operation.current=request
    const {signal}=request
    confirm(false)
    failed(false)
    clearTranslation()
    setPhase('thinking')
    try {
      let answer: KiliAnswer
      if (saysGoodbye(course,learner)) {
        answer={line:goodbye(course),expression:goodbye(course),note:'A friendly way to end a conversation.',engaged:false,closing:true}
      } else if (online) {
        const active=activate(mode)
        answer=await askKili({
          action:'kili',mode,consent:true,difficulty:game.difficulty,target:course,prompt:prompt.native,learner,
          accepted:practice ? count : undefined,
          recent:turns.filter(turn=>turn.session===active.id).slice(-4).map(t=>({prompt:t.prompt.native,learner:t.learner})),
        },signal,active)
        signal.throwIfAborted()
      } else {
        if (!cue) return end()
        const engaged=!practice || cue.matches(learner)
        const next=kiliCues(course,mode,[...offlineReplies,learner])[practice ? count+1 : offlineReplies.length+1]
        answer={
          line:!engaged ? prompt : next?.line ?? goodbye(course), expression:cue.example, note:cue.note,
          engaged, closing:engaged && !next,
        }
      }
      // A model can occasionally repeat the last question. Keep its judgement
      // and coaching but offer a fresh course prompt instead of looping.
      const question = (value: string) => value.normalize().replace(/[\p{P}\s]/gu,'')
      const repeat = online && !answer.closing && [prompt,...turns.map(t=>t.prompt)]
        .some(p=>question(p.native)===question(answer.line.native))
      if (repeat) {
        const next = cues.find(c=>![prompt,...turns.map(t=>t.prompt)]
          .some(p=>question(p.native)===question(c.line.native)))
        answer = {...answer,line:next?.line ?? goodbye(course),closing:!next}
        warn(next ? 'Kili repeated a question. Try this course prompt.' : 'We’ve covered the course prompts for this topic.')
      }
      if (practice && !won) {
        if (!answer.engaged && !answer.closing) perfect.current=false
        if (answer.engaged) {
          progress(count+1)
          if (count===2) onWin(perfect.current)
        }
      }
      log(old=>[...old.slice(-19),{prompt,learner,answer,online,session:online ? session.current?.id : undefined}])
      ask(answer.line)
      remember('')
      edit('')
      setReview(false)
      reveal(false)
      translate(false)
      closeLine(answer.closing || (practice && answer.engaged && count === 2))
      if (online) play(answer.line)
    } catch (cause) {
      if (!signal.aborted) {
        failed(true)
        warn(voiceIssue(cause,'Kili couldn’t answer.')+' Your words are still here. Try sending again.')
      }
    } finally {
      if (!signal.aborted) {
        operation.current=null
        setPhase('ready')
      }
    }
  }

  const terms = 'For this topic only, I agree to send clips, replies and up to four prior online turns to Sarvam for voice and coaching. The first online request starts a session. Uses credits. Avoid personal details.'
  const allowance = game.live && <div className="kt-allowance">
    <span role="status">{limitIssue || (exhausted ? dailyLimit : quota
      ? (session.current ? 'Current topic active · ' : '') + quota.remaining + ' of 3 new voice sessions left today · Resets at midnight IST'
      : 'Checking voice sessions…')}</span>
    {(limitIssue || exhausted) && <button type="button" onClick={()=>reload(n=>n+1)}>Check again</button>}
  </div>
  const choice = <label className="kt-consent">
    <input type="checkbox" checked={consented} disabled={!available} onChange={e=>{
      audio.stop()
      connect(e.target.checked)
      confirm(false)
      warn('')
    }} aria-label="Use Sarvam voice"/>
    <span><b>Use Sarvam voice</b> · Speak or type naturally
      <small>{terms}</small>
    </span>
  </label>
  return <div className="kt-call">
    <div className="kt-scene">
      <div className="kt-video" ref={face}>
        <Postcard course={course}/>
        <Kili size={284} scarf={game.scarf} flower={game.accessory==='bloom'} mood={mood}/>
        <span className="kt-status" role="status" data-speaking={audio.playbackStarted || phase==='recording'}>
          <AudioLines size={18}/>{status}
        </span>
      </div>
      <div className="kt-caption">
        <strong>Kili <span>· {city}</span></strong>
        <span className="kt-link" data-online={online}>{online ? 'Sarvam · Turn by turn' : available ? 'Voice ready · Opt in to speak' : 'Offline · Course practice'}</span>
      </div>
      {!!mode && !summary && <div className="kt-progress">
        {practice ? <>
          <div aria-hidden="true">{[1,2,3].map(i=><span key={i} className={count>=i?'kt-checked':''}>
            {count>=i ? <Check size={16}/> : i}
          </span>)}</div>
          <span role="status">{won ? '3 of 3 replies · Challenge complete!' : count+' of 3 replies'}</span>
        </> : <span>Ungraded · End whenever you like</span>}
      </div>}
    </div>

    {!mode ? <section className="kt-picker">
      <h3>What shall we talk about?</h3>
      <p>Chat freely or try a three-reply challenge in {name}.</p>
      {allowance}
      {game.live ? choice : <RetryVoice/>}
      <div className="kt-modes">
        {modes.map(m=>{
          const Icon=icons[m]
          return <button type="button" key={m} onClick={()=>begin(m)} aria-label={kiliModes[m]}>
            <Icon size={21}/><span>{kiliModes[m]}<small>{practiceMode(m)?'Practice challenge':'Ungraded'}</small></span>
          </button>
        })}
      </div>
      <VoiceAgentCall game={game} onClose={()=>reload(n=>n+1)}/>
      <p className="kt-local">Offline topics are unlimited. A voice topic lasts up to 30 minutes. Live calls share the same daily allowance.</p>
    </section> : summary ? <section className="kt-summary">
      <h3 ref={title} tabIndex={-1}>{won ? 'Challenge complete!' : 'See you again!'}</h3>
      <p>{kiliModes[mode]} · {name}</p>
      {won && <p className="kt-note">You finished all three practice replies. Check your reward next.</p>}
      {turns.length>0 && <details>
        <summary>Learning summary</summary>
        <p>Recent highlights stay here until you close the chat.</p>
        <article><b>Useful words to practise</b>
          {usefulWords(course,mode,turns.map(t=>[t.prompt.native,t.learner,t.answer.expression.native].join(' ')).join(' ')).map(word=>
            <p key={word.native}><b lang={course}>{word.native}</b> · {word.roman} · {word.en}</p>)}
        </article>
        {turns.map(({prompt,learner,answer,online},i)=><article key={i}>
          <b lang={course}>{prompt.native}</b><p>You · <span lang={course}>{learner}</span></p>
          <small>{online?'Kili’s suggestion':'Course example'}</small>
          <strong lang={course}>{answer.expression.native}</strong>
          <p>{answer.expression.roman} · {answer.expression.en}</p>{answer.note && <p>{answer.note}</p>}
        </article>)}
      </details>}
      <div className="kt-row">
        {!won && <button onClick={reset}>Another topic</button>}
        <button className="kt-primary" onClick={onClose}>{won?'See reward':'Done'} <ArrowRight size={18}/></button>
      </div>
    </section> : prompt && <section className="kt-chat">
      <div className="kt-top"><h3 ref={title} tabIndex={-1}>{kiliModes[mode]}</h3>
        <button className="kt-hang" onClick={end}><PhoneOff size={17}/>End conversation</button>
      </div>
      {allowance}
      {last && <p className="kt-you">You · <span lang={course}>{last.learner}</span></p>}
      <div className="kt-speech">
        <div aria-live="polite">
          <strong lang={course}>{prompt.native}</strong>
          {(game.difficulty!=='Immersive' || meaning) && <p>{prompt.roman}</p>}
          {meaning && <p className="kt-english">{prompt.en}</p>}
          {meaning && online && languageTools && (translation ? <p className="kt-english">Mayura · {translation}</p> :
            <button disabled={busy || checking} onClick={checkTranslation}>{checking?'Translating…':'Check with Mayura'}</button>)}
        </div>
        <div className="kt-row">
          <button disabled={busy || audio.muted} onClick={()=>audio.playing ? audio.stop() : play(prompt)}>
            {audio.playing ? <><Square size={15}/>Stop audio</> : <><RotateCcw size={16}/>Replay</>}
          </button>
          <button disabled={busy || audio.muted} onClick={()=>play(prompt,true)}><Snail size={18}/> Slow</button>
          <button aria-pressed={meaning} onClick={()=>translate(!meaning)}><Languages size={17}/>Translate</button>
        </div>
        {audio.message && !audio.playing && <p role="status">{!online && available && !audio.muted
          ? 'For Sarvam playback, turn on Use Sarvam voice below, then tap Replay.' : audio.message}</p>}
      </div>
      {last?.online && last.answer.engaged && <details className="kt-feedback">
        <summary>Review your phrasing</summary>
        <strong lang={course}>{last.answer.expression.native}</strong>
        <p>{last.answer.expression.roman} · {last.answer.expression.en}</p>
        {last.answer.note && <p>{last.answer.note}</p>}
      </details>}
      {closed ? <button className="kt-primary" onClick={end}>See summary <ArrowRight size={18}/></button> : <>
        {last && practice && !last.answer.engaged && <p className="kt-note">
          {!online && 'Try the course example. '}{last.answer.note ?? 'Try another reply. You can open the example below.'}
        </p>}
        {mode==='interview' && !last && <small>Mock interview · Use a fictional role.</small>}
        {!game.live && <RetryVoice/>}
        {sample && <div className="kt-example">
          <button disabled={busy} aria-expanded={example} onClick={()=>reveal(!example)}>
            <Lightbulb size={17}/>{example?'Hide example':'Show example'}
          </button>
          {example && <div>
            <strong lang={course}>{sample.native}</strong><p>{sample.roman} · {sample.en}</p>
            <button disabled={busy} onClick={()=>{perfect.current=false;edit(sample.native);setReview(false);input.current?.focus()}}>Use example</button>
          </div>}
        </div>}
        <label className="kt-editor">
          {review ? 'Check the transcript before sending' : 'Your reply · '+name}
          <textarea lang={course} ref={input} aria-label="Your reply" disabled={busy} rows={2} maxLength={210} value={draft}
            onChange={e=>{edit(e.target.value);warn('')}}
            placeholder={online ? 'Speak or type here…' : 'Type in '+name+' or Roman letters…'}/>
        </label>
        {previousDraft && <button className="kt-offline" disabled={busy} onClick={()=>{edit(previousDraft);remember('');setReview(false)}}>Restore previous draft</button>}
        {available && !consented && !busy && (confirmMic ? <div className="kt-permission" ref={permission} role="group" aria-label="Allow voice practice">
          <strong>Speak with Kili in {name}</strong>
          <p>Send just this recording to Sarvam for transcription when you stop. This uses credits and starts a voice session if needed. Replies stay offline unless you opt in separately.</p>
          <div className="kt-row">
            <button className="kt-primary" onClick={()=>void record(true)}>Agree and record</button>
            <button onClick={()=>confirm(false)}>Cancel</button>
          </div>
        </div> : choice)}
        <div className="kt-row kt-controls">
          {phase==='recording' ? <>
            <button onClick={()=>stop.current?.()}><Square size={16}/> Stop recording</button>
            <RecordingDuration/>
            <meter ref={meter} aria-label="Microphone level" min={0} max={100}/>
          </> : available && !busy && !confirmMic && <button className="kt-mic" onClick={()=>void record()}><Mic size={20}/>Record reply</button>}
          {busy ? <button onClick={cancel}>Cancel</button> :
            <button className="kt-primary" disabled={!draft.trim()} onClick={send}>Send reply <Send size={17}/></button>}
        </div>
        {error && !limitIssue && <p className="kt-warning" role="alert">{error}</p>}
        {serviceFailure && available && !busy && <button onClick={async ()=>{
          if (await retry()) { failed(false);warn('Voice server reconnected. Try your reply again.') }
        }}>Retry voice practice</button>}
        {online && !busy && <button className="kt-offline" onClick={switchOffline}>Continue offline</button>}
        {!online && !game.live && <small>{practice ? 'Course practice accepts the examples and known variants.' : 'Offline story prompts follow a short script.'}</small>}
      </>}
    </section>}
  </div>
}
