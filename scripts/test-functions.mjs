// Test the emitted Node ESM entry points, without Vite's .ts resolver.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import ts from 'typescript'

const compilerOptions = JSON.parse(readFileSync('tsconfig.json','utf8')).compilerOptions
const config = ts.convertCompilerOptionsFromJson(compilerOptions, process.cwd())
assert.equal(config.errors.length,0)
assert.equal(config.options.rewriteRelativeImportExtensions,true)
mkdirSync('tmp',{recursive:true})
assert.equal(realpathSync('tmp'),resolve('tmp'))
const root = mkdtempSync(resolve('tmp','server-esm-'))
const emitted = new Set()
function emit(file) {
  assert(file.startsWith(process.cwd()+sep))
  if (emitted.has(file)) return
  emitted.add(file)
  const output = ts.transpileModule(readFileSync(file,'utf8'),{
    fileName:file, compilerOptions:{...config.options,noEmit:false},
  }).outputText
  const dest = resolve(root,file.slice(process.cwd().length+1).replace(/\.ts$/,'.js'))
  mkdirSync(dirname(dest),{recursive:true})
  writeFileSync(dest,output)
  for (const [,name] of output.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
    assert(name.endsWith('.js'), 'An emitted import points to a TypeScript source')
    emit(resolve(dirname(file), name.replace(/\.js$/,'.ts')))
  }
}

const original = globalThis.fetch
let calls = 0
try {
  globalThis.fetch = async () => { calls++; throw Error('Unexpected network request') }
  for (const file of ['api/tea.ts','api/voice-agent.ts']) emit(resolve(file))
  const load = async name => (await import(pathToFileURL(resolve(root,'api',name+'.js')).href)).default
  const gateway = await load('tea')
  const voice = await load('voice-agent')
  const origin = 'https://karka.example'
  const headers = {host:'karka.example',origin,'x-karka-client':'lesson','content-type':'application/json'}
  for (const action of ['health','assistance']) {
    const result = await gateway.fetch(new Request(origin+'/api/tea',{
      method:'POST',headers,body:JSON.stringify({action}),
    }))
    assert.equal(result.status,200)
    assert.deepEqual(await result.json(),action==='health'?{ready:false}:{prism:false,embeddings:false,dictate:false})
  }
  const disabled = await voice.fetch(new Request(origin+'/api/voice-agent?status'))
  assert.equal(disabled.status,503)
  assert.deepEqual(await disabled.json(),{enabled:false})
  assert.equal(calls,0)
  console.log('PASS emitted Node ESM gateways, offline health, assistance and disabled Voice Agents')
} finally {
  globalThis.fetch = original
  assert.equal(realpathSync(root),root)
  assert.equal(dirname(root),resolve('tmp'))
  rmSync(root,{recursive:true,force:true})
}
