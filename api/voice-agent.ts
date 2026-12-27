import { checkRateLimit } from '@vercel/firewall'
import { voiceAgentsReleased } from '../supabase/functions/tea/release.ts'
import { creditLedger, ledgerConfigured, type Reserve } from '../supabase/functions/tea/credits.ts'
import { accountQuota } from './_lib/kiliQuota.ts'
import { isPublishable, supabaseUrl } from './_lib/supabaseTarget.ts'

const courses = new Set(['ta','ml','hi','te','kn','bn','mr','gu','pa','od'])
const modes = new Set(['free','daily','shopping','travel','restaurant','interview','revision','day'])
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i
type Env = Record<string,string|undefined>

// All settings here belong to one reviewed agent. The SDK passes public
// aliases only. It cannot supply an upstream path, host, identity or key.
function provisioned(env: Env, localOrigin?: string) {
  const {
    KARKA_VOICE_AGENTS_ENABLED: enabled, KARKA_AGENT_API_KEY: key,
    KARKA_AGENT_ORG_ID: org, KARKA_AGENT_WORKSPACE_ID: workspace, KARKA_AGENT_APP_ID: app,
    KARKA_AGENT_VERSION: version, KARKA_AGENT_SOCKET_HOST: host,
    KARKA_AGENT_RETENTION_NOTICE: notice, KARKA_SUPABASE_PROJECT_REF: ref,
    KARKA_AGENT_PUBLISHABLE_KEY: publishable,
  } = env
  const pilots = env.KARKA_AGENT_PILOTS?.split(',').map(s=>s.trim())
  const authUrl = supabaseUrl(ref, localOrigin)
  const languages = env.KARKA_AGENT_LANGUAGES?.split(',').map(s=>s.trim())
  const approvedModes = env.KARKA_AGENT_MODES?.split(',').map(s=>s.trim())
  if (enabled!=='true' || !key || !/^[!-~]{16,512}$/.test(key)
    || ![org,workspace,app].every(s=>s && /^[A-Za-z0-9_-]{1,128}$/.test(s))
    || !version || !/^[1-9]\d{0,7}$/.test(version)
    || !host || !/^(?:[a-z0-9-]+\.)+sarvam\.ai$/.test(host)
    || !authUrl || !isPublishable(publishable)
    || !pilots?.length || pilots.length>100 || !pilots.every(id=>uuid.test(id))
    || !languages?.length || !languages.every(language=>courses.has(language)) || new Set(languages).size!==languages.length
    || !approvedModes?.length || !approvedModes.every(mode=>modes.has(mode)) || new Set(approvedModes).size!==approvedModes.length
    || !notice || notice.trim().length<20 || notice.length>360
    || /[<>\p{Cc}\p{Bidi_Control}\p{Zl}\p{Zp}]/u.test(notice) || notice.includes(key)) return
  const endpoint = 'https://apps.sarvam.ai/api/app-runtime/orgs/'+org+'/workspaces/'+workspace+
    '/apps/'+app+'/url?interaction_type=call&version='+version
  return { endpoint, key, host, notice, languages, approvedModes, pilots, version:Number(version), authUrl, publishable }
}

function json(status: number, data: object={}) {
  return Response.json(data,{status,headers:{
    'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer',
  }})
}

// Only the isolated local verification runner supplies this additional gate.
// It can restrict admission further, never replace Auth or the shared RPC.
type TamilPilot = { spent: () => boolean; claim: () => boolean }
export function createVoiceAgentIssuer(env: Env, localOrigin?: string, request: typeof fetch = fetch, pilot?: TamilPilot,
  reserve?: Reserve) {
  const admit = reserve ?? (ledgerConfigured(env) ? creditLedger(env) : undefined)
  // A second limit protects the local pilot. Production also requires the
  // shared Vercel firewall rule, independent of individual worker lifetimes.
  const lastIssue=new Map<string,number>()
  return async (req: Request): Promise<Response> => {
    try {
      const config=provisioned(env,localOrigin)
      const origin=localOrigin || env.KARKA_APP_ORIGIN
      if (!config || !origin || !(localOrigin ? /^http:\/\/127\.0\.0\.1:517[34]$/.test(origin)
        : env.NODE_ENV==='production' && origin.startsWith('https://'))) return json(503)
      const url=new URL(req.url)
      const headers=req.headers
      if (req.method!=='GET' || url.pathname!=='/api/voice-agent' || req.body) return json(400)
      if (url.origin!==origin || headers.get('host')!==url.host || headers.get('sec-fetch-site')!=='same-origin'
        || (headers.has('origin') && headers.get('origin')!==origin)
        || headers.get('x-karka-client')!=='agent') return json(403)
      const course=headers.get('x-karka-course') || ''
      if (!config.languages.includes(course)) return json(409)
      const check=url.search==='?status'
      if (pilot && (!localOrigin || config.version!==3 || config.pilots.length!==1
        || config.languages.join()!=='ta' || config.approvedModes.join()!=='shopping')) return json(503)
      // Client timers cannot constrain a signed URL. Require a verified
      // provider billing ceiling (including hang-up) for the pinned version.
      if (!check && env.KARKA_AGENT_BILLING_BOUND !== 'v'+config.version+(pilot ? '-45s' : '-120s'))
        return json(503,{error:'budget_blocked'})
      if (!check && headers.get('x-karka-pilot')!==(pilot ? 'ta-shopping-once' : null)) return json(409)
      const session=headers.get('x-karka-session') ?? ''
      // This exact suffix is constructed by the pinned SDK on agent.start().
      const route='?route=orgs/karka/workspaces/city/apps/'+course+'/url&interaction_type=call&version='+config.version
      if (!check && (url.search!==route || headers.get('x-karka-consent')!=='yes'
        || !/^\d{4}-\d{2}-\d{2}\//.test(session) || !uuid.test(session.slice(11)))) return json(400)
      if (!check && (!config.approvedModes.includes(headers.get('x-karka-mode') || '')
        || headers.get('x-karka-notice')!==encodeURIComponent(config.notice))) return json(409)
      const token=headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_.-]{20,8192})$/)?.[1]
      if (!token) return json(401)
      if (!localOrigin) {
        const ip=headers.get('x-real-ip')
        if (!ip) return json(503)
        const gate=await checkRateLimit('karka-voice',{headers:{host:url.host,'x-real-ip':ip},timeout:1500})
        if (gate.rateLimited) return json(429)
        if (gate.error || gate.rateLimited!==false) return json(503)
      }
      const signal=AbortSignal.any([req.signal,AbortSignal.timeout(12_000)])
      // Verify the bearer with the configured Auth server. No session is
      // persisted, and redirects cannot forward the token to another host.
      const identity=await request(config.authUrl+'/auth/v1/user',{
        method:'GET',headers:{authorization:'Bearer '+token,apikey:config.publishable},
        signal,redirect:'error',cache:'no-store',credentials:'omit',
      })
      if (!identity.ok || identity.redirected) return json(401)
      const user=await identity.json()
      if (!user || user.is_anonymous || typeof user.id!=='string') return json(401)
      if (!uuid.test(user.id) || !config.pilots.includes(user.id)) return json(403)
      if (pilot?.spent()) return json(409,{error:'pilot_closed'})
      if (check) {
        const remaining=await accountQuota(env,headers.get('authorization'),'status','','','',signal,request,localOrigin)
        if (remaining instanceof Response) return remaining
        return json(200,{course,version:config.version,notice:config.notice,modes:config.approvedModes,remaining,
          ...(pilot ? {pilotSeconds:40} : {})})
      }
      if (!admit) return json(503,{error:'budget_blocked'})
      const now=Date.now()
      if (now-(lastIssue.get(user.id) ?? 0)<30_000) return json(429)
      // Atomic across processes. An ambiguous failure must never trigger a retry.
      if (pilot && !pilot.claim()) return json(409,{error:'pilot_closed'})
      lastIssue.set(user.id,now)
      // Admit one call only after consent, permission, pilot and cooldown checks.
      // The database admits this start ID once across all workers. Never
      // replay a signed URL or retry an uncertain admission automatically.
      const remaining=await accountQuota(env,headers.get('authorization'),'call',session,course,headers.get('x-karka-mode')!,signal,request,localOrigin)
      if (remaining instanceof Response) return remaining
      signal.throwIfAborted()
      // A new, single-use URL needs its own reservation. An exhausted
      // account or replay cannot drain the global allowance.
      if (!await admit('agent',pilot ? 3_500_000 : 7_000_000,signal)) return json(503,{error:'budget_blocked'})
      signal.throwIfAborted()
      const response=await request(config.endpoint,{
        method:'GET', headers:{'X-API-Key':config.key},signal,redirect:'error',cache:'no-store',
      })
      if (!response.ok) return json(response.status===429 ? 429 : 503)
      const {url:signed,reference_id}=await response.json()
      if (typeof signed!=='string' || signed.length>8192 || typeof reference_id!=='string'
        || !/^[\w.-]{1,200}$/.test(reference_id)) return json(502)
      const socket=new URL(signed)
      if (socket.protocol!=='wss:' || socket.host!==config.host || socket.username || socket.password
        || socket.hash || [config.key,token].some(value => signed.includes(value) || reference_id.includes(value))) return json(502)
      return json(200,{url:signed,reference_id})
    } catch { return json(503) }
  }
}

export default { fetch: voiceAgentsReleased
  ? createVoiceAgentIssuer(process.env)
  : async (_req: Request) => json(503, { enabled: false }) }
