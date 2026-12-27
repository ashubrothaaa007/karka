// Production build, isolated guest, no billable calls. Exercise both directions of travel.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
await mkdir('test-results', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch())
let server
try {
  server = await preview({ preview: { host: '127.0.0.1', port: 4299, open: false } })
  const url = server.resolvedUrls.local[0]
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (route) => {
    const r = route.request()
    if (!r.url().startsWith(url)) {
      errors.push('Unexpected external request')
      return route.abort()
    }
    if (new URL(r.url()).pathname !== '/api/tea') return route.continue()
    assert.equal(r.postDataJSON().action, 'health')
    return route.fulfill({ json: { ready: false } })
  })
  const btn = (name) => page.getByRole('button', { name, exact: true })
  const click = (name) => btn(name).click()
  const radio = (name) => page.getByRole('radio', { name, exact: true })
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('karka:city:v2')))
  const snap = async (name) => {
    await page.mouse.move(2, 2)
    await page.waitForTimeout(430)
    await page.screenshot({ path: 'test-results/dual-' + name + '.png' })
  }
  const waitCity = async (target) => {
    await page.locator('.k-game[data-course="' + target + '"] .k-world canvas[data-engine]').waitFor()
    await btn('Player progress').waitFor()
    if (await page.locator('.k-city-goal').count()) {
      if (!(await btn('Missions').isVisible())) await click('Open menu')
      await click('Missions')
      await click('Original route')
      await btn('Current mission').waitFor()
    }
    await page
      .getByText(target === 'ta' ? 'A Cup of Tea' : 'One Strong Chai', { exact: true })
      .first()
      .waitFor()
    assert.equal((await state()).course, target)
  }
  const travel = async (language) => {
    await radio(language).check()
    await click('Switch destination')
    await page.locator('.kd-arrival').waitFor()
    await waitCity(language === 'Tamil' ? 'ta' : 'ml')
  }
  const complete = async (id) => {
    const prompt = page.locator('.k-proximity')
    await page.keyboard.down('w')
    await prompt.waitFor()
    await page.keyboard.up('w')
    await page.keyboard.press('e')
    await page.locator('.kc-dialog').waitFor()
    await page
      .locator('.kc-dialog')
      .getByText(id === 'ta' ? 'Mani' : 'Biju', { exact: true })
      .first()
      .waitFor()
    for (let i = 0; i < 4; i++) {
      await click('Use example')
      await click('Send reply')
      await click(i === 3 ? 'Finish mission' : 'Continue conversation')
    }
    await click('Keep exploring')
    await btn('Player progress').waitFor()
    const saved = await state()
    assert.equal(saved.history.length, 4)
    assert.deepEqual(saved.completed, [0])
    assert.deepEqual(saved.discovered, [0])
    assert(saved.history.every((h) => (id === 'ta' ? /[அ-௿]/ : /[അ-ൿ]/).test(h.prompt)))
    return saved
  }
  try {
    await page.goto(url)
    assert.equal(await page.title(), 'KARKA — Don’t just speak. Learn.')
    await page.getByLabel('Display name').fill('Manikandan')
    await click('Let’s explore')
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.getByRole('radio').count(), 10)
    assert(await btn('Continue').isDisabled())
    await radio('Tamil').focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowRight')
    assert(await radio('Malayalam').isChecked())
    await page.keyboard.press('ArrowLeft')
    assert(await radio('Tamil').isChecked())
    for (const [width, height] of [
      [1366, 768],
      [768, 1024],
      [390, 844],
      [320, 568],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height })
      await snap('selection-' + width)
      assert(await page.locator('.kd-sheet').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    }
    await page.setViewportSize({ width: 1500, height: 900 })
    await click('Continue')
    await click('Cap')
    await click('Start exploring')
    await waitCity('ta')
    await snap('chennai')
    const tamil = await complete('ta')
    assert.deepEqual([tamil.xp, tamil.coins], [120, 50])
    await click('Player progress')
    await click('Change Language')
    await btn('Continue learning').waitFor()
    assert(await radio('Tamil').isChecked())
    await snap('switch')
    await travel('Malayalam')
    const fresh = await state()
    assert.deepEqual(
      [fresh.avatar, fresh.xp, fresh.coins, fresh.completed, fresh.history, fresh.target],
      [2, 120, 50, [], [], 0],
    )
    assert.deepEqual(fresh.parked.ta.history, tamil.history)
    await snap('kochi')
    const kochi = await complete('ml')
    assert.deepEqual([kochi.xp, kochi.coins, kochi.conversations], [240, 100, 1])
    await click('Pause and settings')
    await click('Change Language')
    await radio('Tamil').check()
    await snap('switch-both')
    await click('Switch destination')
    await page.locator('.k-proximity').waitFor()
    await page.reload()
    await page.locator('.k-proximity').waitFor()
    const back = await state()
    assert.deepEqual(back.history, tamil.history)
    assert.deepEqual(back.parked.ml.history, kochi.history)
    assert.deepEqual(
      [back.course, back.xp, back.coins, back.conversations, back.target],
      ['ta', 240, 100, 1, 1],
    )
    assert.deepEqual(back.position, fresh.parked.ta.position)
    await click('Player progress')
    await page.locator('.kd-overview').waitFor()
    await snap('progress')
    await click('Change Language')
    await click('Continue learning')
    await page.locator('.k-proximity').waitFor()
    assert.equal((await state()).xp, 240)
    assert.deepEqual(errors, [])
    console.log(
      'PASS keyboard choice, both WebGL cities and first missions, switch from profile and settings, saved location, history, balance and reload',
    )
  } catch (e) {
    await snap('failure')
    console.error('At', (await page.locator('body').innerText()).slice(-360))
    throw e
  }
} finally {
  await browser.close()
  await server?.close()
}
