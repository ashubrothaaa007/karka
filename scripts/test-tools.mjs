// Run after building with node scripts/test-tools.mjs [--desktop | --mobile].
// KARKA_TEST_DIST can point at an isolated build. No account or provider is used.
// Only the static client is real. All API traffic is intercepted in this process.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { languages } from '../supabase/functions/tea/languages.ts'

const results = 'test-results/tools'
const tamil = 'அண்ணா, ஒரு டீ கொடுங்க.'
const meaning = 'Please give me a tea.'
const menu = 'ఇడ్లీ ₹80\nదోసె ₹60\nటీ ₹20'
const partial = 'ఇడ్లీ ₹80\n₹60\n₹20'
const translation = 'Idli ₹80\nDosa ₹60\nTea ₹20'
const words = [
  { native: 'ఇడ్లీ', roman: 'idlee', en: 'idli' },
  { native: 'దోసె', roman: 'dose', en: 'dosa' },
  { native: 'టీ', roman: 'tee', en: 'tea' },
]
const study = {
  roman: 'Idlee ₹80\nDose ₹60\nTee ₹20', explanation: 'Tee is the Telugu word for tea.',
  words, choices: ['టీ', 'దోసె', 'ఇడ్లీ'], answer: 'ఇడ్లీ', question: 'Which printed expression means “idli”?',
  practice: { native: 'ఇడ్లీ ఇవ్వండి.', roman: 'Idlee ivvandi.', en: 'Please give me idli.' },
}
const ticket = 'fixture-job.1900000000000.' + 'A'.repeat(43)

// A short silent WAV lets the real browser playback lifecycle finish.
const wave = Buffer.alloc(44 + 8000)
wave.write('RIFF')
wave.writeUInt32LE(wave.length - 8, 4)
wave.write('WAVEfmt ', 8)
wave.writeUInt32LE(16, 16)
wave.writeUInt16LE(1, 20)
wave.writeUInt16LE(1, 22)
wave.writeUInt32LE(16000, 24)
wave.writeUInt32LE(32000, 28)
wave.writeUInt16LE(2, 32)
wave.writeUInt16LE(16, 34)
wave.write('data', 36)
wave.writeUInt32LE(wave.length - 44, 40)

async function exercise(browser, origin, mobile) {
  const mode = mobile ? 'mobile' : 'desktop'
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 860 },
    reducedMotion: 'reduce', isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block',
  })
  const calls = { health: 0, translate: 0, upload: 0, scan: 0, study: 0, speak: 0 }
  const errors = []
  let step = 'guest'
  let rejectUpload = false
  await context.route('**/*', async route => {
    try {
      const req = route.request()
      const url = new URL(req.url())
      assert.equal(url.origin, origin, 'External request blocked')
      if (req.method() === 'GET' && !url.pathname.startsWith('/api/')) return route.continue()
      assert.equal(req.method(), 'POST')
      assert.equal(url.pathname, '/api/tea')
      const headers = req.headers()
      assert.equal(headers['x-karka-client'], 'lesson')
      const send = (json, status = 200) => route.fulfill({ json, status })
      if (headers['content-type'] === 'image/png') {
        calls.upload++
        assert.equal(headers['x-karka-target'], 'te')
        assert.equal(headers['x-karka-consent'], 'yes')
        const png = req.postDataBuffer()
        assert(png.length > 1024 && png.length <= 2097152)
        assert.equal(png.readUInt32BE(), 0x89504e47)
        if (rejectUpload) return send({ error: 'invalid_input' }, 400)
        return send({ status: 'pending', ticket })
      }
      assert.equal(headers['content-type'], 'application/json')
      const data = req.postDataJSON()
      const { action, text, target } = data
      assert(Object.hasOwn(calls, action), 'Unexpected API action')
      calls[action]++
      if (action === 'health') return send({ ready: true, languageTools: true })
      if (action === 'translate') {
        if (target === 'ta') {
          const forward = data.direction === 'fromEnglish'
          assert.equal(text, forward ? meaning : tamil)
          return send({ translation: forward ? tamil : meaning })
        }
        assert.equal(target, 'te')
        assert.equal(data.direction, 'toEnglish')
        assert.equal(text, menu, 'The corrected source must reach translation')
        return send({ translation })
      }
      if (action === 'scan') {
        assert.equal(target, 'te')
        assert.equal(data.ticket, ticket)
        if (calls.scan === 1) return send({ status: 'pending' })
        return send({ status: 'partial', text: partial, truncated: false })
      }
      if (action === 'study') {
        assert.equal(target, 'te')
        assert.equal(text, menu)
        assert.equal(data.translation, translation)
        return send({ study })
      }
      if (action === 'speak') {
        assert(['ta', 'te', 'en'].includes(target))
        assert(text.length > 0 && text.length <= 260)
        return send({ audio: wave.toString('base64') })
      }
      assert.fail('Unexpected request')
    } catch (error) {
      errors.push(error.message)
      await route.abort().catch(() => {})
    }
  })
  // Observe the sample renderer without changing the text or resulting image.
  await context.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.fillText
    const samples = new WeakMap()
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      if (this.canvas.width === 1050 && this.canvas.height === 530) {
        if (!samples.has(this.canvas)) samples.set(this.canvas, [])
        const lines = samples.get(this.canvas)
        lines.push(text)
        window.lastMenu = lines
      }
      return draw.call(this, text, ...args)
    }
  })
  const page = await context.newPage()
  page.setDefaultTimeout(60000)
  page.setDefaultNavigationTimeout(90000)
  page.on('pageerror', error => errors.push(error.message))
  const button = name => page.getByRole('button', { name, exact: typeof name === 'string' })
  const press = element => mobile ? element.tap() : element.click()
  const click = name => press(button(name))
  const snap = async name => {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: results + '/' + mode + '-' + name + '.png', animations: 'disabled' })
  }
  const sampleImages = new Set()
  async function readMenu(preview, code) {
    const data = languages[code]
    await preview.waitFor()
    await page.waitForFunction(
      menu => window.lastMenu?.length === 6 && window.lastMenu[0] === menu[0],
      data.menu,
    )
    const sample = await preview.evaluate(async (image, data) => {
      await image.decode()
      const font = await document.fonts.load('700 60px "' + data.font + '"', data.menu.join(''))
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const ctx = canvas.getContext('2d')
      ctx.drawImage(image, 0, 0)
      const rows = data.menu.map((_, i) => {
        // Count foreground pixels in each printed name, excluding borders/prices.
        const { data } = ctx.getImageData(72, 70 + i * 143, 640, 118)
        let pixels = 0
        for (let i = 0; i < data.length; i += 4) if (data[i] < 70 && data[i + 3] > 200) pixels++
        return pixels
      })
      return {
        width: canvas.width, height: canvas.height, rows, labels: window.lastMenu,
        loaded: font.length > 0 && font.every(face => face.status === 'loaded'),
        png: canvas.toDataURL().split(',')[1],
      }
    }, data)
    assert.equal(sample.width, 1050)
    assert.equal(sample.height, 530)
    assert(sample.loaded, 'Missing font for ' + data.name)
    assert(sample.rows.every(n => n > 90), 'Blank menu item in ' + data.name)
    assert.deepEqual(sample.labels, data.menu.flatMap((label, i) => [label, '₹' + [80, 60, 20][i]]))
    sampleImages.add(sample.png)
    return Buffer.from(sample.png, 'base64')
  }
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('karka:city:v2')))
  const fit = async element => {
    const overflow = await element.evaluate(root => Math.max(
      root.scrollWidth - root.clientWidth,
      document.documentElement.scrollWidth - window.innerWidth,
    ))
    assert(overflow <= 2, mode + ' overflow at ' + step + ': ' + overflow)
  }
  try {
    await page.goto(origin, { waitUntil: 'domcontentloaded' })
    await page.getByLabel('Display name').fill('Maya')
    await click('Let’s explore')
    await click('Travel to Chennai')
    await click('Start exploring')
    await page.locator('#k-map').waitFor()
    if (!(await button('Missions').isVisible())) await click('Open menu')
    await click('Missions')
    await click('Original route')
    await button('Current mission').waitFor()
    assert.equal((await state()).course, 'ta')
    await click('Language tools')

    const tools = page.getByRole('dialog', { name: 'Language tools' })
    const language = tools.getByLabel('Learning language')
    const input = tools.getByLabel('Text to translate')
    const preview = tools.getByAltText('Page to scan')
    const text = s => tools.getByText(s, { exact: true })
    const entry = tools.locator('.ku-entry')
    const practise = async expected => {
      await click('Reveal phrase')
      await tools.locator('.ku-practice').getByText(expected, { exact: true }).waitFor()
      await click('Back to phrase')
    }
    const play = async target => {
      const response = page.waitForResponse(r => {
        if (new URL(r.url()).pathname !== '/api/tea') return false
        const { action, target: course } = r.request().postDataJSON()
        return action === 'speak' && course === target
      })
      await click('Listen')
      await response
      await button('Listen').waitFor()
      assert.equal(await tools.getByText(/Playback unavailable/).count(), 0)
    }

    step = 'Tamil translation and practice'
    assert.equal(await language.inputValue(), 'ta')
    assert.equal(await language.locator('option').count(), 10)
    await input.fill(tamil)
    assert(await button('Translate').isDisabled(), 'English expected first')
    await input.fill(meaning)
    await click('Translate')
    await text(tamil).waitFor()
    await text('Annaa, oru tea kodunga.').waitFor()
    assert(await button('Translate').isDisabled(), 'Prevent duplicate billing')
    await fit(tools)
    await snap('translation')
    await play('ta')
    await click('Save')
    await button('Saved').waitFor()
    assert(await button('Saved').isDisabled())
    await click('Practise')
    await practise(tamil)
    await click('Swap languages')
    assert.equal(await input.inputValue(), tamil)
    await click('Translate')
    await text(meaning).waitFor()
    assert(await button('Saved').isDisabled(), 'Same pair in reverse must not duplicate')
    assert.equal(calls.translate, 2)

    step = 'sample menus'
    await click('Scan & Learn')
    let fixture
    for (const code of Object.keys(languages)) {
      step = 'sample menu ' + code
      await language.selectOption(code)
      await tools.getByRole('heading', { name: 'Read a page in ' + languages[code].name }).waitFor()
      await click('Try sample menu')
      const png = await readMenu(preview, code)
      if (code === 'te') fixture = png
      assert(await button('Scan page').isDisabled(), 'Upload must require consent')
      assert.equal(calls.upload, 0)
      await fit(tools)
      await click('Start over')
    }
    assert.equal(sampleImages.size, 10, 'Each language must have a distinct rendered menu')
    assert(fixture)

    step = 'file validation and consent'
    await language.selectOption('te')
    const file = tools.locator('input[type=file]:not([capture])')
    await file.setInputFiles({ name: 'unsupported.txt', mimeType: 'text/plain', buffer: Buffer.from('fixture') })
    const invalid = tools.getByRole('alert').filter({ hasText: /Choose a PNG/ })
    await invalid.waitFor()
    assert.equal(calls.upload, 0)
    if (mobile) await click('Try sample menu')
    else await file.setInputFiles({ name: 'sample.png', mimeType: 'image/png', buffer: fixture })
    await preview.waitFor()
    await invalid.waitFor({ state: 'detached' })
    await tools.getByText(/Sarvam may retain documents and results\. Its stated default is 45 days\./).waitFor()
    assert(await button('Scan page').isDisabled())
    await fit(tools)
    await snap('consent')
    await press(tools.getByRole('checkbox'))
    step = 'upload failure'
    rejectUpload = true
    await click('Scan page')
    await invalid.waitFor()
    assert.equal(calls.upload, 1)
    assert.equal(calls.scan, 0)

    step = 'retry and correct partial scan'
    rejectUpload = false
    await click('Scan page')
    await tools.getByText(/Some text may be missing/).waitFor()
    const extracted = tools.getByLabel('Extracted text')
    assert.equal(await extracted.inputValue(), partial)
    assert.equal(calls.translate, 2, 'Unconfirmed OCR must not be translated')
    assert.equal(calls.study, 0)
    assert(await button('Translate & learn').isDisabled())
    if (mobile) await click('Use printed sample text')
    else {
      assert.equal(await button('Use printed sample text').count(),0)
      await extracted.fill(menu)
    }
    assert.equal(await extracted.inputValue(),menu)
    await fit(tools)
    await snap('review')
    await click('Translate & learn')
    await text(study.question).waitFor()
    await text(translation).waitFor()
    await text(study.explanation).waitFor()
    assert.equal(calls.translate, 3)
    assert.equal(calls.study, 1)
    step = 'quiz and conversation'
    await click('టీ')
    await tools.getByText(/try another word/).waitFor()
    await click(study.answer)
    await tools.getByText(/That’s right/).waitFor()
    assert(await button(study.answer).isDisabled())
    await tools.locator('.ku-quiz').scrollIntoViewIfNeeded()
    await fit(tools)
    await snap('quiz')
    const roleplay = entry.filter({ hasText: study.practice.native })
    await press(roleplay.getByRole('button', { name: 'Practise', exact: true }))
    await practise(study.practice.native)
    await press(roleplay.getByRole('button', { name: 'Save', exact: true }))
    const word = entry.filter({ has: page.getByText(words[0].native, { exact: true }) })
    await press(word.getByRole('button', { name: 'Save', exact: true }))
    assert.equal(await button('Saved').count(), 2)
    await click('Saved Phrasebook')
    await tools.getByRole('heading', { name: 'Telugu · 2 / 80' }).waitFor()
    await text(study.practice.native).waitFor()
    await text(words[0].native).waitFor()
    await fit(tools)
    await snap('phrasebook')

    step = 'reload and check course isolation'
    await click('Close tools')
    await page.waitForFunction(() => {
      const g = JSON.parse(localStorage.getItem('karka:city:v2') || 'null')
      return g?.phrases?.length === 1 && g.parked?.te?.phrases?.length === 2
    })
    const game = await state()
    assert.equal(game.course, 'ta', 'Changing a tool language must not move the player')
    assert.equal(game.phrases[0].native, tamil)
    assert(!JSON.stringify(game).includes(ticket))
    assert(!JSON.stringify(game).includes('₹29'))
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.locator('#k-map').waitFor()
    await click('Language tools')
    await click('Saved Phrasebook')
    await tools.getByRole('heading', { name: 'Tamil · 1 / 80' }).waitFor()
    await text(tamil).waitFor()
    assert.equal(await entry.count(), 1)
    await language.selectOption('te')
    await tools.getByRole('heading', { name: 'Telugu · 2 / 80' }).waitFor()
    await text(study.practice.native).waitFor()
    await text(words[0].native).waitFor()
    assert.equal(await text(tamil).count(), 0)
    await language.selectOption('hi')
    await text('Your phrasebook is ready').waitFor()
    assert.equal(calls.translate, 3)
    assert(calls.health >= 2)
    assert.equal(calls.upload, 2)
    assert.equal(calls.scan, 2)
    assert.equal(calls.study, 1)
    assert(calls.speak >= 1)
    assert.deepEqual(errors, [])
    console.log('Language tools', mode, sampleImages.size, 'unique menus, mocked requests:', calls)
  } catch (error) {
    await snap('failure').catch(() => {})
    console.error('Language tools failed', { mode, step, calls, errors })
    throw error
  } finally {
    await context.close()
  }
}

await mkdir(results, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch())
let server
try {
  server = await preview({
    envDir: false, build: { outDir: process.env.KARKA_TEST_DIST || 'dist' },
    preview: { host: '127.0.0.1', port: 4320, strictPort: true, open: false },
  })
  const origin = new URL(server.resolvedUrls.local[0]).origin
  if (!process.argv.includes('--mobile')) await exercise(browser, origin, false)
  if (!process.argv.includes('--desktop')) await exercise(browser, origin, true)
} finally {
  await browser.close()
  await server?.close()
}
