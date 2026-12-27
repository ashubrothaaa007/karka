/**
 * Production client, isolated guests, no provider traffic.
 * Run after building. KARKA_TEST_DIST overrides dist for an isolated build.
 * KARKA_TEST_ORIGIN chooses an explicit HTTPS deployment instead.
 */
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { languages } from '../supabase/functions/tea/languages.ts'

const results = process.env.KARKA_TEST_ORIGIN ? 'test-results/ship/regions' : 'test-results/regions'
const entries = Object.entries(languages)
const hosted = process.env.KARKA_TEST_ORIGIN
const base = hosted && new URL(hosted)
const landmarks = process.argv.includes('--landmarks')
if (landmarks) assert(!base, 'Scenic save fixtures are local only')
if (base) assert(base.protocol === 'https:' && !base.username && !base.password && base.href === base.origin + '/')
await mkdir(results, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch())
let server
try {
  if (!base) server = await preview({
    build: { outDir: process.env.KARKA_TEST_DIST || 'dist' },
    preview: { host: '127.0.0.1', port: 4316, strictPort: true, open: false },
  })
  const origin = base?.origin ?? new URL(server.resolvedUrls.local[0]).origin
  for (const mobile of landmarks ? [false] : process.argv.includes('--mobile') ? [true] : [false, true]) {
    const mode = mobile ? 'mobile' : 'desktop'
    const context = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 860 },
      isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', serviceWorkers: 'block',
    })
    const errors = []
    let checks = 0
    await context.route('**/*', route => {
      const req = route.request()
      const { origin: host, pathname } = new URL(req.url())
      if (host === origin && pathname === '/api/tea') {
        if (req.method() === 'POST' && req.postDataJSON().action === 'health') {
          checks++
          return route.fulfill({ json: { ready: false } })
        }
      } else if (host === origin && !pathname.startsWith('/api/') && req.method() === 'GET') {
        return route.continue()
      }
      errors.push('Unexpected request blocked')
      return route.abort()
    })
    // Observe existing drawing calls, without reading or modifying app state.
    await context.addInitScript(() => {
      const draws = new WeakSet()
      let labels = []
      let atlas
      const original = CanvasRenderingContext2D.prototype.fillText
      CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
        if (this.canvas.width >= 1024 && this.canvas.width === this.canvas.height &&
            this.font.includes('Noto Sans')) {
          if (atlas !== this.canvas) labels = []
          atlas = this.canvas
          if (!labels.includes(text)) labels.push(text)
        }
        return original.call(this, text, ...args)
      }
      const gl = WebGL2RenderingContext.prototype
      const draw = gl.drawElements
      gl.drawElements = function (...args) {
        draws.add(this.canvas)
        return draw.apply(this, args)
      }
      window.hasRendered = canvas => draws.has(canvas)
      window.atlasText = () => [...labels]
    })
    const page = await context.newPage()
    page.setDefaultTimeout(30000)
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)) })
    const heap = process.argv.includes('--heap') && await context.newCDPSession(page)
    if (heap) await heap.send('Performance.enable')
    const touch = mobile && await context.newCDPSession(page)
    const gesture = (type, x = 0, y = 0) => touch.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 0 }],
    })
    const btn = name => page.getByRole('button', { name, exact: true })
    const press = el => mobile ? el.tap() : el.click()
    const click = name => press(btn(name))
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('karka:city:v2')))
    const snap = async name => {
      if (!mobile) await page.mouse.move(2, 2)
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(250)
      await page.screenshot({ path: results + '/' + mode + '-' + name + '.jpg', quality: 89, animations: 'disabled' })
    }
    const ready = async id => {
      const selector = '.k-game[data-course="' + id + '"] .k-world canvas[data-engine]'
      await page.waitForFunction(s => {
        const canvas = document.querySelector(s)
        return canvas && window.hasRendered(canvas)
      }, selector)
      await btn('Player progress').waitFor()
      // On small screens the interaction prompt hides the minimap.
      await page.locator('#k-map').waitFor({ state: 'attached' })
      assert.equal((await state()).course, id)
    }
    const walk = async () => {
      const prompt = page.locator('.k-proximity')
      if (mobile) {
        const stick = page.locator('.k-stick')
        await stick.waitFor()
        const box = await stick.boundingBox()
        const x = box.x + box.width / 2, y = box.y + box.height / 2
        await gesture('touchStart', x, y)
        await gesture('touchMove', x, y - 65)
      } else await page.keyboard.down('w')
      try {
        await prompt.waitFor({ timeout: 48000 })
      } finally {
        if (mobile) await gesture('touchEnd')
        else await page.keyboard.up('w')
      }
      await press(prompt.getByRole('button'))
    }
    const choose = async (id, first = false) => {
      if (!first) {
        await click('Player progress')
        await click('Change Language')
      }
      await click('Travel to ' + languages[id].city)
      if (first) {
        await click('Cap')
        await click('Start exploring')
      }
      await ready(id)
      if (first || await page.locator('.k-city-goal').count()) {
        if (!(await btn('Missions').isVisible())) await click('Open menu')
        await click('Missions')
        await click('Original route')
        await btn('Current mission').waitFor()
      }
    }
    const saved = new Map()
    let active = 'welcome'
    try {
      await page.goto(origin + '/')
      await page.getByLabel('Display name').fill('Maya')
      await click('Let’s explore')
      await page.locator('.kd-sheet').waitFor()
      assert.equal(await page.getByRole('radio').count(), 10)
      if (!mobile) await page.setViewportSize({ width: 1500, height: 1024 })
      await snap('selection')
      if (!mobile) await page.setViewportSize({ width: 1440, height: 860 })
      if (landmarks) {
        // Reproduce scenic positions in a separate disposable guest. This
        // visual pass is independent of the movement and save tests below.
        await choose('ta', true)
        const guest = await state()
        await page.addInitScript(() => {
          const snapshot = sessionStorage.getItem('scenic-fixture')
          if (snapshot) localStorage.setItem('karka:city:v2', snapshot)
        })
        const positions = Object.fromEntries(entries.map(([id]) => {
          const x = 32.74
          const [z, targetX, targetZ] = ({
            ta: [-3.6, 41, -26], ml: [27, 45, 15], mr: [26.7, 44, 12],
            bn: [30, 48, -9], gu: [19, 46, -10],
          })[id] ?? [-31.5, 46, -12]
          const yaw = Math.atan2(x - targetX, z - targetZ)
          return [id, { ...guest.parked.ml, position: { x, z, yaw }, target: id === 'mr' ? 7 : 6 }]
        }))
        const { ta, ...parked } = positions
        await page.evaluate(save => sessionStorage.setItem('scenic-fixture', JSON.stringify(save)),
          { ...guest, ...ta, parked })
        await page.reload()
        for (const [id, d] of entries) {
          active = id
          if (id === 'ta') await ready(id)
          else await choose(id)
          if (await btn('Collapse navigation').isVisible()) await click('Collapse navigation')
          const mission = page.locator('.k-banner')
          if (await mission.getAttribute('aria-expanded') === 'true') await mission.click()
          await page.mouse.move(700, 485)
          await page.mouse.down()
          await page.mouse.move(700, 416, { steps: 3 })
          await page.mouse.up()
          await page.waitForTimeout(550)
          await snap(id + '-view')
          assert.deepEqual(errors, [])
          console.log('Scenic fixture', d.city)
        }
        continue
      }
      for (const [id, d] of entries) {
        active = id
        const before = await page.evaluate(() => window.atlasText())
        const started = Date.now()
        await choose(id, !saved.size)
        await page.locator('#k-map').waitFor()
        const initial = await state()
        assert.deepEqual([initial.name, initial.avatar, initial.history, initial.steps[0], initial.live],
          ['Maya', 2, [], 0, false])
        const script = new RegExp('\\p{Script=' + d.script + '}', 'u')
        const font = await page.evaluate(async d => {
          const faces = await document.fonts.load('850 24px "' + d.font + '"', d.native)
          return faces.length > 0 && faces.every(f => f.status === 'loaded')
        }, d)
        assert(font, d.name + ' native font')
        const signs = await page.evaluate(() => window.atlasText())
        assert(signs.some(s => script.test(s) && !before.includes(s)), d.name + ' native signs')
        if (mobile && id === 'ta') {
          const original = page.viewportSize()
          await page.setViewportSize({width:320,height:568})
          await click('Language tools')
          await click('Close tools')
          await page.setViewportSize(original)
        }
        await snap(id + '-city')
        await walk()
        const lines = page.locator('.kc-lines')
        await lines.waitFor()
        assert.match(await lines.locator('.kc-npc b').innerText(), script)
        assert.match(await lines.locator('.kc-you b').innerText(), script)
        await snap(id + '-conversation')
        await click('Use example')
        await click('Send reply')
        await click('Continue conversation')
        await page.waitForFunction(() => JSON.parse(localStorage.getItem('karka:city:v2')).steps[0] === 1)
        await click('Leave conversation')
        if (mobile) await click('Open menu')
        await click('Learning Path')
        await btn('Close learning path').waitFor()
        if (id === 'hi' || id === 'od') await snap(id + '-path')
        await press(page.locator('.kj-node').first())
        await page.getByLabel('Step 1 of 5').waitFor()
        assert.match(await page.locator('.ks-paper').innerText(), script)
        await snap(id + '-lesson')
        await click('Next')
        await page.getByLabel('Step 2 of 5').waitFor()
        await click('Close lesson')
        await page.locator('.k-proximity').waitFor()
        const progress = await state()
        assert(progress.position.z < -4)
        assert.equal(progress.history.length, 1)
        assert(progress.history[0].passed && !progress.history[0].live)
        assert.match(progress.history[0].prompt, script)
        assert(Object.keys(progress.path).length)
        saved.set(id, progress)
        if (heap) {
          await heap.send('HeapProfiler.collectGarbage')
          const {metrics} = await heap.send('Performance.getMetrics')
          const used = metrics.find(m => m.name === 'JSHeapUsedSize')
          console.log('Heap MiB', mode, id, Math.round(used.value / 104857.6) / 10)
        }
        assert.deepEqual(errors, [])
        console.log('PASS', mode, d.city, 'WebGL, native signs & font, movement, NPC and lesson', Date.now() - started, 'ms')
      }
      active = 'restore'
      const last = await state()
      await choose(entries[0][0])
      await page.locator('.k-proximity').waitFor()
      await page.reload()
      await ready(entries[0][0])
      await page.locator('.k-proximity').waitFor()
      const back = await state()
      assert.deepEqual([back.xp, back.coins], [last.xp, last.coins])
      for (const [id, prior] of saved) {
        const next = back.course === id ? back : back.parked[id]
        for (const key of ['steps', 'history', 'position', 'words', 'path']) {
          assert.deepEqual(next[key], prior[key], id + ' ' + key)
        }
      }
      assert(checks > 0)
      assert.deepEqual(errors, [])
      console.log('PASS', mode, '10 city saves after switching and reload, offline health stub only')
    } catch (error) {
      console.error('Failure at', mode, active, errors)
      await snap('failure-' + active).catch(() => {})
      throw error
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
  await server?.close()
}
