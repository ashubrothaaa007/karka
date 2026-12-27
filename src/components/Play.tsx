import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Coins, Star, X } from 'lucide-react'
import { challenges, type GameId } from '../data/arcade'
import { destinations } from '../data/destinations'
import { awardFor, winGame } from '../services/arcade'
import { dateKey, type Game, type Update } from '../services/game'
import { cancelVoice } from '../audio/focus'
import { cue } from '../audio/cues'
import { Kili } from './Art'
import '../styles/arcade.css'

const City = lazy(()=>import('./CityArcade'))
const Quests = lazy(()=>import('./QuestArcade'))
const KiliTalk = lazy(()=>import('./KiliTalk'))

export default function Play({game,id,update,close,fromCollection}:{
  game:Game;id:GameId;update:Update;close:()=>void;fromCollection:boolean
}){
  const dialog=useRef<HTMLDialogElement>(null)
  const won=useRef(false)
  const [receipt,show]=useState<ReturnType<typeof awardFor>>()
  const [summary,finish]=useState(false)
  const [run,again]=useState(0)
  const title=challenges[id].name
  useEffect(()=>{
    const el=dialog.current!
    el.showModal()
    return ()=>{cancelVoice();el.close()}
  },[])
  useEffect(()=>{
    dialog.current?.querySelector('.ka-stage')?.scrollTo(0,0)
    if(summary) dialog.current?.querySelector<HTMLButtonElement>('.ka-earned .k-cta')?.focus()
  },[summary])
  const onWin=(perfect:boolean)=>{
    if(won.current || !dialog.current?.open) return
    won.current=true
    const day=dateKey()
    show(awardFor(game,id,day))
    update(g=>winGame(g,id,perfect,day))
    if(id!=='talk'){
      finish(true)
      cue('encourage')
    }
  }
  const exit=()=>{
    cancelVoice()
    if(receipt && !summary) finish(true)
    else close()
  }
  const props={game,onWin}
  return <dialog ref={dialog} className="ka-play" aria-label={title}
    onCancel={e=>{e.preventDefault();exit()}}>
    <header>
      <div><small>{destinations[game.course].city} · {destinations[game.course].name}</small><h2>{title}</h2></div>
      <button type="button" onClick={exit}>{summary||id==='talk'?'Close activity':'Skip activity'} <X size={18}/></button>
    </header>
    <div className="ka-stage">
      {summary && receipt ? <section className="ka-earned" role="status">
        <Kili size={170} scarf={game.scarf} flower={game.accessory==='bloom'} mood="celebrating"/>
        <small>{destinations[game.course].city} · {challenges[id].skill}</small>
        <h2>{receipt.first?'New sticker earned!':'Practice complete!'}</h2>
        <strong>{game.stickers?.[id]==='perfect'&&<Star fill="currentColor"/>}{title}</strong>
        <p>{receipt.first?'You added a sticker to your collection in Progress.':'You already earned the coins for this activity.'}</p>
        {receipt.xp>0 && <div>{receipt.coins>0&&<><Coins size={22}/> +{receipt.coins} coins · </>}+{receipt.xp} XP {receipt.daily&&'including today’s bonus'}</div>}
        <div className="ka-actions">
          <button className="k-cta" onClick={close}>{fromCollection?'Back to Mini Games':'Back to learning'}</button>
          <button onClick={()=>{won.current=false;show(undefined);finish(false);again(n=>n+1)}}>Play again</button>
        </div>
      </section> : <Suspense key={run} fallback={<p role="status">Getting ready…</p>}>
        {id==='talk'?<KiliTalk {...props} onClose={exit}/>:
          id==='glass'||id==='magic'||id==='detective'?<Quests {...props} id={id}/>:<City {...props} id={id}/>}
      </Suspense>}
    </div>
  </dialog>
}
