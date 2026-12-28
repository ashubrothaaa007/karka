import { randomBytes } from 'node:crypto'
import { spawn, spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
import { Readable } from 'node:stream'
import { setTimeout as delay } from 'node:timers/promises'
import { languageToolsMode, ledgerConfigured, speechHeader, speechMode } from '../supabase/functions/tea/credits.ts'
import { voiceAgentsReleased } from '../supabase/functions/tea/release.ts'
import { localTea } from '../api/tea.ts'
import { createGuestQuota } from './guest-quota.ts'

// Pass server credentials over stdin, never via Docker arguments or image metadata.
const gateway = randomBytes(32).toString('hex')
const container = 'karka-tea-' + process.pid
const alt = process.argv.includes('--alternate')
const edgePort = alt ? 54330 : 54329
const port = alt ? 5174 : 5173
const endpoint = 'http://127.0.0.1:' + edgePort + '/functions/v1/tea'
const host = '127.0.0.1:' + port
const origin = 'http://' + host
function launch() {
  if (process.env.KARKA_LESSON_MODE !== speechMode)
    throw Error('Voice is locked. Check docs/LESSON_VOICE.md or use the offline development server.')
  const key = process.env.KARKA_LESSON_API_KEY?.trim()
  delete process.env.KARKA_LESSON_API_KEY
  if (!key || /[\r\n]/.test(key)) throw Error('Set the server-only KARKA_LESSON_API_KEY before starting voice development.')
  const ref = process.env.KARKA_BUDGET_PROJECT_REF ?? ''
  const budget = process.env.KARKA_BUDGET_SERVICE_KEY ?? ''
  if (!ledgerConfigured(process.env))
    throw Error('Voice spending is locked. Configure the shared server ledger before starting this runner.')
  const dockerEnv = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(KARKA_|SARVAM_)/i.test(name)))
  const child = spawn('docker', [
    'run', '--rm', '-i', '--name', container, '-p', '127.0.0.1:' + edgePort + ':9000',
    '--env', 'KARKA_LESSON_MODE=' + speechMode,
    ...(process.env.KARKA_LANGUAGE_TOOLS === languageToolsMode
      ? ['--env', 'KARKA_LANGUAGE_TOOLS=' + languageToolsMode] : []),
    '--mount', 'type=bind,source=' + resolve('supabase/functions/tea') + ',target=/tea,readonly',
    '--entrypoint', '/bin/sh', 'supabase/edge-runtime:v1.82.0', '-c',
    'read -r KARKA_LESSON_API_KEY && read -r KARKA_LESSON_GATEWAY_TOKEN && read -r KARKA_BUDGET_PROJECT_REF && read -r KARKA_BUDGET_SERVICE_KEY && export KARKA_LESSON_API_KEY KARKA_LESSON_GATEWAY_TOKEN KARKA_BUDGET_PROJECT_REF KARKA_BUDGET_SERVICE_KEY && exec edge-runtime start --main-service /tea',
  ], { env: dockerEnv, stdio: ['pipe', 'inherit', 'inherit'] })
  child.stdin.on('error', () => {})
  child.stdin.end([key, gateway, ref, budget, ''].join('\n'))
  return child
}

const edge = launch()
const close = () => {
  if (edge.exitCode === null) spawnSync('docker', ['stop', '-t', '2', container], { stdio: 'ignore' })
}
process.once('exit', close)
process.once('SIGINT', () => process.exit(0))
process.once('SIGTERM', () => process.exit(0))
edge.once('exit', code => process.exit(code ?? 1))

const headers = { [speechHeader]: gateway, 'Content-Type': 'application/json' }
for (let n = 0; ; n++) {
  const response = await fetch(endpoint, { method: 'POST', headers, body: '{"action":"health"}' }).catch(() => null)
  if (response?.ok) {
    const status = await response.json()
    if (status.protocol !== speechMode || status.ready !== true)
      throw Error('Voice readiness denied. Check the shared ledger and pricing window.')
    break
  }
  if (response && [401, 503].includes(response.status)) throw Error('Voice server configuration rejected.')
  if (n >= 240) throw Error('Local Edge Runtime did not become ready.')
  await delay(500)
}

// Keep quota metadata on the server. The shared handler forwards only the
// lesson media and approved headers to the private Edge runtime.
let guests
function guestCheck(...args) {
  if (!guests) {
    mkdirSync('tmp', { recursive: true })
    guests = createGuestQuota(resolve('tmp/kili-quota.sqlite'))
  }
  return guests.check(...args)
}
process.once('exit', () => guests?.close())
const { createServer } = await import('vite')
const agent = voiceAgentsReleased && process.env.KARKA_VOICE_AGENTS_ENABLED === 'true' ? await import('./agent-dev.mjs') : undefined
const server = await createServer({
  cacheDir: 'node_modules/.vite-voice-' + port,
  server: { host: '127.0.0.1', port, strictPort: true, cors: false },
  plugins: [{
    name: 'karka-voice',
    configureServer(vite) {
      agent?.serveAgent(vite, origin)
      vite.middlewares.use('/api/tea', async (req, res) => {
        if (req.method !== 'POST' || req.headers.origin !== origin || req.headers.host !== host
          || req.headers['x-karka-client'] !== 'lesson') {
          res.writeHead(403).end()
          return
        }
        const controller = new AbortController()
        res.once('close', () => controller.abort())
        try {
          const incoming = new Headers()
          for (const name of ['host', 'origin', 'sec-fetch-site', 'authorization', 'content-length',
            'content-type', 'content-encoding', 'x-karka-client', 'x-karka-target', 'x-karka-consent',
            'x-karka-mode', 'x-karka-session', 'x-karka-guest', 'x-karka-purpose']) {
            if (typeof req.headers[name] === 'string') incoming.set(name, req.headers[name])
          }
          const request = new Request(origin + '/api/tea', {
            method: 'POST', headers: incoming, body: Readable.toWeb(req), duplex: 'half', signal: controller.signal,
          })
          const result = await localTea(request, { origin, endpoint, token: gateway, guestCheck })
          res.writeHead(result.status, Object.fromEntries(result.headers)).end(Buffer.from(await result.arrayBuffer()))
        } catch {
          res.writeHead(502).end()
        }
      })
    },
  }],
})
await server.listen()
server.printUrls()
