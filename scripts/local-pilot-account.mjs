// Windows-only local QA account. No provider clients or hosted URLs.
// Run with --provision once. By default, only recheck the saved login.
import { execFileSync } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { appendFileSync, existsSync, lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseEnv } from 'node:util'
import { localAccountCheck } from './local-auth-check.ts'
import { isPublishable, localSupabaseUrl } from '../api/_lib/supabaseTarget.ts'

const server='supabase/functions/.env', browser='.env.development.local'
const vault='tmp/.env.karka-pilot.local'
const provision=process.argv.includes('--provision')
let stage='local safeguards'

function guard(condition) {
  if (!condition) throw Error()
}

function privatePath(path) {
  const git=args=>execFileSync('git',[...args,'--',path],{stdio:['ignore','pipe','ignore']})
  git(['check-ignore','-q'])
  guard(!git(['ls-files']).length)
  if (existsSync(path)) {
    const info=lstatSync(path)
    guard(info.isFile() && info.nlink===1 && realpathSync(path)===resolve(path))
  }
}

// The Windows user's DPAPI protects the test login at rest. No cleartext
// credentials in command arguments, environment variables or diagnostics.
function protect(data,encrypt) {
  const fn=encrypt?'Protect':'Unprotect'
  const command="$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; "+
    "$inputBytes=[Console]::OpenStandardInput(); $buffer=New-Object IO.MemoryStream; $inputBytes.CopyTo($buffer); "+
    "$result=[Security.Cryptography.ProtectedData]::"+fn+"($buffer.ToArray(),$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); "+
    "[Console]::OpenStandardOutput().Write($result,0,$result.Length)"
  return execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{
    windowsHide:true,timeout:30000,input:data,stdio:['pipe','pipe','ignore'],
  })
}

async function request(key,path,body,bearer) {
  return fetch(localSupabaseUrl+path,{
    method:body?'POST':'GET',headers:{apikey:key,'Content-Type':'application/json',
      ...(bearer?{authorization:'Bearer '+bearer}:{})},
    body:body?JSON.stringify(body):undefined,redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000),
  })
}

// Optional integration test against the actual development modules. Use
// an empty, ephemeral context, with no real game save or UI automation logs.
async function browserCheck(account,remaining) {
  const origin='http://127.0.0.1:5174'
  stage='isolated browser startup'
  guard(!process.env.DEBUG && !process.env.PWDEBUG)
  const {chromium}=await import('playwright')
  const args=['--disable-background-networking','--disable-sync']
  const browser=await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args}))
  try {
    stage='browser loopback isolation'
    const page=await browser.newPage({serviceWorkers:'block'})
    await page.routeWebSocket('**/*',()=>{})
    // Confirm both network responses as well as the SDK session state.
    const accepted=new Set()
    page.on('response',res=>{
      const url=new URL(res.url())
      if(url.origin===localSupabaseUrl && res.request().method()==='POST' && res.ok())
        accepted.add(url.pathname)
    })
    await page.route('**/*',route=>{
      const req=route.request(), url=new URL(req.url())
      if(req.method()==='GET' && url.href===origin+'/api/voice-agent?status') return route.continue()
      if(url.origin===origin && (req.method()==='GET' && !url.pathname.startsWith('/api/')
        || req.method()==='POST' && url.pathname==='/api/tea' && req.postDataJSON().action==='kiliStatus'))
        return route.continue()
      if(url.origin===localSupabaseUrl && ['/auth/v1/token','/auth/v1/user','/auth/v1/logout'].includes(url.pathname))
        return route.continue()
      return route.abort()
    })
    // Use a real loopback response for Chrome's local network checks.
    const url=origin+'/api/voice-agent?status'
    const status=await page.goto(url)
    guard(page.url()===url && status?.status()===503 && (await status.json()).enabled===false)
    stage='browser local Supabase module'
    guard(await page.evaluate(async()=>{
      const {cloudTarget}=await import('/src/services/cloudTarget.ts')
      return cloudTarget?.local===true
    }))
    stage='browser client modules'
    await page.evaluate(async()=>{
      await import('/src/services/cloud.ts')
      await import('/src/services/kiliSession.ts')
    })
    stage='browser password sign-in'
    const outcome=await page.evaluate(async({login,remaining})=>{
      const {client}=await import('/src/services/cloud.ts')
      const {kiliStatus}=await import('/src/services/kiliSession.ts')
      const {data,error}=await client.auth.signInWithPassword(login)
      if(error || !data.user) return 'login'
      let outcome='quota'
      try {
        const result=await kiliStatus(new AbortController().signal)
        if(result.owner===data.user.id && result.remaining===remaining) outcome='passed'
      } catch {
        outcome='quota'
      } finally {
        const {error}=await client.auth.signOut({scope:'local'})
        if (error || (await client.auth.getSession()).data.session) outcome='logout'
      }
      return outcome
    },{login:account,remaining})
    guard(outcome!=='login' && accepted.has('/auth/v1/token'))
    stage='browser logout'
    guard(outcome!=='logout' && accepted.has('/auth/v1/logout'))
    stage='browser quota verification'
    guard(outcome==='passed')
    console.log('PASS isolated browser, real local sign-in, KARKA client quota and logout')
  } finally { await browser.close() }
}

async function verify() {
  guard(process.platform==='win32' && realpathSync('tmp')===resolve('tmp'))
  for(const file of [server,browser,vault]) privatePath(file)
  const original=readFileSync(server,'utf8'), publicFile=readFileSync(browser,'utf8')
  const env=parseEnv(original), ui=parseEnv(publicFile)
  const publicKey=ui.VITE_SUPABASE_PUBLISHABLE_KEY, serverKey=env.KARKA_AGENT_PUBLISHABLE_KEY
  guard(env.KARKA_SUPABASE_PROJECT_REF==='local' && ui.VITE_SUPABASE_URL===localSupabaseUrl
    && env.KARKA_VOICE_AGENTS_ENABLED==='false' && isPublishable(publicKey) && publicKey===serverKey)
  guard(['true','false'].includes(ui.VITE_SUPABASE_SYNC_ENABLED))
  guard((publicFile.match(/^\s*(?:export\s+)?VITE_SUPABASE_SYNC_ENABLED\s*=/gm)??[]).length===1)
  stage='local Auth settings'
  for(const key of [publicKey,serverKey]){
    const response=await request(key,'/auth/v1/settings')
    guard(response.status===200)
    const config=await response.json()
    guard(config.external?.email===true)
    if (!existsSync(vault)) guard(config.mailer_autoconfirm===true && config.disable_signup===false)
  }
  console.log('PASS matching public keys accepted by local Auth')
  stage='protected local login'
  const first=!existsSync(vault)
  if (first) {
    guard(provision && !env.KARKA_AGENT_PILOTS && !/^\s*(?:export\s+)?KARKA_AGENT_PILOTS\s*=/m.test(original))
    const bytes=Buffer.from(JSON.stringify({email:'kili-'+randomUUID()+'@example.com',
      password:randomBytes(32).toString('base64url')+'Aa2!'}))
    const encrypted=protect(bytes,true)
    guard(encrypted.length>0 && protect(encrypted,false).equals(bytes))
    writeFileSync(vault,encrypted,{flag:'wx',mode:0o600})
    bytes.fill(0)
  }
  const account=JSON.parse(protect(readFileSync(vault),false).toString())
  guard(/^kili-[a-f0-9-]{36}@example\.com$/.test(account.email) && typeof account.password==='string')
  async function session(signup,check) {
    stage=signup?'local signup':'local sign-in'
    const res=await request(publicKey,signup?'/auth/v1/signup':'/auth/v1/token?grant_type=password',account)
    guard(res.ok)
    const data=await res.json()
    guard(data.access_token)
    try {
      stage='verified Auth identity'
      const userResponse=await request(serverKey,'/auth/v1/user',undefined,data.access_token)
      guard(userResponse.ok)
      const user=await userResponse.json()
      guard(user.email_confirmed_at && user.is_anonymous===false && user.id===data.user?.id
        && user.email===account.email && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(user.id))
      await check(user.id,'Bearer '+data.access_token)
    } finally {
      const logout=await request(publicKey,'/auth/v1/logout?scope=local',{},data.access_token)
      if (!logout.ok) {stage='local logout';throw Error()}
    }
  }
  if(first) await session(true,async()=>console.log('PASS verified local non-anonymous signup'))
  await session(false,async (id,authorization)=>{
    stage='account quota'
    const check=localAccountCheck({...env,...ui,VITE_SUPABASE_SYNC_ENABLED:'true'})
    const result=await check(authorization)
    guard(result?.id===id && Number.isInteger(result.remaining))
    console.log('PASS password sign-in, verified email and status RPC. Remaining sessions:',result.remaining)
    stage='pilot configuration'
    if(provision){
      guard(!env.KARKA_AGENT_PILOTS || env.KARKA_AGENT_PILOTS===id)
      guard(readFileSync(server,'utf8')===original && readFileSync(browser,'utf8')===publicFile)
      if(!env.KARKA_AGENT_PILOTS) {
        guard(!/^\s*(?:export\s+)?KARKA_AGENT_PILOTS\s*=/m.test(original))
        appendFileSync(server,'\nKARKA_AGENT_PILOTS='+id+'\n')
      }
      if(ui.VITE_SUPABASE_SYNC_ENABLED==='false') {
        const updated=publicFile.replace(/^([ \t]*(?:export[ \t]+)?VITE_SUPABASE_SYNC_ENABLED[ \t]*=[ \t]*["']?)false(?=["' \t\r\n#]|$)/m,'$1true')
        guard(updated!==publicFile && parseEnv(updated).VITE_SUPABASE_SYNC_ENABLED==='true')
        writeFileSync(browser,updated)
      }
    }
    const actual={...parseEnv(readFileSync(server,'utf8')),...parseEnv(readFileSync(browser,'utf8'))}
    const recheck=await localAccountCheck(actual)(authorization)
    guard(recheck?.approved && recheck.remaining===result.remaining)
    console.log('PASS exact pilot allowlist. No quota consumed.')
    if(process.argv.includes('--check-app')){
      stage='local KARKA backend'
      const origin='http://127.0.0.1:5174'
      const app=await fetch(origin+'/api/tea',{method:'POST',headers:{authorization,origin,
        'content-type':'application/json','x-karka-client':'lesson'},redirect:'error',cache:'no-store',
        body:JSON.stringify({action:'kiliStatus'}),signal:AbortSignal.timeout(12000)})
      guard(app.ok && (await app.json()).remaining===result.remaining)
      console.log('PASS local authenticated KARKA status endpoint')
    }
    if(process.argv.includes('--check-browser')){
      stage='isolated local browser Auth and status'
      await browserCheck(account,result.remaining)
    }
  })
  console.log('PASS local sessions signed out')
}
if(import.meta.main) verify().catch(()=>{console.error('Stopped at '+stage+'. No private details logged.');process.exitCode=1})
