import { destinations } from '../data/destinations'
import { useEffect, useState } from 'react'
import { Mic, Play, Square } from 'lucide-react'
import type { SavedPhrase } from '../services/game'
import type { Course } from '../data/destinations'
import { wordPractice, type WordPractice } from '../services/wordPractice'
import { Listen, useStudyAudio } from './StudyAudio'
import { RecordingDuration } from './RecordingDuration'
import { RetryVoice, useVoiceStatus } from './VoiceStatus'

// Split at word boundaries to keep each explicit playback within the speech API limit.
export function AudioLines({target, text, live}: {target:Course|'en';text:string;live?:boolean}) {
  const status = useVoiceStatus()
  const audio = useStudyAudio(live !== false && status.ready === true,undefined,target,true)
  const pieces = text.split(/\s+/).reduce<string[]>((lines,word)=>{
    const last = lines.at(-1)
    if (last && last.length + word.length < 260) lines[lines.length-1] += ' ' + word
    else lines.push(word)
    return lines
  },[])
  const [part, select] = useState(0)
  const snippet = pieces[part] ?? pieces[0]
  return <div className="ku-play">
    {pieces.length>1 && <select aria-label="Listen to section" value={part} onChange={e=>{audio.stop();select(+e.target.value)}}>
      {pieces.map((piece,i)=><option value={i} key={i}>{i+1} · {piece.slice(0,19)}…</option>)}
    </select>}
    {snippet.length<=260 && <Listen audio={audio} text={snippet} short/>}
    <small role="status">{audio.message}</small>
  </div>
}

export function PracticePhrase({target,entry}: {target:Course;entry:SavedPhrase}) {
  const [phase, setPhase] = useState<WordPractice>('idle')
  const [problem, report] = useState('')
  const [clip] = useState(() => wordPractice(setPhase, undefined, report))
  const [reveal,show] = useState(false)
  useEffect(() => {
    const hide = () => { if (document.hidden) clip.cancel() }
    window.addEventListener('pagehide',clip.cancel)
    document.addEventListener('visibilitychange',hide)
    return () => {
      window.removeEventListener('pagehide',clip.cancel)
      document.removeEventListener('visibilitychange',hide)
      clip.cancel()
    }
  },[clip,target,entry.native])
  const busy = ['permission','recording','processing','playing'].includes(phase)
  return <div className="ku-practice">
    <small>YOUR TURN</small>
    <p>How would you say this in {destinations[target].name}?</p>
    <strong>{entry.meaning}</strong>
    <div className="ku-row">
      <button onClick={()=>busy ? clip.stop() : void clip.record()}>
        {busy ? <Square/> : <Mic/>}{phase === 'recording' ? 'Stop recording' : phase === 'playing' ? 'Stop' : busy ? 'Cancel' : 'Record my reply'}
      </button>
      {phase==='recording' && <button onClick={clip.cancel}>Cancel recording</button>}
      {phase==='ready' && <button onClick={()=>clip.play()}><Play/> Hear mine</button>}
      <button onClick={()=>show(!reveal)}>{reveal ? 'Hide' : 'Reveal'} phrase</button>
    </div>
    <small role="status">{problem || (phase==='playbackError' ? 'Your clip couldn’t play. Try recording again.'
      : phase==='permission' ? 'Allow microphone access to begin.' : phase==='recording' ? 'Recording… '
      : phase==='processing' ? 'Preparing your clip…' : 'Listen and compare. Your clip stays on this device and clears when you leave.')}
      {phase==='recording' && <RecordingDuration/>}</small>
    {reveal && <><b lang={target}>{entry.native}</b><i>{entry.roman}</i>
      {!busy && <><AudioLines target={target} text={entry.native}/><RetryVoice/></>}</>}
  </div>
}
