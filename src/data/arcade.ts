// Gameplay IDs stay stable across both itineraries and all course packs.
export const challenges = {
  auto: { name: 'Kili’s Auto Run', coins: 15, skill: 'Phrases', goal: 'Pick the right words to keep Kili moving.' },
  order: { name: 'Fix the Order', coins: 20, skill: 'Recall', goal: 'Spot the mistakes in a customer’s order.' },
  magic: { name: 'Magic Microphone', coins: 20, skill: 'Dictation', goal: 'Describe an order and watch it take shape.' },
  glass: { name: 'Break the Glass', coins: 25, skill: 'Speaking', goal: 'Clear crystal gates with spoken replies.' },
  detective: { name: 'Secret Detective', coins: 20, skill: 'Reading', goal: 'Read a local ticket to find the hidden clues.' },
  bridge: { name: 'Translation Bridge', coins: 15, skill: 'Translation', goal: 'Match meanings to build a way across.' },
  catch: { name: 'Listen and Catch', coins: 15, skill: 'Listening', goal: 'Listen for the right object and quantity.' },
  talk: { name: 'Talk with Kili', coins: 30, skill: 'Conversation', goal: 'Chat freely or complete a practice challenge.' },
  cinema: { name: 'Story Cinema', coins: 25, skill: 'Comprehension', goal: 'Watch a local story and solve three questions.' },
} as const

export type GameId = keyof typeof challenges
export type Stickers = Partial<Record<GameId, 'won' | 'perfect'>>
export const challengeIds = Object.keys(challenges) as GameId[]
// Units follow the original curriculum order. Chapters follow the connected journey.
export const unitGames: readonly GameId[][] = [
  ['catch'], ['auto'], ['bridge'], ['magic'], ['detective'], ['order'], ['glass'], ['cinema','talk'],
]
export const chapterGames: readonly GameId[][] = [
  ['auto'], ['detective','magic'], ['order'], ['bridge','catch'], ['magic'], ['glass','talk','cinema'],
]
export function validStickers(s: unknown) {
  return s === undefined || (!!s && typeof s === 'object' && !Array.isArray(s)
    && Object.entries(s).every(([id,v])=>Object.hasOwn(challenges,id) && (v==='won' || v==='perfect')))
}
