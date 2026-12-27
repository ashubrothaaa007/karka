// Walk the full first unit against a local production preview, without provider requests.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const courses = [
  {
    course: 'ml', name: 'Malayalam', npc: 'Biju', id: 'kochi-0', script: /\p{Script=Malayalam}/u,
    displayName: 'മനോജ്', secondWord: 'ഒരു', meanings: ['tea', 'one', 'sugar', 'a little', 'how much'],
    opening: 'oru chaya',
    replies: ['ഒരു കടുപ്പമുള്ള ചായ തരാമോ?', 'പഞ്ചസാര കുറച്ച് മതി.', 'എത്ര രൂപയായി?', 'ഇതാ പത്ത് രൂപ. നന്ദി!'],
  },
  {
    course: 'ta', name: 'Tamil', npc: 'Mani', id: 'chennai-0', script: /\p{Script=Tamil}/u,
    displayName: 'மனோஜ்', secondWord: 'சர்க்கரை', meanings: ['tea', 'sugar', 'a little', 'how much', 'thank you'],
    opening: 'ஒரு தேநீர் கொடுங்கள்',
    replies: ['அண்ணா, ஒரு டீ கொடுங்க.', 'சர்க்கரை கொஞ்சம் போதும்.', 'எவ்வளவு ஆச்சு?', 'இந்தாங்க பத்து ரூபாய். நன்றி!'],
  },
]
const sizes = process.argv.includes('--mobile') ? [[390, 844]]
  : process.argv.includes('--desktop') ? [[1366, 768]] : [[1366, 768], [390, 844]]

const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch())
let local
try {
  await mkdir('test-results', { recursive: true })
  local = await preview({ preview: { host: '127.0.0.1', port: 4298, open: false } })
  const origin = local.resolvedUrls.local[0]
  for (const { course, name, npc, id, script, displayName, secondWord, meanings, opening, replies } of courses) {
    if (process.argv.includes(course === 'ta' ? '--malayalam' : '--tamil')) continue
    for (const [width, height] of sizes) {
      const label = name + ' ' + width
      const page = await browser.newPage({
        viewport: { width, height },
        reducedMotion: 'reduce',
        isMobile: width < 600,
        hasTouch: width < 600,
      })
      const errors = []
      page.on('pageerror', (e) => {
        errors.push(e.message)
        console.error('ERROR', e.message)
      })
      page.on('console', (m) => {
        if (m.type() === 'error') console.error('CONSOLE', m.text().slice(0, 100))
      })
      let health = 0
      await page.route('**/*', (r) => {
        const url = new URL(r.request().url())
        if (url.origin !== new URL(origin).origin) {
          errors.push('unexpected external request')
          return r.abort()
        }
        if (url.pathname !== '/api/tea') return r.continue()
        const body = r.request().postDataJSON()
        if (body.action !== 'health') {
          errors.push('unexpected voice endpoint ' + body.action)
          return r.abort()
        }
        health++
        return r.fulfill({ json: { ready: false } })
      })
      page.setDefaultTimeout(30000)
      page.setDefaultNavigationTimeout(45000)
      const button = (name) => page.getByRole('button', { name, exact: true })
      const press = (target) => width < 600 ? target.tap() : target.click()
      const click = (name) => press(button(name))
      const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('karka:city:v2')))
      const snap = async (name) => {
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({ path: 'test-results/path-' + course + '-' + width + '-' + name + '.png' })
      }
      const node = (kind) => page.locator('[data-unit="0"] [data-node="' + kind + '"] button')
      const path = async () => {
        if (!(await button('Learning Path').isVisible())) await click('Open menu')
        await click('Learning Path')
        await node('words').waitFor()
      }
      const fit = async (selector = '.ks-page') => {
        const diff = await page
          .locator(selector)
          .first()
          .evaluate((el) => el.scrollWidth - el.clientWidth)
        assert(diff <= 2, 'unexpected overflow ' + selector + ' ' + diff)
      }
      try {
        await page.goto(origin)
        await page.getByRole('textbox').fill('Manikandan')
        await click('Let’s explore')
        await press(page.getByRole('radio', { name, exact: true }))
        await click('Continue')
        await click('Start exploring')
        await page.locator('#k-map').waitFor()
        await button('Offline practice').waitFor()
        if (!(await button('Missions').isVisible())) await click('Open menu')
        await click('Missions')
        await click('Original route')
        await button('Current mission').waitFor()
        assert.equal((await state()).course, course)
        console.log(label, 'Spawn')
        await path()
        await page.locator('[data-unit="0"] .kj-land').waitFor()
        await fit('.kj-main')
        await snap('journey')
        await press(node('listen'))
        await click('Got it')
        await press(node('words'))
        await click('Next')
        await fit()
        await snap('word')
        await click('Path')
        assert.equal((await state()).path['0.words'], 1)
        await page.reload()
        await page.locator('#k-map').waitFor()
        await path()
        await press(node('words'))
        await page.locator('.ks-script[lang="' + course + '"]').waitFor()
        assert.equal(await page.locator('.ks-script').textContent(), secondWord)
        for (let i = 1; i < 5; i++) await click('Next')
        await click('Listen and understand')
        for (const answer of meanings) {
          await click(answer)
          await click('Next')
        }
        console.log(label, 'Vocabulary verified')
        await click('Build sentences')
        for (const line of replies.slice(0, 2)) {
          for (const token of line.split(' ')) await click(token)
          await click('Continue')
        }
        await click('Practise speaking')
        await page.getByRole('textbox').fill(opening)
        await click('Check reply')
        await fit()
        await snap('feedback')
        await click('Finish practice')
        await click('Meet ' + npc)
        await page.locator('#k-map').waitFor()
        const prompt = page.locator('.k-proximity')
        if (width < 600) {
          const session = await page.context().newCDPSession(page)
          const touch = (type, x = 0, y = 0) =>
            session.send('Input.dispatchTouchEvent', {
              type,
              touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 0 }],
            })
          await page.locator('.k-stick').waitFor()
          const stick = await page.locator('.k-stick').boundingBox()
          const x = stick.x + stick.width / 2,
            y = stick.y + stick.height / 2
          await touch('touchStart', x, y)
          await touch('touchMove', x, y - 65)
          await prompt.waitFor({ timeout: 25000 })
          await touch('touchEnd')
          await click('Talk to ' + npc)
        } else {
          await page.keyboard.down('w')
          await prompt.waitFor()
          await page.keyboard.up('w')
          await page.keyboard.press('e')
        }
        await button('Use example').waitFor()
        console.log(label, 'Reached ' + npc)
        for (let i = 0; i < 4; i++) {
          await click('Use example')
          await click('Send reply')
          await click(i === 3 ? 'Finish mission' : 'Continue conversation')
        }
        await click('Keep exploring')
        const entered = await state()
        assert.deepEqual(entered.completed, [0])
        assert.equal(entered.history.length, 5)
        for (const entry of entered.history) {
          assert.match(entry.prompt, script)
          assert.equal(entry.live, false)
          assert.equal(entry.passed, true)
          assert.equal(entry.score, undefined)
        }
        console.log(label, 'Completed conversation')
        await path()
        await snap('synced')
        await press(node('challenge'))
        for (const line of replies) {
          await press(page.locator('.ks-replies button').filter({ hasText: line }))
          await fit()
          await click('Continue')
        }
        await click('Collect reward')
        await click('Open chest')
        await snap('chest')
        await click('Back to path')
        await press(node('chest'))
        await click('Back to path')
        const g = await state()
        assert.deepEqual(
          [g.xp, g.coins, g.coinsEarned, g.completed.length, g.lessons.length],
          [250, 75, 75, 1, 1],
        )
        assert.equal(g.course, course)
        assert.deepEqual(g.lessons, [id])
        const day = Object.values(g.daily)[0]
        assert.deepEqual([day.sentences, day.words.length, day.conversations, day.challenge], [7, 5, 1, 1])
        await click('Close learning path')
        await click('Player progress')
        await fit()
        await snap('progress')
        await click('Edit profile')
        await page.getByRole('textbox').fill(displayName)
        await click('Save changes')
        await page.reload()
        await prompt.waitFor()
        assert.equal((await state()).name, displayName)
        assert.equal((await state()).xp, 250)
        assert.equal((await state()).course, course)
        assert.deepEqual((await state()).lessons, [id])
        assert(health > 0)
        assert.deepEqual(errors, [])
        console.log(label, 'PASS full journey')
      } catch (e) {
        await snap('error')
        console.error((await page.locator('body').innerText()).slice(0, 950))
        throw e
      } finally {
        await page.close()
      }
    }
  }
} finally {
  await browser.close()
  await local?.close()
}
