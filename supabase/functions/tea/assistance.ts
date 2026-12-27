// Shared wire contracts. Assistance can only select public course content,
// report configuration, or return an editable diary note.
export type Assistance = { prism: boolean; embeddings: boolean; dictate: boolean }
export function parseAssistance(raw: unknown): Assistance {
  const data = raw as Assistance
  if (typeof data?.prism !== 'boolean' || typeof data.embeddings !== 'boolean' || typeof data.dictate !== 'boolean')
    throw Error('Invalid configuration')
  return { prism: data.prism, embeddings: data.embeddings, dictate: data.dictate }
}

export const topics = ['quantity', 'direction', 'price', 'time', 'preference', 'courtesy', 'other'] as const
export type Topic = typeof topics[number]
export function parseTopic(raw: unknown): Topic {
  if (!topics.includes(raw as Topic)) throw Error('Unknown hint')
  return raw as Topic
}

export function parseIndices(raw: unknown): number[] {
  if (!Array.isArray(raw) || raw.length !== 3 || new Set(raw).size !== 3
    || raw.some(index => !Number.isInteger(index) || index < 0 || index >= 64))
    throw Error('Invalid phrase references')
  return raw
}

// The learner can look up the actual example separately. Here, show other
// chances to practise, even if several scenes repeat the very same phrase.
export function otherPhrases(lines: string[], current: string, ranked: number[]) {
  const key = (s: string) => s.normalize().replace(/[\p{P}\p{S}\s]+/gu, '')
  const seen = new Set([key(current)])
  return ranked.filter(i => {
    if (!lines[i] || seen.has(key(lines[i]))) return false
    seen.add(key(lines[i]))
    return true
  }).slice(0, 3)
}

// Never accept a free-text query, uploaded text, history or a saved phrase.
export function validLocation(data: Record<string, unknown>) {
  return Object.keys(data).every(k => ['action', 'target', 'mission', 'step', 'story'].includes(k))
    && Number.isInteger(data.mission) && Number(data.mission) >= 0 && Number(data.mission) < (data.story ? 6 : 8)
    && Number.isInteger(data.step) && Number(data.step) >= 0
    && (data.story === undefined || typeof data.story === 'boolean')
}

// Use a separate media type so old gateways cannot route notes to Saaras.
export const diaryType = 'audio/x-wav'
export function parseNote(raw: unknown) {
  const note = raw as { text: string; degraded: boolean }
  if (typeof note?.text !== 'string' || note.text.length > 800 || !/[\p{L}\p{N}]/u.test(note.text)
    || /[<>\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(note.text)
    || typeof note.degraded !== 'boolean') throw Error('Invalid note')
  return { text: note.text.trim(), degraded: note.degraded }
}
