import { interpretOrder } from '../src/services/quests'
import { expect, test } from 'vitest'
import { challengeIds, challenges, unitGames, chapterGames } from '../src/data/arcade'
import { courses } from '../src/data/destinations'
import { cityRoute } from '../src/data/missions'
import { dailyGame, gameUnlocked, winGame } from '../src/services/arcade'
import { completedStops, switchCourse, newGame, followCityStory, toggleAdventure, validGame, upgradeGame } from '../src/services/game'
import { storyOrder } from '../supabase/functions/tea/story'

test('curriculum and story have independent maps and every activity has a home',()=>{
  expect(unitGames).toHaveLength(8)
  expect(chapterGames).toHaveLength(6)
  for (const activities of [unitGames,chapterGames]) {
    expect(new Set(activities.flat())).toEqual(new Set(challengeIds))
    expect(activities.every(group=>group.length>0)).toBe(true)
  }
  expect(chapterGames[0]).toContain('auto')
  expect(unitGames[0]).toContain('catch')
  expect(chapterGames[1]).toContain('detective')
  expect(chapterGames[5]).toContain('cinema')
})
test.each(courses)('a completed %s save keeps its story, inventory and XP and unlocks cinema',course=>{
  const fresh=followCityStory(switchCourse(newGame(),course))
  expect(gameUnlocked(fresh,'cinema')).toBe(false)
  expect(winGame(fresh,'cinema',true)).toBe(fresh)
  const completed={...fresh,completed:cityRoute.slice(0,6),target:5,coins:350,coinsEarned:350,xp:880,
    adventure:{...fresh.adventure!,order:storyOrder(course)}}
  const restored=upgradeGame(JSON.parse(JSON.stringify(completed)))!
  expect(restored.completed).toEqual(completed.completed)
  expect(gameUnlocked(restored,'cinema')).toBe(true)
  let g=restored
  for(const id of challengeIds){
    const before=g
    g=winGame(g,id,false)
    expect(g.coins).toBe(before.coins+challenges[id].coins)
    expect(winGame(g,id,false)).toBe(g)
    g=winGame(g,id,true)
    expect(g.stickers?.[id]).toBe('perfect')
    expect(g.coins).toBe(before.coins+challenges[id].coins)
    const other=toggleAdventure(g)
    expect(gameUnlocked(other,id)).toBe(true)
    expect(completedStops(other)).toBe(6)
    expect(winGame(other,id,false)).toBe(other)
    expect(validGame(other)).toBe(true)
  }
  for(const key of ['history','adventure','steps','completed','owned','words','path','lessons','daily','conversations'] as const)
    expect(g[key]).toEqual(restored[key])
  expect(g.coinsEarned).toBe(535)
  expect(g.coins).toBe(535)
  expect(g.xp).toBe(975)
  const next=switchCourse(g,course==='ta'?'ml':'ta')
  expect(next.stickers).toBeUndefined()
  const other=winGame(next,dailyGame(),true)
  expect(other.xp).toBe(g.xp+10)
  const back=switchCourse(upgradeGame(JSON.parse(JSON.stringify(other)))!,course)
  expect(back.stickers).toEqual(g.stickers)
  expect(back.completed).toEqual(g.completed)
  expect(winGame(back,'auto',true)).toBe(back)
})
test('one daily bonus per wallet, no repeated payout on replay or turning the date back',()=>{
  const d='2026-12-01', id=dailyGame(d)
  const reward=winGame(newGame(),id,true,d)
  expect(reward.xp).toBe(15)
  const later=winGame(reward,id,true,'2026-12-08')
  expect(later.xp).toBe(20)
  expect(later.coins).toBe(reward.coins)
  expect(winGame(later,id,true,d)).toBe(later)
  expect(validGame({...reward,stickers:{fake:'won'}})).toBe(false)
  expect(validGame({...reward,stickers:{auto:5}})).toBe(false)
})

test('a reviewed Tamil Dictate transcript may mix a digit with a written quantity',()=>{
  expect(interpretOrder('ta',false,'எனக்கு 2 தோசையும் ஒரு டீயும் வேண்டும்.')).toEqual({amounts:[2,1],correct:true})
})
