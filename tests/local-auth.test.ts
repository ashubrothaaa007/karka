import { afterEach, expect, test, vi } from 'vitest'
import { isPublishable, localSupabaseUrl, supabaseUrl } from '../api/_lib/supabaseTarget'
import { browserSupabase } from '../src/services/supabaseAuth'
import { accountQuota, checkKili } from '../api/_lib/kiliQuota'
import { createVoiceAgentIssuer } from '../api/voice-agent'
import { localTea } from '../api/tea'
import { localAccountCheck } from '../scripts/local-auth-check'

// In-memory transports only. These fixtures cannot authenticate a real user.
const origin='http://127.0.0.1:5174'
const publicMarker='sb_publishable_offline_fixture'
const local={KARKA_SUPABASE_PROJECT_REF:'local',KARKA_AGENT_PUBLISHABLE_KEY:publicMarker}
const id='00000000-0000-0000-0000-000000000012'
const authorization='Bearer '+'t'.repeat(48)
const signal=new AbortController().signal
const issuerEnv={
  ...local,KARKA_VOICE_AGENTS_ENABLED:'true',KARKA_AGENT_VERSION:'3',KARKA_AGENT_PILOTS:id,
  KARKA_AGENT_ORG_ID:'fixture',KARKA_AGENT_WORKSPACE_ID:'fixture',KARKA_AGENT_APP_ID:'fixture',
  KARKA_AGENT_API_KEY:'offline-'.repeat(3),KARKA_AGENT_SOCKET_HOST:'offline.sarvam.ai',
  KARKA_AGENT_RETENTION_NOTICE:'Test-only synthetic notice.',KARKA_AGENT_LANGUAGES:'ta',KARKA_AGENT_MODES:'shopping',
}
function status(){
  return new Request(origin+'/api/voice-agent?status',{headers:{
    host:'127.0.0.1:5174','sec-fetch-site':'same-origin','x-karka-client':'agent','x-karka-course':'ta',authorization,
  }})
}
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();vi.restoreAllMocks()})

test('local preflight checks a verified account without exposing the session or changing its allowance',async()=>{
  const env={...local,VITE_SUPABASE_URL:localSupabaseUrl,VITE_SUPABASE_SYNC_ENABLED:'true',
    VITE_SUPABASE_PUBLISHABLE_KEY:publicMarker,KARKA_AGENT_PILOTS:id}
  const request=vi.fn<typeof fetch>(async(url,init)=>{
    if(url===localSupabaseUrl+'/auth/v1/user') return Response.json({id,private:'hidden'})
    expect(url).toBe(localSupabaseUrl+'/rest/v1/rpc/karka_kili_session')
    expect(JSON.parse(String(init?.body)).p_action).toBe('status')
    return Response.json(3)
  })
  expect(localAccountCheck({...env,VITE_SUPABASE_URL:'https://project.example'},request)).toBeUndefined()
  expect(localAccountCheck({...env,KARKA_SUPABASE_PROJECT_REF:'a'.repeat(20)},request)).toBeUndefined()
  expect(await localAccountCheck(env,request)!('')).toBeUndefined()
  expect(request).not.toHaveBeenCalled()
  expect(await localAccountCheck(env,request)!(authorization)).toEqual({id,approved:true,remaining:3})
  expect(await localAccountCheck({...env,KARKA_AGENT_PILOTS:''},request)!(authorization)).toEqual({id,approved:false,remaining:3})
  expect(request).toHaveBeenCalledTimes(4)
})

test('local Auth is bound to the two development origins and one exact API address',()=>{
  for(const listener of [origin,'http://127.0.0.1:5173']){
    expect(supabaseUrl('local',listener)).toBe('http://127.0.0.1:54321')
    expect(browserSupabase(localSupabaseUrl,publicMarker,listener)?.local).toBe(true)
  }
  for(const listener of [undefined,'https://karka.example','http://localhost:5174',origin+'/',origin+'0']){
    expect(supabaseUrl('local',listener)).toBeUndefined()
    expect(browserSupabase(localSupabaseUrl,publicMarker,listener)).toBeUndefined()
  }
  for(const url of [localSupabaseUrl+'/','http://localhost:54321',origin,localSupabaseUrl+'@example.org']){
    expect(browserSupabase(url,publicMarker,origin)).toBeUndefined()
    expect(supabaseUrl(url,origin)).toBeUndefined()
  }
  const hosted='a'.repeat(20)
  expect(supabaseUrl(hosted,origin)).toBe('https://'+hosted+'.supabase.co')
  expect(browserSupabase('https://cloud.example',publicMarker)?.local).toBe(false)
  vi.stubEnv('DEV',false)
  expect(browserSupabase(localSupabaseUrl,publicMarker,origin)).toBeUndefined()
})

test('rejects privileged, legacy and malformed public settings before a request', async()=>{
  const request=vi.fn<typeof fetch>()
  for(const key of ['sb_secret_test','legacy.jwt.fixture','sb_publishable_',' '+publicMarker]){
    expect(isPublishable(key)).toBe(false)
    expect(browserSupabase(localSupabaseUrl,key,origin)).toBeUndefined()
    const env={...issuerEnv,KARKA_AGENT_PUBLISHABLE_KEY:key}
    expect((await createVoiceAgentIssuer(env,origin,request)(status())).status).toBe(503)
    expect(await accountQuota(env,authorization,'status','','','',signal,request,origin)).toMatchObject({status:503})
  }
  expect(request).not.toHaveBeenCalled()
})

test('hosted issuer and quota RPC cannot opt into local Auth by sending a local origin',async()=>{
  const request=vi.fn<typeof fetch>()
  const env={...issuerEnv,NODE_ENV:'production',KARKA_APP_ORIGIN:'https://karka.example'}
  expect((await createVoiceAgentIssuer(env,undefined,request)(status())).status).toBe(503)
  expect(await accountQuota(env,authorization,'status','','','',signal,request)).toMatchObject({status:503})
  vi.stubGlobal('fetch',request)
  expect(await checkKili(new Headers({authorization,origin}),'kiliStatus','ta',{},signal,env)).toMatchObject({status:503})
  expect(request).not.toHaveBeenCalled()
})

test('one Tamil status check verifies local Auth and the same account RPC without signing or charging',async()=>{
  const request=vi.fn<typeof fetch>(async(url,init)=>{
    const headers=new Headers(init?.headers)
    expect(headers.get('authorization')===authorization && headers.get('apikey')===publicMarker).toBe(true)
    expect(headers.has('x-api-key')).toBe(false)
    expect(init?.redirect).toBe('error')
    if(url===localSupabaseUrl+'/auth/v1/user') return Response.json({id})
    expect(url).toBe(localSupabaseUrl+'/rest/v1/rpc/karka_kili_session')
    expect(JSON.parse(String(init?.body))).toEqual({p_action:'status',p_session:'',p_course:'',p_mode:''})
    return Response.json(3)
  })
  const gate={spent:()=>false,claim:vi.fn(()=>false)}
  const response=await createVoiceAgentIssuer(issuerEnv,origin,request,gate)(status())
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({remaining:3,course:'ta',modes:['shopping'],pilotSeconds:40})
  expect(request).toHaveBeenCalledTimes(2)
  expect(gate.claim).not.toHaveBeenCalled()
})

test('anonymous and unlisted local users never reach the quota RPC or the provider',async()=>{
  const request=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id,is_anonymous:true}))
    .mockResolvedValueOnce(Response.json({id:'not-on-list'}))
  const issue=createVoiceAgentIssuer(issuerEnv,origin,request)
  expect((await issue(status())).status).toBe(401)
  expect((await issue(status())).status).toBe(403)
  expect(request.mock.calls.map(([url])=>url)).toEqual(Array(2).fill(localSupabaseUrl+'/auth/v1/user'))
})

test('the local lesson gateway uses the same status RPC and never downgrades a local account to guest',async()=>{
  vi.stubEnv('KARKA_SUPABASE_PROJECT_REF','local')
  vi.stubEnv('KARKA_AGENT_PUBLISHABLE_KEY',publicMarker)
  const request=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(2))
  vi.stubGlobal('fetch',request)
  const guestCheck=vi.fn(()=>3)
  const response=await localTea(new Request(origin+'/api/tea',{method:'POST',
    headers:{origin,host:'127.0.0.1:5174','x-karka-client':'lesson','content-type':'application/json',authorization},
    body:JSON.stringify({action:'kiliStatus'}),
  }),{origin,endpoint:'http://127.0.0.1:54330/functions/v1/tea',token:'gateway-fixture-'.repeat(3),guestCheck})
  expect(await response.json()).toEqual({remaining:2})
  expect(request.mock.calls.map(([url])=>url)).toEqual([localSupabaseUrl+'/rest/v1/rpc/karka_kili_session'])
  const guestHeaders=new Headers({origin,'x-karka-guest':id})
  const denied=await checkKili(guestHeaders,'kiliStatus','ta',{},signal,{KARKA_SUPABASE_PROJECT_REF:'local'},guestCheck)
  expect(denied).toMatchObject({status:401})
  expect(guestCheck).not.toHaveBeenCalled()
})
