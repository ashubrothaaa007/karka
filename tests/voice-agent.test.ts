import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { tamilPilotGate } from '../scripts/tamil-pilot-gate'
import { afterEach, expect, test, vi } from 'vitest'
import { createVoiceAgentIssuer } from '../api/voice-agent'
import { localTea } from '../api/tea'
import { protectAgentModule } from '../scripts/agent-sdk'
import { getFocus } from '../src/audio/focus'
import { courses, destinations } from '../src/data/destinations'
import { kiliCues } from '../src/data/kili'
import { loadCourse } from '../src/data/loadCourse'
import { watchKiliAccount } from '../src/services/kiliSession'
import { openAgent, type AgentGrant } from '../src/services/voiceAgent'
import { nativeText, type Difficulty } from '../supabase/functions/tea/contract'
import { kiliModes, type KiliMode } from '../supabase/functions/tea/kili'

const normalReservation = async (product:string,micros:number)=>product==='agent' && micros===7_000_000
const origin='http://127.0.0.1:5174'
const env={
  KARKA_AGENT_BILLING_BOUND:'v7-120s',
  KARKA_VOICE_AGENTS_ENABLED:'true',
  KARKA_AGENT_ORG_ID:'approved-org', KARKA_AGENT_WORKSPACE_ID:'approved-workspace', KARKA_AGENT_APP_ID:'approved-app',
  KARKA_AGENT_API_KEY:'offline-'.repeat(3), KARKA_AGENT_SOCKET_HOST:'pilot.sarvam.ai',
  KARKA_AGENT_PILOTS:'12345678-1234-1234-1234-123456789012',
  KARKA_AGENT_LANGUAGES:'ta,od', KARKA_AGENT_VERSION:'7',
  KARKA_AGENT_MODES:'free,interview',
  KARKA_AGENT_PUBLISHABLE_KEY:'sb_publishable_test_only_value',
  KARKA_SUPABASE_PROJECT_REF:'a'.repeat(20),
  KARKA_AGENT_RETENTION_NOTICE:'Synthetic recording notice for tests only.',
}
const route='?route=orgs/karka/workspaces/city/apps/ta/url&interaction_type=call&version=7'
const startId='2026-12-27/00000000-0000-0000-0000-000000000001'
function request(query=route,headers:Record<string,string>={}) {
  return new Request(origin+'/api/voice-agent'+query,{headers:{
    host:'127.0.0.1:5174','sec-fetch-site':'same-origin','x-karka-client':'agent','x-karka-course':'ta',
    authorization:'Bearer '+ 't'.repeat(48),'x-karka-consent':'yes','x-karka-mode':'free',
    'x-karka-notice':encodeURIComponent(env.KARKA_AGENT_RETENTION_NOTICE),'x-karka-session':startId,...headers,
  }})
}
afterEach(()=>{
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('private pilot issuer stays closed without consent, a pinned app, same origin and an allowed user',async()=>{
  const mock=vi.fn<typeof fetch>()
  const issue=createVoiceAgentIssuer(env,origin,mock,undefined,normalReservation)
  for (const key of Object.keys(env))
    expect((await createVoiceAgentIssuer({...env,[key]:''},origin,mock)(request())).status,key).toBe(503)
  expect((await issue(request(route,{'sec-fetch-site':'cross-site'}))).status).toBe(403)
  expect((await issue(request(route,{authorization:''}))).status).toBe(401)
  expect((await issue(request(route,{'x-karka-course':'te'}))).status).toBe(409)
  expect((await issue(request(route,{'x-karka-consent':'no'}))).status).toBe(400)
  for(const id of ['',startId.slice(11),startId+'x']) {
    expect((await issue(request(route,{'x-karka-session':id}))).status).toBe(400)
  }
  expect((await createVoiceAgentIssuer({...env,KARKA_AGENT_LANGUAGES:'ta,ta'},origin,mock)(request())).status).toBe(503)
  expect((await issue(request(route,{'x-karka-mode':'daily'}))).status).toBe(409)
  expect((await issue(request(route,{'x-karka-notice':'stale'}))).status).toBe(409)
  for (const modes of ['daily,daily','unknown']) {
    expect((await createVoiceAgentIssuer({...env,KARKA_AGENT_MODES:modes},origin,mock)(request())).status).toBe(503)
  }
  for (const notice of [' '.repeat(45), env.KARKA_AGENT_RETENTION_NOTICE+'\u202e',env.KARKA_AGENT_API_KEY]) {
    expect((await createVoiceAgentIssuer({...env,KARKA_AGENT_RETENTION_NOTICE:notice},origin,mock)(request('?status'))).status).toBe(503)
  }
  expect((await issue(request(route.replace('version=7','version=8')))).status).toBe(400)
  expect((await issue(request(route.replace('city','x')))).status).toBe(400)
  expect(mock).not.toHaveBeenCalled()
  mock.mockResolvedValueOnce(Response.json({id:'other-user'}))
  expect((await issue(request())).status).toBe(403)
  expect(mock).toHaveBeenCalledOnce()
})

test('only pinned GET reaches the simulated issuer, isolated auth and no permanent key in results',async()=>{
  const mock=vi.fn<typeof fetch>(async (url,options)=>{
    const headers=new Headers(options?.headers)
    if(String(url).endsWith('/auth/v1/user')) {
      expect(headers.get('authorization')).toBe('Bearer '+'t'.repeat(48))
      expect(headers.has('X-API-Key')).toBe(false)
      return Response.json({id:env.KARKA_AGENT_PILOTS})
    }
    if(String(url).endsWith('/rpc/karka_kili_session')) {
      expect(headers.has('X-API-Key')).toBe(false)
      const op=JSON.parse(String(options?.body)).p_action
      return Response.json(op==='status'?3:2)
    }
    expect(url).toBe('https://apps.sarvam.ai/api/app-runtime/orgs/approved-org/workspaces/approved-workspace/apps/approved-app/url?interaction_type=call&version=7')
    expect(headers.get('X-API-Key')).toBe(env.KARKA_AGENT_API_KEY)
    expect(headers.has('authorization')).toBe(false)
    expect(options?.redirect).toBe('error')
    return Response.json({url:'wss://pilot.sarvam.ai/session?temporary=fixture',reference_id:'test-session',key:env.KARKA_AGENT_API_KEY})
  })
  const issue=createVoiceAgentIssuer(env,origin,mock,undefined,normalReservation)
  const status=await issue(request('?status',{'x-karka-consent':'','x-karka-session':''}))
  expect(await status.json()).toEqual({course:'ta',version:7,notice:env.KARKA_AGENT_RETENTION_NOTICE,modes:['free','interview'],remaining:3})
  expect(mock).toHaveBeenCalledTimes(2)
  const response=await issue(request())
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toContain('no-store')
  expect(await response.json()).toEqual({url:'wss://pilot.sarvam.ai/session?temporary=fixture',reference_id:'test-session'})
  expect((await issue(request())).status).toBe(429)
  expect(mock.mock.calls.filter(([u])=>String(u).startsWith('https://apps.'))).toHaveLength(1)
})

test('signed-in turns and live calls share three starts even across fresh issuers',async()=>{
  vi.stubEnv('KARKA_SUPABASE_PROJECT_REF',env.KARKA_SUPABASE_PROJECT_REF)
  vi.stubEnv('KARKA_AGENT_PUBLISHABLE_KEY',env.KARKA_AGENT_PUBLISHABLE_KEY)
  const endpoint='http://127.0.0.1:54330/functions/v1/tea'
  const guestCheck=vi.fn(()=>3)
  const authorization=request().headers.get('authorization')!
  const prompt=kiliCues('ta','free')[0]
  const turn=(n:number)=>localTea(new Request(origin+'/api/tea',{
    method:'POST',headers:{origin,host:'127.0.0.1:5174',authorization,'x-karka-client':'lesson',
      'content-type':'application/json','x-karka-mode':'free','x-karka-consent':'yes',
      'x-karka-session':'2026-12-27/'+env.KARKA_AGENT_PILOTS.slice(0,-1)+n},
    body:JSON.stringify({action:'kili',consent:true,mode:'free',target:'ta',difficulty:'Beginner',
      prompt:prompt.line.native,learner:prompt.example.native,recent:[]}),
  }),{origin,endpoint,guestCheck,token:'gateway-token-'.repeat(4)})

  const sessions=new Set<string>()
  const operations:string[]=[]
  let remaining=3,signatures=0,edge=0
  const mock:typeof fetch=async(url,init)=>{
    if (String(url).endsWith('/auth/v1/user')) return Response.json({id:env.KARKA_AGENT_PILOTS})
    if (url==='https://'+env.KARKA_SUPABASE_PROJECT_REF+'.supabase.co/rest/v1/rpc/karka_kili_session') {
      expect(new Headers(init?.headers).get('authorization')===authorization).toBe(true)
      const {p_action:op,p_session:id}=JSON.parse(String(init?.body))
      operations.push(op)
      if(op==='status'||(op==='turn' && sessions.has(id))) return Response.json(remaining)
      if(op==='call' && sessions.has(id)) return Response.json(-2)
      if(!remaining) return Response.json(-1)
      sessions.add(id)
      return Response.json(--remaining)
    }
    if(url===endpoint) {
      edge++
      return Response.json({answer:{line:prompt.line,expression:prompt.example,note:null,engaged:true,closing:false}})
    }
    if(String(url).startsWith('https://apps.sarvam.ai/')) {
      signatures++
      return Response.json({url:'wss://pilot.sarvam.ai/session?temporary=fixture',reference_id:'test-session'})
    }
    throw Error('Unexpected fetch')
  }
  vi.stubGlobal('fetch',mock)
  const issue=()=>createVoiceAgentIssuer(env,origin,mock,undefined,normalReservation)
  const worker=issue()
  expect((await turn(1)).headers.get('x-karka-remaining')).toBe('2')
  expect((await turn(1)).headers.get('x-karka-remaining')).toBe('2')
  expect((await worker(request())).status).toBe(200)
  expect((await worker(request())).status).toBe(429) // cooldown before the quota RPC
  expect((await issue()(request())).status).toBe(409)
  expect((await issue()(request(route,{'x-karka-session':startId.slice(0,-1)+'2'}))).status).toBe(200)
  expect(await (await issue()(request('?status'))).json()).toMatchObject({remaining:0})
  const refused=await issue()(request(route,{'x-karka-session':startId.slice(0,-1)+'3'}))
  expect(refused.status).toBe(429)
  expect(await refused.json()).toEqual({error:'kili_daily_limit'})
  expect((await turn(2)).status).toBe(429)
  expect((await turn(1)).status).toBe(200)
  expect(operations).toEqual(['turn','turn','call','call','call','status','call','turn','turn'])
  expect(signatures).toBe(2)
  expect(edge).toBe(3)
  expect(guestCheck).not.toHaveBeenCalled()
})

test('an unverified duration or a denied reservation cannot mint a signed URL',async()=>{
  const transport=vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({id:env.KARKA_AGENT_PILOTS})).mockResolvedValueOnce(Response.json(2))
  const reserve=vi.fn(async()=>false)
  const issue=(bound:string)=>createVoiceAgentIssuer({...env,KARKA_AGENT_BILLING_BOUND:bound},origin,transport,undefined,reserve)
  for(const bound of ['', 'v3-120s', 'v7-45s']) expect((await issue(bound)(request())).status).toBe(503)
  expect(transport).not.toHaveBeenCalled()
  const response=await issue('v7-120s')(request())
  expect(response.status).toBe(503)
  expect(await response.json()).toEqual({error:'budget_blocked'})
  expect(reserve).toHaveBeenCalledWith('agent',7_000_000,expect.any(AbortSignal))
  expect(transport).toHaveBeenCalledTimes(2)
  expect(String(transport.mock.lastCall?.[0])).toMatch(/karka_kili_session$/)
})

test('concurrent issuers only sign the winner of a single start ID',async()=>{
  let attempts=0,signatures=0
  const mock:typeof fetch=async(url,init)=>{
    if(String(url).endsWith('/auth/v1/user')) return Response.json({id:env.KARKA_AGENT_PILOTS})
    if(String(url).endsWith('/rpc/karka_kili_session')){
      expect(JSON.parse(String(init?.body))).toEqual({p_action:'call',p_session:startId,p_course:'ta',p_mode:'free'})
      return Response.json(++attempts===1?2:-2)
    }
    signatures++
    return Response.json({url:'wss://pilot.sarvam.ai/session',reference_id:'mock'})
  }
  const results=await Promise.all([1,2].map(()=>createVoiceAgentIssuer(env,origin,mock,undefined,normalReservation)(request())))
  expect(results.map(response=>response.status).sort()).toEqual([200,409])
  expect(attempts).toBe(2)
  expect(signatures).toBe(1)
})

test.each([
  [401,401,'kili_sign_in'],[403,401,'kili_sign_in'],
  [503,503,'kili_quota_unavailable'],[200,503,'kili_quota_unavailable'],
] as const)('issuer rejects a denied, unavailable or malformed quota response (%i) before signing',async(status,expected,error)=>{
  const mock=vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({id:env.KARKA_AGENT_PILOTS}))
    .mockResolvedValueOnce(Response.json({diagnostic:'private'},{status}))
  const response=await createVoiceAgentIssuer(env,origin,mock,undefined,normalReservation)(request())
  expect(response.status).toBe(expected)
  expect(await response.json()).toEqual({error})
  expect(response.headers.get('cache-control')).toContain('no-store')
  expect(mock).toHaveBeenCalledTimes(2)
  expect(String(mock.mock.lastCall?.[0])).toMatch(/\/rpc\/karka_kili_session$/)
})

test.each([
  {url:'wss://other.example/call',reference_id:'test'},
  {url:'wss://pilot.sarvam.ai/call',reference_id:env.KARKA_AGENT_API_KEY},
  {url:'wss://pilot.sarvam.ai/call?source='+'t'.repeat(48),reference_id:'test'},
])('issuer refuses unexpected socket hosts or credentials in a provider response',async result=>{
  const mock=vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({id:env.KARKA_AGENT_PILOTS}))
    .mockResolvedValueOnce(Response.json(2))
    .mockResolvedValueOnce(Response.json(result))
  expect((await createVoiceAgentIssuer(env,origin,mock,undefined,normalReservation)(request())).status).toBe(502)
})

test('the installed Web SDK matches the reviewed contract. Production and development guards fail closed on drift',()=>{
  const folder='node_modules/@sarvam/voice-agents-sdk/'
  const {version}=JSON.parse(readFileSync(folder+'package.json','utf8'))
  const file='modules/socket-manager.js'
  const raw=readFileSync(folder+'dist/'+file,'utf8')
  expect(raw).toContain('orgs/${this.config.org_id}/workspaces/${this.config.workspace_id}/apps/${this.config.app_id}/url')
  expect(raw).toContain('"X-API-Key": this.apiKey')
  const limited=protectAgentModule(raw,file,version)
  expect(limited).not.toContain('console.')
  expect(limited).toContain('if (this.shouldStop) return;')
  expect(limited).toContain('clearInterval(this.queueTimer)')
  const mic='interfaces/browser.js'
  expect(protectAgentModule(readFileSync(folder+'dist/'+mic,'utf8'),mic,version)).toContain('this.karkaStopped')
  expect(()=>protectAgentModule(raw,file,'new')).toThrow('Review')
  expect(()=>protectAgentModule(raw.replace('this.reference_id = referenceId;',''),file,version)).toThrow('Review')
})

function fakeSession(course:AgentGrant['course'], denied=false, mode:KiliMode='free',
  currentToken:AgentGrant['currentToken']=async()=>'test',difficulty:Difficulty='Beginner',ready=Promise.resolve(true),pilotSeconds?:40) {
  type Capture=Parameters<InstanceType<AgentGrant['sdk']['BrowserAudioInterface']>['start']>[0]
  let capture!:Capture, logout!:()=>void, disconnect!:()=>void
  const start=vi.fn(async (callback:Capture)=>{ capture=callback; if(denied)throw new DOMException('Blocked','NotAllowedError') })
  const stop=vi.fn(async ()=>{})
  const send=vi.fn(async ()=>{})
  const captureGate=vi.fn()
  const unwatch=vi.fn()
  const watchAccount:AgentGrant['watchAccount']=changed=>{ logout=changed;return unwatch }
  const disconnected=new Promise<void>(resolve=>{disconnect=resolve})
  const mute=vi.fn()
  const unmute=vi.fn()
  const phase=vi.fn(),ended=vi.fn(),transcript=vi.fn(),level=vi.fn()
  let options!:ConstructorParameters<AgentGrant['sdk']['ConversationAgent']>[0]
  const sdk={
    InteractionType:{CALL:'call'},
    BrowserAudioInterface:class {start=start;stop=stop;setOutputLevelCallback=vi.fn();setOutputGain=vi.fn();karkaSetCapture=captureGate},
    ConversationAgent:class {
      constructor(args:typeof options){options=args}
      start=async()=>{ await options.audioInterface!.start(send) }
      stop=async()=>{await options.audioInterface?.stop()}
      waitForConnect=()=>ready
      waitForDisconnect=()=>disconnected
      getState=()=>'listening'
      mute=mute
      unmute=unmute
    },
  } as unknown as AgentGrant['sdk']
  const call=openAgent({sdk,version:pilotSeconds ? 3 : 7,course,currentToken,watchAccount,notice:'test',modes:[mode],remaining:3,pilotSeconds},
    {phase,ended,transcript,level},mode,difficulty)
  return {call,get:()=>options,phase,ended,transcript,stop,mute,unmute,unwatch,disconnect,
    logout:()=>logout(),sample:()=>capture(new Uint8Array(80),40),send,captureGate}
}

const allModes=Object.keys(kiliModes) as KiliMode[]
const languages={ta:'Tamil',ml:'Malayalam',te:'Telugu',kn:'Kannada',hi:'Hindi',mr:'Marathi',
  bn:'Bengali',gu:'Gujarati',pa:'Punjabi',od:'Odia'}
test.each(courses.flatMap(course=>allModes.map(mode=>({course,mode}))))('$course $mode uses its native greeting, exclusive focus, private captions and cleanup',async ({course,mode})=>{
  await loadCourse(course)
  const {call,get,phase,ended,stop,transcript,mute,unmute}=fakeSession(course,false,mode)
  try {
    await call.start()
    const first=get()
    await call.start()
    expect(get()).toBe(first)
    expect(getFocus()).toBe('recording')
    expect(get().config.initial_language_name).toBe(languages[course])
    expect(get().config.initial_bot_message).toBe(kiliCues(course,mode)[0].line.native)
    expect(nativeText(get().config.initial_bot_message!,course)).toBe(true)
    expect(get().config.agent_variables).toEqual({conversation_mode:mode,city:destinations[course].city,
      language:languages[course],difficulty:'Beginner'})
    expect(Object.keys(get().config).some(key=>/voice|speaker/i.test(key))).toBe(false)
    expect(get().customHeaders).toMatchObject({'x-karka-mode':mode,'x-karka-notice':'test'})
    expect(get().customHeaders?.['x-karka-session']).toMatch(/^\d{4}-\d{2}-\d{2}\/[a-f0-9-]{36}$/)
    expect(get().config.app_id).toBe(course)
    expect(get().apiKey).toBe('')
    expect(phase).toHaveBeenLastCalledWith('listening')
    const message={role:'user',content:'hello'} as Parameters<NonNullable<ReturnType<typeof get>['transcriptCallback']>>[0]
    await get().transcriptCallback!(message)
    expect(transcript).toHaveBeenCalledWith('user','hello')
    call.mute(true);call.mute(false)
    expect(mute).toHaveBeenCalledOnce()
    expect(unmute).toHaveBeenCalledOnce()
    call.stop();call.stop()
    await get().transcriptCallback!(message)
    expect(transcript).toHaveBeenCalledOnce()
    expect(stop).toHaveBeenCalledOnce()
    expect(ended).toHaveBeenCalledOnce()
    expect(getFocus()).toBe('idle')
  } finally {call.stop()}
})

test('a changed account after the microphone prompt never reaches the SDK signer',async()=>{
  const session=fakeSession('ml',false,'free',async()=>undefined)
  await session.call.start()
  expect(session.get()).toBeUndefined()
  expect(session.stop).toHaveBeenCalledOnce()
  expect(session.ended).toHaveBeenCalledWith(expect.stringMatching(/^Sign in/))
  expect(getFocus()).toBe('idle')
})

test('turn and call consent survives same-user refresh only',()=>{
  const unsubscribe=vi.fn(), changed=vi.fn()
  type Account={user:{id:string,is_anonymous?:boolean}}
  let notify!:(event:string,user:Account|null)=>void
  const client={auth:{onAuthStateChange:(listener:typeof notify)=>{
    notify=listener
    return {data:{subscription:{unsubscribe}}}
  }}} as unknown as Parameters<typeof watchKiliAccount>[0]
  const stop=watchKiliAccount(client,'original')(changed)
  notify('INITIAL_SESSION',{user:{id:'original'}})
  notify('TOKEN_REFRESHED',{user:{id:'original'}})
  expect(changed).not.toHaveBeenCalled()
  notify('SIGNED_OUT',null)
  notify('SIGNED_IN',{user:{id:'another'}})
  notify('SIGNED_IN',{user:{id:'original',is_anonymous:true}})
  expect(changed).toHaveBeenCalledTimes(3)
  stop()
  expect(unsubscribe).toHaveBeenCalledOnce()
})

test('one-shot Tamil pilot stops at 40 seconds including signing and cannot use another language',async()=>{
  vi.useFakeTimers()
  expect(()=>fakeSession('hi',false,'shopping',undefined,undefined,undefined,40)).toThrow()
  expect(()=>fakeSession('ta',false,'free',undefined,undefined,undefined,40)).toThrow()
  const session=fakeSession('ta',false,'shopping',undefined,undefined,undefined,40)
  await session.call.start()
  expect(session.get().config).toMatchObject({version:3,initial_language_name:'Tamil',
    initial_bot_message:'வாங்க! என்ன காய்கறி வேணும்?'})
  expect(session.get().customHeaders?.['x-karka-pilot']).toBe('ta-shopping-once')
  await vi.advanceTimersByTimeAsync(39_999)
  expect(session.stop).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(session.stop).toHaveBeenCalledOnce()
  expect(session.ended).toHaveBeenCalledOnce()
  expect(getFocus()).toBe('idle')
  expect(vi.getTimerCount()).toBe(0)
})

test.each(['ok','signer failed','no quota'] as const)('Tamil pilot is single use across workers, IDs and restarts · %s',async outcome=>{
  const directory=mkdtempSync(join(tmpdir(),'karka-gate-test-'))
  const settings={...env,KARKA_AGENT_LANGUAGES:'ta',KARKA_AGENT_MODES:'shopping',KARKA_AGENT_VERSION:'3'}
  const path=route.replace('version=7','version=3')
  const pilotHeaders={'x-karka-pilot':'ta-shopping-once','x-karka-mode':'shopping'}
  let signers=0, admissions=0
  const transport=vi.fn<typeof fetch>(async(url,options)=>{
    if (String(url).endsWith('/auth/v1/user')) return Response.json({id:settings.KARKA_AGENT_PILOTS})
    if (String(url).endsWith('/rpc/karka_kili_session')) {
      const op=JSON.parse(String(options?.body)).p_action
      if (op==='status') return Response.json(1)
      expect(op).toBe('call')
      admissions++
      return Response.json(outcome==='no quota' ? -1 : 0)
    }
    signers++
    if (outcome==='signer failed') throw Error('Simulated network error')
    return Response.json({url:'wss://pilot.sarvam.ai/audio',reference_id:'fixture'})
  })
  const issuer=()=>createVoiceAgentIssuer({...settings,KARKA_AGENT_BILLING_BOUND:'v3-45s'},origin,transport,tamilPilotGate(directory),
    async(product,micros)=>product==='agent' && micros===3_500_000)
  const issue=issuer()
  expect((await issue(request(path,{'x-karka-mode':'shopping'}))).status).toBe(409)
  expect((await issue(request(path,{...pilotHeaders,'x-karka-consent':'no'}))).status).toBe(400)
  expect((await issue(request(path,{...pilotHeaders,authorization:''}))).status).toBe(401)
  expect(tamilPilotGate(directory).spent()).toBe(false)
  expect(transport).not.toHaveBeenCalled()
  expect(await (await issue(request('?status'))).json()).toMatchObject({pilotSeconds:40,version:3,modes:['shopping'],remaining:1})
  const responses=await Promise.all([1,2,3].map(i=>issuer()(request(path,{...pilotHeaders,
    'x-karka-session':startId.slice(0,-1)+i}))))
  expect(responses.map(r=>r.status).sort()).toEqual([409,409,outcome==='ok'?200:outcome==='no quota'?429:503].sort())
  expect(tamilPilotGate(directory).claim()).toBe(false)
  expect((await issuer()(request('?status'))).status).toBe(409)
  expect((await issuer()(request(path,pilotHeaders))).status).toBe(409)
  expect(admissions).toBe(1)
  expect(signers).toBe(outcome==='no quota'?0:1)
})

test('permission denial before signing and two minute cutoff both release focus',async ()=>{
  const denied=fakeSession('ml',true)
  await denied.call.start()
  expect(denied.get()).toBeUndefined()
  expect(denied.ended).toHaveBeenCalledWith(expect.stringContaining('Allow microphone'))
  expect(getFocus()).toBe('idle')
  await loadCourse('hi')
  vi.useFakeTimers()
  const session=fakeSession('hi')
  await session.call.start()
  expect(getFocus()).toBe('recording')
  await vi.advanceTimersByTimeAsync(119_999)
  expect(session.stop).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(session.stop).toHaveBeenCalledOnce()
  expect(session.unwatch).toHaveBeenCalledOnce()
  expect(vi.getTimerCount()).toBe(0)
  expect(getFocus()).toBe('idle')
})

test('closing during account verification cannot trigger delayed signing',async()=>{
  vi.useFakeTimers()
  let resolve!:(value:string)=>void
  const pending=new Promise<string>(done=>{resolve=done})
  const session=fakeSession('hi',false,'free',()=>pending)
  const started=session.call.start()
  await vi.advanceTimersByTimeAsync(0)
  session.logout()
  resolve('test')
  await started
  expect(session.get()).toBeUndefined()
  expect(session.unwatch).toHaveBeenCalledOnce()
  expect(session.stop).toHaveBeenCalledOnce()
  expect(vi.getTimerCount()).toBe(0)
  expect(getFocus()).toBe('idle')
})

test.each(['Guided','Immersive'] as const)('%s only sends samples after acknowledgement and while unmuted',async difficulty=>{
  vi.useFakeTimers()
  let acknowledge!:(ready:boolean)=>void
  const ready=new Promise<boolean>(resolve=>{acknowledge=resolve})
  const session=fakeSession('hi',false,'free',undefined,difficulty,ready)
  try {
    const started=session.call.start()
    await vi.advanceTimersByTimeAsync(0)
    expect(session.get().config.agent_variables?.difficulty).toBe(difficulty)
    expect(session.phase).toHaveBeenLastCalledWith('connecting')
    await session.sample()
    expect(session.send).not.toHaveBeenCalled()
    expect(session.captureGate).not.toHaveBeenCalled()
    acknowledge(true)
    await started
    await session.sample()
    session.call.mute(true)
    await session.sample()
    session.call.mute(false)
    await session.sample()
    session.logout()
    await session.sample()
    expect(session.send).toHaveBeenCalledTimes(2)
    expect(session.captureGate.mock.calls).toEqual([[true],[false],[true]])
    expect(session.ended).toHaveBeenCalledWith(expect.stringMatching(/^Sign in/))
    expect(session.stop).toHaveBeenCalledOnce()
    expect(session.unwatch).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
    expect(getFocus()).toBe('idle')
  } finally {session.call.stop()}
})

test('a network disconnect stops capture, clears timers and cannot auto-reconnect',async()=>{
  vi.useFakeTimers()
  const session=fakeSession('hi')
  await session.call.start()
  session.disconnect()
  await vi.advanceTimersByTimeAsync(150_000)
  expect(session.ended).toHaveBeenCalledWith('Call disconnected.')
  expect(session.ended).toHaveBeenCalledOnce()
  expect(session.stop).toHaveBeenCalledOnce()
  expect(session.unwatch).toHaveBeenCalledOnce()
  expect(vi.getTimerCount()).toBe(0)
  expect(getFocus()).toBe('idle')
})

test('a late acknowledgement cannot arm the track after connection timeout',async()=>{
  vi.useFakeTimers()
  let acknowledge!:(ready:boolean)=>void
  const ready=new Promise<boolean>(resolve=>{acknowledge=resolve})
  const session=fakeSession('hi',false,'free',undefined,'Beginner',ready)
  const started=session.call.start()
  await vi.advanceTimersByTimeAsync(18_000)
  acknowledge(true)
  await started
  expect(session.ended).toHaveBeenCalledWith(expect.stringMatching(/^Connection timed out/))
  expect(session.captureGate).not.toHaveBeenCalled()
  expect(session.stop).toHaveBeenCalledOnce()
  expect(vi.getTimerCount()).toBe(0)
  expect(getFocus()).toBe('idle')
})

test('an interruption restores listening and a remote end releases capture without a reconnect',async ()=>{
  const {call,get,phase,ended,stop}=fakeSession('ml')
  try {
    await call.start()
    const event=get().eventCallback!
    const send=(type:string)=>event({type} as Parameters<typeof event>[0])
    await send('server.event.user_interrupt')
    expect(phase).toHaveBeenLastCalledWith('listening')
    await send('server.action.interaction_end')
    await call.start()
    expect(stop).toHaveBeenCalledOnce()
    expect(ended).toHaveBeenCalledOnce()
    expect(getFocus()).toBe('idle')
  } finally {call.stop()}
})
