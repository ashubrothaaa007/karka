// One offline rehearsal. Auth, admission, captions and WSS are in-memory fixtures.
// Chromium supplies synthetic audio to the real SDK through its microphone worklet.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { build } from 'vite'
import { agentSdk } from './agent-sdk.ts'

const entry=`
  import {createElement} from 'react'
  import {createRoot} from 'react-dom/client'
  import KiliTalk from '/src/components/KiliTalk.tsx'
  import {getFocus} from '/src/audio/focus.ts'
  window.audioFocus=getFocus
  createRoot(document.querySelector('main')).render(createElement(KiliTalk,{
    game:{course:'ta',difficulty:'Guided',scarf:'teal',live:true},
    onClose:()=>{},onWin:()=>{throw Error('Unexpected award')},
  }))
`
const cloud=`
  export const client={auth:{
    getSession:async()=>({data:{session:{user:{id:'fictional'},access_token:'invalid'}}}),
    onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),
  }}
`
const buildResult=await build({
  configFile:false,envDir:false,envPrefix:'KARKA_TEST_PUBLIC_ONLY_',logLevel:'error',
  define:{
    'process.env.NODE_ENV':'"production"',
    // Only this in-memory rehearsal has a mock issuer and a simulated socket.
    'import.meta.env.KARKA_CALLS_RELEASED':'true',
    'import.meta.env.VITE_SUPABASE_SYNC_ENABLED':'"true"',
    'import.meta.env.VITE_SUPABASE_URL':'"https://offline.invalid"',
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY':'"sb_publishable_offline_fixture"',
  },
  plugins:[agentSdk(),{
    name:'offline-pilot',enforce:'pre',
    resolveId(id) {
      if(id.replaceAll('\\','/').endsWith('/pilot-entry')) return '\0pilot-entry'
      if(id==='./cloud') return '\0fake-cloud'
    },
    load(id){
      if(id==='\0pilot-entry') return entry
      if(id==='\0fake-cloud') return cloud
    },
  }],
  build:{write:false,lib:{entry:'pilot-entry',formats:['iife'],name:'PilotTest',fileName:'pilot'},
    rolldownOptions:{output:{codeSplitting:false}}},
})
const files=[buildResult].flat().flatMap(result=>result.output)
const js=files.find(file=>file.type==='chunk')
assert(js?.code.includes('karkaSetCapture') && !js.code.includes('Got signed URL'))
assert(!Object.keys(js.modules).some(id=>id.includes('supabase-js')||id.endsWith('/services/cloud.ts')))

function installFixture(){
  const p=window.probe={signs:0,sockets:0,starts:0,closed:0,tracks:[],contexts:[],
    voiced:0,muted:0,errors:0,remaining:3,playback:0}
  const notice='Fictional rehearsal. No recording or transcript is retained.'
  window.fetch=async (path,init)=>{
    const h=new Headers(init.headers)
    if(path==='/api/tea' && JSON.parse(init.body).action==='kiliStatus')
      return Response.json({remaining:p.remaining})
    if(path==='/api/voice-agent?status' && h.get('x-karka-course')==='ta')
      return Response.json({course:'ta',version:3,modes:['shopping'],remaining:p.remaining,notice,pilotSeconds:40})
    if(path==='/api/voice-agent?route=orgs/karka/workspaces/city/apps/ta/url&interaction_type=call&version=3'
      && h.get('x-karka-mode')==='shopping' && h.get('x-karka-course')==='ta'
      && h.get('x-karka-consent')==='yes' && h.get('x-karka-notice')===encodeURIComponent(notice)
      && h.get('x-karka-session') && !h.get('x-api-key') && ++p.signs===1){
      p.pilot=h.get('x-karka-pilot')
      p.remaining--
      return Response.json({url:'wss://offline.invalid/simulated',reference_id:'fixture'})
    }
    p.errors++
    throw Error('Unexpected request')
  }
  window.WebSocket=class extends EventTarget {
    constructor(url){
      super()
      if(new URL(url).hostname!=='offline.invalid'||++p.sockets!==1) throw Error('Unexpected socket')
      p.socket=this
      this.readyState=0
      queueMicrotask(()=>{this.readyState=1;this.dispatchEvent(new Event('open'))})
    }
    emit(data){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(data)}))}
    send(data){
      const m=JSON.parse(data)
      if(m.type==='client.action.interaction_start'){
        p.starts++
        p.localized=m.initial_language_name==='Tamil' && m.initial_bot_message==='வாங்க! என்ன காய்கறி வேணும்?'
          && m.agent_variables?.conversation_mode==='shopping' && m.agent_variables?.difficulty==='Guided'
        this.emit({type:'server.action.interaction_connected',interaction_id:'simulation'})
      } else if(m.type==='client.media.audio_chunk'){
        const signal=/[^\x00]/.test(atob(m.audio_base64))
        if(signal) p.voiced++
        if(!p.tracks[0].enabled){
          if(signal) p.errors++
          p.muted++
        }
        if(m.sample_rate!==16000 || this.readyState!==1) p.errors++
      }
    }
    close(){this.readyState=3;p.closed++;this.dispatchEvent(new Event('close'))}
  }
  const getUserMedia=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
  navigator.mediaDevices.getUserMedia=async options=>{
    const stream=await getUserMedia(options)
    p.tracks.push(...stream.getAudioTracks())
    return stream
  }
  window.AudioContext=class extends AudioContext {
    constructor(...args){super(...args);p.contexts.push(this)}
    createBufferSource(){p.playback++;return super.createBufferSource()}
  }
}

const args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
  '--disable-background-networking','--mute-audio']
const browser=await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args}))
try {
  const page=await browser.newPage({offline:true,serviceWorkers:'block',reducedMotion:'reduce'})
  page.setDefaultTimeout(8000)
  let unexpected=0
  page.on('pageerror',()=>unexpected++)
  await page.routeWebSocket('**/*',socket=>{unexpected++;return socket.close()})
  const origin='http://127.0.0.1:5174/'
  await page.route('**/*',route=>{
    if(route.request().url()===origin && route.request().isNavigationRequest())
      return route.fulfill({contentType:'text/html',body:'<main></main>'})
    unexpected++
    return route.abort()
  })
  await page.goto(origin)
  await page.evaluate(installFixture)
  await page.addStyleTag({content:'*{box-sizing:border-box}'+files.find(f=>f.fileName.endsWith('.css')).source})
  await page.addScriptTag({content:js.code})
  const button=name=>page.getByRole('button',{name,exact:true})
  await button('Live Conversation').click()
  const dialog=page.getByRole('dialog')
  await dialog.getByText('Tamil · Guided').waitFor()
  await dialog.getByText('Fictional rehearsal.').waitFor()
  await dialog.getByText('up to 40 seconds including connection').waitFor()
  await dialog.getByRole('combobox').selectOption('shopping')
  assert(await button('Start conversation').isDisabled())
  assert(await page.evaluate(()=>!probe.signs&&!probe.tracks.length))
  await dialog.getByRole('checkbox').check()
  await button('Start conversation').click()
  await dialog.getByText('Listening',{exact:true}).waitFor()
  await dialog.getByText('2 of 3 sessions left').waitFor()
  await page.waitForFunction(()=>probe.voiced>0)
  assert(await page.evaluate(()=>probe.localized && audioFocus()==='recording'))
  await page.evaluate(()=>{
    const send=data=>probe.socket.emit(data)
    const say=(role,content)=>send({type:'server.event.transcription',role,content})
    say('user','தக்காளி கிலோ எவ்வளவு?')
    say('bot','தக்காளி கிலோ முப்பது ரூபாய். எவ்வளவு வேணும்?')
    const tone=Int16Array.from({length:3200},(_,i)=>i%16<8?6000:-6000)
    send({type:'server.media.audio_chunk',status:'pending',sample_rate:16000,
      audio_base64:btoa(String.fromCharCode(...new Uint8Array(tone.buffer)))})
  })
  await dialog.getByText('Kili is speaking').waitFor()
  await page.waitForFunction(()=>probe.playback>0)
  await dialog.locator('span[lang="ta"]',{hasText:'முப்பது ரூபாய்'}).waitFor()
  assert.equal(await dialog.locator('.kv-captions span[lang="ta"]').count(),2)
  await page.evaluate(()=>probe.socket.emit({type:'server.event.user_interrupt'}))
  await dialog.getByText('Listening',{exact:true}).waitFor()
  await button('Mute microphone').click()
  await page.waitForFunction(()=>probe.muted>=3)
  const before=await page.evaluate(()=>probe.voiced)
  await button('Unmute').click()
  await page.waitForFunction(n=>probe.voiced>n,before)
  await page.evaluate(()=>probe.socket.emit({type:'server.event.transcription',role:'user',content:'அரை கிலோ கொடுங்க.'}))
  await dialog.getByText('அரை கிலோ கொடுங்க.').waitFor()
  await button('End conversation').click()
  await page.waitForFunction(()=>probe.closed && probe.contexts.every(c=>c.state==='closed'))
  assert(await page.evaluate(()=>probe.tracks.length===1 && probe.tracks[0].readyState==='ended'
    && probe.contexts.length===2 && audioFocus()==='idle' && probe.socket.readyState===3))
  assert.equal(await dialog.locator('.kv-captions span').count(),0)
  assert.equal(await button('Check again').count(),0)
  await button('Back to turn-by-turn practice').click()
  await dialog.waitFor({state:'detached'})
  assert.deepEqual(await page.evaluate(()=>[probe.signs,probe.sockets,probe.starts,probe.closed,probe.errors]),[1,1,1,1,0])
  assert.equal(unexpected,0)
  assert.equal(await page.evaluate(()=>probe.pilot),'ta-shopping-once')
  console.log('PASS offline Tamil shopping rehearsal. Real KiliTalk, SDK, synthetic Chromium microphone, simulated captions, audio, interruption, mute, cleanup. One mock signing and socket.')
} finally {
  await browser.close()
}
