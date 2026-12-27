// Local production build and optional read-only, UI-only review server.
// Run from the project root. Never start the voice runner or an authoring job.
import { build, preview } from 'vite'
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import assert from 'node:assert/strict'
import offline from './offline.config.mjs'

for (const envPath of ['supabase/functions/.env', '.env.development.local']) {
  execFileSync('git', ['check-ignore', '-q', '--', envPath], { stdio: 'ignore' })
  assert.equal(execFileSync('git', ['ls-files', '--', envPath]).length, 0)
}
const { envDir, envPrefix } = offline
await mkdir('tmp', { recursive: true })
const root = await mkdtemp(join('tmp', 'review-'))
const outDir = resolve(root, 'dist')
await writeFile(join(root, 'vite.config.mjs'),
  "export default {envDir:false,envPrefix:'KARKA_TEST_PUBLIC_ONLY_'}\n", { flag: 'wx' })
const privateAudio = process.argv.includes('--with-local-wavs')
await build({ envDir, envPrefix, logLevel: 'warn', build: { outDir, emptyOutDir: false },
  define: privateAudio ? { 'import.meta.env.KARKA_WELCOME_DIR': JSON.stringify('/assets/') } : {},
})
if (privateAudio) {
  for (const lang of ['en', 'ta']) {
    const name = 'chennai-intro-' + lang + '.wav'
    const source = 'src/data/narration/' + name
    execFileSync('git', ['check-ignore', '-q', '--', source], { stdio: 'ignore' })
    await copyFile(source, join(outDir, 'assets', name))
  }
}
const files = await readdir(outDir, { recursive: true })
const textAssets = files.filter(path => /\.(?:html|css|m?js|json|map)$/i.test(path))
assert(textAssets.length > 0)
for (const file of files) {
  assert(!/(?:^|[\\/])(?:\.env(?:\.|$)|.*\.(?:key|pem|sqlite))/.test(file), 'Unexpected private file in build')
}
for (const file of textAssets) {
  const source = await readFile(join(outDir, file), 'utf8')
  assert(!/SARVAM_API_KEY|KARKA_AGENT_API_KEY|KARKA_BUDGET_SERVICE_KEY|KARKA_GATEWAY_TOKEN|SUPABASE_SERVICE_ROLE_KEY|BEGIN (?:RSA |EC )?PRIVATE KEY|Got signed URL|Final WebSocket URL/.test(source),
    'Server-only marker in browser output')
}
for (const lang of ['en', 'ta']) {
  const name = 'chennai-intro-' + lang
  const matches = files.filter(f => f.includes(name) && f.endsWith('.wav'))
  if (!privateAudio) {
    assert.equal(matches.length, 0, 'Private audio in public build')
    continue
  }
  assert.equal(matches.length, 1)
  const original = await readFile('src/data/narration/' + name + '.wav')
  assert(original.equals(await readFile(join(outDir, matches[0]))), 'Changed narration asset')
}
console.log('Git ignore and untracked check passed. Server markers absent from', textAssets.length, 'build files.',
  privateAudio ? 'Private review only. Both WAVs exact.' : 'Private WAVs excluded.')
console.log('Isolated project:', relative(process.cwd(), root))
if (process.argv.includes('--serve')) {
  const server = await preview({
    configFile: false, envDir, envPrefix, build: { outDir },
    preview: { host: '127.0.0.1', port: 4377, open: false, headers: {
      'Content-Security-Policy': "connect-src 'self' blob: data:",
      'Referrer-Policy': 'no-referrer',
    } },
    plugins: [{
      name: 'local-review-only',
      configurePreviewServer(server) {
        server.middlewares.use('/api', (_req, res) => {
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify({ ready: false, enabled: false }))
        })
      },
    }],
  })
  console.log('Offline preview only, no account or provider connections:', server.resolvedUrls.local[0])
}
