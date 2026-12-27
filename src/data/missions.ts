import { missionsFor, type Turn } from '../../supabase/functions/tea/missions'
import { storyMission } from '../../supabase/functions/tea/story'
import type { Game } from '../services/game'
export { missions, missionsFor, type Mission, type Turn, type Line } from '../../supabase/functions/tea/missions'

// Physical markers and unit IDs stay fixed even when the itinerary changes.
export const cityRoute = [1, 4, 0, 3, 2, 5, 6, 7]
const originalRoute = [0, 1, 2, 3, 4, 5, 6, 7]
export const routeFor = (game: Pick<Game, 'adventure'>) => game.adventure?.active ? cityRoute : originalRoute
export const inStory = (game: Pick<Game, 'adventure'>, index: number) => !!game.adventure?.active && index < 6
export function routeMissions(game: Pick<Game, 'course' | 'adventure'>) {
  const scenes = missionsFor(game.course)
  return game.adventure?.active
    ? scenes.map((scene, i) => inStory(game, i) ? storyMission(game.course, i) : scene)
    : scenes
}

// Offline practice accepts authored variants, optional greetings, punctuation, and common
// variations in Roman spelling. Only the live tutor evaluates meaning freely.
function normalize(text: string) {
  return text.normalize('NFC').toLowerCase()
    .replace(/[\u200b-\u200d]/g, '')
    .replace(/[\p{P}\p{S}\s]+/gu, ' ').trim()
    .replace(/([aeiou])\1+/g, '$1')
}

export function matchesTurn(turn: Turn, input: string) {
  const tamil = /\p{Script=Tamil}/u.test(turn.reply.ml)
  // Only a complete request ending is interchangeable. The preceding
  // quantity, product and destination still need an authored match.
  const form = (text: string) => {
    const value = normalize(text)
    return tamil ? value.replace(/ (?:குடுங்க|கொடுங்கள்)$/u, ' கொடுங்க') : value
  }
  const actual = form(input)
  // Some common spoken requests start with a greeting and a term of address.
  const withoutGreeting = (s: string) => tamil
    ? s.replace(/^(?:vanakkam|வணக்கம்) /, '').replace(/^(?:anna|akka|அண்ணா|அக்கா) /, '')
    : s.replace(/^(?:namaskaram|നമസ്കാരം) /, '')
  const afterGreeting = withoutGreeting(actual)
  return !!actual && [turn.reply.ml, turn.reply.roman, ...turn.alternatives]
    .some(variant => {
      const expected = form(variant)
      return expected === actual || expected === afterGreeting || (tamil && withoutGreeting(expected) === afterGreeting)
    })
}
