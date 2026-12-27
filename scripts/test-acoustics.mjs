// Isolated Web Audio measurements using the game's source modules and a
// Chromium test microphone. The only network requests allowed are local files.
import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { microphoneArgs } from './test-microphone.mjs'
const args = await microphoneArgs()
const browser = await chromium.launch({ channel: 'chrome', args }).catch(() => chromium.launch({ args }))
const server = await createServer({
  configFile: false, envDir: false, envPrefix: 'KARKA_TEST_PUBLIC_ONLY_',
  optimizeDeps: { noDiscovery: true },
  server: { host: '127.0.0.1', port: 4308, open: false, hmr: false },
})
try {
  await server.listen()
  const url = server.resolvedUrls.local[0]
  const page = await browser.newPage()
  const errors = []
  page.on('response', (r) => {
    if (r.status() >= 400) console.warn('failed response', r.url(), r.status())
  })
  page.on('requestfailed', (r) => console.warn('request failure', r.url(), r.failure()?.errorText))
  page.on('pageerror', (err) => errors.push(err.message))
  await page.route('**/*', (route) => {
    const req = route.request()
    if (!req.url().startsWith(url) || req.method() !== 'GET') {
      errors.push('Unexpected request')
      return route.abort()
    }
    if (req.url() === url + 'sound-lab')
      return route.fulfill({ contentType: 'text/html', body: '<button>Start</button>' })
    return route.continue()
  })
  await page.goto(url + 'sound-lab')
  await page.locator('button').click()
  const clips = (await readdir('public/audio')).filter((f) => f.endsWith('.mp3'))
  const welcome = process.argv.find(arg => /^--welcome=(en|ta)$/.test(arg))?.slice(10)
  const report = await page.evaluate(async ({ files, welcome }) => {
    const { Mixer } = await import('/src/audio/mixer.ts')
    const { subscribeFocus, setVoiceContext, startSpeech, getFocus } = await import('/src/audio/focus.ts')
    const { setSound, subscribeSound } = await import('/src/audio/preferences.ts')
    const { capture } = await import('/src/services/recording.ts')
    const { actor } = await import('/src/world/motion.ts')
    const ctx = new AudioContext()
    await ctx.resume()
    const split = ctx.createChannelSplitter(2)
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (dest, ...args) {
      if (dest === ctx.destination) connect.call(this, split)
      return connect.call(this, dest, ...args)
    }
    const meters = [0, 1].map((side) => {
      const meter = ctx.createAnalyser()
      meter.fftSize = 2048
      split.connect(meter, side)
      return meter
    })
    setSound({ environment: 0, mascot: 0, character: 0 })
    const mix = new Mixer(ctx)
    AudioNode.prototype.connect = connect
    setVoiceContext(ctx)
    const off = [subscribeFocus(() => mix.balance()), subscribeSound(() => mix.balance())]
    const p = actor({ x: 0, z: 0, yaw: 0 })
    const car = { x: -4, z: -1 }
    const camera = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    mix.screen('ta', 'Explore')
    const update = setInterval(() => mix.frame('ta', p, ctx.currentTime, [car], camera), 32)
    const data = new Float32Array(2048)
    async function measure(settle = 450) {
      await sleep(settle)
      const power = [0, 0]
      for (let i = 0; i < 8; i++) {
        for (const [j, meter] of meters.entries()) {
          meter.getFloatTimeDomainData(data)
          for (const x of data) power[j] += x * x
        }
        await sleep(36)
      }
      return power.map((x) => Math.sqrt(x / data.length / 8))
    }
    const left = await measure(980)
    car.x = 4
    const right = await measure()
    camera[10] = -1
    const turned = await measure()
    car.x = 14
    const distant = await measure()
    car.x = 4
    const close = await measure()
    const clip = new Audio(welcome ? '/src/data/narration/chennai-intro-' + welcome + '.wav' : '/audio/boat.mp3')
    const voice = startSpeech(() => clip.pause())
    voice.attach(clip)
    await clip.play()
    const duringPlayback = await measure(155)
    const playing = !clip.paused && clip.currentTime > 0
    const gain = clip.volume
    let stop
    let recording
    const pending = new Promise((resolve, reject) => {
      recording = capture(
        new AbortController().signal,
        (finish) => {
          stop = finish
          resolve()
        },
        () => {},
      )
      recording.catch(reject)
    })
    await pending
    if (!clip.paused || getFocus() !== 'recording') throw Error('Microphone should preempt playback')
    mix.cue('level')
    const duringRecording = await measure(690)
    stop()
    const bytes = (
      await recording.catch((error) => {
        throw Error('Test microphone: ' + error.message)
      })
    ).size
    const resumed = await measure()
    mix.visibility(true)
    await sleep(120)
    const suspended = ctx.state
    mix.visibility(false)
    const visible = await measure(700)
    clearInterval(update)
    // Exercise all local codecs, including assets not in hearing range at spawn.
    let peak = 0,
      decodedBytes = 0
    for (const name of files) {
      const res = await fetch('/audio/' + name)
      if (!res.ok) throw Error('Missing asset ' + name)
      const buffer = await ctx.decodeAudioData(await res.arrayBuffer()).catch((error) => {
        throw Error(name + ' (' + res.headers.get('content-type') + '): ' + error.message)
      })
      const pcm = buffer.getChannelData(0)
      const m = pcm.reduce((v, x) => Math.max(v, Math.abs(x)), 0)
      if (!(m > 0.01 && m < 1)) throw Error('Silent or overloaded clip ' + name)
      peak = Math.max(peak, m)
      decodedBytes += pcm.byteLength
    }
    off.forEach((fn) => fn())
    mix.dispose()
    return {
      left,
      right,
      turned,
      distant,
      close,
      playing,
      gain,
      duringPlayback,
      duringRecording,
      bytes,
      resumed,
      suspended,
      visible,
      decoded: files.length,
      peak,
      decodedBytes,
      sampleRate: ctx.sampleRate,
    }
  }, { files: clips, welcome })
  console.log(report)
  const {
    left,
    right,
    turned,
    distant,
    close,
    playing,
    gain,
    duringPlayback,
    duringRecording,
    bytes,
    resumed,
    suspended,
    visible,
  } = report
  assert(left[0] > left[1] * 2 && right[1] > right[0] * 2 && turned[0] > turned[1] * 2)
  assert(close[0] > 0.00001 && close[0] > 4 * distant[0])
  assert(playing && Math.abs(gain - 0.7) < 0.001 && bytes > 6400)
  assert.deepEqual(duringPlayback, [0, 0])
  assert.deepEqual(duringRecording, [0, 0])
  assert(resumed[0] > 0.00001 && suspended === 'suspended' && visible[0] > 0.00001)
  assert.deepEqual(errors, [])
  console.log('PASS position, camera, attenuation, exclusive playback, test mic, visibility, local decoding')
} finally {
  await browser.close()
  await server.close()
}
