// Local-only account discovery and read-only quota preflight. No Vite,
// lesson server, agent issuer, account creation or persistent browser session.
import { createServer } from 'node:http'
import { accountQuota } from '../api/_lib/kiliQuota.ts'
import { isPublishable, localSupabaseUrl, supabaseUrl } from '../api/_lib/supabaseTarget.ts'

const host='127.0.0.1:5174', origin='http://'+host
type Env=Record<string,string|undefined>

export function localAccountCheck(env:Env, request:typeof fetch=fetch) {
  const key=env.KARKA_AGENT_PUBLISHABLE_KEY
  if (!isPublishable(key) || key!==env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_SYNC_ENABLED!=='true'
    || env.VITE_SUPABASE_URL!==localSupabaseUrl || supabaseUrl(env.KARKA_SUPABASE_PROJECT_REF,origin)!==localSupabaseUrl) return
  return async (authorization:string)=>{
    if (!/^Bearer [A-Za-z0-9_.-]{20,8192}$/.test(authorization)) return
    const signal=AbortSignal.timeout(8000)
    const user=await request(localSupabaseUrl+'/auth/v1/user',{
      headers:{authorization,apikey:key},cache:'no-store',redirect:'error',signal,
    })
    if (!user.ok) return
    const {id,is_anonymous}=await user.json()
    if (is_anonymous || typeof id!=='string' || !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id)) return
    const remaining=await accountQuota(env,authorization,'status','','','',signal,request,origin)
    return {id,approved:env.KARKA_AGENT_PILOTS?.trim()===id,remaining:typeof remaining==='number'?remaining:null}
  }
}

if (import.meta.main) {
  const check=localAccountCheck(process.env)
  if (!check) {
    console.error('Local Auth locked. Check the local project, sync flag and matching public settings.')
    process.exitCode=1
  } else {
    const server=createServer(async(req,res)=>{
      res.setHeader('Cache-Control','no-store')
      res.setHeader('Referrer-Policy','no-referrer')
      res.setHeader('X-Content-Type-Options','nosniff')
      res.setHeader('Content-Security-Policy',`default-src 'none'; frame-ancestors 'none'; form-action 'none'; script-src 'self'; connect-src 'self' ${localSupabaseUrl}`)
      if (req.headers.host!==host) return res.writeHead(403).end()
      if (req.method==='GET' && req.url==='/') return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(`
        <!doctype html><title>KARKA local account check</title>
        <h1>Check a local KARKA account</h1>
        <p>Use an existing test account on your local Supabase instance only. No Sarvam services are connected.</p>
        <form autocomplete="off">
          <label>Test email <input type="email" required></label>
          <label>Test password <input type="password" autocomplete="off" required></label>
          <button>Check sign-in and allowance</button>
        </form><p role="status"></p><script src="/check.js"></script>`)
      if (req.method==='GET' && req.url==='/check.js' && req.headers['sec-fetch-site']==='same-origin')
        return res.writeHead(200,{'Content-Type':'application/javascript'}).end(`
          const form=document.querySelector('form'), output=document.querySelector('[role=status]')
          const auth='${localSupabaseUrl}/auth/v1', apikey=${JSON.stringify(process.env.KARKA_AGENT_PUBLISHABLE_KEY)}
          const options={method:'POST',cache:'no-store',redirect:'error',credentials:'omit'}
          form.onsubmit=async event=>{
            event.preventDefault()
            const [email,password,button]=form.elements
            button.disabled=true
            output.textContent='Checking local sign-in…'
            let authorization
            try {
              const body=JSON.stringify({email:email.value.trim(),password:password.value})
              form.reset()
              const login=await fetch(auth+'/token?grant_type=password',{...options,body,headers:{apikey,'Content-Type':'application/json'}})
              if(!login.ok) throw Error()
              authorization='Bearer '+(await login.json()).access_token
              const response=await fetch('/status',{...options,headers:{authorization}})
              if(!response.ok) throw Error()
              const {id,approved,remaining}=await response.json()
              output.textContent='Verified local account '+id+'. '+(approved?'Pilot account matches. ':'Review KARKA_AGENT_PILOTS. ')+
                (remaining===null?'Quota RPC unavailable.':remaining+' of 3 sessions remaining.')
            } catch { output.textContent='Unable to verify local account. Check the local stack and test account.' }
            finally {
              if(authorization) await fetch(auth+'/logout?scope=local',{...options,headers:{apikey,authorization}}).catch(()=>{})
              button.disabled=false
            }
          }`)
      if (req.method==='POST' && req.url==='/status' && req.headers.origin===origin && req.headers['sec-fetch-site']==='same-origin'){
        const result=await check(req.headers.authorization??'').catch(()=>undefined)
        if(result) return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(result))
      }
      res.writeHead(403).end()
    })
    server.listen(5174,'127.0.0.1',()=>console.log('Local Supabase account check only. '+origin))
  }
}
