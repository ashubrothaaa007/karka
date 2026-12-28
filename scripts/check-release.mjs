// Run after pnpm build. This local audit reports paths and rule names only.
// Never open ignored credential files or print matches, request payloads or values.
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

const source = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
  .split('\0').filter(file => file && existsSync(file))
const review = process.argv.find(arg => arg.startsWith('--review='))?.slice(9)
if (review !== undefined && !/^review-[a-zA-Z0-9_-]+$/.test(review)) throw Error('Invalid review folder')
const output = review ? 'tmp/' + review + '/dist' : 'dist'
const dist = readdirSync(output, { recursive: true, encoding: 'utf8' })
  .filter(file => !lstatSync(resolve(output, file)).isDirectory())
  .map(file => 'dist/' + file.replaceAll('\\', '/'))
if (!dist.includes('dist/index.html') || !dist.some(f => f.endsWith('.js'))) throw Error('Run pnpm build before checking the release.')

const publicKeys = new Set(['VITE_SUPABASE_SYNC_ENABLED', 'VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY', 'VITE_SUPABASE_GOOGLE'])
const secrets = ['KARKA_LESSON_API_KEY', 'KARKA_LESSON_GATEWAY_TOKEN', 'KARKA_GATEWAY_TOKEN', 'KARKA_AGENT_API_KEY', 'KARKA_BUDGET_SERVICE_KEY', 'SARVAM_API_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEY']
  .map(name => process.env[name]).filter(value => value && value.length >= 12)
const docker = new Set(readFileSync('.dockerignore', 'utf8').split(/\r?\n/))
function report(file, rule) {
  console.error(file, rule)
  process.exitCode = 1
}

for (const file of [...source, ...dist]) {
  const built = file.startsWith('dist/')
  const client = built || /^(src|public)\//.test(file) || file === 'index.html'
  if (file !== '.env.example' && /(^|\/)(\.env[^/]*|\.npmrc|\.secrets[^/]*|credentials[^/]*|tmp\/.*|.*\.(pem|key|p12|pfx|pdf))$/i.test(file)) {
    report(file, 'private file in release inputs')
    continue
  }
  if (/chennai-intro-(?:en|ta)(?:-[\w-]+)?\.wav$/i.test(file)) report(file, 'private narration export')
  const path = built ? resolve(output,file.slice(5)) : resolve(file)
  if (lstatSync(path).isSymbolicLink()) {
    report(file, 'unexpected symlink')
    continue
  }
  if (/^(src|public)\//.test(file) && !docker.has('!' + file)) report(file, 'not in the Docker build input list')
  if (built && /\.(?:ts|tsx|map|sql)$/i.test(file)) report(file, 'source or database file in browser output')
  if (file === 'scripts/check-release.mjs' || !/\.(?:tsx?|m?js|css|html|json|md|svg|ya?ml|toml|example)$/i.test(file)) continue
  const text = readFileSync(path, 'utf8')
  if (/-----BEGIN (?:\w+ )*PRIVATE KEY-----|\bsb_secret_[\w-]{12,}|\beyJ[\w-]{15,}\.[\w-]{16,}\.[\w-]{10,}/.test(text)
    || /\b(?:KARKA_LESSON_API_KEY|KARKA_LESSON_GATEWAY_TOKEN|SARVAM_API_KEY|KARKA_AGENT_API_KEY|KARKA_BUDGET_SERVICE_KEY|KARKA_GATEWAY_TOKEN|SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY)\s*[:=]\s*["']?[\w-]{20,}/.test(text)
    || secrets.some(secret => text.includes(secret))) report(file, 'possible credential')
  if (!client) continue
  if (/KARKA_LESSON_API_KEY|KARKA_LESSON_GATEWAY_TOKEN|SARVAM_API_KEY|KARKA_AGENT_API_KEY|KARKA_BUDGET_SERVICE_KEY|KARKA_GATEWAY_TOKEN|SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY|KARKA_LANGUAGE_TOOLS|KARKA_ASSISTANCE_MODE|x-karka-assistance|x-karka-language-tools|x-karka-metered-token|x-karka-token|api\.sarvam\.ai|@vercel\/firewall/.test(text)) {
    report(file, 'server-only detail in client')
  }
  if (!built && [...text.matchAll(/\bVITE_[A-Z0-9_]+/g)].some(match => !publicKeys.has(match[0]))) report(file, 'unreviewed public configuration')
  // Only the first exact GoTrue default object in the SDK chunk is exempt.
  // SupabaseClient overrides it with auth/v1 on the configured project URL.
  // Another localhost URL, even on port 9999 in this same file, must fail.
  const browserText = /^dist\/assets\/(?:CloudSave|cloud)-[\w-]+\.js$/.test(file)
    ? text.replace(/\{url:([`"'])http:\/\/localhost:9999\1,storageKey:\1supabase\.auth\.token\1,autoRefreshToken:!0,persistSession:!0,detectSessionInUrl:!0,/, '{')
    : text
  if (/https?:\/\/(?:(?:localhost|127\.0\.0\.1)\b|\[::1\])/i.test(browserText)) report(file, 'loopback URL')
}
if (!process.exitCode) console.log('Release checks passed for', source.length, 'repository files and', dist.length, 'built assets.')
