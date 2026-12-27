// Run from the project root after scripts/review-local.mjs. This runner
// cannot sign, open a socket, forward a lesson or activate a paid integration.
import { matchesReviewedAgent } from './pilot-target.mjs'
import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync, realpathSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseEnv } from 'node:util'
import { createServer, preview } from 'vite'
import { createVoiceAgentIssuer } from '../api/voice-agent.ts'
import { localAccountCheck } from './local-auth-check.ts'
import { localSupabaseUrl } from '../api/_lib/supabaseTarget.ts'

const host = '127.0.0.1:5174'
const origin = 'http://' + host

function localSettings(path) {
  const git = args => execFileSync('git', [...args, '--', path], {stdio:['ignore','pipe','ignore']})
  git(['check-ignore','-q'])
  const file = lstatSync(path)
  if (git(['ls-files']).length || !file.isFile() || file.nlink !== 1) throw Error()
  const source = readFileSync(path,'utf8')
  return source
}

function loadServer() {
  const source=localSettings('supabase/functions/.env')
  if ((source.match(/^\s*(?:export\s+)?KARKA_AGENT_API_KEY\s*=/gm) ?? []).length !== 1) throw Error()
  const env = parseEnv(source)
  if (env.KARKA_VOICE_AGENTS_ENABLED !== 'false' || !matchesReviewedAgent(env.KARKA_AGENT_APP_ID)
    || env.KARKA_AGENT_VERSION !== '3' || !/^[!-~]{16,512}$/.test(env.KARKA_AGENT_API_KEY ?? '')
    || ![env.KARKA_AGENT_ORG_ID,env.KARKA_AGENT_WORKSPACE_ID].every(id=>/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id)))
    throw Error()
  return Object.fromEntries(Object.entries(env).filter(([k])=>k.startsWith('KARKA_AGENT_') ||
    k==='KARKA_VOICE_AGENTS_ENABLED' || k==='KARKA_SUPABASE_PROJECT_REF'))
}

// CLI only. Never forward a client-supplied header, URL or request body.
// This is the documented deployment list. No runtime URL generation.
export async function checkWorkspace(env, transport) {
  const dest = 'https://apps.sarvam.ai/api/app-authoring/v1/orgs/' + env.KARKA_AGENT_ORG_ID
    + '/workspaces/' + env.KARKA_AGENT_WORKSPACE_ID + '/deployments'
  const response = await transport(dest,{
    method:'GET',redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000),
    headers:{'X-API-Key':env.KARKA_AGENT_API_KEY,Accept:'application/json'},
  })
  if (response.status !== 200 || response.redirected) {
    await response.body?.cancel()
    return {status:response.status,accepted:false}
  }
  const data = await response.json()
  if (!Array.isArray(data?.items)) return {status:response.status,accepted:false}
  return {status:response.status,accepted:true,versionListed:data.items.some(
    row=>row?.app_id===env.KARKA_AGENT_APP_ID && String(row.app_version)===env.KARKA_AGENT_VERSION)}
}

async function run() {
  const local=process.argv[2]==='--local-auth'
  const env=loadServer()
  const ui=local ? parseEnv(localSettings('.env.development.local')) : {}
  const publicFields=['VITE_SUPABASE_SYNC_ENABLED','VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY']
  const browser=Object.fromEntries(publicFields.map(name=>[name,ui[name]]))
  const check=local ? localAccountCheck({...env,...browser}) : undefined
  if (local && (!check || !env.KARKA_AGENT_PILOTS || process.argv.includes('--check-workspace'))) throw Error()
  const blocked=async()=>{throw Error()}
  const issuer=createVoiceAgentIssuer(env,origin,blocked,undefined,async()=>false)
  const listener={host:'127.0.0.1',port:5174,strictPort:true,cors:false,open:false,
    headers:{'Content-Security-Policy':"connect-src 'self' blob: data:"+(local?' '+localSupabaseUrl:''),
      'Referrer-Policy':'no-referrer'}}
  const config={envDir:false,envPrefix:'KARKA_TEST_PUBLIC_ONLY_'}
  function routes(vite) {
      vite.middlewares.use('/api',async(req,res)=>{
        const send=(status,body)=>res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(body))
        if (req.headers.host!==host) return send(403,{})
        if (req.method==='GET' && req.url==='/voice-agent?status') {
          const response=await issuer(new Request(origin+'/api/voice-agent?status'))
          return send(response.status,{enabled:false})
        }
        if (req.method!=='POST' || req.url!=='/tea') return send(403,{enabled:false})
        try {
          let text=''
          for await(const part of req) {
            text+=part
            if(text.length>512) return send(413,{})
          }
          const {action}=JSON.parse(text)
          if (action==='health') return send(200,{ready:false})
          if (action==='assistance') return send(200,{prism:false,embeddings:false,dictate:false})
          if (action==='kiliStatus' && check) {
            if (req.headers.origin!==origin || req.headers['x-karka-client']!=='lesson'
              || (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin')) return send(403,{})
            const result=await check(req.headers.authorization??'').catch(()=>undefined)
            if (!result) return send(401,{error:'kili_sign_in'})
            if (!result.approved) return send(403,{})
            if (result.remaining===null) return send(503,{error:'kili_quota_unavailable'})
            return send(200,{remaining:result.remaining})
          }
          return send(503,{error:'budget_blocked'})
        } catch { return send(400,{}) }
      })
  }
  let server
  if(local) {
    // Local Auth is development-only. Never inject a private environment,
    // run an external signer, or turn a loopback URL into a release setting.
    server=await createServer({...config,cacheDir:'node_modules/.vite-local-preflight',
      define:Object.fromEntries(publicFields.map(name=>['import.meta.env.'+name,JSON.stringify(browser[name])])),
      server:{...listener,hmr:false,fs:{deny:['**/.env*','**/.git/**','**/tmp/**','**/supabase/.temp/**',
        '**/supabase/.branches/**','**/*.{crt,pem,key,local,sqlite,sqlite3,pdf}']}},
      plugins:[{name:'local-preflight',configureServer:routes}],
    })
    await server.listen()
  } else {
    const dir=process.argv[2]
    if (!/^review-[a-zA-Z0-9_-]+$/.test(dir)) throw Error()
    const outDir=resolve('tmp',dir,'dist')
    if (realpathSync(outDir)!==outDir || !lstatSync(resolve(outDir,'index.html')).isFile()) throw Error()
    server=await preview({...config,configFile:false,build:{outDir},preview:listener,
      plugins:[{name:'local-preflight',configurePreviewServer:routes}]})
  }
  console.log('Fresh preflight backend. Dedicated credential loaded. Live routes disabled.',server.resolvedUrls.local[0])
  if (process.argv.includes('--check-workspace')) {
    try {
      console.log('Workspace metadata only',await checkWorkspace(env,fetch))
    } catch {console.log('Workspace response unverified. No retry.')}
  }
}
if(import.meta.main) run().catch(()=>{console.error('Preflight stopped. Check the local build, server settings and port.');process.exitCode=1})
