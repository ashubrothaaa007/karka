import { ToolButton } from './ToolButton'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Backpack,
  Check,
  Coins,
  Compass,
  Flower,
  Headphones,
  Lightbulb,
  Lock,
  Map as MapIcon,
  Navigation,
  RefreshCw,
  ScrollText,
  Shirt,
  Sparkles,
  Square,
  Star,
  X,
} from 'lucide-react'
import { destinations } from '../data/destinations'
import { missionsFor } from '../data/missions'
import { equip, goods, storyCount, unlocked, type Game, type Update } from '../services/game'
import { getTip } from '../services/voice'
import { distance } from '../world/motion'
import { spots } from '../world/layout'
import { Kili } from './Art'
import { cue } from '../audio/cues'
import { symbols, type Navigate } from './Hud'
import { Atlas } from './Atlas'
import { useStudyAudio } from './StudyAudio'

type Panel = { game: Game; update: Update; go: Navigate }

export function Sheet({
  title,
  label,
  icon,
  go,
  children,
  wide = false,
}: {
  title: string
  label: string
  icon: ReactNode
  go: Navigate
  children: ReactNode
  wide?: boolean
}) {
  return (
    <div
      className="k-shade"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) go('Explore')
      }}
    >
      <section
        className={'k-panel k-sheet' + (wide ? ' wide' : '')}
        role="dialog"
        aria-label={title}
        aria-modal="true"
      >
        <div className="k-sheet-head">
          <span>{icon}</span>
          <div>
            <small>{label}</small>
            <h2>{title}</h2>
          </div>
          <button className="k-x" aria-label={'Close ' + title} onClick={() => go('Explore')}>
            <X />
          </button>
        </div>
        <div className="k-sheet-body">{children}</div>
      </section>
    </div>
  )
}

export function Journal({
  game: g,
  go,
  track,
  map,
  player,
}: Pick<Panel, 'game' | 'go'> & { track: (index: number) => void; map: boolean; player: Game['position'] }) {
  const missions = missionsFor(g.course)
  const count = g.completed.filter((i) => i < storyCount).length
  return (
    <Sheet
      title={map ? destinations[g.course].city + ' map' : 'Missions'}
      icon={map ? <MapIcon /> : <ScrollText />}
      wide={map}
      label={map ? 'Explore · North up' : count + ' of ' + storyCount + ' story missions complete'}
      go={go}
    >
      <div className={map ? 'k-map-page' : ''}>
        {map && <Atlas game={g} player={player} />}
        <div className="k-journal">
          {missions.map((m, i) => {
            const active = i === g.target,
              done = g.completed.includes(i),
              open = unlocked(g, i),
              Icon = symbols[i]
            return (
              <div key={m.title}>
                {i === storyCount && <small className="k-subhead">Meet the neighbours</small>}
                <button
                  className={'k-row' + (active ? ' selected' : '')}
                  disabled={!open}
                  onClick={() => track(i)}
                >
                  <span>{map ? i + 1 : !open ? <Lock /> : done ? <Check /> : <Icon />}</span>
                  <div>
                    <strong>{map ? m.place : m.title}</strong> {active && <em>Tracking</em>}
                    <p>{map ? m.npc + ' · ' + m.title : m.place + ' · ' + m.npc}</p>
                    {!open ? <p>Finish “{missions[i - 1].title}” first</p> : !map && <p>{m.objective}</p>}
                  </div>
                  <div>
                    {!map && !done && (
                      <small>
                        +{m.xp} XP · {m.coins} coins
                      </small>
                    )}
                    {open && (
                      <span>
                        {done ? <RefreshCw /> : <Navigation />}
                        {done ? 'Replay' : map ? Math.round(distance(player, spots[i])) + ' m' : 'Track'}
                      </span>
                    )}
                  </div>
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </Sheet>
  )
}
export function Inventory({ game: g, update, go }: Panel) {
  return (
    <Sheet
      title="Inventory"
      icon={<Backpack />}
      label={'Wear your finds in ' + destinations[g.course].city}
      go={go}
      wide
    >
      <div className="k-shop">
        <div className="k-wallet">
          <Kili size={132} scarf={g.scarf} flower={g.accessory === 'bloom'} />
          <strong>
            <Coins />
            {g.coins} coins
          </strong>
          <span>
            <Lightbulb />
            {g.hints} hints
          </span>
          <p>Earn coins from lessons and missions. All learning is free.</p>
        </div>
        <div className="k-goods">
          {goods.map((item) => {
            const { id, type, cost, color, title } = item
            const owned = g.owned.includes(id),
              equipped = type !== 'hints' && g[type] === id,
              locked = !owned && cost > g.coins
            const Icon = {
              shirt: Shirt,
              bag: Backpack,
              scarf: Sparkles,
              accessory: Flower,
              hints: Lightbulb,
            }[type]
            return (
              <div key={id} className="k-row">
                <span style={{ background: color }}>
                  <Icon />
                </span>
                <div>
                  <strong>{title}</strong>
                  <small>{owned ? 'Owned' : cost + ' coins'}</small>
                </div>
                <button
                  disabled={equipped || locked}
                  className="k-cta"
                  onClick={() => update((x) => equip(x, id))}
                >
                  {equipped
                    ? 'Equipped'
                    : owned
                      ? 'Equip'
                      : locked
                        ? 'Need ' + (cost - g.coins)
                        : type === 'hints'
                          ? 'Buy'
                          : 'Buy & equip'}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </Sheet>
  )
}
export function Companion({ game: g, go, near }: Pick<Panel, 'game' | 'go'> & { near:number }) {
  const m = missionsFor(g.course)[g.target],
    step = g.steps[g.target],
    turn = m.turns[step]
  const request = useRef<AbortController | null>(null)
  const audio = useStudyAudio(g.live, g.target, g.course)
  const [tip, setTip] = useState(''),
    [busy, setBusy] = useState(false)
  useEffect(() => () => request.current?.abort(), [])
  async function ask() {
    if (!g.live) {
      cue('hint')
      setTip(turn.tip)
      return
    }
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    try {
      const message = await getTip(g.target, step, controller.signal, g.language, g.course)
      if (controller.signal.aborted) return
      cue('hint')
      setTip(message)
    } catch (e) {
      setTip(e instanceof Error ? e.message : 'Try again later.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Sheet title="Kili’s hints" icon={<Lightbulb />} label="Your squirrel companion" go={go}>
      <div className="k-hints">
        <Kili
          mood={busy ? 'thinking' : audio.playing ? 'speaking' : 'curious'}
          scarf={g.scarf}
          flower={g.accessory === 'bloom'}
          size={149}
        />
        <div>
          <div className="k-speech">
            <small>Where to next</small>
            {g.name}, follow the mint diamond to {m.npc} at {m.place}. {turn.goal}.
          </div>
          {[1,4,5].includes(near) && <div className="k-buttons">
            <ToolButton tab={near === 1 ? 0 : 1}
              seed={near === 1 ? missionsFor(g.course)[1].turns[0].reply.ml : undefined}
              label={near === 1 ? 'Practise asking for a ride?' : near === 4 ? 'Need help understanding a ticket?' : 'Let’s read the menu together.'} />
          </div>}
          <div className="k-phrase">
            <small>Try saying</small>
            <h2 lang={g.course}>{turn.reply.ml}</h2>
            <i>{turn.reply.roman}</i>
            <p lang={g.language}>{turn.reply[g.language]}</p>
            <div className="k-buttons">
              <button
                className="k-alt"
                onClick={() => (audio.playing ? audio.stop() : audio.speak(turn.reply.ml, true))}
              >
                {audio.playing ? <Square /> : <Headphones />}
                {audio.playing ? 'Stop' : 'Listen slowly'}
              </button>
              <ToolButton tab={0} seed={turn.reply.ml} />
              <button className="k-alt" disabled={busy} onClick={ask}>
                <Sparkles />
                {busy ? 'Asking…' : g.live ? 'Ask Kili' : 'Show a tip'}
              </button>
            </div>
            <p role="status">{audio.message}</p>
            <p>{tip}</p>
          </div>
          <div className="k-buttons">
            <button className="k-cta" onClick={() => {
              cue('lesson')
              go('Practice')
            }}>
              Practise this phrase <Star />
            </button>
            <button className="k-alt" onClick={() => go('Map')}>
              <Compass />
              View on map
            </button>
          </div>
        </div>
      </div>
    </Sheet>
  )
}
