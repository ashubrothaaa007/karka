import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
import '../../supabase/functions/tea/serverMissions.ts'
import { AuthoringError, courseId, failure, workspace } from './local.ts'
import { authoringMicros, reserveAuthoring } from './budget.ts'

// Node 24 runs these helpers directly. Resolve the same extensionless local
// lesson imports as Vite, then unregister before launching the CLI.
async function modules() {
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      const relative = specifier.startsWith('./') || specifier.startsWith('../')
      return next(relative && !/\.[a-z0-9]+$/i.test(specifier) ? specifier + '.ts' : specifier, context)
    },
  })
  try { return await import('./review.ts') }
  finally { hooks.deregister() }
}

function command() {
  if (process.platform !== 'win32') return { program: 'sarvam', prefix: [] }
  // npm creates a .cmd shim on Windows. Invoke the installed JS entry point
  // via Node to keep shell parsing and dynamic command strings out of the path.
  const root = join(process.env.APPDATA ?? '', 'npm', 'node_modules', '@sarvam', 'cli')
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  const bin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin?.sarvam
  if (pkg.name !== '@sarvam/cli' || typeof bin !== 'string' || !/^(?:\.\/)?[\w/-]+\.[cm]?js$/.test(bin))
    throw new AuthoringError('Check the official Windows CLI installation.')
  return { program: process.execPath, prefix: [join(root, bin)] }
}

function cli(args: string[], input = '') {
  const { program, prefix } = command()
  const env: NodeJS.ProcessEnv = { SARVAM_NO_INPUT: '1' }
  // Use the interactive CLI's stored login. Do not forward app secrets,
  // service URL overrides, or the voice backend's API key.
  for (const name of ['PATH','HOME','USERPROFILE','APPDATA','LOCALAPPDATA','SystemRoot','TEMP','TMP','LANG'])
    if (process.env[name]) env[name] = process.env[name]
  return new Promise<string>((resolve, reject) => {
    const fail = () => reject(new AuthoringError('Sarvam CLI unavailable, timed out or refused the operation. Check sign-in and workspace.'))
    const child = execFile(program, [...prefix, '--json', 'agents', ...args], {
      cwd: homedir(), env, windowsHide: true, timeout: 90_000, maxBuffer: 1_000_000, shell: false,
    }, (error, output) => error ? fail() : resolve(output))
    child.stdin?.on('error', fail)
    child.stdin?.end(input)
  })
}

export async function cowork(args: string[]) {
  const [operation, code, approval, confirmation, approvedRun] = args
  // Reject unbounded execution before any workspace, login or CLI access.
  const micros = operation === 'run' ? authoringMicros('cowork') : 0
  const course = courseId(code)
  const { reviewPack, reviewerRevision, reviewReport } = await modules()
  const pack = reviewPack(course)
  if (operation === 'prepare') {
    console.log(pack.message)
    return console.log('Public draft digest ' + pack.revision)
  }
  if (!['inspect','run'].includes(operation) || confirmation !== '--verified-cowork-reviewer')
    throw new AuthoringError('Confirm the reviewer in the Cowork app first. See docs/AUTHORING.md.')
  if (operation === 'inspect' && approval !== pack.revision)
    throw new AuthoringError('Review the exact public draft before inspection.')
  if (operation === 'run' && (approvedRun !== '--approved-single-run' || !/^[a-f0-9]{64}$/.test(approval)))
    throw new AuthoringError('Approval is required for one run.')
  const agent = process.env.KARKA_COWORK_REVIEWER ?? ''
  if (!/^ag_[a-zA-Z0-9_-]{1,100}$/.test(agent)) throw new AuthoringError('Set a verified Cowork reviewer ID locally.')
  const info = JSON.parse(await cli(['get', agent]))
  const settings = JSON.parse(await cli(['settings', 'get', agent]))
  const revision = reviewerRevision(agent, info, settings, pack.revision)
  if (operation === 'inspect') {
    return console.log('Review approval digest ' + revision)
  }
  if (approval !== revision)
    throw new AuthoringError('Request a fresh approval for this reviewer and exact draft.')
  const dir = workspace(course, 'review')
  dir.save(revision + '.requested', 'One review requested. Never retry automatically.')
  await reserveAuthoring('cowork', micros)
  const stream = await cli(['run', agent, '-'], pack.message)
  const { json, report } = reviewReport(course, stream)
  dir.save(revision + '.json', json)
  dir.save(revision + '.txt', report)
  console.log('Draft saved for a regional speaker and editor. No source content changed.')
}
if (import.meta.main) void cowork(process.argv.slice(2)).catch(failure)
