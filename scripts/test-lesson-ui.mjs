// Offline production build. Only a fictional signed-in account and a quota status response exist.
import assert from 'node:assert/strict'
import { build } from 'vite'
import { chromium } from 'playwright'

const entry = `
  import { createElement as h } from 'react'
  import { createRoot } from 'react-dom/client'
  import KiliTalk from '/src/components/KiliTalk.tsx'
  import Tools from '/src/components/Tools.tsx'
  import { VoiceStatus } from '/src/components/VoiceStatus.tsx'
  import { newGame } from '/src/services/game.ts'
  const root = createRoot(document.querySelector('main'))
  const game = { ...newGame(), course:'ta', live:true }
  const ignore = () => {}
  const render = (child, languageTools) => root.render(h(VoiceStatus.Provider, {
    value: {ready:true, issue:'', offline:ignore, retry:async()=>true, languageTools}
  }, child))
  window.openTools = enabled => render(h(Tools, {game, update:ignore, request:{tab:0}, close:ignore}),enabled)
  window.openTalk = enabled => render(h(KiliTalk, {game, onWin:ignore, onClose:ignore}),enabled)
  window.openTalk()
`
const result = await build({
  envDir:false, envPrefix:'KARKA_TEST_PUBLIC_ONLY_', logLevel:'error',
  define:{
    'process.env.NODE_ENV':'"production"',
    'import.meta.env.KARKA_SPEECH_ONLY':'true',
    'import.meta.env.VITE_SUPABASE_SYNC_ENABLED':'"true"',
    'import.meta.env.VITE_SUPABASE_URL':'"https://offline.invalid"',
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY':'"sb_publishable_offline_fixture"',
  },
  plugins:[{
    name:'offline-lesson-build', enforce:'pre',
    resolveId(id) {
      if (id.replaceAll('\\','/').endsWith('/lesson-entry')) return '\0lesson-entry'
      if (id==='./cloud') return '\0fixture-account'
    },
    load(id) {
      if (id==='\0lesson-entry') return entry
      if (id==='\0fixture-account') return `export const client={auth:{
        getSession:async()=>({data:{session:{user:{id:'fixture'},access_token:'fixture'}}}),
        onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})
      }}`
    },
  }],
  build:{write:false, lib:{entry:'lesson-entry', formats:['iife'], name:'LessonUI', fileName:'lesson'},
    rolldownOptions:{output:{codeSplitting:false}}},
})
const files = [result].flat().flatMap(r=>r.output)
const js = files.find(f=>f.type==='chunk')
assert(!Object.keys(js.modules).some(id=>id.includes('supabase-js') || id.endsWith('/services/cloud.ts')))
const args=['--disable-background-networking','--mute-audio']
const browser=await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args}))
try {
  const page=await browser.newPage({offline:true,serviceWorkers:'block',reducedMotion:'reduce'})
  let unexpected=0
  page.on('pageerror',()=>unexpected++)
  await page.routeWebSocket('**/*',s=>{unexpected++;return s.close()})
  const origin='https://offline.invalid/'
  await page.route('**/*',route=>{
    if (route.request().url()===origin && route.request().isNavigationRequest())
      return route.fulfill({contentType:'text/html',body:'<main></main>'})
    unexpected++
    return route.abort()
  })
  await page.goto(origin)
  await page.evaluate(()=>{
    window.requests=[]
    window.fetch=async (path,init)=>{
      window.requests.push(path)
      if (path==='/api/tea' && new Headers(init.headers).get('authorization')==='Bearer fixture'
          && JSON.parse(init.body).action==='kiliStatus') return Response.json({remaining:3})
      throw Error('Unexpected dispatch')
    }
  })
  await page.addScriptTag({content:js.code})
  const button=name=>page.getByRole('button',{name,exact:true})
  const consent=page.getByLabel('Use Sarvam voice')
  await page.getByText(/3 of 3 new voice sessions/).waitFor()
  assert.equal(await button('Live Conversation').count(),0)
  assert.equal(await consent.isChecked(),false)
  await button('Free Talk').click()
  await button('Record reply').click()
  await button('Agree and record').waitFor()
  await button('Cancel').click()
  assert.equal(await consent.isChecked(),false)
  // Opting in replaces the checkbox with the withdrawal control.
  await consent.click()
  await button('Continue offline').waitFor()
  await button('Translate').click()
  await page.locator('.kt-english').first().waitFor()
  assert.equal(await button('Check with Mayura').count(),0)
  await page.evaluate(()=>window.openTalk(true))
  await button('Check with Mayura').waitFor()
  await button('Continue offline').click()
  assert.equal(await consent.isChecked(),false)
  await page.evaluate(()=>window.openTools())
  await page.getByLabel('Text to translate').fill('hello')
  assert(await button('Translate').isDisabled())
  await button('Scan & Learn').click()
  await page.getByText(/Page scanning is paused/).waitFor()
  assert.equal(await page.locator('input[type=file]').count(),0)
  // The same signed-in user gets these controls only after the metered capability.
  await page.evaluate(()=>window.openTools(true))
  await button('Choose file').waitFor()
  assert.equal(await page.locator('input[type=file]').count(),2)
  await button('Try sample menu').click()
  await button('Scan page').waitFor()
  assert(await button('Scan page').isDisabled())
  await page.getByLabel(/Send this page to Sarvam/).check()
  assert(await button('Scan page').isEnabled())
  await button('Instant Translate').click()
  await page.getByLabel('Text to translate').fill('hello')
  assert(await button('Translate').isEnabled())
  assert.deepEqual(await page.evaluate(()=>window.requests),['/api/tea'])
  assert.equal(unexpected,0)
  console.log('PASS hosted sign-in fixture, status only, consent off by default, English guide, capability-gated Mayura and upload, no paid requests')
} finally { await browser.close() }
