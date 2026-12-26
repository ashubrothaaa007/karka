// Explicit, billable smoke test. Uses synthetic speech and keeps audio in memory.
import assert from 'node:assert/strict'
const origin = process.argv.includes('--alternate') ? 'http://127.0.0.1:5174' : 'http://127.0.0.1:5173'
const target = process.argv.includes('--tamil') ? 'ta' : 'ml'
const script = target === 'ta' ? /[\u0b80-\u0bff]/ : /[\u0d00-\u0d7f]/
const other = target === 'ta' ? /[\u0d00-\u0d7f]/ : /[\u0b80-\u0bff]/
console.log('Testing', target + '-IN')
async function call(stage, input) {
  const audio = Buffer.isBuffer(input)
  const start = performance.now()
  const res = await fetch(origin + '/api/tea', {
    method: 'POST', headers: { origin, 'x-karka-client': 'lesson', 'content-type': audio ? 'audio/wav' : 'application/json',
      ...(audio ? { 'x-karka-target': target } : {}) },
    body: audio ? input : JSON.stringify({ ...input, target }), signal: AbortSignal.timeout(32000),
  })
  const data = await res.json()
  console.log(stage, res.status, Math.round(performance.now() - start) + ' ms')
  if (!res.ok) throw Error(data.error)
  return data
}
function wav(data) {
  const bytes = Buffer.from(data.audio, 'base64')
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
  assert.equal(bytes.toString('ascii', 8, 12), 'WAVE')
  assert.ok(bytes.length > 16000 && bytes.subarray(44).some(byte => byte > 32))
  console.log('WAV bytes', bytes.length)
  return bytes
}
const text = target === 'ta' ? 'அண்ணா, ஒரு டீ கொடுங்க.' : 'എനിക്ക് ഒരു ചായ തരാമോ?'
const input = wav(await call('Bulbul sample', { action: 'speak', text }))
const { transcript } = await call('Saaras', input)
assert.match(transcript, target === 'ta' ? /டீ|டி|தேநீர்/ : /ചായ/)
assert.doesNotMatch(transcript, other)
const { answer } = await call('Sarvam 105B', { action: 'conversation', mission: 0, text: transcript, history: [], step: 0, difficulty: 'Beginner' })
assert.equal(answer.intent, 'met')
assert.equal(answer.target, target)
for (const value of [answer.ml, answer.suggestion]) {
  assert.match(value, script)
  assert.doesNotMatch(value, other)
}
assert.equal(answer.parts.length, 5)
assert.equal(answer.score, answer.parts.reduce((sum, part) => sum + part.value, 0))
console.log('Verified transcript, reply script and assessment', answer.score, '/ 100')
wav(await call('Bulbul reply', { action: 'speak', text: answer.ml }))
