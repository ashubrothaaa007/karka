import { useContext } from 'react'
import { ArrowRight, Award, BookOpen, Check, Coins, Footprints, Lock, RotateCcw, Star, X } from 'lucide-react'
import { challenges, challengeIds, chapterGames } from '../data/arcade'
import { destinations } from '../data/destinations'
import { cityRoute, routeMissions } from '../data/missions'
import { cityStoryFocus, dateKey, rewarded, storyCount, toggleAdventure, unlocked, type Game } from '../services/game'
import { dailyGame, gameUnlocked } from '../services/arcade'
import { ActivityContext, ActivityLink } from './ActivityLink'
import { Kili } from './Art'
import { CityIntro } from './ChennaiIntro'
import { ArcadeArt } from './ArcadeArt'
import { Stickers } from './Stickers'
import type { Navigate } from './Hud'
import { Portrait } from './NpcPortrait'
import '../styles/arcade.css'

type Props = { game:Game; go:Navigate; story:boolean; start:(mission:number,walk:boolean)=>void }
export default function Arcade({game,go,story,start}:Props){
  const city=destinations[game.course]
  const title=story?'Story Mode':'Mini Games'
  return <main className="ka-main">
    <header className="ka-top">
      <div><small>{city.name} · {city.city}</small><h1>{title}</h1></div>
      <span><Coins size={20}/>{game.coins}</span>
      <button aria-label={'Close '+title} onClick={()=>go('Explore')}><X/></button>
    </header>
    <div className="ka-scroll" tabIndex={0} key={title} aria-label={title}>
      {story ? <Chapters game={game} go={go} start={start}/> : <Collection game={game}/>}
    </div>
  </main>
}

function Chapters({game,go,start}:Omit<Props,'story'>){
  // Preview the other itinerary without changing a returning player's checkpoint.
  const g = game.adventure?.active ? game : toggleAdventure(game)
  const focus=cityStoryFocus(g)
  const selection=focus.finished ? cityRoute[0] : focus.index
  const missions=routeMissions(g)
  const count=g.completed.filter(i=>i<storyCount).length
  return <>
    <section className="ka-banner">
      <Kili size={90} scarf={g.scarf} flower={g.accessory==='bloom'} mood={focus.finished?'celebrating':'curious'}/>
      <div><small>City Story · {count} of 6 chapters complete</small>
        <h2>{focus.finished?'Story completed':missions[selection].title}</h2>
        <p>{focus.finished?'Replay chapters or keep practising in '+destinations[g.course].city+'.':missions[selection].turns[g.steps[selection]].goal}</p>
        <div className="ka-meter" aria-hidden>{cityRoute.slice(0,6).map(i=><i key={i} data-done={g.completed.includes(i)}/>)}</div>
      </div>
      <div className="ka-actions">
        <button className="k-cta" onClick={()=>start(selection,true)}><Footprints/> Walk with Kili</button>
        {focus.finished && <><button onClick={()=>go('Learning Path')}>Continue learning</button>
          <button onClick={()=>go('Destinations')}>Choose another destination</button></>}
      </div>
    </section>
    <CityIntro course={game.course}/>
    <div className="ka-row"><h2>{focus.finished?'Replay chapters':'Story chapters'}</h2>
      <button onClick={()=>go('Missions')}>Missions <ArrowRight size={16}/></button>
    </div>
    <div className="ka-chapters">
      {cityRoute.slice(0,storyCount).map((i,n)=>{
        const m=missions[i],done=g.completed.includes(i),available=unlocked(g,i)
        return <section key={i} className="ka-chapter" data-current={i===selection} data-locked={!available}>
          <div className="ka-chapter-head">
            <Portrait index={i} course={game.course}/>
            <div><small>Chapter {n+1} · {done?'Completed':available?'Available':'Locked'}</small>
              <h3>{m.title}</h3><p>{m.npc} · {m.place}</p></div>
          </div>
          <p>{m.objective}</p>
          <div className="ka-info">
            <span>{done?m.turns.length:g.steps[i]}/{m.turns.length} turns</span>
            <span>{rewarded(g,i)?'Reward claimed':m.xp+' XP · '+m.coins+' coins'}</span>
          </div>
          {available && <div className="ka-opportunities">{chapterGames[n].map(id=><ActivityLink key={id} id={id}/>)}</div>}
          <div className="ka-chapter-footer">
            {available ? <>
              <button className="k-cta" onClick={()=>start(i,false)} aria-label={(done?'Replay':g.steps[i]?'Continue':'Start')+' '+m.title}>
                {done?<RotateCcw/>:<BookOpen/>}{done?'Replay':g.steps[i]?'Continue':'Start'}
              </button>
              <button onClick={()=>start(i,true)}><Footprints size={18}/> Walk to {m.npc}</button>
            </> : <span><Lock size={15}/> Finish chapter {n} first</span>}
          </div>
        </section>
      })}
    </div>
    <p className="ka-caption">Optional activities are for practice. Complete each conversation with the NPC to unlock the next chapter.</p>
  </>
}

function Collection({game}:{game:Game}){
  const play=useContext(ActivityContext)!
  const pick=dailyGame()
  const today=game.arcadeDay===dateKey()
  return <>
    <section className="ka-pick">
      <Kili size={66} scarf={game.scarf} flower={game.accessory==='bloom'}/>
      <div><small>{today?'Daily bonus collected':'Today’s pick · +5 XP'}</small>
        <h2>{challenges[pick].name}</h2></div>
      <button onClick={()=>play.open(pick)}>{today?'Practise again':'Play daily'} <ArrowRight size={17}/></button>
    </section>
    <div className="ka-row"><h2>Play and learn</h2>
      <span><Award size={18}/>{Object.keys(game.stickers??{}).length}/9 stickers</span>
    </div>
    <div className="ka-grid">
      {challengeIds.map(id=>{
        const item=challenges[id],win=game.stickers?.[id],locked=!gameUnlocked(game,id)
        return <button className="ka-tile" key={id} aria-label={item.name} disabled={locked}
          aria-describedby={'ka-goal-'+id} onClick={()=>play.open(id)}>
          <ArcadeArt id={id} scarf={game.scarf} flower={game.accessory==='bloom'}/>
          <span className="ka-tag">{item.skill}</span>
          <div className="ka-title"><h3>{item.name}</h3>
            <span>{win==='perfect'?<Star size={18} fill="currentColor"/>:win?<Check size={17}/>:<Coins size={15}/>}{win?'Won':'+'+item.coins}</span>
          </div>
          <p id={'ka-goal-'+id}>{locked?'Complete Story Mode to unlock the local film.':item.goal}</p>
          <b>{locked?<><Lock size={15}/> Locked</>:<>{win?'Play again':id==='talk'?'Start a chat':id==='cinema'?'Watch story':'Play'} <ArrowRight size={15}/></>}</b>
        </button>
      })}
    </div>
    <p className="ka-caption">First wins earn coins and 10 XP. Replay for a perfect star. Skipping costs nothing.</p>
    <Stickers game={game}/>
  </>
}
