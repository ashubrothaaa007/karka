import { devicePractice, serviceError } from './voice'
import { authorizeTool } from './tools'
import { missionsFor, type Line } from '../data/missions'
import type { Course } from '../data/destinations'
import { storyMission } from '../../supabase/functions/tea/story'
import { maxBytes } from '../../supabase/functions/tea/contract'
import {
  diaryType, otherPhrases, parseAssistance, parseIndices, parseNote, parseTopic,
  type Assistance, type Topic,
} from '../../supabase/functions/tea/assistance'

const disabled: Assistance = { prism: false, embeddings: false, dictate: false }
let availability: { flags: Assistance; expires: number } | undefined

async function request(body: object, signal: AbortSignal, target?: Course) {
  signal.throwIfAborted()
  const diary = body instanceof Blob
  const headers: Record<string, string> = {
    'x-karka-client': 'lesson',
    'content-type': diary ? diaryType : 'application/json',
    ...(diary && target ? { 'x-karka-target': target, 'x-karka-purpose': 'diary', 'x-karka-consent': 'yes' } : {}),
  }
  const probe = !diary && 'action' in body && body.action === 'assistance'
  if (!probe) await authorizeTool(headers)
  signal.throwIfAborted()
  const response = await fetch('/api/tea', {
    method: 'POST', cache: 'no-store', redirect: 'error', mode: 'same-origin', credentials: 'omit', headers,
    body: diary ? body : JSON.stringify(body),
    signal: AbortSignal.any([signal, AbortSignal.timeout(probe ? 6000 : 30000)]),
  })
  if (response.status === 429) throw Error('Please wait a minute before trying again.')
  if (response.status === 422) throw Error('I couldn’t hear a note. Please record again or type it.')
  if (!response.ok) {
    const data = await response.json().catch(()=>null)
    throw serviceError(response.status, data?.error)
  }
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw Error('This feature is temporarily unavailable.')
  return response.json()
}

// A configuration probe costs no inference. Never assume a configured
// deployment has credit, model access or a working microphone.
export async function assistanceReady(signal: AbortSignal, refresh = false): Promise<Assistance> {
  signal.throwIfAborted()
  if (devicePractice) return disabled
  if (import.meta.env.VITE_SUPABASE_SYNC_ENABLED === 'true') {
    // A cached capability belongs to the server, never to a signed-out learner.
    try {
      await authorizeTool({})
    } catch {
      signal.throwIfAborted()
      return disabled
    }
    signal.throwIfAborted()
  }
  if (!refresh && availability && availability.expires > Date.now()) return availability.flags
  try {
    const flags = parseAssistance(await request({ action: 'assistance' }, signal))
    signal.throwIfAborted()
    availability = { flags, expires: Date.now() + 60000 }
    return flags
  } catch {
    signal.throwIfAborted()
    availability = { flags: disabled, expires: Date.now() + 15000 }
    return disabled
  }
}

// Only called after explicit approval for this recording. No automatic retry.
export async function dictate(audio: Blob, target: Course, signal: AbortSignal) {
  if (!audio.size || audio.size > maxBytes) throw Error('Please record a short note.')
  if (!(await assistanceReady(signal)).dictate) throw Error('Dictation is unavailable. You can still type your note.')
  const result = await request(audio, signal, target)
  signal.throwIfAborted()
  return parseNote(result)
}

const reminders: Record<Exclude<Topic, 'other'>, string> = {
  quantity: 'How many? Pair the number with the item or its unit, then make your request.',
  direction: 'Picture where you’re going. Listen for the place name and say it back in your question or reply.',
  price: 'Listen for the amount in rupees. Are you asking the price or responding to it?',
  time: 'Listen for the time words. Is this about a clock time or how long the trip takes?',
  preference: 'Consider what you want changed or left out. Say the item and how much you want.',
  courtesy: 'Listen to the greeting or farewell and match the speaker’s tone.',
}

export async function retryHint(target: Course, mission: number, step: number, signal: AbortSignal, story = false) {
  const turn = (story ? storyMission(target, mission) : missionsFor(target)[mission]).turns[step]
  try {
    if ((await assistanceReady(signal)).prism) {
      const result = await request({ action: 'retryHint', target, mission, step, story }, signal)
      const topic = parseTopic(result.topic)
      signal.throwIfAborted()
      if (topic !== 'other') return reminders[topic]
    }
  } catch { signal.throwIfAborted() }
  return turn.tip
}

export async function relatedPhrases(
  target: Course, mission: number, step: number, signal: AbortSignal, story = false,
): Promise<Line[]> {
  const scenes = missionsFor(target).map((m,i) => story && i < 6 ? storyMission(target, i) : m)
  const current = scenes[mission].turns[step].reply
  const entries = scenes.flatMap((m,i) => m.turns.map(t => ({ mission: i, line: t.reply })))
  const lines = entries.map(t => t.line.ml)
  try {
    if ((await assistanceReady(signal)).embeddings) {
      const result = await request({ action: 'relatedPhrases', target, mission, step, story }, signal)
      const indices = otherPhrases(lines, current.ml, parseIndices(result.indices))
      signal.throwIfAborted()
      if (indices.length === 3) return indices.map(i => entries[i].line)
    }
  } catch { signal.throwIfAborted() }
  // Keep practice available offline. Prefer the same scene, then phrases
  // sharing meaningful words with the goal, using only authored material.
  const words = new Set((scenes[mission].objective + ' ' + current.en).toLowerCase().match(/[a-z]{4,}/g))
  const ranked = entries.map(({ mission: i, line }, index) => ({
    index, score: (i === mission ? 10 : 0) + line.en.toLowerCase().split(/[^a-z]+/).filter(w => words.has(w)).length,
  })).sort((a,b) => b.score - a.score).map(r => r.index)
  return otherPhrases(lines, current.ml, ranked).map(i => entries[i].line)
}
