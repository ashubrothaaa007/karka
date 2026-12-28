import type { AsyncAudioInterface, InteractionConfig } from '@sarvam/voice-agents-sdk/browser'
import { startRecording } from '../audio/focus'
import { getSound, subscribeSound } from '../audio/preferences'
import { destinations, type Course } from '../data/destinations'
import { kiliCues } from '../data/kili'
import { kiliModes, type KiliMode } from '../../supabase/functions/tea/kili'
import { dailyLimit, newKiliSessionId, watchKiliAccount } from './kiliSession'
import { nativeText, type Difficulty } from '../../supabase/functions/tea/contract'
import { cloudTarget } from './cloudTarget'

type AgentSDK = typeof import('@sarvam/voice-agents-sdk/browser')
export type CallPhase = 'permission'|'connecting'|'listening'|'speaking'
type CallHooks = {
  phase: (phase: CallPhase) => void
  transcript: (speaker: 'user'|'bot', text: string) => void
  level: (level: number) => void
  ended: (reason: string) => void
}
export type AgentGrant = {
  course: Course; notice: string; version: number; currentToken: () => Promise<string | undefined>
  watchAccount: (changed: () => void) => () => void
  sdk: AgentSDK; modes: KiliMode[]; remaining: number; pilotSeconds?: 40
}
export const callSeconds=120

// Enabling hosted sign-in for turn-based Kili must not offer a live call.
export const pilotAvailable = !!cloudTarget && (cloudTarget.local || import.meta.env.KARKA_CALLS_RELEASED === true)

function headers(token:string, course:Course) {
  return {Authorization:'Bearer '+token,'x-karka-client':'agent','x-karka-course':course}
}

export const signIn='Sign in through cloud saves with your approved pilot account.'
export const noAgent='Live calls need a configured Voice Agent. Choose a turn-by-turn topic instead.'
export async function prepareAgent(course: Course, signal: AbortSignal): Promise<AgentGrant> {
  if (!pilotAvailable) throw Error(noAgent)
  const {client}=await import('./cloud')
  const {data,error:authError}=await client.auth.getSession()
  const owner=data.session?.user.id
  const token=data.session?.access_token
  if (authError || !token || !owner || data.session?.user.is_anonymous) throw Error(signIn)
  signal.throwIfAborted()
  const response=await fetch('/api/voice-agent?status',{
    headers:headers(token,course),cache:'no-store',redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(12_000)]),
  })
  if (response.status===401 || response.status===403) throw Error(signIn)
  if (!response.headers.get('content-type')?.includes('application/json')) throw Error(noAgent)
  const {notice,version,course:verified,modes,remaining,error,pilotSeconds}=await response.json()
  if (response.status===409) throw Error(error==='pilot_closed' ? 'This one-call pilot has ended.'
    : 'The approved agent does not offer '+destinations[course].name+'.')
  if (error==='kili_quota_unavailable') throw Error('Couldn’t check Kili voice sessions. Try again later.')
  if (!response.ok || !Number.isInteger(remaining) || remaining<0 || remaining>3) throw Error(noAgent)
  if (!remaining) throw Error(dailyLimit)
  if (verified!==course || !Number.isSafeInteger(version) || version<=0
      || !Array.isArray(modes) || !modes.length || modes.length>8 || new Set(modes).size!==modes.length
      || !modes.every(mode=>typeof mode==='string' && Object.hasOwn(kiliModes,mode))
      || typeof notice!=='string' || notice.length<20 || notice.length>360) throw Error(noAgent)
  if (pilotSeconds!==undefined && (pilotSeconds!==40 || course!=='ta' || version!==3
      || modes.length!==1 || modes[0]!=='shopping')) throw Error(noAgent)
  const sdk=await import('@sarvam/voice-agents-sdk/browser')
  signal.throwIfAborted()
  const currentToken=async()=>{
    const {data,error}=await client.auth.getSession()
    if (error || !data.session || data.session.user.is_anonymous || data.session.user.id!==owner) return
    return data.session.access_token
  }
  const watchAccount=watchKiliAccount(client,owner)
  return {course,notice,version,currentToken,watchAccount,sdk,modes,remaining,pilotSeconds}
}

const connectionError='The call could not connect. Check your network and pilot access, then retry.'
function failure(cause:unknown) {
  if (!(cause instanceof Error)) return connectionError
  if (cause.message.includes('"kili_daily_limit"')) return dailyLimit
  if (cause.message.includes('"kili_session_expired"')) return 'That call request already ended. Check your remaining sessions.'
  if (cause.message.includes('"kili_quota_unavailable"')) return 'Couldn’t check Kili voice sessions. Try again later.'
  switch(cause.name) {
    case 'SecurityError':
    case 'NotAllowedError': return 'Allow microphone access and audio playback, then try again.'
    case 'NotFoundError': return 'Connect a microphone before starting a call.'
    case 'NotReadableError': return 'Your microphone may be in use. Close other calls and retry.'
    case 'AuthenticationError':
    case 'ForbiddenError': return signIn
    case 'RateLimitError': return 'Please wait at least 30 seconds before reconnecting.'
    default: return connectionError
  }
}

function gain() {
  const prefs=getSound()
  return prefs.muted ? 0 : prefs.master*prefs.voice/10_000
}

// A new instance is required for every call. No retry reuses a signed URL,
// an active microphone, an SDK queue or the previous learner transcript.
export function openAgent(grant: AgentGrant, hooks: CallHooks, mode: KiliMode, difficulty: Difficulty='Beginner') {
  const {course,version,sdk,pilotSeconds}=grant
  if (pilotSeconds!==undefined && (pilotSeconds!==40 || course!=='ta' || version!==3 || mode!=='shopping')) throw Error(noAgent)
  if (!grant.modes.includes(mode) || !grant.remaining) throw Error(noAgent)
  const greeting=kiliCues(course,mode)[0].line.native
  if (!nativeText(greeting,course)) throw Error(noAgent)
  const {name,city}=destinations[course]
  const audio=new sdk.BrowserAudioInterface(16000,{outputGain:gain()})
  // This track and PCM guard comes from the pinned Vite SDK transform.
  if (!('karkaSetCapture' in audio) || typeof audio.karkaSetCapture!=='function') throw Error(noAgent)
  const capture=audio.karkaSetCapture.bind(audio)
  let input: Parameters<AsyncAudioInterface['start']>[0] | undefined
  let agent: InstanceType<AgentSDK['ConversationAgent']> | undefined
  let started=false
  let stopped=false
  let muted=false
  let connected=false
  let cutoff: ReturnType<typeof setTimeout>
  let deadline: ReturnType<typeof setTimeout> | undefined
  let shuttingDown: Promise<void> | undefined
  let release=()=>{}
  let unsubscribe=()=>{}
  let unwatch=()=>{}
  function releaseAudio() {
    input=undefined
    return shuttingDown ??= audio.stop().catch(()=>{})
  }
  function stop(reason='Call ended.') {
    if (stopped) return
    stopped=true
    clearTimeout(cutoff)
    clearTimeout(deadline)
    unsubscribe()
    unwatch()
    // stop() stops all media tracks synchronously before closing contexts.
    void releaseAudio()
    void agent?.stop().catch(()=>{})
    release()
    hooks.ended(reason)
  }
  // Ask the microphone under this user gesture, before requesting a paid
  // connection. Drop all samples until the provider acknowledges the call.
  const mic: AsyncAudioInterface={
    start:async callback=>{ if (!stopped) input=callback },
    stop:async()=>{ void releaseAudio() },
    output:async (chunk,rate)=>{ if (!stopped) await audio.output(chunk,rate) },
    interrupt:()=>{ if (!stopped) audio.interrupt() },
  }
  async function start() {
    if (started || stopped) return
    started=true
    try {
      if (!gain()) return stop('Turn on game and voice sound before starting a live call.')
      unwatch=grant.watchAccount(()=>stop(signIn))
      if (stopped) { unwatch();return }
      release=startRecording(()=>stop('The microphone session ended.'))
      Object.assign(audio,{karkaOnTrackEnded:()=>stop('Microphone disconnected. Reconnect it and try again.')})
      hooks.phase('permission')
      cutoff=setTimeout(()=>stop('Microphone permission timed out.'),30_000)
      await audio.start(async (samples,count)=>{
        if (!stopped && connected && !muted && input) await input(samples,count)
      })
      if (stopped) return
      clearTimeout(cutoff)
      cutoff=setTimeout(()=>stop('Connection timed out. Please try again.'),18_000)
      if (!gain()) return stop('Call ended because sound was muted.')
      audio.setOutputGain(gain())
      audio.setOutputLevelCallback(({peak})=>{if(!stopped) hooks.level(peak)})
      unsubscribe=subscribeSound(()=>{
        if (!gain()) stop('Call ended because sound was muted.')
        else audio.setOutputGain(gain())
      })
      const config: InteractionConfig={
        org_id:'karka',workspace_id:'city',app_id:course,version,
        interaction_type:sdk.InteractionType.CALL,
        user_identifier:crypto.randomUUID(),user_identifier_type:'custom',
        input_sample_rate:16000,output_sample_rate:16000,
        initial_language_name:name as InteractionConfig['initial_language_name'],
        initial_bot_message:greeting,
        agent_variables:{city,language:name,conversation_mode:mode,difficulty},
      }
      hooks.phase('connecting')
      // The ceiling includes owner verification, signing and socket setup.
      const limit=(pilotSeconds ?? callSeconds)*1000
      const expires=performance.now()+limit
      const endAtLimit=()=>stop(pilotSeconds ? 'The one-call pilot has ended.' : 'The two-minute practice call has ended.')
      deadline=setTimeout(endAtLimit,limit)
      // The permission prompt can outlive sign-out or an account change.
      const token=await grant.currentToken()
      if (stopped) return
      if (performance.now()>=expires) return endAtLimit()
      if (!token) return stop(signIn)
      agent=new sdk.ConversationAgent({
        apiKey:'', baseUrl:'/api/voice-agent?route=', config, audioInterface:mic,
        customHeaders:{...headers(token,course),'x-karka-consent':'yes','x-karka-mode':mode,
          ...(pilotSeconds ? {'x-karka-pilot':'ta-shopping-once'} : {}),
          'x-karka-notice':encodeURIComponent(grant.notice),'x-karka-session':newKiliSessionId()},
        transcriptCallback:async ({role,content})=>{
          if (!stopped && (role==='bot'||role==='user') && typeof content==='string' && content.trim())
            hooks.transcript(role,content.slice(0,700))
        },
        stateCallback:state=>{
          if (stopped) return
          if (state==='error') stop(connectionError)
          if (connected && (state==='listening'||state==='speaking')) hooks.phase(state)
        },
        eventCallback:async event=>{
          if (stopped) return
          if (connected && event.type==='server.event.user_interrupt') hooks.phase('listening')
          if (event.type==='server.action.interaction_end') stop()
        },
        endCallback:async ()=>stop(),
      })
      await agent.start()
      if (stopped) return
      void agent.waitForDisconnect().then(()=>stop('Call disconnected.'),()=>stop(connectionError))
      // Our own cancellable connection cutoff also bounds this SDK wait.
      if (!await agent.waitForConnect()) return stop(connectionError)
      if (stopped) return
      if (performance.now()>=expires) return endAtLimit()
      clearTimeout(cutoff)
      connected=true
      capture(true)
      hooks.phase(agent.getState()==='speaking'?'speaking':'listening')
    } catch(cause) { stop(failure(cause)) }
  }
  return {
    start,stop,
    mute(value:boolean){
      if (!agent || !connected || stopped || muted===value) return
      muted=value
      capture(!muted)
      if (value) agent.mute()
      else agent.unmute()
    },
  }
}
