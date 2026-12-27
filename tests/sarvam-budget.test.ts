import { afterEach, expect, test, vi } from 'vitest'
import { admitLesson, creditLedger, type Reserve } from '../supabase/functions/tea/credits'
import { createHandler } from '../supabase/functions/tea/server'
import { encodeWave } from '../src/services/recording'
import { diaryType } from '../supabase/functions/tea/assistance'

const signal=new AbortController().signal
const gatewayToken='offline'.repeat(6)
const settings={KARKA_BUDGET_PROJECT_REF:'z'.repeat(20), KARKA_BUDGET_SERVICE_KEY:'sb_secret_'+'offline'.repeat(4)}
const speech = {action:'speak',target:'en',text:'One tea, please.'}
function req(data:object, extra:Record<string,string>={}) {
  return new Request('https://fixture.invalid/tea',{
    method:'POST',headers:{'x-karka-token':gatewayToken,'Content-Type':'application/json',...extra},
    body:data instanceof Blob ? data : JSON.stringify(data),
  })
}
afterEach(()=>vi.useRealTimers())

test('ledger uses a fixed service-only endpoint, one unique ID per grant and no learner fields',async()=>{
  const transport=vi.fn<typeof fetch>(async()=>Response.json(true))
  const reserve=creditLedger(settings,transport)
  expect(await Promise.all([reserve('tts',2_000_000),reserve('studio',40_000_000)])).toEqual([true,true])
  const ids=transport.mock.calls.map(([url,init])=>{
    expect(url).toBe('https://'+'z'.repeat(20)+'.supabase.co/rest/v1/rpc/karka_reserve_credits')
    expect(init).toMatchObject({method:'POST',redirect:'error',cache:'no-store',credentials:'omit'})
    expect(Object.keys(init!.headers!)).toEqual(['apikey','content-type'])
    expect(new Headers(init!.headers).get('apikey')===settings.KARKA_BUDGET_SERVICE_KEY).toBe(true)
    const payload=JSON.parse(String(init!.body))
    expect(Object.keys(payload).sort()).toEqual(['p_micros','p_product','p_request'])
    expect(payload.p_micros).toBe(payload.p_product==='tts'?2_000_000:40_000_000)
    expect(payload.p_request).toMatch(/^[a-f\d-]{36}$/)
    return payload.p_request
  })
  expect(new Set(ids).size).toBe(2)
})

test('invalid configuration, bad amounts, aborted requests and expired rates cannot authorize spending',async()=>{
  const transport=vi.fn<typeof fetch>()
  for (const env of [{},{...settings,KARKA_BUDGET_PROJECT_REF:'local'},{...settings,KARKA_BUDGET_PROJECT_REF:'https://bad.example'},
    {...settings,KARKA_BUDGET_SERVICE_KEY:'sb_publishable_'+'fixture'.repeat(3)}])
    expect(await creditLedger(env,transport)('stt',1)).toBe(false)
  const reserve=creditLedger(settings,transport)
  for(const amount of [NaN,Infinity,0,0.5,-1,1_000_000_001]) expect(await reserve('tts',amount)).toBe(false)
  expect(await reserve('agent',7_000_000,AbortSignal.abort())).toBe(false)
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-31T18:30:00Z'))
  expect(await reserve('chat',1_400_000)).toBe(false)
  expect(transport).not.toHaveBeenCalled()
})

test('ambiguous responses never authorize or retry and do not expose failure details',async()=>{
  const transport=vi.fn<typeof fetch>()
  const reserve=creditLedger(settings,transport)
  const responses=[Response.json(false),Response.json('true'),Response.json([true]),Response.json(1),
    Response.json(true,{status:202}),Response.json(true,{status:500}),new Response('broken')]
  for(const response of responses) {
    transport.mockResolvedValueOnce(response)
    expect(await reserve('studio',40_000_000)).toBe(false)
  }
  transport.mockRejectedValueOnce(new Error('private response'))
  expect(await reserve('studio',40_000_000)).toBe(false)
  expect(transport).toHaveBeenCalledTimes(responses.length+1)
})

test('a missing ledger and denied or ambiguous reservations block every provider request',async()=>{
  const request=vi.fn<typeof fetch>()
  const transport=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(false)).mockRejectedValueOnce(Error('private'))
  for(const reserve of [undefined,creditLedger(settings,transport),creditLedger(settings,transport)]) {
    const handle=createHandler({apiKey:'fixture',gatewayToken,request,reserve})
    const response=await handle(req({...speech,amount:0,price:-1,reserved:true},{'x-budget-override':'true'}))
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({error:'budget_blocked'})
  }
  expect(request).not.toHaveBeenCalled()
  expect(transport).toHaveBeenCalledTimes(2)
})

test('a denied grant reaches none of the eight lesson providers including opt-in services',async()=>{
  const reserve=vi.fn<Reserve>(async()=>false), request=vi.fn<typeof fetch>()
  const handle=createHandler({apiKey:'fixture',gatewayToken,request,reserve,features:{dictate:true,prism:true,embeddings:true}})
  const audio=encodeWave(new Float32Array(16000).fill(.2))
  const consent={'x-karka-consent':'yes','x-karka-target':'ta'}
  const mission={target:'ta',mission:0,step:0,story:true}
  const pdf=new Blob(['%PDF-1.4\n/Type /Catalog\n/Type /Pages /Count 1\n/Type /Page\nstartxref\n24\n%%EOF'])
  for(const input of [req(speech),req(audio,{'Content-Type':'audio/wav'}),
    req(audio,{...consent,'Content-Type':diaryType,'x-karka-purpose':'diary'}),
    req({action:'translate',target:'ta',text:'One tea',direction:'fromEnglish'}),
    req({action:'reply',text:'ഒരു ചായ',step:0,history:[]}),req({...mission,action:'retryHint'}),
    req({...mission,action:'relatedPhrases'}),req(pdf,{...consent,'Content-Type':'application/pdf'})]) {
    const response=await handle(input)
    expect(await response.json()).toEqual({error:'budget_blocked'})
  }
  expect(reserve.mock.calls.map(([product,amount])=>[product,amount])).toEqual([
    ['tts',2_000_000],['stt',500_000],['dictate',500_000],['translate',2_000_000],
    ['chat',1_400_000],['prism',140_000],['embeddings',500_000],['document',10_000_000],
  ])
  expect(request).not.toHaveBeenCalled()
})

test('unknown operations, changed models and out-of-contract inputs are denied before reservation',async()=>{
  const reserve=vi.fn<Reserve>(async()=>true)
  for(const [path,body] of [
    ['future-service',{}],['v1/chat/completions',{model:'sarvam-105b',max_tokens:2001}],
    ['translate',{model:'mayura:v1',input:'x'.repeat(901)}],['text-to-speech',{model:'bulbul:v3',text:'Hi'}],
    ['v2/systemone',{model:'sarvam-prism',questions:{a:{},b:{}}}],
    ['v2/embeddings',{model:'embeddinggemma-2',input:Array(27).fill('word')}],
    ['v2/dictate',new FormData()],['doc-ai/v1/job/parse',undefined],['v1/chat/completions',undefined],
  ] as const) expect(await admitLesson(reserve,path,body,signal)).toBe(false)
  expect(await admitLesson(reserve,'doc-ai/v1/job/12345678/status',undefined,signal)).toBe(true)
  expect(reserve).not.toHaveBeenCalled()
})

test('the provider waits for durable admission and a failed provider call requires a new grant',async()=>{
  let permit!:(value:boolean)=>void
  const first=new Promise<boolean>(resolve=>{permit=resolve})
  const reserve=vi.fn<Reserve>().mockImplementationOnce(()=>first).mockResolvedValueOnce(false)
  const request=vi.fn<typeof fetch>().mockRejectedValueOnce(Error('uncertain result'))
  const handle=createHandler({apiKey:'fixture',gatewayToken,request,reserve})
  const starting=handle(req(speech))
  await vi.waitFor(()=>expect(reserve).toHaveBeenCalledTimes(1))
  expect(request).not.toHaveBeenCalled()
  permit(true)
  expect((await starting).ok).toBe(false)
  expect(await (await handle(req(speech))).json()).toEqual({error:'budget_blocked'})
  expect(request).toHaveBeenCalledOnce()
  expect(reserve).toHaveBeenCalledTimes(2)
})
