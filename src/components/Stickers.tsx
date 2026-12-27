import { BadgeCheck, Lock, Star, Stamp } from 'lucide-react'
import { destinations, courses } from '../data/destinations'
import { challenges, challengeIds } from '../data/arcade'
import type { Game } from '../services/game'

export function Stickers({game}:{game:Game}) {
  const earned = challengeIds.filter(id=>game.stickers?.[id])
  const badges = courses.filter(course=>{
    const g = game.course===course ? game : game.parked[course]
    return g && challengeIds.every(id=>g.stickers?.[id])
  })
  return <section className="ka-stamps">
    <div><Stamp size={21}/> {destinations[game.course].city} stickers · {earned.length}/{challengeIds.length}</div>
    <p>Win each activity once for a sticker. Collect all nine for a city badge.</p>
    <div className="ka-stamp-row">
      {challengeIds.map(id=><span key={id} data-earned={!!game.stickers?.[id]}>
        {game.stickers?.[id]==='perfect'?<Star size={15} fill="currentColor"/>:game.stickers?.[id]?<BadgeCheck size={15}/>:<Lock size={13}/>}
        {challenges[id].name}
      </span>)}
    </div>
    {badges.length>0 && <div className="ka-stamp-row">{badges.map(course=><strong key={course}><BadgeCheck size={18}/> {destinations[course].city} explorer</strong>)}</div>}
  </section>
}
