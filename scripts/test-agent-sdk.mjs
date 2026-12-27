// In-memory SDK-only smoke test. No browser, real credentials or network.
import assert from 'node:assert/strict'
import { build } from 'vite'
import { agentSdk } from './agent-sdk.ts'
import { createVoiceAgentIssuer } from '../api/voice-agent.ts'

const result=await build({
  configFile:false,envDir:false,logLevel:'error',plugins:[agentSdk()],
  build:{write:false,minify:false,lib:{entry:'node_modules/@sarvam/voice-agents-sdk/dist/browser.js',formats:['es'],name:'SdkOnly'}},
})
const js=[result].flat().flatMap(x=>x.output).map(x=>x.code??'').join('')
assert(js.includes('queueTimer') && js.includes('karkaStopped'))
assert(!js.includes('Got signed URL') && !js.includes('Final WebSocket URL'))
const {BrowserAudioInterface,ConversationAgent,InteractionType}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
// Pure PCM test on the guarded SDK class, with no AudioContext or microphone.
const audio=new BrowserAudioInterface(16000)
const track={enabled:true}
const frames=[]
Object.assign(audio,{
  mediaStream:{getAudioTracks:()=>[track]},
  inputByteRing:new Uint8Array(32),inputByteRingSize:32,inputChunkBytes:4,
  inputCallback:async chunk=>frames.push([...chunk]),
})
audio.karkaSetCapture(false)
assert(!track.enabled)
await audio.handleCapturedSamples(new Float32Array([1]))
audio.karkaSetCapture(true)
assert(track.enabled)
await audio.handleCapturedSamples(new Float32Array([1]))
assert.equal(frames.length,0)
audio.karkaSetCapture(false)
await audio.handleCapturedSamples(new Float32Array([1]))
audio.karkaSetCapture(true)
await audio.handleCapturedSamples(new Float32Array([0,0]))
assert.deepEqual(frames,[[0,0,0,0]])
let socket,seen=false,heard=false
class MockSocket extends EventTarget {
  constructor(url) {
    super()
    assert.equal(new URL(url).hostname,'pilot.sarvam.ai')
    socket=this
    this.readyState=0
  }
  send(data) {
    const m=JSON.parse(data)
    if(m.type==='client.action.interaction_start'){
      seen=m.initial_language_name==='Odia' && m.initial_bot_message==='ନମସ୍କାର'
        && m.agent_variables?.conversation_mode==='interview'
    }
  }
  close(){
    this.readyState=3
    this.dispatchEvent(new Event('close'))
  }
}
const id='12345678-1234-1234-1234-123456789012'
const origin='http://127.0.0.1:5174'
const issue=createVoiceAgentIssuer({
  KARKA_AGENT_BILLING_BOUND:'v7-120s', KARKA_VOICE_AGENTS_ENABLED:'true',KARKA_AGENT_API_KEY:'offline-'.repeat(3),
  KARKA_AGENT_ORG_ID:'org',KARKA_AGENT_WORKSPACE_ID:'workspace',KARKA_AGENT_APP_ID:'bot',
  KARKA_AGENT_PILOTS:id,KARKA_AGENT_LANGUAGES:'od',KARKA_AGENT_VERSION:'7',
  KARKA_AGENT_MODES:'free,interview',
  KARKA_AGENT_SOCKET_HOST:'pilot.sarvam.ai',KARKA_AGENT_RETENTION_NOTICE:'Synthetic test storage notice.',
  KARKA_SUPABASE_PROJECT_REF:'a'.repeat(20),KARKA_AGENT_PUBLISHABLE_KEY:'sb_publishable_synthetic_fixture',
},origin,async url=>{
  if(String(url).endsWith('/auth/v1/user')) return Response.json({id})
  if(String(url).endsWith('/rpc/karka_kili_session')) return Response.json(2)
  assert.equal(url,'https://apps.sarvam.ai/api/app-runtime/orgs/org/workspaces/workspace/apps/bot/url?interaction_type=call&version=7')
  return Response.json({url:'wss://pilot.sarvam.ai/session?fixture=1',reference_id:'mock'})
},undefined,async (product,micros)=>product==='agent' && micros===7_000_000)
globalThis.window={WebSocket:MockSocket}
globalThis.WebSocket=MockSocket
globalThis.fetch=async(url,init)=>{
  assert.equal(init.headers['X-API-Key'],'')
  assert.equal(init.mode,'same-origin')
  assert.equal(init.cache,'no-store')
  assert.equal(init.redirect,'error')
  const response=await issue(new Request(origin+url,{headers:{
    ...init.headers,host:'127.0.0.1:5174','sec-fetch-site':'same-origin',
  }}))
  assert.equal(response.status,200)
  return response
}
const options={
  apiKey:'',baseUrl:'/api/voice-agent?route=',
  customHeaders:{'x-karka-client':'agent','x-karka-consent':'yes','x-karka-course':'od',Authorization:'Bearer '+'a'.repeat(48),
    'x-karka-mode':'interview','x-karka-notice':encodeURIComponent('Synthetic test storage notice.'),
    'x-karka-session':'2026-12-27/00000000-0000-0000-0000-000000000001'},
  config:{
    org_id:'karka',workspace_id:'city',app_id:'od',version:7,interaction_type:InteractionType.CALL,
    user_identifier:'mock',user_identifier_type:'custom',input_sample_rate:16000,output_sample_rate:16000,
    initial_language_name:'Odia',initial_bot_message:'ନମସ୍କାର',agent_variables:{conversation_mode:'interview'},
  },
  audioInterface:{async start(){},async stop(){},async output(){},interrupt(){}},
  transcriptCallback:async m=>{heard=m.content==='ନମସ୍କାର'},
}
const session=new ConversationAgent(options)
try {
  await session.start()
  assert.equal(session.isConnected(),false)
  socket.readyState=1
  socket.dispatchEvent(new Event('open'))
  assert.equal(session.isConnected(),false)
  const ready=session.waitForConnect()
  const emit=data=>socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(data)}))
  emit({type:'server.action.interaction_connected',interaction_id:'mock'})
  assert(await ready)
  emit({type:'server.event.transcription',role:'bot',content:'ନମସ୍କାର'})
  await new Promise(resolve=>setImmediate(resolve))
  assert(seen && heard)
} catch(error) {
  console.error(error.message.slice(0,180))
  process.exitCode=1
} finally {
  await session.stop()
}
assert.equal(socket?.readyState,3)
// A cancelled signing request must never reach a WebSocket.
socket=undefined
let pending
globalThis.fetch=async(_url,{signal})=>{
  pending=signal
  return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))
}
const cancelled=new ConversationAgent(options)
const starting=assert.rejects(cancelled.start(),{name:'AbortError'})
assert(pending)
await cancelled.stop()
await starting
assert(pending.aborted && !socket)
if(!process.exitCode) console.log('PASS official SDK, local issuer, Odia opening and captions, acknowledgement, cancellation and cleanup.')
