// Local preflight only. No provider clients, sockets, sign-in or network.
// Read only the ignored local files. Do not print any setting values.
import { matchesReviewedAgent } from './pilot-target.mjs'
import { execFileSync } from 'node:child_process'
import { readFileSync, lstatSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { isPublishable, localSupabaseUrl } from '../api/_lib/supabaseTarget.ts'
import { ledgerConfigured } from '../supabase/functions/tea/credits.ts'
import { tamilPilotGate } from './tamil-pilot-gate.ts'

function ignoredFile(file) {
  const git = args=>execFileSync('git',[...args,'--',file],{stdio:['ignore','pipe','ignore']})
  git(['check-ignore','-q'])
  if (git(['ls-files']).length) throw Error('Tracked settings file')
  try {
    const info=lstatSync(file)
    if(!info.isFile() || info.nlink!==1) throw Error('Unsafe settings file')
    return parseEnv(readFileSync(file,'utf8'))
  } catch(error) {
    if(error.code==='ENOENT') return {}
    throw error
  }
}

try {
  const server=ignoredFile('supabase/functions/.env')
  const client=ignoredFile('.env.development.local')
  const oneId=value=>/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value)
  const checks={
    KARKA_VOICE_AGENTS_ENABLED:v=>v==='false',
    KARKA_AGENT_ORG_ID:oneId,
    KARKA_AGENT_WORKSPACE_ID:v=>oneId(v) && v!==server.KARKA_AGENT_ORG_ID,
    KARKA_AGENT_APP_ID:matchesReviewedAgent,
    KARKA_AGENT_VERSION:v=>v==='3',
    KARKA_AGENT_LANGUAGES:v=>v==='ta',
    KARKA_AGENT_MODES:v=>v==='shopping',
    KARKA_AGENT_PILOTS:oneId,
    KARKA_AGENT_SOCKET_HOST:v=>/^(?:[a-z0-9-]+\.)+sarvam\.ai$/.test(v),
    KARKA_AGENT_RETENTION_NOTICE:v=>v.length<=360 && /record/i.test(v) && /transcri/i.test(v)
      && v.includes('24 months') && v.includes('Public links are off') && !/[<>\p{Cc}\p{Bidi_Control}]/u.test(v),
    KARKA_AGENT_API_KEY:v=>/^[!-~]{16,512}$/.test(v),
    KARKA_SUPABASE_PROJECT_REF:v=>v==='local',
    KARKA_AGENT_PUBLISHABLE_KEY:isPublishable,
    VITE_SUPABASE_SYNC_ENABLED:v=>v===(isPublishable(server.KARKA_AGENT_PUBLISHABLE_KEY)?'true':'false'),
    VITE_SUPABASE_URL:v=>v===localSupabaseUrl,
    VITE_SUPABASE_PUBLISHABLE_KEY:v=>isPublishable(v) && v===server.KARKA_AGENT_PUBLISHABLE_KEY,
  }
  let configured=0
  console.log('File settings only. Configured means local validation passed. No remote access verified.')
  for(const [name,validate] of Object.entries(checks)){
    const value=(name.startsWith('VITE_')?client:server)[name]
    const state=!value?'missing':validate(value)?'configured':'unverified'
    if(state==='configured') configured++
    console.log(name,state)
  }
  console.log('Local configuration checks passed',configured,'of',Object.keys(checks).length)
  console.log('Pilot inactive',server.KARKA_VOICE_AGENTS_ENABLED==='false')
  console.log('Pilot marker present',tamilPilotGate('tmp').spent())
  console.log('Budget settings valid',ledgerConfigured(server))
  console.log('Pilot billing bound declared',server.KARKA_AGENT_BILLING_BOUND==='v3-45s')
  if(configured!==16 || !ledgerConfigured(server) || server.KARKA_AGENT_BILLING_BOUND!=='v3-45s'
    || tamilPilotGate('tmp').spent()) process.exitCode=1
} catch {
  console.error('Preflight locked. Check Git exclusions, file type and environment file syntax.')
  process.exitCode=1
}
