import { randomBytes } from 'node:crypto'
import { spawn, spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

// Pass both credentials over stdin, never via Docker arguments or image metadata.
const gateway = randomBytes(32).toString('hex')
const container = 'karka-tea-' + process.pid
const alt = process.argv.includes('--alternate')
const edgePort = alt ? 54330 : 54329
const port = alt ? 5174 : 5173
const endpoint = 'http://127.0.0.1:' + edgePort + '/functions/v1/tea'
const host = '127.0.0.1:' + port
const origin = 'http://' + host
function launch() {
  const key = process.env.SARVAM_API_KEY?.trim()
  delete process.env.SARVAM_API_KEY
  if (!key || /[\r\n]/.test(key)) throw Error('Set the server-only SARVAM_API_KEY before starting voice development.')
  const child = spawn('docker', [
    'run', '--rm', '-i', '--name', container, '-p', '127.0.0.1:' + edgePort + ':9000',
    '--mount', 'type=bind,source=' + resolve('supabase/functions/tea') + ',target=/tea,readonly',
    '--entrypoint', '/bin/sh', 'supabase/edge-runtime:v1.82.0', '-c',
    'read -r SARVAM_API_KEY && read -r KARKA_GATEWAY_TOKEN && export SARVAM_API_KEY KARKA_GATEWAY_TOKEN && exec edge-runtime start --main-service /tea',
  ], { stdio: ['pipe', 'inherit', 'inherit'] })
  child.stdin.on('error', () => {})
  child.stdin.end(key + '\n' + gateway + '\n')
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

const headers = { 'x-karka-token': gateway, 'Content-Type': 'application/json' }
for (let n = 0; ; n++) {
  const response = await fetch(endpoint, { method: 'POST', headers, body: '{"action":"health"}' }).catch(() => null)
  if (response?.ok) break
  if (n >= 240) throw Error('Local Edge Runtime did not become ready.')
  await delay(500)
}

// Only forward required media headers to the local Edge validator.
const { createServer } = await import('vite')
const server = await createServer({
  cacheDir: 'node_modules/.vite-voice-' + port,
  server: { host: '127.0.0.1', port, strictPort: true, cors: false },
  plugins: [{
    name: 'karka-voice',
    configureServer(vite) {
      vite.middlewares.use('/api/tea', async (req, res) => {
        if (req.method !== 'POST' || req.headers.origin !== origin || req.headers.host !== host
          || req.headers['x-karka-client'] !== 'lesson') {
          res.writeHead(403).end()
          return
        }
        const controller = new AbortController()
        res.once('close', () => controller.abort())
        try {
          const type = (req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase()
          const upload = ['image/jpeg', 'image/png', 'application/pdf'].includes(type)
          if (req.headers['content-encoding'] || (!upload && !['audio/wav', 'application/json'].includes(type))) {
            res.writeHead(415, { 'Content-Type': 'application/json' }).end('{"error":"invalid_input"}')
            return
          }
          const forward = { ...headers, 'Content-Type': type }
          if (upload || type === 'audio/wav') {
            const target = req.headers['x-karka-target'] ?? (upload ? '' : 'ml')
            if (!['ml', 'ta', 'hi', 'te', 'kn', 'bn', 'mr', 'gu', 'pa', 'od'].includes(target)
              || (upload && req.headers['x-karka-consent'] !== 'yes')) {
              res.writeHead(400, { 'Content-Type': 'application/json' }).end('{"error":"invalid_input"}')
              return
            }
            forward['x-karka-target'] = target
            if (upload) forward['x-karka-consent'] = 'yes'
          }
          const result = await fetch(endpoint, {
            method: 'POST', headers: forward,
            body: req, duplex: 'half', redirect: 'error', signal: controller.signal,
          })
          const bytes = await result.arrayBuffer()
          res.writeHead(result.status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
            'Server-Timing': result.headers.get('server-timing') ?? '' })
          res.end(Buffer.from(bytes))
        } catch {
          res.writeHead(502).end()
        }
      })
    },
  }],
})
await server.listen()
server.printUrls()
