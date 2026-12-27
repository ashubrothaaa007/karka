// Offline production smoke. Run after pnpm build. No microphone, external
// requests, provider traffic, fake context or changes to production code.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'

// Observe Chromium's real audio graph from its first sample. Parallel analysers
// have no output connection and cannot change the level at the destination.
function observe() {
  const contexts = []
  const analysers = []
  const starts = []
  const loops = new Map()
  const bytes = new WeakMap()
  const names = new WeakMap()
  const attached = new WeakSet()
  const toBuffer = Response.prototype.arrayBuffer
  Response.prototype.arrayBuffer = async function (...args) {
    const buffer = await toBuffer.apply(this, args)
    const name = /\/audio\/([\w-]+)\.mp3/.exec(this.url)?.[1]
    if (name) bytes.set(buffer, name)
    return buffer
  }
  const decode = BaseAudioContext.prototype.decodeAudioData
  BaseAudioContext.prototype.decodeAudioData = function (buffer, ...args) {
    const promise = decode.call(this, buffer, ...args)
    if (bytes.has(buffer))
      promise.then(
        (clip) => names.set(clip, bytes.get(buffer)),
        () => {},
      )
    return promise
  }
  window.AudioContext = new Proxy(AudioContext, {
    construct(target, args) {
      const ctx = Reflect.construct(target, args)
      contexts.push(ctx)
      return ctx
    },
  })
  const connect = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (dest, ...args) {
    const result = connect.call(this, dest, ...args)
    if (dest instanceof AudioDestinationNode && !attached.has(this)) {
      attached.add(this)
      const split = this.context.createChannelSplitter(2)
      connect.call(this, split)
      for (let side = 0; side < 2; side++) {
        const meter = this.context.createAnalyser()
        meter.fftSize = 4096
        connect.call(split, meter, side)
        analysers.push(meter)
      }
    }
    return result
  }
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...args) {
    const result = start.apply(this, args)
    const duration = this.buffer?.duration ?? 0
    const name = names.get(this.buffer) ?? 'buffer-' + duration.toFixed(3)
    starts.push({ name, loop: this.loop, duration })
    if (this.loop) {
      loops.set(this, name)
      this.addEventListener('ended', () => loops.delete(this), { once: true })
    }
    return result
  }
  const samples = new Float32Array(4096)
  let maxPeak = 0
  function measure() {
    let sum = 0
    for (const meter of analysers) {
      if (meter.context.state !== 'running') continue
      meter.getFloatTimeDomainData(samples)
      for (const x of samples) {
        sum += x * x
        maxPeak = Math.max(Math.abs(x), maxPeak)
      }
    }
    return sum / samples.length
  }
  setInterval(measure, 65)
  window.probe = {
    snapshot() {
      return {
        contexts: contexts.map((c) => c.state),
        maxPeak,
        loops: [...loops.values()],
        // The game synthesizes footsteps and short UI sounds into 310 ms
        // buffers. Compare an idle interval to walking with no UI actions.
        short: starts.filter((s) => !s.loop && Math.abs(s.duration - 0.31) < 0.001).length,
        mascot: starts.filter((s) => s.name === 'buffer-0.440').length,
        reward: starts.filter((s) => s.name === 'buffer-0.460').length,
        started: starts.length,
      }
    },
    async level() {
      let energy = 0
      for (let i = 0; i < 12; i++) {
        await new Promise((resolve) => setTimeout(resolve, 42))
        energy += measure()
      }
      return Math.sqrt(energy / 12)
    },
  }
}

async function check(browser, url, mobile) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1250, height: 740 }
  const page = await browser.newPage({
    viewport,
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: 'reduce',
  })
  const errors = []
  const clips = new Set()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 130))
  })
  page.on('response', (r) => {
    const file = /\/audio\/([\w-]+)\.mp3/.exec(r.url())?.[1]
    if (!file) return
    if (!r.ok() || !r.headers()['content-type']?.startsWith('audio/')) errors.push('Missing clip ' + file)
    else clips.add(file)
  })
  await page.route('**/*', (route) => {
    const request = route.request()
    if (request.url().startsWith(url)) {
      if (request.method() === 'GET') return route.continue()
      if (new URL(request.url()).pathname === '/api/tea' && request.postDataJSON().action === 'health')
        return route.fulfill({ json: { ready: false } })
    }
    errors.push('Unexpected network request')
    return route.abort()
  })
  await page.addInitScript(observe)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const press = (item) => (mobile ? item.tap() : item.click())
  const click = (name) => press(button(name))
  const prefs = () => page.evaluate(() => JSON.parse(localStorage.getItem('karka:sound:v1')))
  const snapshot = () => page.evaluate(() => window.probe.snapshot())
  const level = () => page.evaluate(() => window.probe.level())
  const toggle = button('Mute all sounds')
  const settled = async (ms = 740) => {
    await page.waitForTimeout(ms)
    return level()
  }
  async function city(course) {
    await page.locator('.k-game[data-course="' + course + '"] .k-world canvas[data-engine]').waitFor()
    await toggle.waitFor()
    await page.waitForFunction((name) => window.probe.snapshot().loops.includes(name), 'street-' + course)
    assert.equal((await snapshot()).contexts.length, 1)
    assert(clips.has('street-' + course))
  }
  try {
    await page.goto(url)
    const nickname = page.getByLabel('Display name')
    await nickname.waitFor()
    assert.deepEqual((await snapshot()).contexts, [], 'Context before interaction')
    assert.equal(await level(), 0)
    await nickname.fill('Maya')
    await click('Let’s explore')
    await page.getByRole('radio', { name: 'Tamil', exact: true }).check()
    await click('Continue')
    await click('Start exploring')
    await city('ta')
    if (!(await button('Missions').isVisible())) await click('Open menu')
    await click('Missions')
    await click('Original route')
    await button('Current mission').waitFor()
    assert(!clips.has('street-ml'), 'Kochi street loaded in Chennai')
    const initial = await settled()
    assert(initial > 0.00001, 'City mix is silent')
    await press(toggle)
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
    const muted = await settled()
    assert(muted < 0.00001, 'Mute did not silence the mix')
    await press(toggle)
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
    assert((await settled()) > 0.00001, 'Unmute did not restore the mix')

    await click('Pause and settings')
    await press(page.locator('details.kp-sound > summary'))
    await page.locator('.kp-sound').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(350)
    await mkdir('test-results', { recursive: true })
    await page.screenshot({ path: 'test-results/sound-settings-' + (mobile ? 'mobile' : 'desktop') + '.png' })
    const sliders = [
      ['Master Volume', 'master', 70],
      ['Environmental Sounds', 'environment', 25],
      ['Vehicle Sounds', 'vehicles', 30],
      ['Character Sounds', 'character', 35],
      ['Sound Effects', 'effects', 40],
      ['Mascot Sounds', 'mascot', 25],
      ['NPC Voice Volume', 'voice', 100],
    ]
    for (const [label, id, value] of sliders) {
      const range = page.getByRole('slider', { name: label, exact: true })
      assert.equal(await range.inputValue(), String(value))
      await range.press('ArrowLeft')
      assert.equal((await prefs())[id], value - 1)
    }
    await press(page.getByRole('checkbox', { name: 'Mute All', exact: true }))
    const stored = await prefs()
    assert(stored.muted)
    await click('Save changes')
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
    const first = await snapshot()
    assert(first.maxPeak > 0 && first.maxPeak < 1)
    await page.reload()
    await toggle.waitFor()
    assert.deepEqual(await prefs(), stored)
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
    assert.equal(await level(), 0)
    await press(toggle)
    await city('ta')
    assert((await settled()) > 0.00001)

    const beforeIdle = await snapshot()
    await page.waitForTimeout(1200)
    const afterIdle = await snapshot()
    assert.equal(afterIdle.short, beforeIdle.short, 'Footstep-length effects while idle')
    const near = page.locator('.k-proximity')
    await page.keyboard.down('w')
    await near.waitFor()
    await page.keyboard.up('w')
    const walking = await snapshot()
    assert(walking.short >= afterIdle.short + 3, 'No sequence of walking sounds')
    const onStreet = await settled(1180)
    await page.keyboard.press('e')
    await page.locator('.kc-dialog').waitFor()
    const dialog = await settled(1320)
    assert(dialog < onStreet * 0.49, 'Mix was not reduced on entering conversation')
    await click('Leave conversation')
    await near.waitFor()
    const restored = await settled(1100)
    assert(restored > 0.00001 && restored > dialog * 1.6, 'Mix did not recover after leaving')
    // Finish one scripted quest using its real controls and verify the
    // coin/XP reward and Kili layers actually started after the last turn.
    await page.keyboard.press('e')
    for (let i = 0; i < 4; i++) {
      await click('Use example')
      await click('Send reply')
      if (i === 3) {
        const before = await snapshot()
        await click('Finish mission')
        await button('Keep exploring').waitFor()
        await page.waitForTimeout(950)
        const after = await snapshot()
        assert(
          after.reward >= before.reward + 2 && after.mascot > before.mascot,
          'Missing completion or Kili sound',
        )
        await click('Keep exploring')
      } else await click('Continue conversation')
    }
    await click('Pause and settings')
    await click('Change Language')
    await page.getByRole('radio', { name: 'Malayalam', exact: true }).check()
    await click('Switch destination')
    await city('ml')
    assert((await settled(1110)) > 0.00001)
    const end = await snapshot()
    assert(!end.loops.includes('street-ta'), 'Chennai audio leaked into Kochi')
    assert.equal(end.loops.filter((n) => n === 'street-ml').length, 1)
    assert(end.maxPeak < 1 && end.maxPeak > 0)
    assert.deepEqual(end.contexts, ['running'])
    assert.deepEqual(await prefs(), { ...stored, muted: false })
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })))
    await page.waitForFunction(() => window.probe.snapshot().contexts[0] === 'suspended')
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
    assert((await settled(950)) > 0.00001, 'Cached page did not resume')
    assert.deepEqual((await snapshot()).contexts, ['running'])
    // Trigger the lifecycle handler while the JS realm is still observable.
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')))
    await page.waitForFunction(() => {
      const s = window.probe.snapshot()
      return s.loops.length === 0 || s.contexts.every((state) => state === 'closed')
    })
    assert((await settled()) < 0.00001, 'Audio still active after pagehide')
    assert.deepEqual(errors, [])
    console.log(mobile ? 'Phone emulation' : 'Desktop', 'PASS', {
      initial,
      muted,
      onStreet,
      dialog,
      restored,
      peak: Math.max(first.maxPeak, end.maxPeak),
      walkingSources: walking.short - afterIdle.short,
      localClips: [...clips],
    })
  } catch (error) {
    console.error('Audio diagnostic', await snapshot(), [...clips], errors)
    throw error
  } finally {
    await page.close()
  }
}

const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch())
let server
try {
  server = await preview({ preview: { host: '127.0.0.1', port: 4307, open: false } })
  const url = server.resolvedUrls.local[0]
  if (!process.argv.includes('--mobile')) await check(browser, url, false)
  if (!process.argv.includes('--desktop')) await check(browser, url, true)
} finally {
  await browser.close()
  await server?.close()
}
