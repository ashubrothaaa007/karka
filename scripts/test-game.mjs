// Play against the production build. Route speech requests locally, even if the
// developer has a live server running. No real recordings or billable calls.
import { microphoneArgs } from './test-microphone.mjs'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const args = await microphoneArgs()
const browser = await chromium.launch({ channel: 'chrome', args }).catch(() => chromium.launch({ args }))
let server
try {
  server = await preview({ preview: { host: '127.0.0.1', port: 4297, open: false } })
  const origin = server.resolvedUrls.local[0]
  await mkdir('test-results', { recursive: true })
  for (const mobile of process.argv.includes('--mobile') ? [true] : [false, true]) {
    const viewport = mobile ? { width: 390, height: 844 } : { width: 1500, height: 900 }
    const page = await browser.newPage({ viewport, hasTouch: mobile, isMobile: mobile })
    const errors = []
    let audioPosts = 0
    let healthChecks = 0
    let failedAssessments = 0
    let testMic = false
    page.on('pageerror', (e) => {
      console.error(e.message)
      errors.push(e.message)
    })
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !(testMic && msg.text().includes('502'))) errors.push(msg.text().slice(0, 160))
    })
    await page.route('**/*', async (route) => {
      const request = route.request()
      const url = new URL(request.url())
      if (url.origin !== new URL(origin).origin) {
        errors.push('Unexpected external request')
        return route.abort()
      }
      if (url.pathname !== '/api/tea') return route.continue()
      assert.equal(request.method(), 'POST')
      if (request.headers()['content-type'] === 'audio/wav') {
        assert.ok(testMic)
        audioPosts++
        const body = request.postDataBuffer()
        assert.equal(body.toString('ascii', 0, 4), 'RIFF')
        assert.equal(body.readUInt32LE(24), 16000)
        assert.ok(body.length > 6444)
        // First return an empty transcript, then a valid one on retry.
        return route.fulfill({ json: { transcript: audioPosts === 1 ? '   ' : 'ഒരു ചായ' } })
      }
      const payload = request.postDataJSON()
      if (payload.action === 'health') {
        healthChecks++
        return route.fulfill({ json: { ready: testMic } })
      }
      // Explicitly exercise a failed greeting or coaching request.
      assert.ok(testMic)
      if (payload.action === 'conversation') {
        assert.equal(payload.text, 'ഒരു ചായ വേണം')
        failedAssessments++
      } else assert.equal(payload.action, 'speak')
      return route.fulfill({ status: 502, json: { error: 'invalid_response' } })
    })
    const button = (name) => page.getByRole('button', { name, exact: true })
    const press = (element) => mobile ? element.tap() : element.click()
    const click = (name) => press(button(name))
    const key = (name) => page.keyboard.press(name)
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('karka:city:v2')))
    const snap = async (tag) => {
      await page.waitForTimeout(450)
      await page.screenshot({ path: 'test-results/' + (mobile ? 'mobile-' : 'desktop-') + tag + '.png' })
    }
    const prompt = page.locator('.k-proximity')
    const open = () => (mobile ? click('Talk to Biju') : key('e'))
    const dialog = page.locator('.kc-dialog')
    const feedback = dialog.locator('.kc-feedback')
    const report = dialog.locator('.kc-report')
    await page.goto(origin)
    await page.getByLabel('Display name').waitFor()
    assert.equal(await page.locator('.k-world canvas').count(), 0, 'No default district before selection')
    await snap('welcome')
    await click('Let’s explore')
    await page.getByRole('alert').waitFor()
    await page.getByLabel('Display name').fill('Maya')
    await click('Let’s explore')
    await press(page.getByRole('radio', { name: 'Malayalam', exact: true }))
    await click('Continue')
    await click('Cap')
    await click('10')
    await snap('profile')
    await click('Start exploring')
    await page.locator('.k-world canvas[data-engine]').waitFor()
    await page.locator('#k-map').waitFor()
    await button('Offline practice').waitFor()
    assert.ok(healthChecks > 0)
    if (!(await button('Missions').isVisible())) await click('Open menu')
    await click('Missions')
    await click('Original route')
    await button('Current mission').waitFor()
    const profile = await state()
    assert.deepEqual([profile.name, profile.avatar, profile.dailyGoal, profile.live], ['Maya', 2, 10, false])
    await snap('city')
    await key('e')
    assert.equal(await dialog.count(), 0)
    if (mobile) {
      const session = await page.context().newCDPSession(page)
      const touch = (type, x = 0, y = 0) =>
        session.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 0 }],
        })
      const stick = await page.locator('.k-stick').boundingBox()
      const x = stick.x + stick.width / 2,
        y = stick.y + stick.height / 2
      await touch('touchStart', x, y)
      await touch('touchMove', x, y - 65)
      await prompt.waitFor()
      await touch('touchEnd')
      await touch('touchStart', 110, 335)
      await touch('touchMove', 180, 315)
      await touch('touchEnd')
      await page.waitForFunction(() => JSON.parse(localStorage.getItem('karka:city:v2')).position.yaw !== 0)
    } else {
      await click('Kili’s hints')
      await click('Practise this phrase')
      await page.locator('.ks-rehearsal').waitFor()
      await key('Escape')
      await key('m')
      await page.locator('.k-atlas').waitFor()
      await key('Escape')
      await page.keyboard.down('w')
      await prompt.waitFor()
      await page.keyboard.up('w')
      await page.keyboard.down('s')
      await prompt.waitFor({ state: 'hidden' })
      await page.keyboard.up('s')
      await page.keyboard.down('ArrowUp')
      await prompt.waitFor()
      await page.keyboard.up('ArrowUp')
    }
    await snap('biju')
    await open()
    await button('Use example')
      .waitFor({ timeout: 7000 })
      .catch(async (error) => {
        console.error((await page.locator('body').innerText()).slice(-550))
        await snap('error')
        throw error
      })
    await snap('conversation')
    await dialog.getByText('Scripted practice', { exact: true }).waitFor()
    assert.equal(await button('Record').count(), 0)
    await click('Save vocabulary')
    await button('In vocabulary').waitFor()
    await page.getByLabel('Your reply').fill('bus')
    await click('Send reply')
    await feedback.waitFor()
    assert.equal(await button('Continue conversation').count(), 0)
    await click('Try again')
    await page.getByLabel('Your reply').fill('oru chaya')
    await click('Send reply')
    await feedback.waitFor()
    assert.equal(await feedback.locator('.kc-score').count(), 0)
    await snap('feedback')
    await click('Continue conversation')
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('karka:city:v2')).steps[0] === 1)
    const before = await state()
    await page.reload()
    await prompt.waitFor()
    assert.deepEqual((await state()).position, before.position)
    assert.ok((await state()).words.chaaya)
    for (const start of [1, 0]) {
      await open()
      for (let i = start; i < 4; i++) {
        await click('Use example')
        await click('Send reply')
        await click(i === 3 ? 'Finish mission' : 'Continue conversation')
      }
      await report.waitFor()
      assert.equal(await report.locator('details').count(), start === 1 ? 5 : 4)
      assert.equal(await report.locator('.kc-score').count(), 0)
      if (start === 1) {
        await button('Keep exploring').waitFor()
        await snap('reward')
      }
      await click('Keep exploring')
      const save = await state()
      assert.deepEqual(save.completed, [0])
      assert.deepEqual(save.discovered, [0])
      assert.deepEqual([save.xp, save.coins, save.target], [120, 50, 1])
      assert.equal(save.history.length, start === 1 ? 5 : 9)
      assert.ok(save.history.every((h) => !h.live && !h.spoken && h.score === undefined))
    }
    if (mobile) {
      await click('Open menu')
      await click('Inventory')
    } else await key('i')
    await page.locator('.k-row').first().waitFor()
    await snap('inventory')
    await press(page.locator('.k-row').filter({ hasText: 'Lime tee' }).getByRole('button'))
    await click('Close Inventory')
    await click('Player progress')
    await button('Close progress').waitFor()
    await snap('progress')
    await click('Edit profile')
    assert.equal(await page.getByLabel('Display name').inputValue(), 'Maya')
    await page.getByLabel('Display name').fill('Maya K')
    await click('Save changes')
    await click('Close progress')
    if (!mobile) {
      await key('j')
      await page.getByText('Catch an Auto', { exact: true }).last().waitFor()
      await snap('missions')
      await key('Escape')
    } else await click('Open menu')
    await click('Learning Path')
    await button('Close learning path').waitFor()
    await snap('path')
    const wordsNode = page.locator('.kj-node').first()
    const listeningNode = page.locator('[data-node="listen"] .kj-node').first()
    await press(listeningNode)
    await click('Got it')
    await press(wordsNode)
    await button('Close lesson').waitFor()
    await snap('lesson')
    for (let i = 1; i <= 5; i++) {
      await page.getByLabel('Step ' + i + ' of 5').waitFor()
      await click('Next')
    }
    await click('Back to path')
    await press(listeningNode)
    await button('Close lesson').waitFor()
    await click('Close lesson')
    const previousChecks = healthChecks
    testMic = true
    await page.reload()
    await prompt.waitFor()
    await button('Voice ready').waitFor()
    assert.ok(healthChecks > previousChecks)
    const restored = await state()
    assert.deepEqual([restored.coins, restored.shirt, restored.name, restored.live], [10, 'lime', 'Maya K', testMic])
    assert.equal(restored.path['0.words'], 5)

    // Test the actual MediaRecorder and WAV conversion with Chrome's test
    // input. A rejected model response must not add a learner mistake.
    await open()
    await dialog.getByText('Playback unavailable.', { exact: false }).waitFor()
    const record = async (label) => {
      await click(label)
      await button('Stop').waitFor()
      await page.getByLabel('Microphone waveform').waitFor()
      // Exercise a full two-second browser capture on desktop and touch.
      await page.waitForTimeout(2000)
      await click('Stop')
    }
    const unchanged = async (failure) => {
      assert.equal(await feedback.count(), 0)
      const rejected = await state()
      for (const field of ['history', 'daily', 'steps', 'xp', 'coins', 'conversations'])
        assert.deepEqual(rejected[field], restored[field], failure + ' changed ' + field)
    }
    const input = page.getByLabel('Your reply')
    await record('Record')
    await dialog.getByText('I couldn’t hear you clearly. Let’s try again.').waitFor()
    assert.equal(await input.inputValue(), '')
    assert.equal(audioPosts, 1)
    await unchanged('Empty transcript')
    await record('Retry recording')
    await page.waitForFunction(() => document.querySelector('[aria-label="Your reply"]')?.value === 'ഒരു ചായ')
    assert.equal(audioPosts, 2)
    await input.fill('ഒരു ചായ വേണം')
    await click('Send reply')
    await dialog.getByText('I couldn’t check that reply. Please try again.').waitFor()
    assert.equal(failedAssessments, 1)
    await unchanged('A 502')
    assert.equal(await input.inputValue(), 'ഒരു ചായ വേണം')
    await click('Practise offline')
    await dialog.getByText('Scripted practice', { exact: true }).waitFor()
    assert.equal(await button('Record').count(), 0)
    assert.deepEqual(errors, [])
    await page.close()
    console.log(mobile ? 'Mobile' : 'Desktop', 'passed')
  }
} finally {
  await browser.close()
  await server?.close()
}
