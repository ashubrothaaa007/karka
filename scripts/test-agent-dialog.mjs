// Mount the real dialog and Kili SVG in memory. No server, auth, SDK, mic or city.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { build } from 'vite'

const fixture = {
  'dialog-entry': `
    import {createElement} from 'react'
    import {createRoot} from 'react-dom/client'
    import VoiceAgentCall from '/src/components/VoiceAgentCall.tsx'
    const root=createRoot(document.querySelector('main'))
    window.renderCourse=course=>root.render(createElement(VoiceAgentCall,{
      game:{course,difficulty:'Guided',scarf:'teal'},onClose:()=>window.mock.closed++,
    }))
    window.renderCourse('ta')
  `,
  '../services/game': `export const avatars=[], tint=()=>'teal'`,
  '../services/kiliSession': `
    export const dailyLimit='Daily limit reached'
    export const kiliStatus=async()=>({remaining:window.mock.remaining})
  `,
  '../services/voiceAgent': `
    export const pilotAvailable=true, callSeconds=120, noAgent='Unavailable', signIn='Sign in again'
    const mock=window.mock={checks:0,calls:[],stops:0,closed:0,mutes:[],remaining:3,deny:true}
    export async function prepareAgent(course){
      mock.checks++
      return {course,modes:['free','daily'],remaining:mock.remaining,
        notice:'Test policy — audio and captions deleted after this session.',
        watchAccount(changed){mock.logout=changed;return ()=>{mock.logout=null}}
      }
    }
    export function openAgent(grant,hooks,mode,difficulty){
      const stop=(reason='Call ended.')=>{mock.stops++;hooks.ended(reason)}
      return {stop,mute:value=>mock.mutes.push(value),start(){
        mock.calls.push([grant.course,mode,difficulty])
        if(mock.deny){ mock.deny=false;return stop('Allow microphone access and try again.') }
        mock.remaining--
        hooks.phase('connecting')
        mock.hooks=hooks
      }}
    }
  `,
}
const bundle=await build({
  configFile:false,envDir:false,envPrefix:'KARKA_TEST_PUBLIC_ONLY_',logLevel:'error',
  define:{'process.env.NODE_ENV':'"production"'},
  plugins:[{
    name:'isolated-dialog',enforce:'pre',
    resolveId(id){
      if(id.replaceAll('\\','/').endsWith('/dialog-entry')) return '\0dialog-entry'
      if(Object.hasOwn(fixture,id)) return '\0'+id
    },
    load(id){ if(id.startsWith('\0')) return fixture[id.slice(1)] },
  }],
  build:{write:false,lib:{entry:'dialog-entry',formats:['iife'],name:'DialogTest',fileName:'dialog'}},
})
const files=[bundle].flat().flatMap(x=>x.output)
const script=files.find(x=>x.type==='chunk')
assert(script && !Object.keys(script.modules).some(id=>/voice-agents-sdk|supabase-js|\/world\//.test(id)))
const css=files.find(x=>x.fileName.endsWith('.css'))
const browser=await chromium.launch({channel:'chrome'}).catch(()=>chromium.launch())
try {
  const page=await browser.newPage({offline:true,serviceWorkers:'block',reducedMotion:'reduce'})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.route('**/*',route=>{errors.push('Unexpected request');return route.abort()})
  await page.setContent('<main class="kt-call"></main>')
  await page.addStyleTag({content:'*{box-sizing:border-box}'+css.source})
  await page.addScriptTag({content:script.code})
  const button=name=>page.getByRole('button',{name,exact:true})
  const dialog=page.getByRole('dialog',{name:'Kili live conversation'})
  const consent=dialog.getByRole('checkbox')
  const start=button('Start conversation')
  const visible=text=>dialog.getByText(text).waitFor()
  async function ready(){
    await visible('Ready to start')
    assert(!await consent.isChecked() && await start.isDisabled())
  }
  async function begin(){
    await consent.check()
    await start.click()
  }
  await button('Live Conversation').click()
  await ready()
  await visible('Tamil · Guided')
  await visible('Kili is an AI companion')
  await visible('Test policy — audio and captions deleted after this session.')
  await visible('3 of 3 sessions left')
  await consent.check()
  await dialog.getByRole('combobox').selectOption('daily')
  await ready()
  await consent.check()
  await page.evaluate(()=>window.mock.logout())
  await visible('Sign in again')
  await button('Check again').click()
  await ready()
  await begin()
  await visible('Allow microphone access')
  await button('Check again').click()
  await ready()
  assert.equal(await page.evaluate(()=>window.mock.calls.length),1)
  await dialog.getByRole('combobox').selectOption('daily')
  await begin()
  await visible('Connecting…')
  await page.evaluate(()=>window.mock.hooks.phase('listening'))
  await visible('Listening')
  await visible('2 of 3 sessions left')
  await button('Mute microphone').click()
  await visible('Microphone muted')
  await button('Unmute').click()
  await page.evaluate(()=>{
    const {hooks}=window.mock
    hooks.phase('speaking')
    hooks.transcript('bot','வணக்கம்')
    hooks.level(.2)
  })
  await visible('Kili is speaking')
  await dialog.locator('.kili-speaking').waitFor()
  await dialog.locator('span[lang="ta"]',{hasText:'வணக்கம்'}).waitFor()
  assert.deepEqual(await page.evaluate(()=>window.mock.mutes),[true,false])
  assert.deepEqual(await page.evaluate(()=>window.mock.calls[1]),['ta','daily','Guided'])
  await button('End conversation').click()
  await visible('Call ended.')
  assert.equal(await dialog.getByText('வணக்கம்').count(),0)
  await button('Back to turn-by-turn practice').click()
  await dialog.waitFor({state:'detached'})

  await page.setViewportSize({width:390,height:844})
  for(const exit of ['close','course']){
    await button('Live Conversation').click()
    await ready()
    assert(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth))
    await begin()
    await visible('Connecting…')
    if(exit==='close') await button('Close live conversation').click()
    else await page.evaluate(()=>window.renderCourse('ml'))
    await dialog.waitFor({state:'detached'})
    await page.waitForFunction(()=>window.mock.calls.length===window.mock.stops)
  }
  assert.deepEqual(await page.evaluate(()=>{
    const {checks,calls,stops,closed}=window.mock
    return [checks,calls.length,stops,closed]
  }),[5,4,4,2])
  assert.deepEqual(errors,[])
  console.log('PASS offline live dialog, consent reset, recovery, captions, mute, fallback, close and course change.')
} finally {
  await browser.close()
}
