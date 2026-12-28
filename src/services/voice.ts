import { destinations } from '../data/destinations'
import type { KiliSession } from './kiliSession'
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
  dictate_busy: 'Please wait a minute before trying again.',
  dictate_silence: 'I couldn’t hear a note. Please record again or type it.',
  invalid_audio: 'The generated audio was unreadable. Replay or use the transcript.',
  kili_format: 'Kili sent an unreadable response.',
  kili_truncated: 'Kili’s answer was cut short.',
  kili_status: 'Kili couldn’t confirm whether that reply completed the turn.',
  kili_dialogue: 'Kili returned an invalid line or pronunciation guide.',
  kili_coaching: 'Kili couldn’t provide a valid example in this language.',
  kili_tip: 'Kili’s coaching tip did not pass validation.',
  kili_daily_limit: 'All 3 Kili voice sessions used today. Try again after midnight IST or practise offline.',
  kili_sign_in: 'Sign in again to use Kili voice. Check your account in Settings. Offline practice is still available.',
  kili_session_expired: 'This Kili voice session has ended. Start another topic or practise offline.',
  kili_quota_unavailable: 'Couldn’t check Kili voice sessions. Try again or practise offline.',
  provider_failure: 'Sarvam couldn’t process this request. Try again or use course practice.',
  budget_blocked: 'Voice spending is paused. Continue with offline course practice.',
  insufficient_credits: 'The voice account has insufficient credits. Use course practice for now.',
  provider_auth: 'Sarvam rejected the server credentials. Check the server configuration.',
  provider_access: 'The voice account does not have access to this service.',
  forbidden: 'The gateway blocked this page. Open the configured KARKA address and retry.',
  missing: 'No voice gateway was found at this address. Check the voice server and retry.',
  network: 'Couldn’t reach the voice server. Check your connection and retry.',
  gateway: 'The voice gateway could not reach the lesson service. Retry voice practice.',
  unauthorized: 'The gateway was not authorized by the lesson service. Check the voice server.',
  unavailable,
}

export function voiceIssue(cause: unknown, fallback: string): string {
  return cause instanceof Error && Object.values(messages).includes(cause.message) ? cause.message : fallback
}

export function serviceError(status: number, code: unknown) {
  const known: Record<number, string> = {
    400:'invalid_input', 401:'unauthorized', 402:'insufficient_credits', 403:'forbidden', 404:'missing',
    413:'too_large', 429:'busy', 500:'gateway', 502:'gateway', 503:'unavailable', 504:'timeout',
  }
  return Error(messages[typeof code === 'string' && Object.hasOwn(messages,code) ? code : known[status]] || unavailable)
}

// Keep browser/device details private and distinguish capture failures from a
// rejected transcription. Only the voice client's own messages can pass through.
export function recordingIssue(cause: unknown): string {
  if (cause instanceof Error) {
    switch (cause.name) {
      case 'EncodingError':
        return 'Couldn’t decode that recording. Try another clip or type your reply.'
      case 'TimeoutError':
        return 'The microphone timed out. Check browser permissions and try again.'
      case 'AbortError':
        return 'Recording was interrupted. Try again or type your reply.'
      case 'NotAllowedError':
      case 'SecurityError':
        return 'Microphone access was blocked. Allow it for this site, then retry or type your reply.'
      case 'NotFoundError':
        return 'No microphone found. Connect one and retry, or type your reply.'
      case 'NotReadableError':
        return 'The microphone is busy or unavailable. Check your input device and retry.'
      case 'NotSupportedError':
        return 'Recording is unavailable here. Use a secure browser or type your reply.'
    }
    if (cause.message === 'Recording interrupted.') return 'Recording was interrupted. Try again or type your reply.'
    if (cause.message === 'No clear speech.') return unclear
    if (cause.message === unavailable || Object.values(messages).includes(cause.message)) return cause.message
  }
  return 'Recording failed. Check your microphone and retry, or type your reply.'
}

// This explicit fallback lasts only for this page. A fresh navigation runs
// normal Auth again. Even a retry or the classic lesson cannot turn speech on.
export let devicePractice: { owner?: string } | undefined
export function startDevicePractice(owner?: string) {
  devicePractice = { owner }
}

export async function postVoice(payload: object | Blob, signal: AbortSignal, target?: VoiceTarget, session?: KiliSession) {
  if (devicePractice) throw Error(unavailable)
  const audio = payload instanceof Blob
  if (audio && !target) throw Error(messages.invalid_input)
  let response: Response
  let value
  const scope = await session?.authorize(signal)
  try {
    response = await fetch('/api/tea', {
      method: 'POST', redirect: 'error', cache: 'no-store',
      headers: { 'x-karka-client': 'lesson', 'content-type': audio ? 'audio/wav' : 'application/json',
        ...scope,
        ...(audio ? { 'x-karka-target': target! } : {}) },
      body: audio ? payload : JSON.stringify(payload),
      signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
    })
    if (response.headers.get('content-type')?.includes('application/json')) value = await response.json()
  } catch (cause) {
    signal.throwIfAborted()
    if (cause instanceof Error && cause.name === 'TimeoutError') throw Error(messages.timeout)
    if (cause instanceof SyntaxError) throw Error(messages.invalid_response)
    throw Error(messages.network)
  }
  session?.observe(response, value?.error)
  if (!response.ok) throw serviceError(response.status, value?.error)
  if (!value || typeof value !== 'object') throw Error(messages.invalid_response)
  return value
}

export async function voiceHealth(signal: AbortSignal): Promise<{
  ready: boolean
  issue: string
  languageTools?: true
}> {
  if (devicePractice) return { ready: false, issue: 'Offline practice. Sign in from Settings for voice.' }
  const result = await postVoice({ action: 'health' }, signal)
  if (result.ready === true) return result.languageTools === true
    ? { ready: true, issue: '', languageTools: true }
    : { ready: true, issue: '' }
  const issue = result.ready === false
    ? 'Voice is paused on this server. You can still type your replies.'
    : unavailable
  return { ready: false, issue }
}

export async function voiceReady(signal: AbortSignal) {
  return (await voiceHealth(signal)).ready
}

export async function transcribe(audio: Blob, signal: AbortSignal, target: VoiceTarget, session?: KiliSession): Promise<string> {
  const { transcript } = await postVoice(audio, signal, target, session)
  if (!hasUtterance(transcript) || wrongScript(transcript, target)) throw Error(unclear)
  return transcript.trim()
}

export async function reply(step: number, text: string, history: Exchange[], signal: AbortSignal) {
  const { answer } = await postVoice({ action: 'reply', target: 'ml', step, text, history: history.slice(-4) }, signal)
  return parseAnswer(answer)
}

export async function synthesize(text: string, signal: AbortSignal, mission: number | undefined, target: VoiceTarget | 'en', session?: KiliSession): Promise<string> {
  if (!nativeText(text, target)) throw Error(messages.invalid_input)
  const { audio } = await postVoice({ action: 'speak', text, mission, target }, signal, undefined, session)
  if (typeof audio !== 'string' || !audio.startsWith('UklGR')) throw Error('Try replaying the audio.')
  return 'data:audio/wav;base64,' + audio
}

export async function evaluate(
  mission: number, step: number, text: string, history: Exchange[], signal: AbortSignal,
  difficulty: Difficulty | undefined, target: VoiceTarget, story = false,
) {
  const issue = replyIssue(text, target)
  if (issue) throw Error(issue)
  const data = await postVoice({ action: 'conversation', mission, step, text, history: history.slice(-4), difficulty, target, story: story || undefined }, signal)
  if (story && data.story !== true) throw Error(messages.invalid_response)
  const { answer } = data
  try { return parseAssessment(answer, target) }
  catch { throw Error(messages.invalid_response) }
}

export async function getTip(
  mission: number, step: number, signal: AbortSignal, language: 'en' | 'ta', target: VoiceTarget, story = false,
): Promise<string> {
  const bridge = target === 'ml' && language === 'ta'
  const data = await postVoice({ action: 'tip', mission, step, language: bridge ? 'ta' : 'en', target, story: story || undefined }, signal)
  if (story && data.story !== true) throw Error(messages.invalid_response)
  const { tip } = data
  if (!isText(tip, 460) || (!bridge && wrongScript(tip, target))) throw Error(messages.invalid_response)
  return tip
}
