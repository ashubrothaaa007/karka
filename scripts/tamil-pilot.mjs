// Isolated KARKA UI, one non-telephony Voice Agent attempt, no lesson provider.
import { matchesReviewedAgent } from './pilot-target.mjs'
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'
import { ledgerConfigured } from '../supabase/functions/tea/credits.ts'
import { voiceAgentsReleased } from '../supabase/functions/tea/release.ts'
import { serveAgent } from './agent-dev.mjs'
import { tamilPilotGate } from './tamil-pilot-gate.ts'
import { accountQuota } from '../api/_lib/kiliQuota.ts'
import { isPublishable, supabaseUrl } from '../api/_lib/supabaseTarget.ts'

const root=fileURLToPath(new URL('../',import.meta.url))
const pilot=tamilPilotGate(fileURLToPath(new URL('../tmp/',import.meta.url)))
const host='127.0.0.1:5174', origin='http://'+host
const env=process.env

if (!process.argv.includes('--arm')) {
  console.log('Inactive. No server started, account checked or signing request made.')
} else if (!voiceAgentsReleased || pilot.spent() || env.KARKA_VOICE_AGENTS_ENABLED!=='true'
    || env.KARKA_AGENT_BILLING_BOUND!=='v3-45s' || !ledgerConfigured(env)
    || !matchesReviewedAgent(env.KARKA_AGENT_APP_ID) || env.KARKA_AGENT_VERSION!=='3'
    || env.KARKA_AGENT_LANGUAGES!=='ta' || env.KARKA_AGENT_MODES!=='shopping'
    || !env.KARKA_AGENT_PILOTS || env.KARKA_AGENT_PILOTS.includes(',')
    || !env.KARKA_AGENT_ORG_ID || !env.KARKA_AGENT_WORKSPACE_ID || !env.KARKA_AGENT_SOCKET_HOST
    || !env.KARKA_AGENT_RETENTION_NOTICE || !env.KARKA_AGENT_API_KEY
    || !isPublishable(env.KARKA_AGENT_PUBLISHABLE_KEY)
    || env.VITE_SUPABASE_SYNC_ENABLED!=='true'
    || !env.VITE_SUPABASE_URL || env.VITE_SUPABASE_URL!==supabaseUrl(env.KARKA_SUPABASE_PROJECT_REF,origin)
    || env.VITE_SUPABASE_PUBLISHABLE_KEY!==env.KARKA_AGENT_PUBLISHABLE_KEY) {
  console.error('Pilot locked or missing matching runtime, account or policy settings. No server started.')
  process.exitCode=1
} else {
  const server=await createServer({
    root,envDir:false,envPrefix:'KARKA_TEST_PUBLIC_ONLY_',cacheDir:'node_modules/.vite-tamil-pilot',
    define:Object.fromEntries(['VITE_SUPABASE_SYNC_ENABLED','VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY']
      .map(name=>['import.meta.env.'+name,JSON.stringify(env[name])])),
    server:{host:'127.0.0.1',port:5174,strictPort:true,cors:false,hmr:false,open:false},
    plugins:[{
      name:'isolated-tamil-admission',
      configureServer(vite) {
        serveAgent(vite,origin,pilot)
        vite.middlewares.use('/api',async(req,res)=>{
          const send=(code,body)=>res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(body))
          if (req.url!=='/tea' || req.method!=='POST' || req.headers.host!==host || req.headers.origin!==origin
              || req.headers['sec-fetch-site']!=='same-origin' || req.headers['x-karka-client']!=='lesson'
              || !req.headers['content-type']?.startsWith('application/json')) return send(403,{})
          try {
            let text=''
            for await(const part of req) {
              text+=part
              if (text.length>256) return send(413,{})
            }
            const {action}=JSON.parse(text)
            if (action==='health') return send(200,{ready:false})
            if (action==='assistance') return send(200,{prism:false,embeddings:false,dictate:false})
            if (action!=='kiliStatus') return send(403,{})
            const remaining=await accountQuota(env,req.headers.authorization??null,'status','','','',AbortSignal.timeout(8000),fetch,origin)
            if (remaining instanceof Response) return send(remaining.status,await remaining.json())
            return send(200,{remaining})
          } catch { return send(503,{error:'kili_quota_unavailable'}) }
        })
      },
    }],
  })
  await server.listen()
  console.log('Tamil shopping only. One attempt, 40-second client cutoff. '+origin)
}
