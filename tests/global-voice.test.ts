import { test, expect, vi, afterEach } from 'vitest'
import { courses, destinations } from '../src/data/destinations'
import { kiliCues, goodbye } from '../src/data/kili'
import { loadCourse } from '../src/data/loadCourse'
import { askKili } from '../src/services/kili'
import { translate } from '../src/services/tools'
import { encodeWave } from '../src/services/recording'
import { synthesize, transcribe, postVoice, voiceIssue, serviceError, voiceReady, voiceHealth, unavailable } from '../src/services/voice'
import { createHandler } from './offline-edge'
import { kiliModes, practiceMode, parseKiliProvider, parseKili, type KiliMode } from '../supabase/functions/tea/kili'
import { nativeText } from '../supabase/functions/tea/contract'
import { speakers } from '../supabase/functions/tea/speech'

const signal=new AbortController().signal
const gatewayToken='test-token'.repeat(5)
const clip=encodeWave(new Float32Array(16000).fill(.25))
const modes=Object.keys(kiliModes) as KiliMode[]
afterEach(()=>vi.unstubAllGlobals())

function intercept(request:typeof fetch) {
  const edge=createHandler({gatewayToken,apiKey:'fixture',request,features:{dictate:true}})
  vi.stubGlobal('fetch',async (path:string,init:RequestInit)=>{
    expect(path).toBe('/api/tea')
    const h=new Headers(init.headers)
    expect(h.get('x-karka-client')).toBe('lesson')
    h.set('x-karka-token',gatewayToken)
    return edge(new Request('https://local.test',{...init,headers:h}))
  })
  return edge
}

for(const target of courses){
  test.each(modes)(target+' · %s · three regional Kili turns through the client and private handler',async mode=>{
    await loadCourse(target)
    const rows=kiliCues(target,mode)
    const recent:{prompt:string;learner:string}[]=[]
    let turns=0
    intercept(async (url,init)=>{
      expect(url).toBe('https://api.sarvam.ai/v1/chat/completions')
      const body=JSON.parse(String(init?.body))
      expect(body.model).toBe('sarvam-105b')
      expect(body.response_format).toMatchObject({type:'json_schema',json_schema:{strict:true,name:'kili_turn'}})
      const [system,input]=body.messages
      expect(system.content).toContain(destinations[target].name)
      if(mode==='interview'){
        expect(system.content).toContain('professional experience')
        expect(system.content).toContain('software')
      }
      const dialogue=JSON.parse(input.content)
      expect(dialogue.recent).toEqual(recent)
      expect(dialogue.prompt).toBe(rows[turns].line.native)
      expect(dialogue.acceptedReplies).toBe(practiceMode(mode)?turns:undefined)
      const answer={line:rows[turns+1]?.line??goodbye(target),note:'A useful example.',expression:rows[turns].example,
        engaged:true,closing:turns===2,coins:900}
      turns++
      return Response.json({choices:[{message:{content:JSON.stringify(answer)}}]})
    })
    for(const [i,row] of rows.entries()){
      const prompt=row.line.native
      const learner=i===1?row.example.roman:row.example.native
      const answer=await askKili({target,mode,prompt,learner,action:'kili',difficulty:'Beginner',consent:true,
        recent,accepted:practiceMode(mode)?i:undefined},signal)
      expect(answer).not.toHaveProperty('coins')
      expect(answer.engaged).toBe(true)
      expect(nativeText(answer.line.native,target)).toBe(true)
      expect(answer.closing).toBe(i===2)
      recent.push({prompt,learner})
    }
    expect(turns).toBe(3)
  })
  test(target+' · audio, dictation and bidirectional translation use only selected locales',async()=>{
    await loadCourse(target)
    const line=kiliCues(target,'interview')[0].line
    const locale=target+'-IN'
    const audio=Buffer.from(await clip.arrayBuffer()).toString('base64')
    const calls:string[]=[]
    const edge=intercept(async(url,init)=>{
      const operation=String(url).split('/').at(-1)!
      calls.push(operation)
      const body=init?.body
      if(body instanceof FormData){
        const code=body.get('language_code')
        if(operation==='dictate'){
          expect(code).toBe(target==='od'?'or-IN':locale)
          return Response.json({text:line.native,degraded:null,language_code:code})
        }
        expect(code).toBe(locale)
        expect(body.get('model')).toBe('saaras:v4')
        return Response.json({transcript:line.native,language_code:locale})
      }
      const data=JSON.parse(String(body))
      if(operation==='translate'){
        const toEnglish=data.input===line.native
        expect(data.model).toBe('mayura:v1')
        expect(data.source_language_code).toBe(toEnglish?locale:'en-IN')
        expect(data.target_language_code).toBe(toEnglish?'en-IN':locale)
        return Response.json({translated_text:toEnglish?line.en:line.native})
      }
      expect(data.model).toBe('bulbul:v4-flash')
      expect(data.language_code).toBe(locale)
      expect(data.speaker).toBe(speakers[target][0])
      expect(data.speaker).toContain('_'+(target==='od'?'or':target)+'_')
      return Response.json({audios:[audio]})
    })
    expect(await voiceReady(signal)).toBe(true)
    expect(calls).toEqual([])
    expect(await transcribe(clip,signal,target)).toBe(line.native)
    expect(await synthesize(line.native,signal,undefined,target)).toContain(audio)
    expect(await translate(line.native,target,'toEnglish',signal)).toBe(line.en)
    expect(await translate(line.en,target,'fromEnglish',signal)).toBe(line.native)
    const result=await edge(new Request('https://local.test',{method:'POST',body:clip,headers:{
      'content-type':'audio/x-wav','x-karka-token':gatewayToken,'x-karka-purpose':'diary',
      'x-karka-target':target,'x-karka-consent':'yes'}}))
    expect(result.status).toBe(200)
    expect(calls).toEqual(['speech-to-text','text-to-speech','translate','translate','dictate'])
  })
}
test('WAV without a course is stopped before any browser request',async()=>{
  const call=vi.fn()
  vi.stubGlobal('fetch',call)
  await expect(postVoice(clip,signal)).rejects.toThrow()
  expect(call).not.toHaveBeenCalled()
})
test('only explicit ready:false reports a server pause and retry clears it',async()=>{
  const call=vi.fn()
    .mockResolvedValueOnce(Response.json({ready:false}))
    .mockResolvedValueOnce(Response.json({ready:'false'}))
    .mockResolvedValueOnce(Response.json({ready:true}))
  vi.stubGlobal('fetch',call)
  expect(await voiceHealth(signal)).toEqual({
    ready:false, issue:'Voice is paused on this server. You can still type your replies.',
  })
  expect(await voiceHealth(signal)).toEqual({ready:false,issue:unavailable})
  expect(await voiceHealth(signal)).toEqual({ready:true,issue:''})
  expect(call).toHaveBeenCalledTimes(3)
})
test('failed optional services and invalid responses leave speech available',async()=>{
  const call=vi.fn()
    .mockResolvedValueOnce(Response.json({error:'insufficient_credits',debug:'private'},{status:503}))
    .mockResolvedValueOnce(Response.json({error:'provider_access'},{status:503}))
    .mockResolvedValueOnce(Response.json({transcript:'வணக்கம்'}))
    .mockResolvedValueOnce(Response.json({ready:'true'}))
  vi.stubGlobal('fetch',call)
  await expect(synthesize('வணக்கம்',signal,undefined,'ta')).rejects.toThrow('credits')
  await expect(translate('வணக்கம்','ta','toEnglish',signal)).rejects.toThrow()
  expect(await transcribe(clip,signal,'ta')).toBe('வணக்கம்')
  expect(await voiceReady(signal)).toBe(false)
})
test.each([400,401,402,403,404,429,500,502,503,504])('safe recovery for HTTP %i',status=>{
  const userFacing=voiceIssue(serviceError(status,'private diagnostic'),'')
  expect(userFacing.length).toBeGreaterThan(15)
  expect(userFacing).not.toContain('private')
  expect(voiceIssue(Error('unsafe'),'fallback')).toBe('fallback')
})
test('a bad model turn reveals only its failure category, without resubmission',async()=>{
  await loadCourse('te')
  const [first]=kiliCues('te','interview')
  const answer={line:first.line,expression:first.example,note:'Great job.',engaged:true,closing:false}
  const payload={prompt:first.line.native,learner:first.example.native,recent:[],mode:'interview',
    target:'te',difficulty:'Beginner',action:'kili',consent:true}
  for (const [data,code] of [
    [{...answer,line:{...first.line,roman:'<private>'}},'kili_dialogue'],
    [{...answer,expression:null},'kili_coaching'],
    [{...answer,engaged:'yes'},'kili_status'],['broken','kili_format'],
  ] as const){
    const request=vi.fn(async()=>Response.json({choices:[{message:{content:typeof data==='string'?data:JSON.stringify(data)}}]}))
    const edge=intercept(request)
    const r=await edge(new Request('https://local.test',{method:'POST',headers:{'x-karka-token':gatewayToken,
      'content-type':'application/json'},body:JSON.stringify(payload)}))
    expect(r.status).toBe(502)
    expect(await r.json()).toEqual({error:code})
    expect(request).toHaveBeenCalledOnce()
  }
})
test.each(courses)('%s · an optional malformed tip cannot discard a valid reply or bypass the turn validator', async target=>{
  await loadCourse(target)
  const [first,second]=kiliCues(target,'interview')
  const core={line:second.line,expression:first.example,engaged:true,closing:false}
  const mixed='Try saying “'+first.example.native+'” in a friendly tone.'
  expect(parseKiliProvider({...core,note:mixed},target).note).toBe(mixed)
  for (const note of [undefined,null,'<unsafe>','person@example.org','outside script 漢','x'.repeat(211)]) {
    const clean=parseKiliProvider({...core,note},target)
    expect(parseKili(clean,target)).toEqual({...core,note:null})
    expect(()=>parseKiliProvider({...core,engaged:1,note},target)).toThrow()
    expect(()=>parseKiliProvider({...core,expression:null,note},target)).toThrow()
  }
  const call=vi.fn(async()=>Response.json({choices:[{message:{content:JSON.stringify({...core,note:'<unsafe>'})}}]}))
  intercept(call)
  const result=await askKili({target,action:'kili',mode:'interview',consent:true,difficulty:'Beginner',
    recent:[],prompt:first.line.native,learner:first.example.native},signal)
  expect(result).toEqual({...core,note:null})
  expect(call).toHaveBeenCalledOnce()
})
