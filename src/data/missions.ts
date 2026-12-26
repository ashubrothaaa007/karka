import type { Turn } from '../../supabase/functions/tea/missions'
export { missions, missionsFor, type Mission, type Turn, type Line } from '../../supabase/functions/tea/missions'

// Offline practice accepts authored variants, optional greetings, punctuation, and common
// variations in Roman spelling. Only the live tutor evaluates meaning freely.
function normalize(text: string) {
  return text.normalize('NFC').toLowerCase()
    .replace(/[\u200b-\u200d]/g, '')
    .replace(/[\p{P}\p{S}\s]+/gu, ' ').trim()
    .replace(/([aeiou])\1+/g, '$1')
}

export function matchesTurn(turn: Turn, input: string) {
  const actual = normalize(input)
  const tamil = /\p{Script=Tamil}/u.test(turn.reply.ml)
  // Some common spoken requests start with a greeting and a term of address.
  const withoutGreeting = (s: string) => tamil
    ? s.replace(/^(?:vanakkam|வணக்கம்) /, '').replace(/^(?:anna|akka|அண்ணா|அக்கா) /, '')
    : s.replace(/^(?:namaskaram|നമസ്കാരം) /, '')
  const afterGreeting = withoutGreeting(actual)
  return !!actual && [turn.reply.ml, turn.reply.roman, ...turn.alternatives]
    .some(variant => {
      const expected = normalize(variant)
      return expected === actual || expected === afterGreeting || (tamil && withoutGreeting(expected) === afterGreeting)
    })
}
