import { destinations } from '../data/destinations'
import { useEffect, useState } from 'react'
import { Mic, Play, Square } from 'lucide-react'
import type { SavedPhrase } from '../services/game'
import type { Course } from '../data/destinations'
import { wordPractice, type WordPractice } from '../services/wordPractice'
import { Listen, useStudyAudio } from './StudyAudio'

// Split at word boundaries to keep each explicit playback within the speech API limit.
export function AudioLines({target, text}: {target:Course|'en';text:string}) {
  const audio = useStudyAudio(true,undefined,target)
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
  const [clip] = useState(() => wordPractice(setPhase))
  const [reveal,show] = useState(false)
  useEffect(() => {
    const clear = () => {clip.clear();setPhase('idle')}
    document.addEventListener('visibilitychange',clear)
    return () => { document.removeEventListener('visibilitychange',clear);clear() }
  },[clip])
  const busy = ['permission','recording','processing','playing'].includes(phase)
  return <div className="ku-practice">
    <small>YOUR TURN</small>
    <p>How would you say this in {destinations[target].name}?</p>
    <strong>{entry.meaning}</strong>
    <div className="ku-row">
      <button onClick={()=>busy ? clip.stop() : void clip.record()}>
        {busy ? <Square/> : <Mic/>}{phase === 'recording' ? 'Stop recording' : busy ? 'Stop' : 'Record my reply'}
      </button>
      {phase==='ready' && <button onClick={()=>clip.play()}><Play/> Hear mine</button>}
      <button onClick={()=>show(!reveal)}>{reveal ? 'Hide' : 'Reveal'} phrase</button>
    </div>
    <small role="status">{phase==='error' || phase==='playbackError' ? 'Check microphone access or practise aloud without recording.'
      : phase==='permission' ? 'Allow microphone access to begin.' : 'Listen and compare. Your clip stays on this device and clears when you leave.'}</small>
    {reveal && <><b lang={target}>{entry.native}</b><i>{entry.roman}</i>
      {!busy && <AudioLines target={target} text={entry.native}/>}</>}
  </div>
}
