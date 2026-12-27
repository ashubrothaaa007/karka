import { afterEach, expect, test, vi } from 'vitest'
import gateway, { localTea } from '../api/tea'

// Exercise the complete provisioned path against fake services.
vi.mock('../supabase/functions/tea/release', () => ({ paidLessonsReleased: true }))
import { createGuestQuota } from '../scripts/guest-quota'
import { courses, destinations } from '../src/data/destinations'
import { goodbye, kiliCues, saysGoodbye } from '../src/data/kili'
import { loadCourse } from '../src/data/loadCourse'
import { askKili, speechEnvelope } from '../src/services/kili'
import { newKiliSession } from '../src/services/kiliSession'
import { encodeWave } from '../src/services/recording'
import { nativeText } from '../supabase/functions/tea/contract'
import { kiliModes, parseKili, practiceMode, validKili, type KiliMode, type KiliRequest } from '../supabase/functions/tea/kili'
import { createHandler } from './offline-edge'

// The same non-live account fixture as the agent issuer tests.
const owner='12345678-1234-1234-1234-123456789012'
vi.mock('../src/services/cloud',()=>({
  client:{auth:{getSession:async()=>({data:{session:{user:{id:owner},access_token:'t'.repeat(48)}}})}},
}))

afterEach(()=>{
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test.each(courses)('%s eight Kili modes offer local prompts, pronunciation and three practice replies', async course=>{
  await loadCourse(course)
  for (const mode of Object.keys(kiliModes) as KiliMode[]) {
    const cards = kiliCues(course,mode)
    expect(cards,mode).toHaveLength(3)
    expect(practiceMode(mode)).toBe(!['free','day'].includes(mode))
    for (const {line,example,matches} of cards) {
      expect(nativeText(line.native,course),line.native).toBe(true)
      expect(nativeText(example.native,course),example.native).toBe(true)
      expect(matches(example.native)).toBe(true)
      expect(matches(example.roman),example.roman).toBe(true)
      expect(matches('???')).toBe(false)
      expect(validKili({action:'kili', consent:true, target:course, mode, difficulty:'Beginner',
        learner:example.native, prompt:line.native, recent:[]}),line.native).toBe(true)
    }
  }
  expect(saysGoodbye(course,goodbye(course).native)).toBe(true)
  const market = kiliCues(course,'free')[0].example
  expect(kiliCues(course,'free',[market.native])[1].line.en).toBe('What did you buy?')
  expect(kiliCues(course,'free',[market.roman])[1].line.en).toBe('What did you buy?')
  expect(kiliCues(course,'free',['hello'])[1].line.en).toBe('Where did you go today?')
})

const gatewayToken='gateway-token-'.repeat(4)
const signal=new AbortController().signal
const [first,second]=kiliCues('ta','interview')
const input: KiliRequest={ action:'kili', mode:'interview', target:'ta', consent:true, difficulty:'Guided',
  prompt:first.line.native, learner:first.example.native, recent:[] }
const output={line:second.line,expression:first.example,note:first.note,engaged:true,closing:false}

test('Kili rejects missing consent, invalid context, language and unsafe fields before inference',async ()=>{
  const request=vi.fn<typeof fetch>()
  const edge=createHandler({apiKey:'fixture',gatewayToken,request})
  for(const bad of [
    {consent:false},{recent:null},{recent:[{learner:'hi',prompt:'hi'}]},{recent:Array(5).fill(input)},
    {mode:'__proto__'},{difficulty:'Expert'},{learner:'[NO SPEECH]'},{learner:'<script>'},{learner:'user@example.org'},
    {learner:'123 456 789'},{learner:'नमस्ते'},{prompt:'hello'},{target:'en'},
  ]) {
    const response=await edge(new Request('https://test.local',{method:'POST',
      headers:{'content-type':'application/json','x-karka-token':gatewayToken},
      body:JSON.stringify({...input,...bad})}))
    expect(response.status).toBe(400)
  }
  expect(request).not.toHaveBeenCalled()
  expect(()=>parseKili({...output,engaged:'true'},'ta')).toThrow()
  expect(()=>parseKili({...output,note:'<img>'},'ta')).toThrow()
  expect(()=>parseKili(output,'ml')).toThrow()
})

test('browser, gateway, Edge and mocked 105B keep free talk context ephemeral and discard provider extras',async ()=>{
  const host='karka.example', origin='https://'+host, ref='t'.repeat(20)
  vi.stubEnv('NODE_ENV','production')
  vi.stubEnv('VERCEL_AUTOMATION_BYPASS_SECRET','')
  vi.stubEnv('RATE_LIMIT_SECRET','')
  vi.stubEnv('KARKA_APP_ORIGIN',origin)
  vi.stubEnv('KARKA_SUPABASE_PROJECT_REF',ref)
  vi.stubEnv('KARKA_GATEWAY_TOKEN',gatewayToken)
  vi.stubEnv('KARKA_AGENT_PUBLISHABLE_KEY','sb_publishable_test_only_value')
  vi.stubEnv('VITE_SUPABASE_SYNC_ENABLED','true')
  const update=vi.fn(), blocked=vi.fn()
  const session=newKiliSession(owner,'ta','free',update,blocked)
  const request=vi.fn<typeof fetch>(async ()=>Response.json({choices:[{message:{
    content:JSON.stringify({...output,score:100,coins:999,mission:4}),
  }}]}))
  const edge=createHandler({apiKey:'fixture',gatewayToken,request})
  vi.stubGlobal('fetch',async (url:string,init?:RequestInit)=>{
    if (url===origin+'/.well-known/vercel/rate-limit-api/karka-voice') return new Response(null,{status:204})
    if (url==='https://'+ref+'.supabase.co/rest/v1/rpc/karka_kili_session') {
      const headers=new Headers(init?.headers)
      expect(headers.get('authorization')==='Bearer '+'t'.repeat(48)).toBe(true)
      expect(headers.has('x-karka-token')).toBe(false)
      expect(JSON.parse(String(init?.body))).toEqual({
        p_action:'turn',p_session:session.id,p_course:'ta',p_mode:'free',
      })
      return Response.json(2)
    }
    if (url==='https://'+ref+'.supabase.co/functions/v1/tea') {
      const headers=new Headers(init?.headers)
      for (const key of ['authorization','apikey','x-karka-guest','x-karka-session']) expect(headers.has(key)).toBe(false)
      return edge(new Request(url,init))
    }
    expect(url).toBe('/api/tea')
    const headers=new Headers(init?.headers)
    headers.set('host',host)
    headers.set('origin',origin)
    headers.set('x-real-ip','192.0.2.35')
    return gateway.fetch(new Request(origin+url,{...init,headers}))
  })
  const recent=[{prompt:second.line.native,learner:second.example.native,displayName:'sensitive'}]
  const answer=await askKili({...input,mode:'free',recent},signal,session)
  expect(update).toHaveBeenCalledWith(2)
  expect(blocked).not.toHaveBeenCalled()
  expect(answer).toEqual(output)
  expect(request).toHaveBeenCalledOnce()
  const body=JSON.parse(String(request.mock.lastCall?.[1]?.body))
  expect(body.model).toBe('sarvam-105b')
  expect(body.messages[0].content).toContain(destinations.ta.city)
  expect(body.messages[0].content).toContain('Follow the learner')
  expect(body.messages[1].content).not.toContain('sensitive')
  expect(JSON.parse(body.messages[1].content).recent[0].learner).toBe(second.example.native)
})

const guest={'x-karka-guest':owner}
const greeting={action:'speak',target:'ta',text:first.line.native}
const status={action:'kiliStatus'}
function scope(n:number) {
  return {...guest,'x-karka-session':'2026-12-27/'+owner.slice(0,-1)+n,'x-karka-mode':'interview','x-karka-consent':'yes'}
}

function localSession() {
  vi.stubEnv('KARKA_AGENT_PUBLISHABLE_KEY',undefined)
  vi.stubEnv('KARKA_VOICE_AGENTS_ENABLED',undefined)
  const db=createGuestQuota(':memory:',()=>Date.parse('2026-12-27T10:00:00Z'))
  const origin='http://127.0.0.1:5174'
  const endpoint='http://127.0.0.1:54330/functions/v1/tea'
  const clip=encodeWave(new Float32Array(16000).fill(.25))
  const edge=vi.fn<typeof fetch>(async(url,init)=>{
    expect(url).toBe(endpoint)
    const headers=new Headers(init?.headers)
    expect(headers.has('x-karka-guest') || headers.has('x-karka-session')).toBe(false)
    const req=new Request(url,init)
    if (headers.get('content-type')==='audio/wav') return Response.json({transcript:input.learner})
    switch ((await req.json()).action) {
      case 'speak':return Response.json({audio:Buffer.from(await clip.arrayBuffer()).toString('base64')})
      case 'translate':return Response.json({translation:first.line.en})
      case 'kili':return Response.json({answer:output})
      default:throw Error('Unexpected Edge request')
    }
  })
  vi.stubGlobal('fetch',edge)
  function post(body:object,headers:Record<string,string>={}) {
    const audio=body instanceof Blob
    return localTea(new Request(origin+'/api/tea',{
      method:'POST',body:audio?body:JSON.stringify(body),
      headers:{origin,host:'127.0.0.1:5174','x-karka-client':'lesson',
        'content-type':audio?'audio/wav':'application/json',...(audio?{'x-karka-target':'ta'}:{}),...headers},
    }),{origin,endpoint,token:gatewayToken,guestCheck:db.check})
  }
  return {post,clip,edge,close:db.close}
}

test('switching accounts discards topic consent before any reply can leave the browser',async()=>{
  vi.stubEnv('VITE_SUPABASE_SYNC_ENABLED','true')
  const network=vi.fn(), blocked=vi.fn()
  vi.stubGlobal('fetch',network)
  const session=newKiliSession('previous-account','ta','interview',vi.fn(),message=>{
    blocked(message)
    session.end()
  })
  await expect(askKili(input,signal,session)).rejects.toThrow(/Sign in/)
  await expect(session.authorize(signal)).rejects.toThrow(/session has ended/)
  expect(blocked).toHaveBeenCalledOnce()
  expect(network).not.toHaveBeenCalled()
})

test('local Kili counts one topic across greeting, microphone, replies, translation and replays',async()=>{
  const {post,clip,edge,close}=localSession()
  try {
    const session=scope(1)
    expect(await (await post(status,guest)).json()).toEqual({remaining:3})
    for(const body of [greeting,clip,input,{...greeting,action:'translate',direction:'toEnglish'},input,greeting]) {
      const response=await post(body,session)
      expect(response.status).toBe(200)
      expect(response.headers.get('x-karka-remaining')).toBe('2')
    }
    expect((await post(greeting,{...session,'x-karka-mode':'free'})).status).toBe(409)
    expect(await (await post({action:'kiliEnd',target:'ta'},session)).json()).toEqual({remaining:2})
    expect((await post(input,session)).status).toBe(409)
    expect(edge).toHaveBeenCalledTimes(6)

    // Racing starts from several tabs may only use the two remaining slots.
    const starts=await Promise.all([2,3,4].map(n=>post(input,scope(n))))
    expect(starts.map(r=>r.status).sort()).toEqual([200,200,429])
    const active=scope(starts.findIndex(r=>r.ok)+2)
    expect(await (await post(status,guest)).json()).toEqual({remaining:0})
    expect((await post(input,active)).status).toBe(200)
    for (const body of [greeting,clip,input]) {
      const rejected=await post(body,scope(5))
      expect(rejected.status).toBe(429)
      expect(await rejected.json()).toEqual({error:'kili_daily_limit'})
    }
    expect(edge).toHaveBeenCalledTimes(9)
    // The original speaking test uses ordinary lesson audio, outside Kili.
    for(const body of [greeting,clip]) {
      const response=await post(body)
      expect(response.status).toBe(200)
      expect(response.headers.has('x-karka-remaining')).toBe(false)
    }
  } finally { close() }
})

test('a failed greeting shows the admitted balance and a retry stays in that session',async()=>{
  const {post,edge,close}=localSession()
  try {
    edge.mockResolvedValueOnce(Response.json({error:'provider_failure'},{status:503}))
    const failed=await post(greeting,scope(1))
    expect(failed.status).toBe(503)
    expect(failed.headers.get('x-karka-remaining')).toBe('2')
    const retry=await post(greeting,scope(1))
    expect(retry.status).toBe(200)
    expect(retry.headers.get('x-karka-remaining')).toBe('2')
    expect(await (await post(status,guest)).json()).toEqual({remaining:2})
  } finally { close() }
})

test('local gateway rejects missing consent, malformed scope and silent account downgrade before Edge',async()=>{
  const {post,clip,edge,close}=localSession()
  try {
    const session=scope(1)
    for(const body of [greeting,clip,input])
      expect((await post(body,{...session,'x-karka-consent':'no'})).status).toBe(400)
    expect((await post(input)).status).toBe(400)
    expect((await post(input,guest)).status).toBe(400)
    expect((await post({...input,consent:false},session)).status).toBe(400)
    expect((await post(input,{...session,'x-karka-mode':'free'})).status).toBe(400)
    expect((await post(input,{...session,'x-karka-session':'invalid'})).status).toBe(400)
    expect((await post({...greeting,mission:1},session)).status).toBe(400)
    expect((await post(status,session)).status).toBe(400)
    expect(await (await post(status,guest)).json()).toEqual({remaining:3})
    vi.stubEnv('KARKA_VOICE_AGENTS_ENABLED','true')
    expect((await post(input,session)).status).toBe(401)
    expect((await post(status,guest)).status).toBe(401)
    expect(edge).not.toHaveBeenCalled()
  } finally { close() }
})

test('guest sessions expire without refunds and the server resets at midnight in India',()=>{
  let now=Date.parse('2026-12-27T17:59:59Z')
  const db=createGuestQuota(':memory:',()=>now)
  try {
    const id=scope(1)['x-karka-session']
    const turn=()=>db.check(owner,'turn',id,'ta','interview')
    expect(turn()).toBe(2)
    expect(db.check(owner,'turn',id,'ml','interview')).toBe(-2)
    expect(db.check(owner.slice(0,-1)+'3','status','','','')).toBe(3)
    now+=30*60_000-1
    expect(turn()).toBe(2)
    now++
    expect(turn()).toBe(-2)
    expect(db.check(owner,'status','','','')).toBe(2)
    now+=1000
    expect(db.check(owner,'status','','','')).toBe(3)
    expect(turn()).toBe(-2)
    expect(db.check(owner,'turn',id.replace('12-27','12-28'),'ta','interview')).toBe(2)
  } finally { db.close() }
})

test('Kili speaking motion follows actual WAV samples including pauses',async ()=>{
  const samples=new Float32Array(16000)
  samples.fill(.4,8000)
  const clip=await encodeWave(samples).arrayBuffer()
  const levels=speechEnvelope('data:audio/wav;base64,'+Buffer.from(clip).toString('base64'))
  expect(levels?.(.1)).toBe(0)
  expect(levels?.(.5)).toBe(1)
  expect(levels?.(1.1)).toBe(0)
  expect(speechEnvelope('data:audio/wav;base64,AA==')).toBeUndefined()
})
