import { afterEach, expect, test, vi } from 'vitest'
import { courses } from '../src/data/destinations'
import { loadCourse } from '../src/data/loadCourse'
import { cityRoute, routeMissions } from '../src/data/missions'
import {
  cityStoryFocus, complete, continueTurn, followCityStory, newGame, readGame, recordAttempt,
  saveGame, switchCourse, toggleAdventure, unlocked,
  upgradeGame, validGame, type Game, type HistoryEntry,
} from '../src/services/game'
import { achievements, pathNodes, speakingReview } from '../src/services/study'
import { evaluate, getTip } from '../src/services/voice'
import { guide, matchesPaper, paperText } from '../src/services/tools'
import { storyOrder, storyPapers } from '../supabase/functions/tea/story'
import { spawn, trafficSolids } from '../src/world/layout'
import { actor, advance, canStand, controls, nearby, release, walkWithKili } from '../src/world/motion'
import { routes } from '../src/world/traffic'

afterEach(() => vi.unstubAllGlobals())

function temporaryStorage() {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  })
  return data
}

function restored(g: Game) {
  const copy = upgradeGame(JSON.parse(JSON.stringify(g)))
  expect(copy).not.toBeNull()
  return copy!
}

function answer(game: Game, mission: number, patch: Partial<HistoryEntry> = {}) {
  const step = game.steps[mission]
  const turn = routeMissions(game)[mission].turns[step]
  return recordAttempt(game, {
    source: 'conversation', story: !!game.adventure?.active && mission < 6,
    mission, step, prompt: turn.owner.ml, reply: turn.reply.ml, time: Date.now(),
    live: false, spoken: false, passed: true, feedback: turn.tip, ...patch,
  })
}

function finish(game: Game, index: number) {
  const turns = routeMissions(game)[index].turns
  for (let step = game.steps[index]; step < turns.length; step++) {
    expect(game.steps[index]).toBe(step)
    const attempt = answer(game, index)
    game = step + 1 === turns.length ? complete(attempt,index) : continueTurn(attempt,index,step)
  }
  return game
}

test.each(courses)('%s keeps both routes, all six spoken checkpoints and one wallet', async course => {
  await loadCourse(course)
  let g = switchCourse(newGame(), course)
  g = continueTurn(answer(g,0),0,0)
  const original = g
  g = toggleAdventure(g)
  expect(g.target).toBe(1)
  expect(unlocked(g,0)).toBe(false)
  expect(unlocked(g,6)).toBe(true)
  expect(pathNodes(g)[0].find(n => n.kind === 'npc')?.lock).toContain('Missing Order')
  const scenes = routeMissions(g)
  let xp = 0
  let coins = 0
  for (const [chapter,i] of cityRoute.slice(0,6).entries()) {
    expect(g.target).toBe(i)
    expect(unlocked(g,i)).toBe(true)
    expect(g.completed).toEqual(cityRoute.slice(0,chapter))
    const paper = storyPapers(course)[i]
    if (paper) {
      expect(matchesPaper(paperText(paper),paper)).toBe(true)
      expect(matchesPaper(paper.lines[0].native,paper)).toBe(false)
    }
    expect(await guide(scenes[i].turns[0].reply.ml,course)).toMatchObject({ml:scenes[i].turns[0].reply.ml})
    for (const patch of [{passed:false},{source:'practice' as const},{live:true},{story:false},{reply:'bad reply'},{reply:''}]) {
      const invalid = answer(g,i,patch)
      expect(continueTurn(invalid,i,0)).toBe(invalid)
      expect(complete(invalid,i)).toBe(invalid)
    }
    if (i === 4) expect(g.adventure?.order).toBeUndefined()
    g = finish(g,i)
    if (chapter >= 1) expect(g.adventure?.order).toEqual(storyOrder(course))
    xp += scenes[i].xp
    coins += scenes[i].coins
    expect([g.xp,g.coins,g.conversations]).toEqual([xp,coins,chapter+1])
    expect(complete(g,i)).toBe(g)
    expect(validGame(g)).toBe(true)
    const away = switchCourse(g,course === 'ml' ? 'ta' : 'ml')
    // A new destination follows the route. Previously visited cities keep
    // their own choice, including the original Kochi profile created above.
    expect(away.adventure?.order).toBeUndefined()
    expect(away.completed).toEqual([])
    expect(away.history).toEqual([])
    g = switchCourse(upgradeGame(JSON.parse(JSON.stringify(away)))!,course)
  }
  expect(g.completed).toEqual(cityRoute.slice(0,6))
  expect(finish(g,1).xp).toBe(xp)
  const resumed = toggleAdventure(g)
  expect(resumed.steps).toEqual(original.steps)
  expect(resumed.target).toBe(original.target)
  expect(achievements(resumed)[5].earned).toBe(true)
  const done = finish(resumed,0)
  expect([done.xp,done.coins]).toEqual([xp,coins])
  expect(toggleAdventure(done).completed).toEqual(g.completed)
  expect(validGame({...g,adventure:{...g.adventure!,order:{...storyOrder(course),quantity:100}}})).toBe(false)
})

test('a new guest starts at the driver in each city, retaining checkpoints and route choices on return', async () => {
  temporaryStorage()
  const fresh = readGame()
  expect(fresh.returning).toBe(false)
  let g = fresh.game
  for (const course of courses) {
    await loadCourse(course)
    g = switchCourse(g, course)
    expect(g.adventure?.active).toBe(true)
    expect(g.target).toBe(1)
    expect(routeMissions(g)[g.target].role).toMatch(/driver/i)
    expect(unlocked(g, 0)).toBe(false)
    expect(g.history).toEqual([])
    g = continueTurn(answer(g, 1), 1, 0)
    expect(g.steps[1]).toBe(1)
  }
  g = toggleAdventure(switchCourse(g, 'ta'))
  g = continueTurn(answer(g, 0), 0, 0)
  expect(saveGame(g)).toBe(true)
  const saved = readGame()
  expect(saved.returning).toBe(true)
  expect(saved.game).toEqual(g)
  const kochi = switchCourse(saved.game, 'ml')
  expect(kochi.adventure?.active).toBe(true)
  expect(kochi.steps[1]).toBe(1)
  const chennai = switchCourse(kochi, 'ta')
  expect(chennai.adventure?.active).toBe(false)
  expect(chennai.steps[0]).toBe(1)
  expect(followCityStory(chennai).steps[1]).toBe(1)
})

test('legacy tea guests keep the current reply, Tamil coaching and already paid tea reward', () => {
  const storage = temporaryStorage()
  storage.set('karka:guest:v1', JSON.stringify({ step: 2, language: 'ta', simplified: true }))
  const original = readGame().game
  expect(original).toMatchObject({ language: 'ta', simplified: true, target: 0 })
  expect(original.steps[0]).toBe(2)
  expect(original.adventure).toBeUndefined()
  expect(toggleAdventure(followCityStory(original)).steps).toEqual(original.steps)
  storage.set('karka:guest:v1', JSON.stringify({ completed: true, language: 'ta' }))
  const paid = readGame().game
  expect(paid).toMatchObject({ target: 1, completed: [0], xp: 50 })
  const kiosk = finish(finish(followCityStory(paid), 1), 4)
  const seller = finish(kiosk, 0)
  expect([seller.xp, seller.coins]).toEqual([kiosk.xp, kiosk.coins])
})

test('a v2 profile without a story flag retains the original route and can continue either visit', () => {
  const storage = temporaryStorage()
  const guest = { ...switchCourse(newGame(), 'ta'), name: 'Maya', profileReady: true }
  const original = continueTurn(answer(guest, 0), 0, 0)
  storage.set('karka:city:v2', JSON.stringify(original))
  expect(readGame()).toEqual({ game: original, returning: true })
  const firstRide = finish(followCityStory(readGame().game), 1)
  const onDetour = { ...continueTurn(answer(firstRide, 4), 4, 0), target: 6 }
  const resumed = toggleAdventure(onDetour)
  expect(resumed.steps).toEqual(original.steps)
  expect(resumed.target).toBe(0)
  expect(cityStoryFocus(resumed)).toEqual({ index: 4, finished: false })
  const next = followCityStory(restored(resumed))
  expect(next.target).toBe(4)
  expect(next.steps[4]).toBe(1)
  expect(next.history).toEqual(onDetour.history)
})

test.each(courses)('%s saves the directions turn across both routes and a city switch, with one payout', async course => {
  await loadCourse(course)
  let g = followCityStory(switchCourse(newGame(), course))
  for (const index of [1, 4, 0, 3, 2]) g = finish(g, index)
  for (let i = 0; i < 3; i++) {
    const attempt = answer(g, 5)
    expect(complete(attempt, 5)).toBe(attempt)
    g = continueTurn(attempt, 5, i)
  }
  expect(g.steps[5]).toBe(3)
  expect(routeMissions(g)[5].turns[3].goal).toMatch(/directions/)
  const missed = restored(answer(g, 5, { passed: false, reply: 'wrong' }))
  expect(complete(missed, 5)).toBe(missed)
  expect(missed.history.at(-1)).toMatchObject({ step: 3, mission: 5, story: true })
  const other = course === 'ml' ? 'ta' : 'ml'
  const away = restored(switchCourse(missed, other))
  expect(away.parked[course]?.steps[5]).toBe(3)
  const classic = restored(toggleAdventure(switchCourse(away, course)))
  expect(classic.steps[5]).toBe(0)
  expect(classic.adventure?.paused.steps[5]).toBe(3)
  const parked = restored(switchCourse(classic, other))
  const back = followCityStory(switchCourse(parked, course))
  expect(back.steps[5]).toBe(3)
  expect(back.history).toEqual(missed.history)
  expect(validGame({ ...back, steps: back.steps.map((step, i) => i === 5 ? 4 : step) })).toBe(false)
  expect(validGame({ ...classic, steps: classic.steps.map((step, i) => i === 5 ? 3 : step) })).toBe(false)
  const invalidHistory = back.history.map(entry => ({ ...entry, story: false }))
  expect(validGame({ ...back, history: invalidHistory })).toBe(false)
  for (const patch of [{ source: 'practice' as const }, { story: false }, { live: true }, { reply: 'wrong' }]) {
    const invalid = answer(back, 5, patch)
    expect(complete(invalid, 5)).toBe(invalid)
  }
  const paid = restored(finish(back, 5))
  expect(cityStoryFocus(paid)).toEqual({ index: 5, finished: true })
  expect(paid.xp - back.xp).toBe(routeMissions(back)[5].xp)
  expect(paid.history.at(-1)).toMatchObject({ step: 3, story: true, finished: true })
  const replay = finish(paid, 5)
  let original = toggleAdventure(replay)
  for (const index of [0, 1, 2, 3, 4, 5]) original = finish(original, index)
  expect([original.xp, original.coins, original.coinsEarned]).toEqual([paid.xp, paid.coins, paid.coinsEarned])
  expect(validGame(original)).toBe(true)
})

test.each([false, true])('Kili walks from spawn to all six conversation ranges in sequence (camera follow %s)', facePath => {
  const player = actor({ ...spawn, yaw: 0 })
  const input = controls()
  const traffic = routes()
  const dt = facePath ? 1 / 60 : 1 / 30
  if (facePath) trafficSolids.push(...traffic.bodies)
  try {
    for (const index of [1, 4, 0, 3, 2, 5]) {
      walkWithKili(input, player, index, facePath)
      expect(input.walk?.target).toBe(index)
      for (let elapsed = 0; input.walk && elapsed < 30; elapsed += dt) {
        advance(player, input, dt)
        if (facePath) traffic.advance(dt, player)
        if (!canStand(player)) throw Error('Kili walked through scenery')
      }
      expect(nearby(player), 'NPC ' + index + ' from ' + player.x + ', ' + player.z).toBe(index)
      expect(input.walk).toBeNull()
      walkWithKili(input, player, index, facePath)
      expect(input.walk).toBeNull()
      release(input)
    }
  } finally {
    if (facePath) trafficSolids.splice(-traffic.bodies.length)
  }
})

test('release, keyboard, touch, camera and jump input immediately stop Kili’s walk', () => {
  const player = actor({ ...spawn, yaw: 0 })
  const input = controls()
  for (const interrupt of [
    () => release(input), () => input.keys.add('KeyW'), () => { input.side = 1 },
    () => { input.dx = 10 }, () => { input.jump = true },
  ]) {
    walkWithKili(input, player, 1, true)
    advance(player, input, 1 / 60)
    expect(input.walk).not.toBeNull()
    interrupt()
    advance(player, input, 1 / 60)
    expect(input.walk).toBeNull()
    release(input)
    const { x, z } = player
    advance(player, input, 1 / 60)
    expect(player).toMatchObject({ x, z })
  }
})

test('a shared challenge cannot unlock an unpaid chest before the new conversation', () => {
  const game = toggleAdventure({...newGame(),path:{'1.words':5,'1.listen':5,'1.build':2,'1.speak':1,'1.challenge':4}})
  expect(pathNodes(game)[1].find(n=>n.kind==='chest')?.lock).toContain('Meet Ravi')
})

test('rehearsal retires a local revision suggestion without advancing a mission', () => {
  const game = toggleAdventure(newGame())
  const missed = answer(game,1,{reply:'wrong place',passed:false})
  expect(speakingReview(missed)).toMatchObject({mission:1,step:0})
  expect(speakingReview(toggleAdventure(missed))).toBeUndefined()
  const practised = answer(missed,1,{source:'practice'})
  expect(speakingReview(practised)).toBeUndefined()
  expect(continueTurn(practised,1,0)).toBe(practised)
  expect(practised.xp).toBe(0)
})

test('legacy servers cannot silently grade the wrong scene or supply its tip',async () => {
  vi.stubGlobal('fetch',async ()=>Response.json({tip:'Go to the station.',answer:{}}))
  try {
    const signal = new AbortController().signal
    await expect(getTip(1,0,signal,'en','ta',true)).rejects.toThrow()
    await expect(evaluate(1,0,'tea kadaikku ponga',[],signal,'Beginner','ta',true)).rejects.toThrow()
  } finally { vi.unstubAllGlobals() }
})
