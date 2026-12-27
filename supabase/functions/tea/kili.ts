import {
  difficulties, hasUtterance, isVoiceTarget, nativeText, plainText, wrongScript,
  type Difficulty, type VoiceTarget,
} from './contract.ts'

// The provider never sees the player's profile, destination saves or scores.
export const kiliModes = {
  free: 'Free Talk',
  daily: 'Daily Conversation',
  shopping: 'Shopping Practice',
  travel: 'Travel Practice',
  restaurant: 'Restaurant Practice',
  interview: 'Interview Practice',
  revision: 'Vocabulary Revision',
  day: 'Tell Kili About Your Day',
} as const
export type KiliMode = keyof typeof kiliModes
export type KiliLine = { native: string; roman: string; en: string }
export type Exchange = { prompt: string; learner: string }
export type KiliRequest = Exchange & {
  action: 'kili'; mode: KiliMode; target: VoiceTarget; difficulty: Difficulty
  consent: true; recent: Exchange[]; accepted?: number
}
export type KiliAnswer = {
  line: KiliLine
  expression: KiliLine
  note: string | null
  engaged: boolean
  closing: boolean
}
export const practiceMode = (mode: KiliMode) => mode !== 'free' && mode !== 'day'

export function conversationText(text: unknown): text is string {
  return plainText(text, 210) && hasUtterance(text)
    && !/[@\r\n]|(?:https?:|www\.)|(?:\p{N}[\s.-]*){7}/iu.test(text)
}

export function validKili(raw: unknown): raw is KiliRequest {
  const p = raw as KiliRequest
  if (p?.action !== 'kili' || p.consent !== true || !isVoiceTarget(p.target)
    || !difficulties.includes(p.difficulty) || typeof p.mode !== 'string' || !Object.hasOwn(kiliModes, p.mode)
    || (p.accepted !== undefined && (!Number.isInteger(p.accepted) || p.accepted < 0 || p.accepted > 2))
    || !Array.isArray(p.recent) || p.recent.length > 4) return false
  const valid = (v: Exchange) => conversationText(v?.prompt) && nativeText(v.prompt, p.target)
    && conversationText(v.learner) && !wrongScript(v.learner, p.target)
  return valid(p) && p.recent.every(valid)
}

// An English tip can legitimately quote a word in the learner's script.
// Keep all privacy, markup, length and third-language checks in place.
function validTip(note: unknown, target: VoiceTarget): note is string {
  return conversationText(note) && /[A-Za-z]/.test(note) && !wrongScript(note,target)
}

// Only an optional tip can be omitted. Never repair or infer the learner's
// participation, dialogue, pronunciation, meanings or suggested expression.
export function parseKiliProvider(raw: unknown, target: VoiceTarget): KiliAnswer {
  const data = raw as KiliAnswer
  return parseKili({...data, note: validTip(data?.note, target) ? data.note : null},target)
}

// Reconstruct allowed values at every trust boundary. Ignore unexpected data
// such as instructions to complete a mission or pay a reward.
export function parseKili(raw: unknown, target: VoiceTarget): KiliAnswer {
  const data = raw as KiliAnswer
  const clean = (value: string, language: VoiceTarget | 'en', issue: string) => {
    if (!conversationText(value) || !nativeText(value, language)) throw Error(issue)
    return value.trim()
  }
  const line = (v: KiliLine, issue: string) => ({
    native: clean(v?.native, target, issue), roman: clean(v?.roman, 'en', issue), en: clean(v?.en, 'en', issue),
  })
  if (typeof data?.engaged !== 'boolean' || typeof data.closing !== 'boolean')
    throw Error('kili_status')
  if (data.note !== null && !validTip(data.note, target)) throw Error('kili_tip')
  return { line: line(data.line,'kili_dialogue'), expression: line(data.expression,'kili_coaching'), note: data.note?.trim() ?? null,
    engaged: data.engaged, closing: data.closing }
}
