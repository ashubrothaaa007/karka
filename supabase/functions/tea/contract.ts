import type { Course } from './languages.ts'

export const goals = ['order_one_tea', 'less_sugar', 'ask_price', 'thank'] as const
export type Exchange = { learner: string; biju: string }
export type Answer = {
  ml: string
  roman: string
  en: string
  ta: string
  suggestion: string
  suggestionRoman: string
  explanationEn: string
  explanationTa: string
  intent: typeof goals[number] | 'other'
}

export const maxAudioSeconds = 15
export const sampleRate = 16000
export const maxBytes = 44 + sampleRate * 2 * maxAudioSeconds

export type VoiceTarget = Course
// Use Unicode script properties so common marks, currency, digits and danda
// punctuation remain valid. Hindi and Marathi share Devanagari.
const scripts: Record<VoiceTarget, RegExp> = {
  ta: /\p{Script=Tamil}/u, ml: /\p{Script=Malayalam}/u, hi: /\p{Script=Devanagari}/u,
  te: /\p{Script=Telugu}/u, kn: /\p{Script=Kannada}/u, bn: /\p{Script=Bengali}/u,
  mr: /\p{Script=Devanagari}/u, gu: /\p{Script=Gujarati}/u, pa: /\p{Script=Gurmukhi}/u,
  od: /\p{Script=Oriya}/u,
}
const latin = /\p{Script=Latin}/u
const letter = /\p{L}/u
export function isVoiceTarget(value: unknown): value is VoiceTarget {
  return typeof value === 'string' && Object.hasOwn(scripts, value)
}

// Learners may code-mix, use Romanization or reply with a number.
export function wrongScript(text: string, target: VoiceTarget | 'en') {
  for (const ch of text) {
    if (letter.test(ch) && !latin.test(ch) && (target === 'en' || !scripts[target].test(ch))) return true
  }
  return false
}
export function nativeText(text: string, target: VoiceTarget | 'en') {
  const script = target === 'en' ? latin : scripts[target]
  return !wrongScript(text, target) && Array.from(text).some(ch => letter.test(ch) && script.test(ch))
}

export function isText(value: unknown, max = 240): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max
}

export const maxDocumentBytes = 2 * 1024 * 1024
export const documentTypes = ['image/png', 'image/jpeg', 'application/pdf']
export const sourceLimit = 900
export type TranslationDirection = 'fromEnglish' | 'toEnglish'
export type StudyPhrase = { native: string; roman: string; en: string }
export type DocumentStudy = {
  roman: string; explanation: string; words: StudyPhrase[]; practice: StudyPhrase
  question: string; choices: string[]; answer: string
}
export type DocumentStatus = { status: 'pending'; ticket?: string } |
  { status: 'complete' | 'partial'; text: string; truncated: boolean }

// No HTML, hidden controls or bidirectional overrides in document lessons.
export function plainText(value: unknown, max: number): value is string {
  return isText(value, max) && !/[<>\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(value)
}
export function parseTranslation(raw: unknown, target: VoiceTarget, direction: TranslationDirection): string {
  if (!plainText(raw, 2000) || !nativeText(raw, direction === 'toEnglish' ? 'en' : target))
    throw Error('Invalid translation')
  return raw.trim()
}

export function parseScan(raw: unknown, target: VoiceTarget): DocumentStatus {
  const data = raw as Record<string, unknown>
  if (data?.status === 'pending') {
    if (data.ticket === undefined) return { status: 'pending' }
    if (typeof data.ticket === 'string' && /^[\w-]{8,120}\.\d{13}\.[\w-]{43}$/.test(data.ticket))
      return { status: 'pending', ticket: data.ticket }
  }
  if ((data?.status === 'complete' || data?.status === 'partial')
    && plainText(data.text, sourceLimit) && nativeText(data.text, target) && typeof data.truncated === 'boolean')
    return { status: data.status, text: data.text, truncated: data.truncated }
  throw Error('Invalid document result')
}

// Validate evidence again at the public gateway. A generated vocabulary item
// is useful only when the learner can find that exact expression on the page.
export function parseStudy(raw: unknown, source: string, target: VoiceTarget): DocumentStudy {
  if (!plainText(source, sourceLimit) || !nativeText(source, target)) throw Error('Missing source')
  const value = raw as DocumentStudy
  const english = (s: unknown, limit: number) => {
    if (!plainText(s, limit) || !nativeText(s, 'en')) throw Error('Invalid guidance')
    return s.trim()
  }
  const phrase = (item: StudyPhrase): StudyPhrase => {
    if (!plainText(item?.native, 260) || !nativeText(item.native, target))
      throw Error('Unexpected script')
    return { native: item.native.trim(), roman: english(item.roman, 400), en: english(item.en, 400) }
  }
  if (!Array.isArray(value?.words) || value.words.length < 2 || value.words.length > 5)
    throw Error('Missing vocabulary')
  const words = value.words.map(phrase)
  const spellings = new Set(words.map(w => w.native))
  const { answer, choices } = value
  const practice = phrase(value.practice)
  const roman = english(value.roman, 3000)
  const explanation = english(value.explanation, 600)
  const question = english(value.question, 240)
  if (spellings.size !== words.length || words.some(w => w.native.length > 80 || !source.includes(w.native))
    || !Array.isArray(choices) || choices.length !== words.length || new Set(choices).size !== words.length
    || !choices.every(w => spellings.has(w)) || !spellings.has(answer)
    || !practice.native.includes(answer)) throw Error('Unsupported source reference')
  const evidence = new Set(source.match(/\p{N}+/gu) ?? [])
  for (const s of [roman, explanation, question, ...words.flatMap(w => [w.roman, w.en]), practice.native, practice.roman, practice.en]) {
    if (s.match(/\p{N}+/gu)?.some(n => !evidence.has(n))) throw Error('Unsupported number')
  }
  return { roman, explanation, words, question, answer, choices: [...choices], practice }
}

// Some speech recognizers use a sentinel instead of returning an empty string.
export function hasUtterance(value: unknown): value is string {
  if (!isText(value)) return false
  const words = value.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
  return /[\p{L}\p{N}]/u.test(words)
    && !/^(?:no speech(?: detected)?|silence|silent|background noise|noise|inaudible|unintelligible|blank audio|no audio|unknown|unk|music|empty|nan|null)$/i.test(words)
}

function parseDialogue(raw: unknown, target: VoiceTarget = 'ml') {
  if (!raw || typeof raw !== 'object') throw Error('Invalid answer')
  const data = raw as Record<keyof Answer, unknown>
  const fields = ['ml', 'roman', 'en', 'ta', 'suggestion', 'suggestionRoman', 'explanationEn', 'explanationTa'] as const
  const clean = {} as Omit<Answer, 'intent'>
  for (const field of fields) {
    if (target !== 'ml' && (field === 'ta' || field === 'explanationTa')) {
      clean[field] = field === 'ta' ? clean.ml : ''
      continue
    }
    const text = data[field]
    if (!isText(text, field.startsWith('explanation') ? 460 : 260)) throw Error('Missing field')
    if (target !== 'ml' && wrongScript(text, target)) throw Error('Unexpected language')
    clean[field] = text.trim()
  }
  if (!nativeText(clean.ml, target) || !nativeText(clean.suggestion, target)
    || (target === 'ml' && (!scripts.ta.test(clean.ta) || !scripts.ta.test(clean.explanationTa)))
    || (target !== 'ml' && ![clean.roman, clean.en, clean.explanationEn, clean.suggestionRoman].every(t => /[a-z]/i.test(t)))) {
    throw Error('Unexpected language or intent')
  }
  return { ...clean, intent: data.intent }
}

export function parseAnswer(raw: unknown): Answer {
  const data = parseDialogue(raw)
  if (![...goals, 'other'].some(goal => goal === data.intent)) throw Error('Unexpected intent')
  return { ...data, intent: data.intent as Answer['intent'] }
}

export const difficulties = ['Beginner', 'Guided', 'Immersive'] as const
export type Difficulty = typeof difficulties[number]
const dimensions = ['intent', 'grammar', 'vocabulary', 'context', 'politeness'] as const
type Ratings = Record<typeof dimensions[number], number>
export const weights = { intent: 30, grammar: 20, vocabulary: 20, context: 15, politeness: 15 }
const levels = ['none', 'minor', 'major', 'missing'] as const
const rubric = {
  intent: [weights.intent, 20, 10, 0], grammar: [weights.grammar, 15, 10, 0],
  vocabulary: [weights.vocabulary, 15, 10, 0], context: [weights.context, 10, 5, 0],
  politeness: [weights.politeness, 10, 5, 0],
}
type Part = {
  name: keyof Ratings; max: number; value: number; reasonEn: string; reasonTa: string
  issue: typeof levels[number]; correctionEn: string; correctionTa: string
}
type Coaching = {
  learnerMl: string; learnerRoman: string
  meaningEn: string; meaningTa: string
  suggestionEn: string; suggestionTa: string
  missingEn: string; missingTa: string
  vocabularyEn: string; vocabularyTa: string
}
export type Assessment = Omit<Answer, 'intent'> & Coaching & {
  // Unmarked assessments in existing saves are Malayalam. The historical ml
  // and learnerMl fields contain the selected course's original script.
  target?: VoiceTarget
  intent: 'met' | 'other'; ratings: Ratings; score: number; parts: Part[]
}

function coachingField(text: unknown, tamil = false, optional = false): string {
  if (optional && text === '') return ''
  if (!isText(text, 360) || !/\p{L}/u.test(text)
    || (tamil && !/[\u0b80-\u0bff]/.test(text))) throw Error('Missing coaching')
  return text.trim()
}

// Use the same bounds, dimension order and totals on both sides. The model
// cannot change weights, award XP or override the computed score.
export function parseAssessment(raw: unknown, target: VoiceTarget = 'ml'): Assessment {
  const data = parseDialogue(raw, target)
  if (data.intent !== 'met' && data.intent !== 'other') throw Error('Unexpected decision')
  const input = raw as Record<string, unknown>
  if (input.target !== undefined && input.target !== target) throw Error('Unexpected course')
  // Tamil explanations are a separate optional bridge for Malayalam learners.
  // All other courses coach in English.
  const translation = (text: unknown) => target === 'ml' ? coachingField(text, true) : ''
  const explanation = (text: unknown) => {
    const value = coachingField(text)
    if (target !== 'ml' && (wrongScript(value, target) || !/[a-z]/i.test(value))) throw Error('Unexpected coaching language')
    return value
  }
  const scores = input.parts
  if (!Array.isArray(scores) || scores.length !== dimensions.length) throw Error('Incomplete rubric')
  const ratings = {} as Ratings
  const parts = dimensions.map(name => {
    const part = scores.find(item => item?.name === name)
    const max = weights[name]
    const severity = levels.indexOf(part?.issue)
    if (severity < 0) throw Error('Invalid issue')
    // The mission decision is authoritative for intent. Once the requested
    // meaning is understood, additional detail (e.g. explicitly saying "one"
    // when ordering tea) is a suggestion, not an intent penalty. A major
    // mismatch or missing intent conflicts with "met" and fails validation.
    const understood = name === 'intent' && data.intent === 'met' && levels[severity] === 'minor'
    const value = understood ? max : rubric[name][severity]
    if (part.value !== undefined && part.value !== value) throw Error('Inconsistent points')
    ratings[name] = 2 * value / max // The original progress graph reads normalized values from 0 to 2.
    const reasonEn = explanation(part.reasonEn)
    const reasonTa = translation(part.reasonTa)
    if (understood) return {
      name, max, value, issue: 'none' as const, correctionEn: '', correctionTa: '',
      reasonEn: 'Your meaning came through clearly.', reasonTa: translation('உங்கள் கருத்து தெளிவாகப் புரிந்தது.'),
    }
    const correctionEn = severity ? explanation(part.correctionEn) : ''
    const correctionTa = severity ? translation(part.correctionTa) : ''
    if (severity && (reasonEn === correctionEn || (target === 'ml' && reasonTa === correctionTa))) throw Error('Missing correction')
    return { name, max, value, issue: levels[severity], reasonEn, reasonTa, correctionEn, correctionTa }
  })
  const passed = data.intent === 'met'
  if ((passed && (ratings.intent !== 2 || ratings.context === 0))
    || (!passed && ratings.intent === 2)) throw Error('Inconsistent assessment')
  const score = parts.reduce((sum, part) => sum + part.value, 0)
  const learnerMl = coachingField(input.learnerMl, false, true)
  const learnerRoman = coachingField(input.learnerRoman, false, true)
  if ((learnerMl && !nativeText(learnerMl, target)) || (learnerRoman && !/[a-z]/i.test(learnerRoman))
    || (target !== 'ml' && wrongScript(learnerRoman, target))) {
    throw Error('Invalid transcript')
  }
  return {
    ...data, target, intent: data.intent, ratings, score, parts, learnerMl, learnerRoman,
    meaningEn: explanation(input.meaningEn), meaningTa: translation(input.meaningTa),
    suggestionEn: explanation(input.suggestionEn), suggestionTa: target !== 'ml' ? data.suggestion : translation(input.suggestionTa),
    vocabularyEn: explanation(input.vocabularyEn), vocabularyTa: translation(input.vocabularyTa),
    missingEn: passed ? '' : explanation(input.missingEn),
    missingTa: passed ? '' : translation(input.missingTa),
  }
}

export function validateAssessment(x: unknown, target?: VoiceTarget): x is Assessment {
  try {
    const saved = x as Assessment
    const course = saved.target === undefined ? 'ml' : saved.target
    if (!isVoiceTarget(course) || (target && course !== target)) return false
    const checked = parseAssessment(x, course)
    return checked.score === saved.score && typeof saved.missingEn === 'string' && typeof saved.missingTa === 'string'
      && checked.parts.every(({ name, max, value }, i) =>
        saved.parts[i].name === name && saved.parts[i].max === max && saved.parts[i].value === value
        && saved.ratings?.[name] === checked.ratings[name])
  } catch { return false }
}

// Progress and rewards remain under the lesson's control. Ignore extra model fields.
export function meetsGoal(step: number, input: string, answer: Answer) {
  if (answer.intent !== goals[step]) return false
  const value = input.normalize('NFC').toLowerCase()
  return [
    /ചായ|cha+y|chai|tea\b/,
    /കുറ|കമ്മി|അല്പ|അൽപ|ഇത്തിരി|കു[റര]ച|വേണ്ട|മധുര|പഞ്ചസാര|kur|kammi|ithiri|alpam|sugar|pancha/,
    /എത്ര|എന്ത|വില|രൂപ|കാശ്|പണം|eth?ra|vila|roopa|rupa|kaash|price|cost/,
    /നന്ദി|നന്നി|നൻറി|താങ്ക്|നന്ദീ|nan[dn]i|thanks?|thank you/,
  ][step]?.test(value) ?? false
}
