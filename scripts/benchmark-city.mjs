// Local production builds only. A disposable returning guest, no access to the API or real saves.
// node scripts/benchmark-city.mjs [--before] [--shots|--film|--mobile|--check|--trace|--switch]
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { brotliCompressSync, constants } from 'node:zlib'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import assert from 'node:assert/strict'
const has=k=>process.argv.includes('--'+k)
const before=has('before'), label=before?'before':has('aces')?'aces':'after'
const folder='test-results/arrival-v1', dir=before?folder+'/baseline':has('aces')?folder+'/filmic':has('review')?folder+'/review':'dist', out=folder+'/'+label
await mkdir(out,{recursive:true})
if(has('aces')){
 const {build}=await import('vite')
 await build({logLevel:'error',build:{outDir:dir},plugins:[{
  name:'compare-filmic',enforce:'pre',transform(code,id){
   if(id.endsWith('/world/City.tsx'))return code.replace('toneMapping: T.NoToneMapping','toneMapping: T.ACESFilmicToneMapping, toneMappingExposure: 1.08')
  }
 }]})
}
const types={'.html':'text/html','.svg':'image/svg+xml','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png','.mp3':'audio/mpeg','.ogg':'audio/ogg','.ico':'image/x-icon'}
const files=new Map()
for(const p of readdirSync(dir,{recursive:true})){
 const path=join(dir,p)
 if(!statSync(path).isFile())continue
 const ext=extname(p), data=readFileSync(path)
 const compressed=['.js','.html','.css','.svg'].includes(ext)
 files.set('/'+p.replaceAll('\\','/'),{body:compressed?brotliCompressSync(data,{params:{[constants.BROTLI_PARAM_QUALITY]:5}}):data,
  headers:{'Content-Type':(types[ext]||'application/octet-stream')+(ext==='.html'?'; charset=utf-8':''),'Cache-Control':ext==='.html'?'no-cache':'public,max-age=3600',...(compressed?{'Content-Encoding':'br'}:{})}})
}
const server=createServer((req,res)=>{
 const path=req.url.split('?')[0]
 if(path==='/api/tea')return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end('{"ready":false}')
 const file=files.get(path==='/'?'/index.html':path)
 if(!file||req.method!=='GET')return res.writeHead(404).end()
 const send=()=>res.writeHead(200,file.headers).end(file.body)
 if(has('shots')&&path.includes('landmarks-'))setTimeout(send,1600)
 else if(has('film')&&/\/(index|landmarks)-.+\.js$/.test(path))setTimeout(send,path.includes('landmarks')?1400:650)
 else send()
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
const origin='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({channel:'chrome'}).catch(()=>chromium.launch())
const key='karka:city:v2'
const results=[]
const median=list=>[...list].sort((a,b)=>a-b)[Math.floor(list.length/2)]
function instrument(){
 const gl=WebGL2RenderingContext.prototype, w=window
 let draws=0,renderer,begin,compile=0,shader=0,firstShader,canvas,previous=0
 const times=[],calls=[],tasks=[]
 const now=()=>performance.now()
 new PerformanceObserver(list=>tasks.push(...list.getEntries())).observe({type:'longtask',buffered:true})
 for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
  const orig=gl[name]
  gl[name]=function(...args){
   if(!draws && !renderer){
    const debug=this.getExtension('WEBGL_debug_renderer_info')
    renderer=debug?this.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unknown'
   }
   if(!this.canvas.isConnected)return orig.apply(this,args)
   if(!draws)begin=now()
   draws++
   return orig.apply(this,args)
  }
 }
 for(const name of ['compileShader','linkProgram','getProgramParameter','getShaderParameter']){
  const orig=gl[name]
  gl[name]=function(...args){
   const t=now()
   firstShader??=t
   const v=orig.apply(this,args)
   compile+=now()-t
   shader=now()
   return v
  }
 }
 const stats=w.sampleCity={start:0,canvas:0,first:0,play:0}
 new MutationObserver(()=>{
  const world=document.querySelector('.k-world canvas')
  if(world&&!canvas){canvas=world;stats.canvas=now()}
  if(!stats.start && document.querySelector('#root > *'))stats.start=now()
 }).observe(document,{childList:true,subtree:true})
 function frame(){
  const t=now()
  if(draws>20){
   if(!stats.first)Object.assign(stats,{first:t,renderer,compile,shaderSpan:shader-firstShader,build:begin-stats.canvas})
   if(!stats.play && document.querySelector('#k-map') && !document.querySelector('.kd-arrival,.k-load')){
    Object.assign(stats,{play:t,blocking:tasks.filter(task=>task.startTime<t).reduce((n,task)=>n+Math.max(0,task.duration-50),0)})
   }
   if(stats.play&&t>stats.play+450){
    if(previous){times.push(t-previous);calls.push(draws)}
    previous=t
   }
  }
  draws=0
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
 w.summary=()=>{
  const resources=performance.getEntriesByType('resource').filter(r=>r.startTime<=stats.play && !r.name.includes('/api/'))
  const js=resources.filter(r=>r.name.endsWith('.js'))
  const bytes=(arr,field='transferSize')=>arr.reduce((s,r)=>s+r[field],0)
  const fcp=performance.getEntriesByName('first-contentful-paint')[0]?.startTime
  return {...stats,fcp,blank:fcp,fps:times.length*1000/times.reduce((s,n)=>s+n,0),
   p95:times.sort((a,b)=>a-b)[Math.floor(times.length*.95)],frames:times.length,
   draws:calls.sort((a,b)=>a-b)[Math.floor(calls.length/2)],js:bytes(js),raw:bytes(js,'decodedBodySize'),
   assets:bytes(resources)-bytes(js),heap:performance.memory?.usedJSHeapSize/1048576,
   modules:js.map(r=>r.name.split('/').at(-1)),marks:performance.getEntriesByType('measure').filter(m=>m.name.startsWith('karka')).map(m=>[m.name,m.duration])}
 }
}
function guest(course='ml',position={x:0,z:8.8,yaw:0}){
 return {name:'Nila',course,parked:{},sentences:0,avatar:0,profileReady:true,daily:{},path:{},coinsEarned:0,
 conversations:0,language:'en',difficulty:'Beginner',dailyGoal:5,motivation:'Everyday conversations',simplified:false,
 live:false,xp:0,coins:0,hints:2,steps:Array(8).fill(0),completed:[],discovered:[],target:0,history:[],activity:{},words:{},lessons:[],
 owned:['coral','mango','teal','none'],shirt:'coral',bag:'mango',scarf:'teal',accessory:'none',position}
}
async function open({mobile=has('mobile'),save=guest(),width=mobile?390:1366,height=mobile?844:768,quality}={}){
 const localStorage=[]
 if(save)localStorage.push({name:key,value:JSON.stringify(save)})
 if(quality)localStorage.push({name:'karka:graphics:v1',value:quality})
 const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',storageState:{cookies:[],origins:[{origin,localStorage}]}})
 await ctx.addInitScript(instrument)
 const page=await ctx.newPage()
 page.on('pageerror',e=>console.log('Page error',e.message.slice(0,120)))
 page.on('console',m=>{if(m.type()==='error')console.log('Console',m.text().slice(0,140))})
 const cdp=await ctx.newCDPSession(page)
 await cdp.send('Performance.enable')
 const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
 const btn=name=>page.getByRole('button',{name,exact:true})
 const click=name=>btn(name).click()
 const ready=()=>page.waitForFunction(()=>window.sampleCity.play,undefined,{timeout:40000})
 const snap=async(name,delay=400)=>{
  if(delay){await page.mouse.move(1,1);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(delay)}
  await page.screenshot({path:out+'/'+name+'.jpg',quality:92})
 }
 return {ctx,page,ready,metrics,btn,click,snap,cdp}
}
async function bench(){
 for(let i=0;i<3;i++){
  const {ctx,page,ready,metrics}=await open()
  for(const cache of ['cold','warm']){

   // Normal top-level navigation, not a forced reload or Playwright routing (which disables HTTP caching).
   await page.goto(origin+'/?trial='+i+cache)
   await ready()
   const post=await metrics()
   await page.waitForTimeout(3100)
   const row=await page.evaluate(()=>window.summary())
   assert(row.play>0 && row.frames>0)
   row.v8Compile=1000*post.V8CompileDuration
   row.script=1000*post.ScriptDuration
   for(const [k,v] of Object.entries(row))if(typeof v==='number')row[k]=Math.round(v*10)/10
   results.push({cache,...row})
   console.log(i,cache,row.fcp,row.first,row.play,row.js,row.fps,row.draws)
  }
  await ctx.close()
 }
 for(const cache of ['cold','warm']){
  const rows=results.filter(r=>r.cache===cache)
  console.log(cache,Object.fromEntries(Object.keys(rows[0]).filter(k=>typeof rows[0][k]==='number').map(k=>[k,median(rows.map(r=>r[k]))])))
 }
 console.log(results[0].renderer)
 await writeFile(out+(has('mobile')?'/phone':'/desktop')+'.json',JSON.stringify({browser:browser.version(),results},null,2))
}
async function film(){
 const {ctx,page,snap}=await open()
 await page.goto(origin+'/',{waitUntil:'commit'})
 const frames=[]
 for(let i=0;i<26;i++){
  if(!before)assert(await page.evaluate(()=>!document.querySelector('.kd-arrival') || !!document.elementFromPoint(12,12)?.closest('.kd-landing')), 'Uncovered canvas')
  const row=await page.evaluate(()=>({time:Math.round(performance.now()),...window.sampleCity,arrival:!!document.querySelector('.kd-arrival'),hud:!!document.querySelector('#k-map')}))
  frames.push(row)
  await snap('frame-'+i,0)
  if(row.play)break
  await page.waitForTimeout(95)
 }
 console.log(frames.map(r=>[r.time,r.arrival,r.first,r.hud]))
 assert(frames.at(-1).play)
 await writeFile(out+'/film.json',JSON.stringify(frames,null,2))
 await ctx.close()
}
// Reuse the public five-component lesson fixture in an isolated screenshot run only.
async function shots(){
 const {weights,parseAssessment}=await import('../supabase/functions/tea/contract.ts')
 const answer=parseAssessment({
  ml:'പഞ്ചസാര വേണോ?', roman:'Panchasaara veno?', en:'Would you like sugar?', ta:'சர்க்கரை வேண்டுமா?',
  intent: 'met',
  suggestion: 'ഒരു ചായ തരാമോ?',
  suggestionRoman: 'Oru chaaya tharaamo?',
  learnerMl: 'എനിക്ക് ചായ വേണം.',
  learnerRoman: 'Enikku chaaya venam.',
  meaningEn: 'I want tea.',
  meaningTa: 'எனக்கு டீ வேண்டும்.',
  suggestionEn: 'Could I have one tea?',
  suggestionTa: 'ஒரு டீ தர முடியுமா?',
  vocabularyEn: 'Oru specifies one cup.',
  vocabularyTa: 'ஒரு என்பது எண்ணிக்கையைக் குறிக்கிறது.',
  missingEn: '', missingTa: '',
  explanationEn: 'Tharaamo is a polite way to ask.',
  explanationTa: 'தராமோ என்பது மரியாதையாகக் கேட்கும் முறை.',
  parts: Object.keys(weights).map(name=>({
    name, issue: name === 'politeness' ? 'minor' : 'none',
    reasonEn: name === 'politeness' ? 'The request sounds abrupt.' : 'Correct tea order.',
    reasonTa: name === 'politeness' ? 'கோரிக்கை நேரடியாக உள்ளது.' : 'சரியாகக் கேட்டீர்கள்.',
    correctionEn: name === 'politeness' ? 'Use tharaamo for a softer request.' : '',
    correctionTa: name === 'politeness' ? 'மரியாதையாகக் கேட்கலாம்.' : '',
  })),
})
 const scenes=[
  ['water','ml',{x:32.74,z:27,yaw:Math.atan2(32.74-45,12)}],
  ['tea','ta',{x:0,z:0.8,yaw:0}],
  ['market','te',{x:-21,z:2.1,yaw:Math.PI}],
  ['hud','ml',undefined],['mobile','ml',undefined],['assessment','ml',{x:0,z:-5.75,yaw:0}]
 ]
 for(const [name,id,pos] of scenes){
  if(has('evaluation') && name!=='assessment')continue
  if(has('aces')&&!['tea','water','market'].includes(name))continue
  if(has('tea') && name!=='tea')continue
  const {page,ctx,click,snap,ready,btn}=await open({save:guest(id,pos),mobile:name==='mobile'})
  page.setDefaultTimeout(12000)
  try{
   if(name==='assessment')await page.route('**/api/tea',route=>{
    const action=route.request().postDataJSON().action
    return route.fulfill({json:action==='health'?{ready:true}:action==='conversation'?{answer}:{error:'unavailable'}})
   })
   await page.goto(origin)
   await ready()
   if(['water','tea','market'].includes(name)){
    await page.addStyleTag({content:'.k-game > :not(.k-world) {visibility:hidden!important}'})
    const position=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).position,key)
    assert.deepEqual(position,pos)
    await snap(name,1000)
   }else if(name==='assessment'){
    await page.locator('.k-proximity button').first().click()
    await page.locator('.kc-dialog').waitFor()
    if(await btn('Type instead').isVisible())await click('Type instead')
    await page.getByLabel('Your reply').fill('എനിക്ക് ചായ വേണം.')
    await click('Send reply')
    const proceed=btn('Continue with text')
    const score=page.locator('.kc-score').first()
    await score.or(proceed).first().waitFor()
    if(await proceed.isVisible())await proceed.click()
    await score.waitFor()
    await snap(name)
   }else{
    await snap(name,1050)
    if(name==='hud'){
     for(const [tab,selector,file,close] of [
      ['Story Mode','.ka-chapter','story','Close Story Mode'],
      ['Learning Path','[data-unit]','path','Close learning path'],
      ['Mini Games','.ka-tile','games','Close Mini Games']
     ]){
      await click(tab)
      await page.locator(selector).first().waitFor()
      await snap(file)
      await click(close)
     }
     await click('Kili’s hints')
     await click('Talk with Kili')
     await click('Free Talk')
     await btn('End conversation').waitFor()
     await snap('kili')
    }
   }
   console.log('Captured',name)
  }catch(e){await snap(name+'-error');console.log((await page.locator('body').innerText()).slice(-320));throw e}
  finally{await ctx.close()}
 }
 if(has('aces'))return
 const {page,ctx,click,snap}=await open({save:null})
 await page.goto(origin)
 await page.getByLabel('Display name').fill('Manikandan')
 await snap('onboarding')
 await click('Let’s explore')
 await click('Travel to Kochi')
 await click('Start exploring')
 await page.locator('.kd-arrival').waitFor()
 await snap('arrival',100)
 await ctx.close()
}
async function check(){
 assert(!before)
 const {ctx,page,snap,click,btn,ready}=await open({save:{...guest(),name:'Nila Nandan The Traveller Vijayakumar R.'}})
 const widths=[320,360,390,430,768,1024,1366,1440,1920]
 const resize=async width=>page.setViewportSize({width,height:width<=430?790:width===768?1024:width>=1440?990:768})
 const fit=async selector=>{
  const ok=await page.locator(selector).first().evaluate(el=>{
   const box=el.getBoundingClientRect()
   return box.left>=-1 && box.right<=innerWidth+1 && el.scrollWidth<=el.clientWidth+2
  })
  assert(ok,'Overflow at '+page.viewportSize().width+' '+selector)
 }
 try{
  let release
  const gate=new Promise(done=>{release=done})
  await page.route('**/landmarks-*.js',async route=>{await gate;await route.continue()})
  await page.goto(origin)
  await page.locator('.kd-arrival').waitFor()
  await page.keyboard.down('w')
  for(const w of widths){
   await resize(w)
   await fit('.kd-arrival')
   await fit('.kd-welcome h2')
   assert(await page.evaluate(()=>document.elementFromPoint(20,20)?.closest('.kd-landing')!==null))
   if(w===320)await snap('small-arrival',0)
   assert(!await btn('Player progress').isVisible())
  }
  await page.waitForTimeout(1800)
  assert(!await btn('Player progress').isVisible())
  await page.keyboard.up('w')
  await resize(1366)
  release()
  await ready()
  assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).position,key),guest().position)
  assert(await page.evaluate(()=>performance.getEntriesByName('karka:first-frame').length>0))
  for(const w of widths){
   await resize(w)
   await fit('.k-northwest')
   await fit('.k-northeast')
   const a=await page.locator('.k-northwest > .k-glass').boundingBox(),b=await btn('Player progress').boundingBox()
   assert(a.x+a.width<=b.x,'HUD overlap at '+w)
  }
  await resize(1366)
  console.log('PASS delayed city, held input and nine widths')
  for(const level of ['low','high','medium','auto']){
   await click('Pause and settings')
   await page.getByText('More settings',{exact:true}).click()
   await page.getByLabel('Graphics quality').selectOption(level)
   if(level==='high')await snap('quality')
   await click('Save changes')
   await btn('Player progress').waitFor()
   assert.equal(await page.evaluate(()=>localStorage.getItem('karka:graphics:v1')),level)
   const actual=await page.locator('.k-world canvas').getAttribute('data-detail')
   if(level!=='auto')assert.equal(actual,level)
   await page.keyboard.down('w')
   await page.waitForTimeout(300)
   await page.keyboard.up('w')
   await snap('tier-'+level)
  }
  await page.evaluate(()=>document.querySelector('.k-world canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await page.getByLabel('Accessible overhead exploration').waitFor()
  await click('Retry 3D')
  await btn('Player progress').waitFor()
  await page.locator('.k-world canvas[data-engine]').waitFor()
  console.log('PASS quality changes, context loss, map and retry')
 }catch(e){await snap('check-error');throw e}finally{await ctx.close()}
 for(const fail of ['webgl','district']){
  const {ctx,page,click,btn}=await open()
  let requests=0
  try{
   if(fail==='webgl')await page.addInitScript(()=>{
    const orig=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
     if(type==='webgl2' && !window.recovered)return null
     return orig.call(this,type,...args)
    }
   })
   else await page.route('**/landmarks-*.js',r=>{requests++;return r.abort()})
   await page.goto(origin)
   await btn('Retry 3D').waitFor({timeout:24000})
   await page.getByLabel('Accessible overhead exploration').waitFor()
   if(fail==='district')assert.equal(requests,1,'No repeated requests without explicit retry')
   await page.evaluate(()=>{window.recovered=true})
   if(fail==='district')await page.unroute('**/landmarks-*.js')
   await click('Retry 3D')
   await page.locator('.k-world canvas[data-engine]').waitFor({timeout:14000})
   await btn('Player progress').waitFor()
   assert(!await btn('Retry 3D').isVisible())
   console.log('PASS recovery',fail,requests)
  }finally{await ctx.close()}
 }
}
async function trace(){
 const totals=[]
 for(let i=0;i<3;i++){
  const {ctx,page,cdp,ready}=await open()
  const events=[]
  cdp.on('Tracing.dataCollected',e=>events.push(...e.value))
  for(const cache of ['cold','warm']){
   events.length=0
   await cdp.send('Tracing.start',{categories:'v8,devtools.timeline,disabled-by-default-v8.compile',options:'record-as-much-as-possible'})
   await page.goto(origin+'/?trace='+cache)
   await ready()
   const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve))
   await cdp.send('Tracing.end')
   await done
   const cpu={}
   for(const e of events){
    if(!e.dur || !/compile|parse|shader/i.test(e.name))continue
    cpu[e.name]=(cpu[e.name]||0)+e.dur
   }
   const ms=Object.fromEntries(Object.entries(cpu).map(([k,v])=>[k,Math.round(v/100)/10]))
   totals.push({cache,...ms})
   if(i===0&&cache==='cold')console.log(ms)
  }
  await ctx.close()
 }
 await writeFile(out+'/trace.json',JSON.stringify(totals,null,2))
}
async function travelMemory(){
 const {ctx,click,btn,page,cdp}=await open({width:1024,quality:'medium'})
 const steady=[]
 try{
  await page.goto(origin)
  await btn('Player progress').waitFor()
  for(let pass=0;pass<(has('soak')?12:4);pass++){
   for(const city of ['Chennai','Kochi']){
    await click('Pause and settings')
    await click('Change Language')
    await click('Travel to '+city)
    await btn('Player progress').waitFor()
    // R3F defers renderer disposal. Sample after its idle cleanup.
    await page.waitForTimeout(1100)
    assert.equal(await page.locator('.k-world canvas[data-engine]').count(),1)
    await cdp.send('HeapProfiler.collectGarbage')
    const {metrics}=await cdp.send('Performance.getMetrics')
    const mb=metrics.find(m=>m.name==='JSHeapUsedSize').value / 1048576
    steady.push({pass,city,mb:Math.round(mb*10)/10,
     nodes:metrics.find(m=>m.name==='Nodes').value,handlers:metrics.find(m=>m.name==='JSEventListeners').value})
   }
  }
  console.table(steady)
  await writeFile(out+'/memory.json',JSON.stringify(steady))
 }finally{await ctx.close()}
 const fresh=await open({save:guest('te')})
 try{
  let release
  const gate=new Promise(done=>{release=done})
  await fresh.page.route('**/te-*.js',async r=>{await gate;await r.continue()})
  await fresh.page.goto(origin)
  await fresh.page.getByText('Getting your lessons ready…',{exact:true}).waitFor({timeout:6500})
  assert(!await fresh.btn('Player progress').isVisible())
  await fresh.snap('course-pending')
  release()
  await fresh.ready()
  assert.equal(await fresh.page.locator('.k-game').getAttribute('data-course'),'te')
  assert.equal(await fresh.page.locator('.k-world canvas[data-engine]').count(),1)
  console.log('PASS delayed Telugu lesson pack')
 }finally{await fresh.ctx.close()}
}
try{
 if(has('switch'))await travelMemory()
 else if(has('trace'))await trace()
 else if(has('check'))await check()
 else if(has('shots'))await shots()
 else if(has('film'))await film()
 else await bench()
}finally{await browser.close();server.close()}
