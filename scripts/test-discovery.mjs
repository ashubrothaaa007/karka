// Fresh profiles. Only requests for static assets and free capability checks.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { languages } from '../supabase/functions/tea/languages.ts'
const production=process.argv.includes('--production')
const offline=production || process.argv.includes('--offline')
const base=production?'https://karka-roan.vercel.app':'http://127.0.0.1:5174'
const folder=production?'test-results/ship/discovery':'test-results/discovery'
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome'}).catch(()=>chromium.launch())
try{
  for(const mobile of [false,true]){
    const viewport=mobile?{width:390,height:844}:{width:1440,height:900}
    const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce'})
    page.setDefaultTimeout(45000)
    const mode=mobile?'mobile':'desktop', errors=[]
    let health=0
    const btn=name=>page.getByRole('button',{name,exact:true})
    const press=el=>mobile?el.tap():el.click()
    const click=name=>press(btn(name))
    const launch=async name=>{
      if(!await btn(name).isVisible())await click('Open menu')
      await click(name)
    }
    const snap=async tag=>{
      await page.waitForTimeout(480)
      await page.screenshot({path:folder+'/'+mode+'-'+tag+'.png'})
    }
    const fit=async selector=>assert(await page.locator(selector).first().evaluate(el=>el.scrollWidth<=el.clientWidth+2),'Overflow in '+selector)
    await page.routeWebSocket('**/*',()=>{if(production) errors.push('Unexpected websocket')})
    await page.route('**/*',route=>{
      const req=route.request(), url=new URL(req.url())
      if(url.origin!==base){
        if(production) errors.push('External request blocked')
        return route.abort()
      }
      if(!url.pathname.startsWith('/api/') && req.method()==='GET')return route.continue()
      if(url.pathname==='/api/tea' && req.method()==='POST' &&
        req.headers()['content-type']==='application/json' &&
        ['health','assistance'].includes(req.postDataJSON().action))return route.continue()
      errors.push('Unexpected provider request')
      return route.abort()
    })
    page.on('pageerror',e=>errors.push(e.message))
    if(production){
      page.on('console',m=>{if(m.type()==='error')errors.push('Browser console error')})
      page.on('response',res=>{
        const path=new URL(res.url()).pathname
        if(res.status()>=400)errors.push('HTTP '+res.status()+' '+path)
        if(path==='/api/tea' && res.ok() && res.request().postDataJSON().action==='health') health++
      })
    }
    try{
      const landing=await page.goto(base)
      assert.equal(landing.status(),200)
      assert.equal(new URL(page.url()).origin,base)
      await page.getByLabel('Display name').fill('Nila')
      await click('Let’s explore')
      if(offline){
        for(const {city} of Object.values(languages)) await btn('Travel to '+city).waitFor({state:'attached'})
        await snap('destinations')
      }
      await click('Travel to Chennai')
      await click('Start exploring')
      await page.locator('#k-map').waitFor()
      await btn(offline ? 'Offline practice' : 'Voice ready').waitFor()
      await page.locator('.k-load').waitFor({state:'hidden'})
      if(offline) {
        await page.locator('.k-world canvas[data-engine]').waitFor()
        await snap('city')
        if(production)assert(health>0,'No successful real health check')
      }
      if(offline && !production){
        const lost=await page.locator('.k-world canvas[data-engine]').evaluate(canvas=>{
          const ext=canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')
          if(!ext)return false
          ext.loseContext()
          return true
        })
        assert(lost,'WebGL context loss unavailable')
        await btn('Retry 3D').waitFor()
        await snap('overhead')
        await click('Retry 3D')
        await page.locator('.k-world canvas[data-engine]').waitFor()
        await page.locator('.k-load').waitFor({state:'hidden'})
        await btn('Retry 3D').waitFor({state:'hidden'})
        console.log(mode,'PASS WebGL context loss, overhead fallback and Retry 3D')
      }
      const measures=await page.evaluate(()=>({load:Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd),bytes:performance.getEntriesByType('resource').reduce((s,r)=>s+r.transferSize,0)}))
      if(mobile)await click('Open menu')
      if(mobile) {
        for(const width of [320,360,380,420,461,390]) {
          await page.setViewportSize({width,height:viewport.height})
          const brand=await page.locator('.k-northwest > .k-glass').boundingBox()
          const stats=await btn('Player progress').boundingBox()
          assert(brand.x+brand.width+4<=stats.x,'HUD overlap at '+width)
        }
      }
      await snap('sidebar')
      await click('Story Mode')
      await page.locator('.ka-chapter').last().waitFor()
      await fit('.ka-scroll')
      await snap('story')
      assert.equal(await page.locator('.ka-chapter[data-locked=true]').count(),5)
      await click('Kili’s Auto Run')
      await page.locator('.ca-option').first().waitFor()
      await snap('auto')
      await click('Skip activity')
      await click('Close Story Mode')
      await click('Kili’s hints')
      await click('Talk with Kili')
      await btn('Free Talk').waitFor()
      await snap('topics')
      await click('Free Talk')
      await btn('End conversation').waitFor()
      await snap('kili')
      await click('Close activity')
      await click('Close Kili’s hints')
      await launch('Learning Path')
      for(let i=0;i<8;i++){
        await page.getByLabel('Go to unit').selectOption(String(i))
        const buttons=page.locator('[data-unit="'+i+'"] .ka-link')
        await buttons.first().waitFor()
        assert.equal(await buttons.count(),i===7?2:1)
        if(i===0||i===7)await snap('unit-'+(i+1))
        if(i===0){
          await press(buttons.first())
          await page.locator('.ca-captions').waitFor()
          await page.keyboard.press('Escape')
          await page.locator('.ka-play').waitFor({state:'detached'})
        }
      }
      await click('Close learning path')
      if(mobile)await click('Open menu')
      const start=Date.now()
      await click('Mini Games')
      await page.locator('.ka-tile').nth(8).waitFor()
      measures.collection=Date.now()-start
      await fit('.ka-scroll')
      await snap('collection')
      const titles = await page.locator('.ka-tile').evaluateAll(els=>els.map(el=>el.getAttribute('aria-label')))
      assert.equal(new Set(titles).size,9)
      assert(await btn('Story Cinema').isDisabled())
      for(const [title,selector,file] of [['Fix the Order','.ca-option','order'],['Translation Bridge','.ca-option','bridge'],['Listen and Catch','.ca-captions','listen']]){
        await click(title)
        await page.locator(selector).first().waitFor()
        await fit('.ka-stage')
        await snap(file)
        await click('Skip activity')
      }
      await click('Close Mini Games')
      await launch('Story Mode')
      await click('Walk with Kili')
      await btn('Speak with Kumar').waitFor({timeout:120000})
      await snap('walk')
      if(offline){
        await click('Speak with Kumar')
        await page.locator('.kc-dialog').waitFor()
        await snap('mission')
        await click('Use example')
        await click('Send reply')
        await btn('Continue conversation').waitFor()
        await snap('response')
        console.log(mode,'PASS offline mission reply. Successful production health checks:',health)
      }
      assert.deepEqual(errors,[])
      console.log(mode,measures,'8 units, companion, skip, Escape, walk passed')
      await writeFile(folder+'/'+mode+'.json',JSON.stringify(measures))
    }catch(e){
      await snap('error')
      console.error(mode,errors,(await page.locator('body').innerText()).slice(-470))
      throw e
    }finally{await page.close()}
  }
}finally{await browser.close()}
