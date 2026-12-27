import { createContext, useContext } from 'react'
import { Gamepad2, Lock, MessagesSquare, Clapperboard } from 'lucide-react'
import { challenges, type GameId } from '../data/arcade'

export const ActivityContext = createContext<{ open:(id:GameId)=>void; cinema:boolean } | null>(null)

export function ActivityLink({id, disabled, label}: {id:GameId; disabled?:boolean; label?:string}) {
  const play = useContext(ActivityContext)
  if (!play) return null
  const locked = id === 'cinema' && !play.cinema
  const Icon = locked ? Lock : id === 'talk' ? MessagesSquare : id === 'cinema' ? Clapperboard : Gamepad2
  return <button type="button" className="ka-link" disabled={disabled || locked}
    title={locked ? 'Complete all six story chapters' : challenges[id].goal}
    onClick={()=>play.open(id)}>
    <Icon size={17}/>{label ?? challenges[id].name}{locked && ' · Finish chapter 6'}
  </button>
}
