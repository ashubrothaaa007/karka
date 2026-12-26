import { destinations } from '../data/destinations'
import {
  hasUtterance, isText, nativeText, parseAnswer, parseAssessment, wrongScript,
  type Difficulty, type Exchange, type VoiceTarget,
} from '../../supabase/functions/tea/contract'

export const unclear = 'I couldn’t hear you clearly. Let’s try again.'
export const unavailable = 'Voice practice is temporarily unavailable. Try again or continue with text practice.'
export function replyIssue(text: string, target: VoiceTarget) {
  if (!hasUtterance(text)) return unclear
  if (wrongScript(text, target)) return `Reply in ${destinations[target].name} script or Roman letters.`
  return ''
}
const messages: Record<string, string> = {
  invalid_input: 'That recording or message could not be read. Try a shorter phrase.',
  too_large: 'Please record a shorter phrase.',
  silence: unclear,
  busy: 'Voice practice is busy. Try again in a minute.',
  timeout: 'The service took too long. Try again.',
  invalid_response: 'I couldn’t check that reply. Please try again.',
}

async function post(payload: object | Blob, signal: AbortSignal, target: VoiceTarget = 'ml') {
  const audio = payload instanceof Blob
  let response: Response
  let value
  try {
    response = await fetch('/api/tea', {
      method: 'POST', redirect: 'error', cache: 'no-store',
      headers: { 'x-karka-client': 'lesson', 'content-type': audio ? 'audio/wav' : 'application/json',
        ...(audio ? { 'x-karka-target': target } : {}) },
      body: audio ? payload : JSON.stringify(payload),
      signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
    })
    if (response.headers.get('content-type')?.includes('application/json')) value = await response.json()
  } catch {
    throw Error(unavailable)
  }
  if (!value || typeof value !== 'object') throw Error(unavailable)
  if (!response.ok) throw Error(Object.hasOwn(messages, value.error) ? messages[value.error] : unavailable)
  return value
}

export async function voiceReady(signal: AbortSignal) {
  const result = await post({ action: 'health' }, signal)
  return result.ready === true
}

export async function transcribe(audio: Blob, signal: AbortSignal, target: VoiceTarget = 'ml'): Promise<string> {
  const { transcript } = await post(audio, signal, target)
  if (!hasUtterance(transcript) || wrongScript(transcript, target)) throw Error(unclear)
  return transcript.trim()
}

export async function reply(step: number, text: string, history: Exchange[], signal: AbortSignal) {
  const { answer } = await post({ action: 'reply', step, text, history: history.slice(-4) }, signal)
  return parseAnswer(answer)
}

export async function synthesize(text: string, signal: AbortSignal, mission?: number, target: VoiceTarget | 'en' = 'ml'): Promise<string> {
  if (!nativeText(text, target)) throw Error(messages.invalid_input)
  const { audio } = await post({ action: 'speak', text, mission, target }, signal)
  if (typeof audio !== 'string' || !audio.startsWith('UklGR')) throw Error('Try replaying the audio.')
  return 'data:audio/wav;base64,' + audio
}

export async function evaluate(
  mission: number, step: number, text: string, history: Exchange[], signal: AbortSignal,
  difficulty?: Difficulty, target: VoiceTarget = 'ml',
) {
  const issue = replyIssue(text, target)
  if (issue) throw Error(issue)
  const { answer } = await post({ action: 'conversation', mission, step, text, history: history.slice(-4), difficulty, target }, signal)
  try { return parseAssessment(answer, target) }
  catch { throw Error(messages.invalid_response) }
}

export async function getTip(
  mission: number, step: number, signal: AbortSignal, language: 'en' | 'ta' = 'en', target: VoiceTarget = 'ml',
): Promise<string> {
  const bridge = target === 'ml' && language === 'ta'
  const { tip } = await post({ action: 'tip', mission, step, language: bridge ? 'ta' : 'en', target }, signal)
  if (!isText(tip, 460) || (!bridge && wrongScript(tip, target))) throw Error(messages.invalid_response)
  return tip
}
