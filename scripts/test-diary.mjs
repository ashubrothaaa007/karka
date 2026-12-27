// Serve the static build, intercept all API calls and record only Chrome's test input.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'

const results = 'test-results/diary'
const raw = 'Today I asked for tee.'
const edited = 'Today I learned to ask for tea without sugar.'
const args = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']

async function exercise(browser, origin, mobile) {
  const mode = mobile ? 'mobile' : 'desktop'
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    reducedMotion: 'reduce', hasTouch: mobile, isMobile: mobile, serviceWorkers: 'block',
  })
  page.setDefaultTimeout(30000)
  const errors = []
  let uploads = 0
  let ready = true
  page.on('pageerror', error => errors.push(error.message))
  page.on('requestfailed', request => errors.push(request.failure()?.errorText))
  await page.route('**/*', async route => {
    try {
      const req = route.request()
      const url = new URL(req.url())
      assert.equal(url.origin, origin)
      if (req.method() === 'GET' && !url.pathname.startsWith('/api/')) return route.continue()
      assert.equal(url.pathname, '/api/tea')
      assert.equal(req.method(), 'POST')
      const h = req.headers()
      if (h['content-type'] === 'application/json') {
        const data = req.postDataJSON()
        if (data.action === 'health') return route.fulfill({ json: { ready: false } })
        assert.deepEqual(data, { action: 'assistance' })
        return route.fulfill({ json: { dictate: ready, prism: false, embeddings: false } })
      }
      uploads++
      assert.equal(h['content-type'], 'audio/x-wav')
      assert.equal(h['x-karka-client'], 'lesson')
      assert.equal(h['x-karka-consent'], 'yes')
      assert.equal(h['x-karka-purpose'], 'diary')
      assert.equal(h['x-karka-target'], 'ta')
      const wave = req.postDataBuffer()
      assert.equal(wave.toString('ascii', 0, 4), 'RIFF')
      assert.equal(wave.readUInt32LE(24), 16000)
      assert(wave.length > 6444)
      if (uploads === 1) return route.fulfill({ status: 429, json: { error: 'busy' } })
      return route.fulfill({ json: { text: raw, degraded: !mobile } })
    } catch (e) {
      errors.push(e.message)
      return route.abort()
    }
  })
  await page.addInitScript(() => {
    const acquire = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    let denied = true
    window.tracks = []
    navigator.mediaDevices.getUserMedia = async constraints => {
      if (denied) {
        denied = false
        throw new DOMException('Test permission denied', 'NotAllowedError')
      }
      const stream = await acquire(constraints)
      window.tracks.push(...stream.getTracks())
      return stream
    }
  })
  const button = name => page.getByRole('button', { name, exact: true })
  const press = element => mobile ? element.tap() : element.click()
  const click = name => press(button(name))
  const snap = name => page.screenshot({ path: results + '/' + mode + '-' + name + '.png', animations: 'disabled' })
  const open = async () => {
    await page.locator('#k-map').waitFor()
    await click('Language tools')
    await click('Saved Phrasebook')
    await click('Learning diary')
  }
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('karka:city:v2')))
  const record = () => click('Record note · 15s')
  const release = () => page.waitForFunction(() => window.tracks.length && window.tracks.every(t => t.readyState === 'ended'))
  const area = page.getByRole('region', { name: 'Learning diary' })
  const note = area.getByLabel('Diary note')
  const consent = area.getByRole('checkbox')
  const tools = page.getByRole('dialog', { name: 'Language tools' })
  try {
    await page.goto(origin)
    await page.getByLabel('Display name').fill('Maya')
    await click('Let’s explore')
    await click('Travel to Chennai')
    await click('Start exploring')
    await open()
    const original = await state()

    await record()
    await area.getByText(/No clear recording/).waitFor()
    await note.fill('Discard me')
    await click('Discard note')
    await record()
    await button('Stop recording').waitFor()
    await click('Close learning diary')
    await release()
    assert.equal(uploads, 0)
    await click('Learning diary')
    await record()
    await button('Stop recording').waitFor()
    await page.waitForTimeout(1000)
    await click('Stop recording')
    await release()
    await button('Preview clip').waitFor()
    assert(await button('Send to Sarvam').isDisabled())
    await click('Preview clip')
    await button('Stop preview').waitFor()
    await button('Preview clip').waitFor()
    assert.equal(uploads, 0)
    assert(await tools.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    await snap('consent')
    await press(consent)
    await click('Send to Sarvam')
    await area.getByText(/Couldn’t transcribe/).waitFor()
    assert.equal(uploads, 1)
    assert(await button('Send to Sarvam').isDisabled())
    await press(consent)
    await click('Send to Sarvam')
    await area.getByText(mobile ? /Check the transcript/ : /Only a raw transcript/).waitFor()
    assert.equal(await note.inputValue(), raw)
    assert.equal(await page.evaluate(() => localStorage.getItem('karka:diary:v1:ta')), null)
    await note.fill(edited)
    await click('Save note')
    await area.getByText(edited).waitFor()
    await snap('saved')
    await tools.getByLabel('Learning language').selectOption('hi')
    await click('Learning diary')
    assert.equal(await area.getByText(edited).count(), 0)
    assert.equal(uploads, 2)
    const after = await state()
    for (const key of ['history', 'xp', 'coins', 'completed', 'steps', 'conversations', 'adventure'])
      assert.deepEqual(after[key], original[key], key + ' changed after a diary note')
    assert(!JSON.stringify(after).includes(edited))

    ready = false
    await page.reload()
    await open()
    await area.getByText(edited).waitFor()
    await area.getByText(/Voice notes are unavailable/).waitFor()
    assert.equal(await button('Record note · 15s').count(), 0)
    await click('Delete note')
    await click('Confirm deletion')
    await area.getByText('Note deleted.').waitFor()
    assert.equal(await page.evaluate(() => localStorage.getItem('karka:diary:v1:ta')), null)
    await note.fill('My typed note')
    await click('Save note')
    await area.getByText('My typed note').waitFor()
    assert.equal(uploads, 2)
    assert.deepEqual(errors, [])
    console.log('Diary', mode, 'passed with a test microphone and mocked gateway')
  } catch (error) {
    await snap('failure').catch(() => {})
    console.error({ mode, uploads, errors })
    throw error
  } finally {
    await page.close()
  }
}

await mkdir(results, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args }).catch(() => chromium.launch({ args }))
let server
try {
  server = await preview({
    envDir: false, build: { outDir: process.env.KARKA_TEST_DIST || 'dist' },
    preview: { host: '127.0.0.1', port: 4329, strictPort: true, open: false },
  })
  const origin = new URL(server.resolvedUrls.local[0]).origin
  if (!process.argv.includes('--mobile')) await exercise(browser, origin, false)
  if (!process.argv.includes('--desktop')) await exercise(browser, origin, true)
} finally {
  await browser.close()
  await server?.close()
}
