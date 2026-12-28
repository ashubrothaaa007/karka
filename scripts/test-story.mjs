// Start as an isolated guest. Use normal controls to travel, speak and earn rewards.
// Only API calls are intercepted. The microphone uses Chromium’s test device.
import { activities } from './test-arcade.mjs'
import { microphoneArgs } from './test-microphone.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { languages } from '../supabase/functions/tea/languages.ts'
import '../supabase/functions/tea/serverMissions.ts'
import { storyMission, storyOrder, storyPapers } from '../supabase/functions/tea/story.ts'
import { weights } from '../supabase/functions/tea/contract.ts'

const route = [1,4,0,3,2,5]
const directory = 'test-results/story'
// Exercise the same real recorder and WAV decoder as the speaking assessment.
// Use a continuous input instead of Chromium's intermittent default beep.
const args = await microphoneArgs()
const browser = await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args}))
const server = process.argv.includes('--local') ? null : await preview({preview:{host:'127.0.0.1',port:4332,open:false}})
const origin = !server ? 'http://127.0.0.1:5174' : new URL(server.resolvedUrls.local[0]).origin
const matrix = process.argv.includes('--matrix')
const key = 'karka:city:v2'
const ticket = 'story-job.1900000000000.' + 'A'.repeat(43)
const wave = Buffer.alloc(8044)
wave.write('RIFF')
wave.writeUInt32LE(wave.length-8,4)
wave.write('WAVEfmt ',8)
wave.writeUInt32LE(16,16)
wave.writeUInt16LE(1,20)
wave.writeUInt16LE(1,22)
wave.writeUInt32LE(16000,24)
wave.writeUInt32LE(32000,28)
wave.writeUInt16LE(2,32)
wave.writeUInt16LE(16,34)
wave.write('data',36)
wave.writeUInt32LE(8000,40)

function fixture({mission,step,text,story,target}) {
  assert.equal(story,true)
  assert.equal(target,'ta')
  const scene = storyMission(target,mission)
  const turn = scene.turns[step]
  const met = text === turn.reply.ml || turn.alternatives.includes(text)
  return {
    ...(met ? scene.turns[step+1]?.owner ?? scene.goodbye : turn.owner),
    intent:met?'met':'other', target, learnerMl:text, learnerRoman:'',
    meaningEn:met?turn.reply.en:'One tea.', explanationEn:turn.tip, vocabularyEn:turn.goal,
    suggestion:turn.reply.ml, suggestionRoman:turn.reply.roman, suggestionEn:turn.reply.en,
    missingEn:met?'':mission===2?'The product and quantity for the market.':'The number of drinks on the slip.',
    parts:Object.keys(weights).map(name=>!met && name==='intent'
      ? {name,issue:'major',reasonEn:'The quantity is different.',correctionEn:mission===2?'Ask for the item on the shopping slip.':'Check the order slip again.'}
      : {name,issue:'none',reasonEn:'The wording fits this exchange.'}),
  }
}

async function exercise(course,mobile) {
  const mode = (matrix?'offline-':'walk-')+course+'-'+(mobile?'mobile':'desktop')
  const page = await browser.newPage({
    viewport:mobile?{width:390,height:844}:{width:1440,height:900},
    isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block',
  })
  const errors = []
  const calls = []
  const button = name => page.getByRole('button',{name,exact:true})
  const press = el => mobile ? el.tap() : el.click()
  const click = name => press(button(name))
  const state = () => page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const snap = async tag => {
    if(matrix) return
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForTimeout(500)
    await page.screenshot({path:directory+'/'+mode+'-'+tag+'.png'})
  }
  const reply = page.getByLabel('Your reply',{exact:true})
  const dialog = page.locator('.kc-dialog')
  const tools = page.locator('.ku')
  const fit = async el => assert(await el.evaluate(node=>node.scrollWidth<=node.clientWidth+2),'horizontal overflow')
  const driver = storyMission('ta',1).turns[0]
  let paper, printed
  let interruptHealth = false
  const unchanged = async before => {
    const after = await state()
    for (const field of ['history','daily','conversations','steps','completed','xp','coins','adventure'])
      assert.deepEqual(after[field],before[field],field+' changed during assistance')
  }
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/*',async route=>{
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin!==origin) {errors.push('External request');return route.abort()}
    if (url.pathname!=='/api/tea') return route.continue()
    const send = json=>route.fulfill({json})
    const headers = request.headers()
    const type = headers['content-type']
    const body = type==='application/json'?request.postDataJSON():{}
    const action = body.action ?? type
    calls.push(action)
    if (action==='health' && interruptHealth) return route.abort()
    if (action==='health') return !server && !matrix ? route.continue() : send({ready:!matrix,languageTools:!matrix})
    if (matrix && action==='assistance') return send({prism:false,embeddings:false,dictate:false})
    if (matrix) {errors.push('Unexpected call '+action);return route.abort()}
    if (action==='speak') return send({audio:wave.toString('base64')})
    if (action==='audio/wav') {
      assert.equal(headers['x-karka-target'],course)
      assert(request.postDataBuffer().length>6444)
      return send({transcript:driver.reply.ml})
    }
    if (action==='conversation') return send({story:true,answer:fixture(body)})
    if (action==='assistance') return send({prism:true,embeddings:true,dictate:false})
    if (action==='relatedPhrases'||action==='retryHint') {
      assert.deepEqual(Object.keys(body).sort(),['action','mission','step','story','target'])
      if(action==='retryHint') return send({topic:body.mission===2?'price':'quantity'})
      // Rank two other phrases from this conversation and one from the next errand.
      const offset=Array.from({length:body.mission},(_,i)=>storyMission(course,i).turns.length)
        .reduce((sum,n)=>sum+n,0)
      return send({indices:[offset+1,offset+2,offset+3]})
    }
    if (action==='translate') {
      if(body.text===printed) return send({translation:paper.lines.map(row=>row.meaning).join('\n')})
      const line = paper?.lines.find(row=>row.native===body.text)
      const bus=storyMission(course,3).turns.find(t=>t.reply.en===body.text)
      return send({translation:line?.meaning ?? (body.direction==='fromEnglish'?(bus?.reply.ml ?? driver.reply.ml):driver.owner.en)})
    }
    if (action==='study') {
      assert.equal(body.text,printed)
      const words=paper.lines.map(row=>({native:row.native,roman:row.roman,en:row.meaning}))
      return send({study:{
        words,roman:words.map(w=>w.roman).join(' '),explanation:'Look for the quantity before the item.',
        question:paper.question,choices:words.map(w=>w.native),answer:words[0].native,practice:words[0],
      }})
    }
    if (action==='image/png') {
      assert.equal(headers['x-karka-consent'],'yes')
      assert.equal(headers['x-karka-target'],course)
      assert.equal(request.postDataBuffer().readUInt32BE(16),1400)
      return send({status:'pending',ticket})
    }
    if (action==='scan') return send({status:'partial',text:paper.lines[0].native,truncated:false})
    errors.push('Unknown action '+action)
    return route.abort()
  })
  try {
    await page.goto(origin)
    await page.getByLabel('Display name').fill('Maya')
    await click('Let’s explore')
    await click('Travel to '+languages[course].city)
    await click('Start exploring')
    if(matrix){
      await click('Pause and settings')
      await press(page.getByText('More settings',{exact:true}))
      await page.getByLabel('Use the overhead map instead of 3D').check()
      await click('Save changes')
    }
    await page.locator('.k-objective-body strong').waitFor()
    assert.equal(await page.locator('.k-objective-body strong').innerText(),storyMission(course,1).title)
    if(!matrix) await button('Voice ready').waitFor()
    await snap('arrival')
    if(!matrix){
      if(!await button('Missions').isVisible()) await click('Open menu')
      await click('Missions')
      await page.locator('.k-story-stop').nth(5).waitFor()
      await snap('journal')
      await click('Close Missions')
      if(!mobile){
        interruptHealth=true
        await page.reload()
        await button('Offline practice').waitFor()
      }
    }
    let xp=0, coins=0
    for(const [chapter,index] of route.entries()){
      const scene = storyMission(course,index)
      const previous = await state()
      assert.equal(previous.target,index)
      assert.deepEqual(previous.completed,route.slice(0,chapter))
      console.log(mode,'walking to',scene.npc,scene.title)
      await click('Walk with Kili')
      if(matrix) await page.keyboard.down('Shift')
      await button('Speak with '+scene.npc).waitFor({timeout:120000})
      if(matrix) await page.keyboard.up('Shift')
      if(!matrix && !interruptHealth) await button('Voice ready').waitFor()
      await click('Speak with '+scene.npc)
      await dialog.waitFor()
      if(interruptHealth){
        await button('Retry voice practice').waitFor()
        assert.equal(await button('Record').count(),0)
        await snap('interrupted')
        interruptHealth=false
        await click('Retry voice practice')
        await button('Record').waitFor()
        await dialog.getByText('Scripted practice',{exact:true}).waitFor({state:'hidden'})
      }
      for(const [step,turn] of scene.turns.entries()){
        await reply.waitFor()
        assert.equal(await dialog.locator('.kc-npc b').innerText(),turn.owner.ml)
        await fit(dialog)
        const before = await state()
        assert.equal(before.steps[index],step)
        if(step===0){
          if(!matrix) await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='Record' && !b.disabled))
          await snap('chapter-'+(chapter+1))
          if(index===1){
            await click('Use example')
            await unchanged(before)
            assert.equal(await reply.inputValue(),turn.reply.ml)
            await reply.fill('draft')
            if(!matrix){
              await click('How do I say this?')
              await page.getByLabel('Text to translate').fill(driver.reply.en)
              await click('Translate')
              await tools.locator('.ku-entry:visible').getByText(driver.reply.roman,{exact:true}).waitFor()
              await snap('translator')
              await press(tools.getByRole('button',{name:'Slow',exact:true}))
              await click('Back to '+scene.npc)
              await click('What does this mean?')
              assert.equal(await page.getByLabel('Text to translate').inputValue(),turn.owner.ml)
              await click('Translate')
              await tools.locator('.ku-entry:visible').first().waitFor()
              await click('Back to '+scene.npc)
              await click('Useful phrases')
              await tools.locator('.ku-entry').nth(2).waitFor()
              await click('Back to '+scene.npc)
              assert.equal(await reply.inputValue(),'draft')
              await click('Record')
              await page.getByLabel('Microphone waveform').waitFor()
              // The UI can mount before the device has produced any audio.
              // Confirm several non-silent meter updates before sampling.
              await page.waitForFunction(() => [...document.querySelectorAll('.kc-dialog .kc-wave i')]
                .filter(bar => parseFloat(bar.style.height) > 3).length >= 4)
              await page.waitForTimeout(2000)
              await click('Stop')
              const review=dialog.getByText('Check your transcript before sending',{exact:false})
              await review.or(dialog.getByText('No attempt was recorded.',{exact:false})).first().waitFor()
              assert(await review.isVisible(),'Browser capture failed before transcript review')
              await review.waitFor()
              assert.equal(await reply.inputValue(),turn.reply.ml)
              await snap('transcript')
              if(mobile) await reply.fill('டீ கடைக்கு போங்க')
            }
          } else {
            if(index!==0){
              const line=dialog.locator('.kc-document button[data-line]').first()
              await press(line)
              assert.equal(await line.getAttribute('aria-pressed'),'true')
            }
            await press(dialog.locator('.kc-paper'))
            await fit(tools)
            if(!matrix && (index===4 || index===3)){
              paper=storyPapers(course)[index]
              printed=paper.lines.map(line=>line.native).join('\n')
              assert(await button('Scan sample').isDisabled())
              assert.equal(calls.filter(a=>a==='image/png').length,index===4?0:1)
              await tools.getByRole('checkbox').check()
              await click('Scan sample')
              const field=page.getByLabel('Extracted text')
              await field.waitFor()
              assert(await button('Confirm reviewed text').isDisabled())
              await snap(index===4?'extraction':'ticket-extraction')
              await field.fill(printed)
              await click('Confirm reviewed text')
              await click('Translate highlighted line')
              await tools.getByText(/Machine translation ·/).waitFor()
              await snap(index===4?'reviewed-slip':'reviewed-ticket')
              if(index===4){
                await click('Explain words on this page')
                await tools.getByText(/AI vocabulary guide/).waitFor()
              }
            } else {
              await click('Use offline reading')
              await tools.getByText(/Offline practice · Authored reading/).waitFor()
              if(index===0) await tools.getByText(/From your earlier conversation/).waitFor()
            }
            await click('Back to '+scene.npc)
            if(index===4 || (!matrix && index===0)){
              await unchanged(before)
              await reply.fill(course==='ta'?'ஒரு டீ':'wrong quantity')
              await click('Send reply')
              await click('Ask Kili')
              await dialog.locator('.kc-tip').waitFor()
              if(!matrix) await dialog.getByText(/How many\? Pair/).waitFor()
              assert.equal(await button('Continue conversation').count(),0)
              await snap(index===4?'retry':'wrong-count')
              await click('Try again')
              assert.equal((await state()).steps[index],0)
              if(index===4) assert(!((await state()).adventure.order))
              else assert.deepEqual((await state()).adventure.order,storyOrder(course))
              assert.equal((await state()).xp,xp)
            }
          }
          if(index!==4 && (index!==0 || matrix)) await unchanged(before)
          if(!matrix && index===2){
            await click('Useful phrases')
            await tools.locator('.ku-entry').nth(2).waitFor()
            await snap('market-phrases')
            await click('Back to '+scene.npc)
            await unchanged(before)
            await reply.fill('ஒரு டீ')
            await click('Send reply')
            await click('Ask Kili')
            await dialog.locator('.kc-tip').waitFor()
            await dialog.getByText(/Listen for the amount in rupees/).waitFor()
            await snap('market-hint')
            await click('Try again')
            assert.equal((await state()).steps[index],0)
          }
        }
        if(index===0 && step===1) await snap('recall')
        if(index===5 && step===scene.turns.length-1) await snap('directions')
        if(matrix || index!==1 || step!==0) await reply.fill(turn.reply.ml)
        await click('Send reply')
        const last = step===scene.turns.length-1
        await button(last?'Finish mission':'Continue conversation').waitFor()
        assert.equal(await dialog.locator('.kc-rubric > div').count(),matrix?0:5)
        if(!matrix && index===1 && step===0){
          const entry=(await state()).history.at(-1)
          assert.equal(entry.score,100)
          assert.equal(entry.spoken,!mobile)
          await snap('feedback')
        }
        await click(last?'Finish mission':'Continue conversation')
      }
      await button('Keep exploring').waitFor()
      xp+=scene.xp
      coins+=scene.coins
      const g=await state()
      assert.deepEqual([g.xp,g.coins,g.conversations],[xp,coins,chapter+1])
      if(chapter>=1) assert.deepEqual(g.adventure.order,storyOrder(course))
      if(!matrix && index===2){
        await snap('market-reward')
        await click('Add a diary note')
        await page.getByLabel('Diary note',{exact:true}).fill(scene.turns[0].reply.ml)
        await snap('market-diary')
        await click('Back to summary')
        await unchanged(g)
      }
      if(index===5) await snap('summary')
      await click('Keep exploring')
      if(index===4 && !matrix){
        await button('Walk with Kili').waitFor()
        await page.reload()
        await button('Walk with Kili').waitFor()
      }
    }
    await page.reload()
    await button('Player progress').waitFor()
    assert.deepEqual((await state()).completed,route)
    if(process.argv.includes('--arcade'))await activities({page,course,mobile,shots:!process.argv.includes('--no-shots') && ['ta','ml'].includes(course),onlyCity:!matrix})
    assert.deepEqual(errors,[])
    if(!matrix) for (const action of ['audio/wav','speak','conversation','translate','retryHint','relatedPhrases','scan']) assert(calls.includes(action),action)
    console.log(mode,'passed · 6 conversations ·',xp,'XP ·',coins,'coins')
  }catch(e){
    console.error(mode,errors,calls.slice(-8),(await page.locator('body').innerText()).slice(-620))
    await page.screenshot({path:directory+'/'+mode+'-failure.png'})
    throw e
  }finally{await page.close()}
}

try {
  await mkdir(directory,{recursive:true})
  if(matrix){
    const courses=Object.keys(languages).filter(course=>!process.env.KARKA_TEST_COURSES || process.env.KARKA_TEST_COURSES.split(',').includes(course))
    const size=2
    const failed=[]
    for(let i=0;i<courses.length;i+=size){
      const results=await Promise.allSettled(courses.slice(i,i+size).map((course,j)=>exercise(course,(i+j)%2===1)))
      for(const result of results) if(result.status==='rejected')failed.push(result.reason)
    }
    if(failed.length) throw new AggregateError(failed,'Failed city walkthroughs')
  }
  else for(const mobile of process.argv.includes('--mobile')?[true]:process.argv.includes('--desktop')?[false]:[false,true]) await exercise('ta',mobile)
}finally{
  await browser.close()
  await server?.close()
}
