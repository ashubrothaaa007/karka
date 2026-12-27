import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Phone, PhoneOff, X } from 'lucide-react'
import { type Game } from '../services/game'
import { destinations, type Course } from '../data/destinations'
import { kiliModes, type KiliMode } from '../../supabase/functions/tea/kili'
import {
  callSeconds, noAgent, openAgent, pilotAvailable, prepareAgent, signIn, type AgentGrant, type CallPhase,
} from '../services/voiceAgent'
import { Kili } from './Art'
import { dailyLimit, kiliStatus } from '../services/kiliSession'
import '../styles/voice-agent.css'

type Props = {game: Game}
const labels={permission:'Waiting for microphone',connecting:'Connecting…',listening:'Listening',speaking:'Kili is speaking'}
export default function VoiceAgentCall({game,onClose}: Props & {onClose:()=>void}) {
  const [open,show]=useState<Course>()
  useEffect(()=>{show(undefined)},[game.course])
  if (!pilotAvailable) return <small className="kv-disabled"><Phone size={15}/> Live Conversation requires a provisioned agent.</small>
  return <>
    <button type="button" className="kv-launch" onClick={()=>show(game.course)}><Phone size={17}/>Live Conversation</button>
    {open===game.course && <Call game={game} close={()=>{show(undefined);onClose()}}/>}
  </>
}

function Call({game,close}:Props&{close:()=>void}) {
  const {course}=game
  const dialog=useRef<HTMLDialogElement>(null)
  const face=useRef<HTMLDivElement>(null)
  const active=useRef<ReturnType<typeof openAgent> | null>(null)
  const grant=useRef<AgentGrant | null>(null)
  const preflight=useRef<AbortController | null>(null)
  const transcript=useRef<HTMLDivElement>(null)
  const [status,setStatus]=useState('Checking pilot access…')
  const [notice,describe]=useState('')
  const [modes,setModes]=useState<KiliMode[]>([])
  const [mode,selectMode]=useState<KiliMode>()
  const [consent,allow]=useState(false)
  const [muted,mute]=useState(false)
  const [phase,update]=useState<CallPhase>()
  const [attempt,retry]=useState(0)
  const [check,checking]=useState(true)
  const [captions,caption]=useState<{role:string;line:string}[]>([])
  const [remaining,setRemaining]=useState<number>()
  const [seconds,tick]=useState(callSeconds)
  const [limit,setLimit]=useState(callSeconds)
  const [pilotStarted,setPilotStarted]=useState(false)
  const connected=phase==='listening'||phase==='speaking'
  const timing=connected || phase==='connecting'
  useEffect(()=>{
    const element=dialog.current!
    element.showModal()
    const stop=(reason:string)=>{
      if(active.current) active.current.stop(reason)
      else finish(reason)
    }
    const leave=()=>stop('Conversation stopped when you left the screen.')
    const offline=()=>stop('Connection lost. Check your network or practise offline.')
    const hide=()=>{ if(document.hidden) leave() }
    window.addEventListener('pagehide',leave)
    window.addEventListener('offline',offline)
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      window.removeEventListener('pagehide',leave)
      window.removeEventListener('offline',offline)
      document.removeEventListener('visibilitychange',hide)
      active.current?.stop()
      grant.current=null
      element.close()
    }
  },[])
  useEffect(()=>{
    const controller=new AbortController()
    preflight.current=controller
    checking(true)
    setStatus('Checking pilot access…')
    prepareAgent(course,controller.signal).then(value=>{
      if (controller.signal.aborted) return
      const unsubscribe=value.watchAccount(()=>{ if(!controller.signal.aborted) finish(signIn) })
      if(controller.signal.aborted) {unsubscribe();return}
      controller.signal.addEventListener('abort',unsubscribe,{once:true})
      grant.current=value
      setLimit(value.pilotSeconds ?? callSeconds)
      setModes(value.modes)
      selectMode(value.modes[0])
      describe(value.notice)
      setRemaining(value.remaining)
      setStatus('Ready to start')
    }).catch(cause=>{
      if (!controller.signal.aborted) {
        const message=cause instanceof Error ? cause.message : ''
        setStatus(message===dailyLimit || /^(Sign in through cloud saves|The approved agent does not offer|Couldn’t check Kili|This one-call pilot has ended)/.test(message) ? message : noAgent)
      }
    }).finally(()=>{if(!controller.signal.aborted)checking(false)})
    return ()=>controller.abort()
  },[course,attempt])
  useEffect(()=>{
    if (!connected) return
    // Read the shared counter again after admission, including other tabs.
    const controller=new AbortController()
    kiliStatus(controller.signal).then(({remaining})=>{
      if (!controller.signal.aborted && active.current) setRemaining(remaining)
    }).catch(()=>{ /* The next access check refreshes the allowance. */ })
    return ()=>controller.abort()
  },[connected])
  useEffect(()=>{
    if (!timing) return
    const started=performance.now()
    const timer=setInterval(()=>tick(Math.max(0,limit-Math.floor((performance.now()-started)/1000))),500)
    return ()=>clearInterval(timer)
  },[timing,limit])
  useEffect(()=>{
    if (transcript.current) transcript.current.scrollTop=transcript.current.scrollHeight
  },[captions])
  function finish(message:string) {
    preflight.current?.abort()
    active.current=null
    grant.current=null
    checking(false)
    describe('')
    setRemaining(undefined)
    allow(false)
    update(undefined)
    setStatus(message)
    caption([])
    face.current?.style.removeProperty('--mouth')
  }
  function begin() {
    if (!consent || !grant.current || active.current || !mode || !grant.current.modes.includes(mode)) return
    preflight.current?.abort()
    mute(false)
    tick(limit)
    if (grant.current.pilotSeconds) setPilotStarted(true)
    setRemaining(undefined)
    caption([])
    try {
      const call=openAgent(grant.current,{
        phase:update,
        transcript:(role,line)=>caption(last=>[...last.slice(-2),{role,line}]),
        level:value=>face.current?.style.setProperty('--mouth',String(.15+Math.min(1,value*3))),
        ended:finish,
      },mode,game.difficulty)
      grant.current=null
      active.current=call
      void call.start()
    } catch { finish('Live audio is unavailable here. You can still practise turn by turn.') }
  }
  function leave(){
    active.current?.stop()
    close()
  }
  return <dialog className="kv-window" ref={dialog} aria-label="Kili live conversation"
    onCancel={e=>{e.preventDefault();e.stopPropagation();leave()}}>
    <div className="kv-top"><b>Live Conversation · {destinations[course].name} · {game.difficulty}</b>
      <button type="button" onClick={leave} aria-label="Close live conversation"><X size={18}/></button></div>
    <div ref={face} className="kv-face">
      <Kili size={196} scarf={game.scarf} flower={game.accessory==='bloom'}
        mood={phase==='speaking'?'speaking':phase==='listening'?'listening':phase?'thinking':'happy'}/>
    </div>
    <p role="status" data-phase={phase}>
      {phase ? (muted && phase==='listening' ? 'Microphone muted' : labels[phase]) : status}
    </p>
    {timing && <p className="kv-time">{mode && kiliModes[mode]} · {Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')} left</p>}
    {remaining!==undefined && <p className="kv-time">{remaining} of 3 sessions left today · resets at midnight IST</p>}
    <div className="kv-captions" ref={transcript} aria-live="polite">{captions.map(({role,line},i)=>
      <p key={i}><b>{role==='user'?'You':'Kili'}</b> · <span lang={course}>{line}</span></p>)}</div>
    {phase ? <div className="kv-actions">
      {connected && <button type="button" aria-pressed={muted} onClick={()=>{
        active.current?.mute(!muted)
        mute(!muted)
      }}>{muted?<><MicOff size={17}/>Unmute</>:<><Mic size={17}/>Mute microphone</>}</button>}
      <button type="button" className="kv-end" onClick={()=>active.current?.stop()}><PhoneOff size={18}/>End conversation</button>
    </div> : notice && mode ? <>
      <label className="kv-mode">Conversation mode
        <select value={mode} onChange={event=>{
          selectMode(event.currentTarget.value as KiliMode)
          allow(false)
        }}>
          {modes.map(id=><option key={id} value={id}>{kiliModes[id]}</option>)}
        </select>
      </label>
      <p>Kili is an AI companion and can make mistakes. {limit===40
        ? 'One Tamil shopping call, up to 40 seconds including connection. No retries. Use fictional dialogue only.'
        : 'Practise for up to two minutes without grades.'} Avoid personal details.</p>
      <p>Each approved start uses one shared voice session, even if the connection fails. Calls can cost credits.</p>
      <p>{notice}</p>
      <label><input type="checkbox" checked={consent} onChange={e=>allow(e.target.checked)}/>
        I agree to stream my microphone to Sarvam for this call under the recording and retention policy above. Mute stops sharing my voice. Ending releases the microphone.</label>
      <button type="button" className="kv-launch" disabled={!consent} onClick={begin}><Phone size={17}/>Start conversation</button>
    </> : !check && <div className="kv-actions">
      {!pilotStarted && <button type="button" onClick={()=>retry(n=>n+1)}>Check again</button>}
      <button type="button" onClick={leave}>Back to turn-by-turn practice</button>
    </div>}
  </dialog>
}
