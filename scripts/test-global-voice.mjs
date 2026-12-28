// Synthetic microphone, isolated profile, all API responses intercepted. Never contact a provider.
// Loader reads the same public regional lesson data as the client. No state is written into the game.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { microphoneArgs } from './test-microphone.mjs'
import { chromium } from 'playwright'
import { createServer, preview } from 'vite'
import { kiliModes, practiceMode } from '../supabase/functions/tea/kili.ts'
import { languages } from '../supabase/functions/tea/languages.ts'
const isolated=process.argv.includes('--isolated')
const folder=isolated?'tmp/kili-browser-check/voice':'test-results/voice'
await mkdir(folder,{recursive:true})
const courses=['ta','te','ml','hi','kn','bn','mr','gu','pa','od','ta']
const lessons={}
const loader=await createServer({configFile:false,envDir:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
try {
  const {loadCourse}=await loader.ssrLoadModule('/src/data/loadCourse.ts')
  const {kiliCues,goodbye}=await loader.ssrLoadModule('/src/data/kili.ts')
  const {unitsFor}=await loader.ssrLoadModule('/src/data/vocabulary.ts')
  for(const course of new Set(courses)){
    await loadCourse(course)
    lessons[course]={units:unitsFor(course),end:goodbye(course)}
    for(const mode in kiliModes)lessons[course][mode]=kiliCues(course,mode)
  }
} finally {await loader.close()}
const wav=Buffer.alloc(24044)
wav.write('RIFF'); wav.writeUInt32LE(wav.length-8,4); wav.write('WAVEfmt ',8)
wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(1,22)
wav.writeUInt32LE(16000,24); wav.writeUInt32LE(32000,28); wav.writeUInt16LE(2,32)
wav.writeUInt16LE(16,34); wav.write('data',36); wav.writeUInt32LE(24000,40)
const args = await microphoneArgs()
const browser=await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args}))
const server=isolated ? await preview({
  configFile:false,envDir:false,envPrefix:'KARKA_TEST_PUBLIC_ONLY_',
  build:{outDir:process.argv.find(arg=>arg.startsWith('--outDir='))?.slice(9) || 'dist'},
  preview:{host:'127.0.0.1',port:4367,open:false},
}) : null
const base=server ? new URL(server.resolvedUrls.local[0]).origin : 'http://127.0.0.1:5174'
const page=await browser.newPage({viewport:{width:1366,height:850},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'})
page.setDefaultTimeout(55000)
const errors=[], results=[], dialog=page.locator('.ka-play')
let course='ta',mode='free',step=0,ready=false,fail='',mobile=false,changes=0
const submit=[], calls=[]
page.on('pageerror',err=>errors.push(err.message))
page.on('console',m=>{if(m.type()==='error' && !m.text().includes('Failed to load resource'))errors.push(m.text().slice(0,120))})
await page.routeWebSocket('**/*',()=>{})
await page.route('**/*',async route=>{
  try {
    const req=route.request()
    const url=new URL(req.url())
    if(url.origin!==base)return route.abort()
    if(url.pathname!=='/api/tea')return req.method()==='GET'?route.continue():route.abort()
    const headers=req.headers()
    const body=headers['content-type']==='audio/wav'?{action:'mic',target:headers['x-karka-target']}:req.postDataJSON()
    const send=(json,status=200)=>route.fulfill({json,status})
    assert.equal(headers['x-karka-client'],'lesson')
    if(body.action==='health')return send({ready, languageTools:ready})
    if(body.action==='assistance')return send({dictate:false,embeddings:false,prism:false})
    if(body.action==='agent-status')return send({enabled:false})
    // This matrix simulates a fresh allowance for every independent scenario.
    if(body.action==='kiliStatus'||body.action==='kiliEnd')return send({remaining:3})
    assert.equal(body.target,course)
    calls.push(body.action)
    const rows=lessons[course][mode]
    if(body.action==='mic'){
      assert(req.postDataBuffer().length>6400)
      return send({transcript:rows[step].example.native})
    }
    if(body.action===fail){
      fail=''
      return send({error:'insufficient_credits'},503)
    }
    if(body.action==='speak'){
      assert([...rows.map(r=>r.line.native),lessons[course].end.native].includes(body.text))
      return send({audio:wav.toString('base64')})
    }
    if(body.action==='translate'){
      assert.equal(body.direction,'toEnglish')
      assert.equal(body.text,rows[step].line.native)
      return send({translation:rows[step].line.en})
    }
    assert.equal(body.action,'kili')
    assert.equal(body.mode,mode)
    assert.equal(body.consent,true)
    assert.equal(body.prompt,rows[step].line.native)
    assert.equal(body.learner,step===1?rows[step].example.roman:rows[step].example.native)
    assert.equal(body.recent.length,step)
    if(practiceMode(mode))assert.equal(body.accepted,step)
    if(step)assert.equal(body.recent[0].learner,rows[0].example.native)
    submit.push(body.mode)
    return send({answer:{line:rows[step+1]?.line??lessons[course].end,engaged:true,closing:step===2,
      expression:rows[step].example,note:step===1?null:'Listen to the phrase and try it in context.'}})
  } catch (e) { errors.push(e.message);await route.abort() }
})
const btn=name=>page.getByRole('button',{name,exact:true})
const press=el=>mobile?el.tap():el.click()
const click=name=>press(btn(name))
const nav=async name=>{if(!await btn(name).isVisible())await click('Open menu');await click(name)}
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('karka:city:v2')))
const snap=async label=>{
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(180)
  await page.screenshot({path:folder+'/'+label+'.png',animations:'disabled'})
}
async function enter(){
  await page.goto(base,{timeout:90000})
  await page.getByLabel('Display name').fill('Nila')
  await click('Let’s explore')
  await click('Travel to Chennai')
  await click('Start exploring')
  await click('Pause and settings')
  await press(page.getByText('More settings',{exact:true}))
  await page.getByLabel('Use the overhead map instead of 3D').check()
  await click('Save changes')
}
async function visit(){
  const {city,name}=languages[course]
  if(changes){
    await click('Pause and settings')
    await click('Change Language')
    await page.getByRole('radio',{name,exact:true}).check()
    await click('Switch destination')
  }
  await page.locator('.k-game[data-course="'+course+'"] .k-objective').waitFor()
  await btn('Player progress').waitFor()
  assert.equal((await state()).course,course)
  if(changes===10){
    await page.reload()
    await btn('Voice ready').waitFor()
    await nav('Mini Games')
    await click('Talk with Kili')
    await click('Interview Practice')
    await dialog.getByText(lessons.ta.interview[0].line.native,{exact:true}).waitFor()
    await btn('Record reply').waitFor()
    assert.equal(await page.getByLabel('Your reply',{exact:true}).inputValue(),'')
    assert.equal((await state()).stickers.talk!==undefined,true)
    await click('Close activity')
    return
  }
  mobile=changes%2===1
  await page.setViewportSize(mobile?{width:390,height:844}:{width:1366,height:850})
  await nav('Learning Path')
  const select=page.getByLabel('Go to unit')
  for(const [i,unit] of lessons[course].units.entries()){
    await select.selectOption(String(i))
    const el=page.locator('[data-unit="'+i+'"]')
    await el.locator('.ka-link').first().waitFor()
    assert((await select.locator('option:checked').innerText()).includes(unit.title))
    assert.equal(await el.locator('.ka-link').count(),i===7?2:1)
    assert(await el.locator('[data-node]').count()>=5)
    assert.equal(unit.words.length,5)
  }
  await click('Close learning path')
  await nav('Mini Games')
  const baseline=await state()
  const modes={}
  for(mode of Object.keys(kiliModes)){
    const rows=lessons[course][mode]
    const record=btn('Record reply'), draft=dialog.getByLabel('Your reply',{exact:true})
    step=0
    submit.length=0
    calls.length=0
    console.log(course,mode)
    await click('Talk with Kili')
    if(course==='te' && mode==='interview')await snap('after-mobile-topics')
    await click(kiliModes[mode])
    if(!ready){
      await btn('Retry voice practice').waitFor()
      assert.equal(await record.count(),0)
      await draft.fill(rows[0].example.native)
      ready=true
      await click('Retry voice practice')
      await record.waitFor()
      assert.equal(await draft.inputValue(),rows[0].example.native)
    }
    await record.waitFor()
    await dialog.getByText(rows[0].line.native,{exact:true}).waitFor()
    assert.equal(calls.length,0)
    assert(await dialog.getByText(rows[0].line.roman,{exact:true}).isVisible())
    if(mode==='interview'){
      await snap('after-'+course+'-interview')
      await click('Record reply')
      await btn('Agree and record').waitFor()
      assert.equal(calls.length,0)
      await click('Agree and record')
      await btn('Stop recording').waitFor()
      await page.waitForTimeout(780)
      if(course==='te'||course==='ta')await snap('recording-'+course)
      await click('Stop recording')
      await dialog.getByText('Check the transcript before sending').waitFor()
      assert.equal(await draft.inputValue(),rows[0].example.native)
      if(course==='te')await snap('editable-te')
      const sharing=dialog.getByLabel('Use Sarvam voice')
      assert(!await sharing.isChecked())
      await press(sharing)
      await click('Translate')
      await click('Check with Mayura')
      await dialog.getByText('Mayura · '+rows[0].line.en,{exact:true}).waitFor()
      await click('Replay')
      await btn('Stop audio').waitFor()
      await btn('Replay').waitFor()
      await click('Slow')
      await btn('Replay').waitFor()
      assert.equal(calls.filter(c=>c==='speak').length,1)
    }else{
      await press(dialog.getByLabel('Use Sarvam voice'))
      if(course==='ta' && mode==='daily') {
        fail='speak'
        await click('Replay')
        await btn('Replay').waitFor()
        assert(await record.isEnabled())
      }
    }
    for(step=0;step<3;step++){
      if(practiceMode(mode))await dialog.getByText(step+' of 3 replies',{exact:true}).waitFor()
      const row=rows[step]
      await dialog.getByText(row.line.native,{exact:true}).waitFor()
      await draft.fill(step===1?row.example.roman:row.example.native)
      if(course==='ta' && mode==='daily' && !step) {
        fail='kili'
        await click('Send reply')
        await dialog.getByRole('alert').waitFor()
        assert((await dialog.getByRole('alert').innerText()).includes('insufficient credits'))
        assert.equal(await draft.inputValue(),row.example.native)
        await click('Retry voice practice')
        await btn('Retry voice practice').waitFor({state:'detached'})
      }
      await click('Send reply')
      if(step===2)await btn('See summary').waitFor()
      else await dialog.getByText(rows[step+1].line.native,{exact:true}).waitFor()
      assert.equal(submit.length,step+1)
    }
    if(practiceMode(mode))await dialog.getByText(/3 of 3 replies/).waitFor()
    if(course==='te'&&mode==='interview')await snap('complete-te')
    assert(await dialog.locator('.ka-stage').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    await click('See summary')
    await press(dialog.locator('summary').first())
    await dialog.getByText('Useful words to practise').waitFor()
    if(practiceMode(mode)){
      await click('See reward')
      await click('Back to Mini Games')
    }else await click('Done')
    assert(calls.includes('speak'))
    assert.deepEqual(errors,[])
    modes[mode]=submit.length
  }
  await click('Close Mini Games')
  const result=await state()
  assert.equal(result.coins,baseline.coins+30)
  for(const k of ['history','completed','steps','lessons','path','adventure'])assert.deepEqual(result[k],baseline[k])
  results.push({course,city,layout:mobile?'touch':'desktop',modes,units:lessons[course].units.length,interviewMic:true,bonus:30})
  await writeFile(folder+'/matrix.json',JSON.stringify({source:'simulated browser',results},null,2))
  console.log('PASS',course,city,8,'modes',8,'units',mobile?'touch':'desktop')
}
try {
  await enter()
  for(course of courses){
    await visit()
    changes++
    if(process.argv.includes('--smoke')&&changes===2)break
  }
  assert.deepEqual(errors,[])
  console.log('Course changes and refresh passed',changes)
} catch(e) {
  console.error(course,mode,step,errors.slice(0,3),calls.slice(-6),(await page.locator('body').innerText()).slice(-520))
  await snap('matrix-failure')
  throw e
} finally { await browser.close(); await server?.close() }
