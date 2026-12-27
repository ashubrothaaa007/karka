// Reuse a guest who has earned their checkpoints through scripts/test-story.mjs.
// All input uses the visible interface. Game storage is only read for assertions.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { challengeIds, challenges } from '../src/data/arcade.ts'
import { cityRounds } from '../src/data/cityArcade.ts'
import { storyPapers } from '../supabase/functions/tea/story.ts'

export async function activities({page,course,mobile,complete=true,shots=false,onlyCity=false}){
  const folder='test-results/arcade'
  await mkdir(folder,{recursive:true})
  const mode=course+'-'+(mobile?'mobile':'desktop')
  const get=(name,root=page)=>root.getByRole('button',{name,exact:true})
  const press=el=>mobile?el.tap():el.click()
  const click=(name,root)=>press(get(name,root))
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('karka:city:v2')))
  const baseline=await read()
  const snap=async tag=>{
    if(!shots)return
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForTimeout(360)
    await page.screenshot({path:folder+'/'+mode+'-'+tag+'.png'})
  }
  const nav=async name=>{
    if(!await get(name).isVisible())await click('Open menu')
    await click(name)
    await page.locator('.ka-main h1').getByText(name,{exact:true}).or(page.getByRole('heading',{name,exact:true})).first().waitFor()
  }
  const dialog=page.locator('.ka-play[open]')
  const before=await read()
  if(mobile)await click('Open menu')
  const rail=page.locator('.k-rail')
  const primary=await rail.locator('button[aria-label]').evaluateAll(buttons=>buttons.map(b=>b.getAttribute('aria-label')).slice(0,6))
  assert.deepEqual(primary,['Explore','Story Mode','Learning Path','Mini Games','Missions','Progress'])
  await snap('nav')
  await nav('Story Mode')
  assert.equal(await page.locator('.ka-chapter').count(),6)
  if(complete)await page.getByRole('heading',{name:'Story completed',exact:true}).waitFor()
  else assert.equal(await page.locator('.ka-chapter[data-locked=true]').count(),5)
  await snap('chapters')
  if(complete)await get('Choose another destination').waitFor()
  await click('Close Story Mode')
  await nav('Mini Games')
  await page.locator('.ka-tile').nth(8).waitFor()
  assert.equal(await get('Story Cinema').isDisabled(),!complete)
  await snap('collection')
  await click(challenges.auto.name)
  await dialog.waitFor()
  await click('Skip activity')
  await dialog.waitFor({state:'detached'})
  assert.equal((await read()).coins,before.coins)
  async function play(id,replay=false) {
    await click(challenges[id].name)
    await dialog.waitFor()
    const choice=name=>click(name,dialog)
    if(id==='magic'||id==='glass'){
      for(let i=0;i<2;i++){
        await choice('Show example')
        await choice('Use example')
        await choice(id==='magic'?'Confirm order':'Check answer')
        await choice(i?'Finish challenge':id==='magic'?'Pack a fruit basket':'Next crystal')
      }
    }else if(id==='detective'){
      await choice('Use offline clues')
      const rows=storyPapers(course)[3].lines
      for(const [i,index] of [0,rows.length-1,rows.length-2].entries()){
        const line=rows[index].meaning
        await choice(line.match(/₹\d+|\d+:\d\d/)?.[0]??line)
        await choice(i===2?'Finish challenge':'Next clue')
      }
    }else if(id==='talk'){
      await choice('Interview Practice')
      for(let i=0;i<3;i++){
        await choice('Show example')
        await choice('Use example')
        await choice('Send reply')
      }
      await choice('See summary')
      await choice('See reward')
    }else {
      if(id==='cinema'){
        await dialog.locator('.ca-read').waitFor()
        if(shots){
          await choice('Play story')
          await page.waitForFunction(()=>document.querySelectorAll('.ca-filmstrip .ca-lit').length>=2)
          await choice('Pause')
        }
        await snap('cinema')
        await press(dialog.locator('.ca-read'))
        await snap('reading')
        await press(dialog.locator('.ca-quiz'))
      }
      for(const [i,r] of cityRounds(course,id).entries()){
        const options=dialog.locator('.ca-option')
        await options.nth(2).waitFor()
        if(id==='catch') await press(dialog.locator('.ca-captions'))
        if(i===0 && !replay){
          if(id!=='cinema')await snap(id)
          if(id==='auto'||id==='bridge'){
            await press(dialog.locator('.ca-help'))
            await dialog.locator('.ca-related').first().waitFor()
            await snap(id+'-help')
            await press(dialog.locator('.ca-help'))
          }
          if(id==='order'){
            await press(options.filter({has:page.getByText(r.answers[1].label,{exact:true})}).first())
            await dialog.locator('.ca-tip').waitFor()
            await snap('hint')
          }
        }
        await press(options.filter({has:page.getByText(r.answers[0].label,{exact:true})}).first())
        await dialog.locator('.ca-next').waitFor()
        if(i===1&&!replay)await snap(id+'-progress')
        await press(dialog.locator('.ca-next'))
      }
    }
    await get('Back to Mini Games').waitFor()
    if(id==='auto'&&!replay)await snap('reward')
    await click('Back to Mini Games')
    await dialog.waitFor({state:'detached'})
    assert((await read()).stickers[id],id)
  }
  const ids=challengeIds.filter(id=>(id!=='cinema'||complete)&&(!onlyCity||!['talk','magic','glass','detective'].includes(id)))
  let coins=baseline.coins
  for(const id of ids){
    console.log(mode,id)
    await play(id)
    if(!baseline.stickers?.[id])coins+=challenges[id].coins
    const saved=await read()
    assert.equal(saved.coins,coins)
    for(const key of ['history','conversations','steps','completed','adventure','path','lessons','target'])
      assert.deepEqual(saved[key],baseline[key],id+' modified '+key)
  }
  if(course==='ta') await play('auto',true)
  assert.equal((await read()).coins,coins)
  await page.locator('.ka-stamps').scrollIntoViewIfNeeded()
  await snap('stickers')
  await click('Close Mini Games')
  await page.reload()
  await get('Player progress').waitFor()
  const restored=await read()
  assert.equal(restored.coins,coins)
  assert.deepEqual(restored.completed,baseline.completed)
  for(const id of ids)assert(restored.stickers[id])
  console.log(mode,'verified activities',ids.length,'balance',coins)
}
