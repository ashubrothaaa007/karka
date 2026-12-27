import { ActivityLink } from './ActivityLink'
import { Stickers } from './Stickers'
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
import { inStory, routeFor, routeMissions } from '../data/missions'
import { storyLead } from '../../supabase/functions/tea/story'
import { cityStoryFocus, equip, followCityStory, goods, rewarded, storyCount, toggleAdventure, unlocked, type Game, type Update } from '../services/game'
import { getTip } from '../services/voice'
import { speakingReview, type StudyProps } from '../services/study'
import { distance } from '../world/motion'
import { spots } from '../world/layout'
import { Kili } from './Art'
import { Portrait } from './NpcPortrait'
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
  update,
  go,
  track,
  map,
  player,
}: Panel & { track: (index: number) => void; map: boolean; player: Game['position'] }) {
  const missions = routeMissions(g)
  const route = routeFor(g)
  const activeStory = g.adventure?.active
  const count = g.completed.filter((i) => i < storyCount).length
  const focus = cityStoryFocus(g)
  return (
    <Sheet
      title={map ? destinations[g.course].city + ' map' : 'Missions'}
      icon={map ? <MapIcon /> : <ScrollText />}
      wide={map || activeStory}
      label={map ? 'Explore · North up' : (activeStory ? 'City Story' : 'Original route') + ' · ' + count + ' of 6 complete'}
      go={go}
    >
      <div className={map ? 'k-map-page' : ''}>
        {map && <Atlas game={g} player={player} />}
        <div className={'k-journal' + (activeStory && !map ? ' k-levels' : '')}>
          {!map && <div className="k-story-intro">
            <Kili size={78} scarf={g.scarf} flower={g.accessory === 'bloom'} />
            <div>
              <strong>{activeStory ? 'A day in ' + destinations[g.course].city : 'City Story · Six levels in ' + destinations[g.course].city}</strong>
              <p>{activeStory
                ? focus.finished ? 'You finished all six levels. Revisit any conversation below.'
                  : storyLead(g.course, focus.index)
                : 'Catch a ride, help a local with a missing order and take it to the counter. Six connected conversations.'}</p>
              <small>Both routes save your place. Each stop pays once.</small>
            </div>
            <div className="k-route-actions">
              <button className="k-cta" onClick={() => {
                update(followCityStory)
                go('Explore')
              }}>{!g.adventure ? 'Start City Story' : focus.finished ? 'Revisit City Story' : 'Continue City Story'}</button>
              {activeStory && <button className="k-alt" onClick={() => {
                update(toggleAdventure)
                go('Explore')
              }}>Original route</button>}
            </div>
          </div>}
          {route.map((i, position) => {
            const m = missions[i]
            const active = i === g.target,
              done = g.completed.includes(i),
              open = unlocked(g, i),
              Icon = symbols[i]
            if (!map && inStory(g, i)) {
              const turns = m.turns.length
              const progress = done ? turns : g.steps[i]
              return (
                <button key={i} className={'k-story-stop' + (active ? ' selected' : '')}
                  aria-current={active ? 'step' : undefined} disabled={!open} onClick={() => track(i)}>
                  <Portrait index={i} course={g.course} />
                  <div>
                    <div className="k-stop-meta">
                      <b>Level {position + 1}</b>
                      {!open ? <><Lock /> Locked</> : done ? <><Check /> Completed</>
                        : active ? 'Tracking' : 'Available'}
                    </div>
                    <strong>{m.title}</strong>
                    <span>{m.npc} · {m.place}</span>
                  </div>
                  <p>{m.objective}</p>
                  <div className="k-stop-foot">
                    <span>{progress}/{turns} turns</span>
                    <span>{rewarded(g, i) ? 'Reward claimed' : '+' + m.xp + ' XP · ' + m.coins + ' coins'}</span>
                    {open && <b>{done ? 'Replay' : active || progress ? 'Continue' : 'Track'} <Navigation /></b>}
                  </div>
                </button>
              )
            }
            return (
              <div key={m.title}>
                {i === storyCount && <small className="k-subhead">Meet the neighbours</small>}
                <button
                  className={'k-row' + (active ? ' selected' : '')}
                  disabled={!open}
                  onClick={() => track(i)}
                >
                  <span>{map ? position + 1 : !open ? <Lock /> : done ? <Check /> : <Icon />}</span>
                  <div>
                    <strong>{map ? m.place : m.title}</strong> {active && <em>Tracking</em>}
                    <p>{map ? m.npc + ' · ' + m.title : m.place + ' · ' + m.npc}</p>
                    {!open ? <p>Finish “{missions[route[position - 1]].title}” first</p> : !map && <p>{m.objective}</p>}
                  </div>
                  <div>
                    {!map && !rewarded(g, i) && (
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
      <Stickers game={g}/>
    </Sheet>
  )
}
export function Companion({ game: g, go, near, review }: Pick<Panel, 'game' | 'go'> & Pick<StudyProps,'review'> & { near:number }) {
  const revisit = speakingReview(g)
  const m = routeMissions(g)[g.target],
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
      const message = await getTip(g.target, step, controller.signal, g.language, g.course, inStory(g, g.target))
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
          <div className="ka-opportunities"><ActivityLink id="talk" disabled={busy}/></div>
          <div className="k-speech">
            <small>Where to next</small>
            {g.name}, follow the mint diamond to {m.npc} at {m.place}. {turn.goal}.
          </div>
          {!inStory(g, near) && [1,4,5].includes(near) && <div className="k-buttons">
            <ToolButton tab={near === 1 ? 0 : 1}
              seed={near === 1 ? routeMissions(g)[1].turns[0].reply.ml : undefined}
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
            <ToolButton tab={2} label="Useful phrases" help={{ mission: g.target, step, purpose: 'phrases', fromKili: true }}/>
            {review && revisit && <button className="k-alt" onClick={()=>review(revisit.mission,revisit.step)}>
              <RefreshCw/> Revisit · {revisit.goal}
            </button>}
          </div>
        </div>
      </div>
    </Sheet>
  )
}
