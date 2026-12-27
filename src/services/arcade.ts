import { challenges, challengeIds, type GameId } from '../data/arcade'
import { activity, cityStoryFocus, dateKey, type Game } from './game'

export function gameUnlocked(game: Game, id: GameId) {
  return Object.hasOwn(challenges,id) && (id !== 'cinema' || cityStoryFocus(game).finished)
}

// A single daily pick for the shared wallet. No date-based reroll when switching cities.
export function dailyGame(day = dateKey()) {
  const picks = challengeIds.filter(id => id !== 'cinema' && id !== 'talk')
  return picks[Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000) % picks.length]
}
export function awardFor(game: Game, id: GameId, day = dateKey()) {
  const first = !game.stickers?.[id]
  const daily = dailyGame(day) === id && (!game.arcadeDay || game.arcadeDay < day)
  return { first, daily, coins: first ? challenges[id].coins : 0, xp: (first ? 10 : 0) + (daily ? 5 : 0) }
}

export function winGame(game: Game, id: GameId, perfect: boolean, day = dateKey()): Game {
  if (!gameUnlocked(game, id)) return game
  const award = awardFor(game, id, day)
  const better = perfect && game.stickers?.[id] !== 'perfect'
  if (!award.first && !award.daily && !better) return game
  return activity({
    ...game,
    stickers: { ...game.stickers, [id]: perfect ? 'perfect' : game.stickers?.[id] ?? 'won' },
    arcadeDay: award.daily ? day : game.arcadeDay,
    xp: game.xp + award.xp,
    coins: game.coins + award.coins,
    coinsEarned: game.coinsEarned + award.coins,
  })
}
