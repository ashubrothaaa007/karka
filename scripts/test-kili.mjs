// Isolated Playwright guest. All provider traffic, including health, is intercepted.
// Real browser recording with Chromium's synthetic microphone. No saved-state writes.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { microphoneArgs } from './test-microphone.mjs'
import { chromium } from 'playwright'
import { createServer, preview } from 'vite'
import { createGuestQuota } from './guest-quota.ts'

const directory=process.argv.includes('--isolated')?'tmp/kili-browser-check':'test-results/kili'
await mkdir(directory,{recursive:true})
const args = await microphoneArgs()
const browser=await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args}))
const server=process.argv.includes('--isolated') ?
  await (await createServer({envDir:false,envPrefix:'KARKA_TEST_PUBLIC_ONLY_',server:{host:'127.0.0.1',port:4352,open:false,hmr:false}})).listen()
  : process.argv.includes('--local') ? null : await preview({envDir:false,preview:{host:'127.0.0.1',port:4352,open:false}})
const origin=server ? new URL(server.resolvedUrls.local[0]).origin : 'http://127.0.0.1:5174'
const audio=Buffer.alloc(32_044)
audio.write('RIFF'); audio.writeUInt32LE(audio.length-8,4); audio.write('WAVEfmt ',8)
audio.writeUInt32LE(16,16); audio.writeUInt16LE(1,20); audio.writeUInt16LE(1,22)
audio.writeUInt32LE(16000,24); audio.writeUInt32LE(32000,28); audio.writeUInt16LE(2,32)
audio.writeUInt16LE(16,34); audio.write('data',36); audio.writeUInt32LE(32000,40)
const reply='மயிலாப்பூர் சந்தைக்குப் போனேன்.'
const line={native:'என்ன வாங்கினீங்க?',roman:'Enna vaangineenga?',en:'What did you buy?'}
const expression={native:reply,roman:'Mayilaappoor sandhaikkup ponen.',en:'I went to Mylapore market.'}

async function play(mobile) {
  const mode=mobile?'mobile':'desktop'
  const context=await browser.newContext({
    viewport:mobile?{width:390,height:844}:{width:1366,height:800},
    hasTouch:mobile, isMobile:mobile, reducedMotion:'reduce',serviceWorkers:'block',
  })
  const page=await context.newPage()
  const errors=[],requests=[]
  const quota=createGuestQuota(':memory:')
  let fail=false
  page.on('pageerror',e=>errors.push(e.message))
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/*',async route=>{
    const req=route.request()
    const url=new URL(req.url())
    if(url.origin!==origin) return route.abort()
    if(url.pathname!=='/api/tea') return req.method()==='GET'?route.continue():route.abort()
    const body=req.headers()['content-type']==='audio/wav'?{action:'mic'}:req.postDataJSON()
    const headers=req.headers()
    let remaining
    const send=json=>route.fulfill({json,headers:remaining===undefined?{}:{'x-karka-remaining':String(remaining)}})
    if(body.action==='health') return send({ready:true})
    if(body.action==='assistance') return send({dictate:false,prism:false,embeddings:false})
    const action=body.action==='kiliStatus'?'status':body.action==='kiliEnd'?'end':'turn'
    const guest=headers['x-karka-guest']
    assert(guest)
    remaining=quota.check(guest,action,headers['x-karka-session']??'',body.target??headers['x-karka-target'],headers['x-karka-mode'])
    if(action!=='turn')return send({remaining})
    assert.equal(headers['x-karka-consent'],'yes')
    assert(remaining>=0)
    requests.push(body)
    if(body.action==='mic') {
      assert.equal(req.headers()['x-karka-target'],'ta')
      assert(req.postDataBuffer().length>6400)
      return send({transcript:'சந்தைக்குப் போனேன்.'})
    }
    if(body.action==='speak') return send({audio:audio.toString('base64')})
    if(body.action==='kili') {
      assert.equal(body.consent,true)
      if(fail) return route.fulfill({status:503,json:{error:'unavailable'}})
      const next=body.recent.length ? {native:'உங்களுக்குப் பிடித்ததா?',roman:'Ungalukkup pidithadhaa?',en:'Did you like it?'} : line
      return send({answer:{line:next,expression,note:'Use the past tense of go.',engaged:true,closing:false}})
    }
    errors.push('Unexpected request '+body.action)
    return route.abort()
  })
  await page.addInitScript(()=>{
    const media=navigator.mediaDevices
    const get=media.getUserMedia.bind(media)
    const tracks=[]
    window.testRecording=()=>tracks.some(t=>t.readyState==='live')
    media.getUserMedia=async options=>{
      const stream=await get(options)
      tracks.push(...stream.getTracks())
      return stream
    }
  })
  const button=name=>page.getByRole('button',{name,exact:true})
  const click=name=>mobile?button(name).tap():button(name).click()
  const snap=async name=>{
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForTimeout(200)
    assert(await page.locator('.ka-stage').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'width '+name)
    await page.screenshot({path:directory+'/'+mode+'-'+name+'.png',animations:'disabled'})
  }
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('karka:city:v2')))
  const dialog=page.locator('.ka-play')
  const draft=dialog.getByLabel('Your reply',{exact:true})
  try{
    await page.goto(origin)
    await page.getByLabel('Display name').fill('Kiran')
    await click('Let’s explore')
    await click('Travel to Chennai')
    await click('Start exploring')
    await button('Voice ready').waitFor()
    if(!await button('Mini Games').isVisible()) await click('Open menu')
    await click('Mini Games')
    await click('Talk with Kili')
    const consent=dialog.getByLabel('Use Sarvam voice')
    await consent.waitFor()
    await dialog.getByText(/3 of 3 new voice sessions/).waitFor()
    assert(!await consent.isChecked())
    assert.equal(requests.length,0)
    await snap('topics')
    const initial=await state()
    if(!mobile){
      await consent.check()
      await click('Free Talk')
      await click('Record reply')
      await button('Stop recording').waitFor()
      assert(await page.evaluate(()=>window.testRecording()))
      await snap('listening')
      await click('Cancel')
      await page.waitForFunction(()=>!window.testRecording())
      assert(!requests.some(r=>r.action==='mic'))
      await click('Record reply')
      await button('Stop recording').waitFor()
      await page.waitForTimeout(720)
      await click('Stop recording')
      await dialog.getByText('Check the transcript before sending').waitFor()
      assert.equal(await draft.inputValue(),'சந்தைக்குப் போனேன்.')
      assert(!requests.some(r=>r.action==='kili'))
      await draft.fill(reply)
      await click('Send reply')
      await dialog.getByText(line.native).waitFor()
      await click('Translate')
      await dialog.getByText(line.en).waitFor()
      await snap('free-talk')
      await draft.fill('மல்லிகைப் பூ வாங்கினேன்.')
      await click('Send reply')
      await dialog.getByText('உங்களுக்குப் பிடித்ததா?').waitFor()
      assert(requests.some(r=>r.action==='speak'))
      assert.equal(requests.filter(r=>r.action==='kili').at(-1).recent[0].learner,reply)
      fail=true
      await draft.fill('ஆமாம்.')
      await click('Send reply')
      await dialog.getByRole('alert').waitFor()
      assert.equal(await draft.inputValue(),'ஆமாம்.')
      await click('Record reply')
      await button('Stop recording').waitFor()
      await click('End conversation')
      await page.waitForFunction(()=>!window.testRecording())
      await click('Another topic')
      assert.equal((await state()).coins,initial.coins)
      await dialog.getByText(/2 of 3 new voice sessions/).waitFor()
      assert(!await consent.isChecked())
      await click('Free Talk')
      await click('Record reply')
      await click('Agree and record')
      await button('Stop recording').waitFor()
      await page.waitForTimeout(720)
      await click('Stop recording')
      await dialog.getByText('Check the transcript before sending').waitFor()
      assert(!await consent.isChecked(),'single-clip consent must not enable ongoing sharing')
      const afterClip=requests.length
      await click('Send reply')
      await dialog.locator('.kt-you').waitFor()
      assert.equal(requests.length,afterClip,'sending after one-clip consent must remain offline')
      await click('Record reply')
      await button('Agree and record').waitFor()
      await click('Cancel')
      assert(!await page.evaluate(()=>window.testRecording()))
      assert.equal(requests.length,afterClip)
      await click('End conversation')
      await click('Another topic')
      await dialog.getByText(/1 of 3 new voice sessions/).waitFor()
      await consent.check()
      await click('Free Talk')
      await dialog.getByText(/0 of 3 new voice sessions/).waitFor()
      await button('Record reply').waitFor()
      await click('End conversation')
      await click('Another topic')
      await dialog.getByText(/All 3 Kili voice sessions used/).waitFor()
      assert(await consent.isDisabled())
    }
    const before=requests.length
    await click('Interview Practice')
    await click('Translate')
    await snap('interview')
    await draft.fill('???')
    await click('Send reply')
    await dialog.getByRole('alert').waitFor()
    assert.equal((await state()).coins,initial.coins)
    for(let step=0;step<3;step++){
      await click('Show example')
      await click('Use example')
      assert((await draft.inputValue()).length)
      await click('Send reply')
    }
    assert.equal(requests.length,before)
    await click('See summary')
    await dialog.locator('summary').click()
    await snap('summary')
    await click('See reward')
    await button('Back to Mini Games').waitFor()
    const end=await state()
    assert.equal(end.coins-initial.coins,30)
    assert.deepEqual(end.history,initial.history)
    assert.deepEqual(end.steps,initial.steps)
    assert(!JSON.stringify(end).includes(reply))
    assert.deepEqual(errors,[])
    console.log('PASS',mode,'Talk with Kili, isolated guest, offline interview, simulated API only',requests.map(r=>r.action))
  }catch(e){
    await page.screenshot({path:directory+'/'+mode+'-failure.png'})
    console.error((await page.locator('body').innerText()).slice(-450))
    throw e
  }finally{await context.close();quota.close()}
}
try{
  await play(false)
  await play(true)
}finally{
  await browser.close()
  await server?.close()
}
