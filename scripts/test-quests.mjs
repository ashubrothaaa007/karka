// Local browser walkthrough. Guest contexts start from onboarding. Only local
// assets load. Fake media devices and simulated gateway replies cost no credit.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'
import '../supabase/functions/tea/serverMissions.ts'
import { storyMission, storyPapers } from '../supabase/functions/tea/story.ts'
import { weights } from '../supabase/functions/tea/contract.ts'

const directory = 'test-results/quests'
const args = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']
const course = 'ta'
const paper = storyPapers(course)[3]
const ticket = 'local-test.1900000000000.' + 'A'.repeat(43)
const misheard = 'ஒரு தோசை ஒரு டீ'
const order = 'எனக்கு இரண்டு தோசையும் ஒரு டீயும் வேண்டும்.'
const alternative = 'ரெண்டு டீ வேணும்.'
const wave = Buffer.alloc(8044)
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
wave.writeUInt32LE(8000, 40)

function assessment({ target, mission, step, text, history, story }) {
  assert.equal(target, course)
  assert.equal(story, true)
  assert.deepEqual(history, [])
  const scene = storyMission(course, mission)
  const turn = scene.turns[step]
  assert(text === turn.reply.ml || turn.alternatives.includes(text))
  return {
    ...scene.turns[step + 1].owner, intent: 'met', target, learnerMl: text, learnerRoman: '',
    meaningEn: turn.reply.en, explanationEn: turn.tip, vocabularyEn: turn.goal, missingEn: '',
    suggestion: turn.reply.ml, suggestionRoman: turn.reply.roman, suggestionEn: turn.reply.en,
    parts: Object.keys(weights).map(name => ({ name, issue: 'none', reasonEn: 'The wording fits this exchange.' })),
  }
}

async function walkthrough(browser, origin, mobile) {
  const mode = mobile ? 'mobile' : 'desktop'
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: mobile ? 'reduce' : 'no-preference', serviceWorkers: 'block',
  })
  const api = []
  const errors = []
  const button = name => page.getByRole('button', { name, exact: true })
  const press = el => mobile ? el.tap() : el.click()
  const click = name => press(button(name))
  const game = page.locator('.kq')
  const consent = game.getByRole('checkbox')
  const field = label => game.getByLabel(label, { exact: true })
  const count = type => api.filter(name => name === type).length
  const disabled = async name => {
    await button(name).waitFor()
    assert(await button(name).isDisabled(), name + ' must be disabled')
  }
  const shot = async name => {
    await page.waitForTimeout(240)
    const stage = page.locator('.ka-stage')
    assert(await stage.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'stage overflow')
    if (await game.count()) {
      assert(await game.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'card overflow')
    }
    await page.screenshot({ path: directory + '/' + mode + '-' + name + '.png' })
  }
  const finish = async () => {
    await click('Finish challenge')
    await page.getByText('New sticker earned!', { exact: true }).waitFor()
    await click('Back to Mini Games')
  }
  const record = async () => {
    await click('Record')
    await button('Stop').waitFor()
    await page.waitForTimeout(1250)
    await click('Stop')
    await disabled('Transcribe')
    assert(!await consent.isChecked())
  }
  const transcribe = async () => { await consent.check(); await click('Transcribe') }
  const example = async () => { await click('Show example'); await click('Use example') }
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(45000)
  await page.routeWebSocket('**/*', () => {})
  await page.route('**/*', async route => {
    try {
      const req = route.request()
      const url = new URL(req.url())
      assert.equal(url.origin, origin)
      if (req.method() === 'GET' && !url.pathname.startsWith('/api/')) return route.continue()
      assert.equal(req.method(), 'POST')
      assert.equal(url.pathname, '/api/tea')
      const headers = req.headers()
      const type = headers['content-type']
      const body = type === 'application/json' ? req.postDataJSON() : {}
      const action = body.action ?? type
      api.push(action)
      const send = json => route.fulfill({ json })
      if (action === 'health') return send({ ready: !mobile, languageTools: !mobile })
      if (action === 'assistance') return send({ dictate: !mobile, prism: false, embeddings: false })
      assert(!mobile, 'offline activity attempted ' + action)
      if (action === 'audio/x-wav' || action === 'audio/wav') {
        assert.equal(headers['x-karka-target'], course)
        const blob = req.postDataBuffer()
        assert.equal(blob.toString('ascii', 0, 4), 'RIFF')
        assert.equal(blob.readUInt32LE(24), 16000)
        assert(blob.length > 6444)
        if (action === 'audio/wav') {
          assert(!headers['x-karka-purpose'])
          return send({ transcript: alternative })
        }
        assert.equal(headers['x-karka-purpose'], 'diary')
        assert.equal(headers['x-karka-consent'], 'yes')
        if (count(action) === 1) return route.fulfill({ status: 429, json: { error: 'busy' } })
        return send({ text: misheard, degraded: true })
      }
      if (action === 'speak') {
        assert.equal(body.text, storyMission(course, 0).turns[0].reply.ml)
        return send({ audio: wave.toString('base64') })
      }
      if (action === 'conversation') {
        if (count(action) === 1) return send({ story: true, answer: { intent: 'met' } })
        return send({ story: true, answer: assessment(body) })
      }
      if (action === 'image/png') {
        assert.equal(headers['x-karka-consent'], 'yes')
        assert.equal(headers['x-karka-target'], course)
        assert.equal(req.postDataBuffer().readUInt32BE(16), 1400)
        return send({ status: 'pending', ticket })
      }
      if (action === 'scan') {
        assert.equal(body.ticket, ticket)
        return send({ status: 'partial', text: paper.lines[0].native, truncated: false })
      }
      if (action === 'translate') {
        assert.equal(body.text, paper.lines[0].native)
        assert.equal(body.direction, 'toEnglish')
        return send({ translation: paper.lines[0].meaning })
      }
      assert.fail('Unexpected request ' + action)
    } catch (e) {
      errors.push(e.message)
      return route.abort()
    }
  })
  try {
    await page.goto(origin)
    await page.getByLabel('Display name').fill('Maya')
    await click('Let’s explore')
    await click('Travel to Chennai')
    await click('Start exploring')
    await page.locator('.k-hud').waitFor()
    if (!mobile) await button('Voice ready').waitFor()
    if (!await button('Mini Games').isVisible()) await click('Open menu')
    await click('Mini Games')
    await click('Magic Microphone')
    await disabled('Confirm order')
    if (!mobile) {
      await click('Record')
      await button('Stop').waitFor()
      await click('Skip activity')
      await click('Magic Microphone')
      await record()
      assert.equal(count('audio/x-wav'), 0)
      await shot('consent')
      await transcribe()
      await game.getByRole('alert').waitFor()
      await disabled('Transcribe')
      assert(!await consent.isChecked())
      await transcribe()
      assert.equal(await field('Your order').inputValue(), misheard)
      assert.equal(count('audio/x-wav'), 2)
      assert.equal(count('audio/wav') + count('conversation'), 0)
      await shot('review')
    } else {
      await game.getByText(/Voice orders unavailable/).waitFor()
      assert.equal(await button('Record').count(), 0)
      await field('Your order').fill(misheard)
      await click('Confirm order')
      await game.locator('.kq-plate svg').first().waitFor()
      assert.equal(await game.locator('.kq-plate svg').count(), 2)
      assert.equal(await button('Pack a fruit basket').count(), 0)
    }
    await field('Your order').fill(order)
    await click('Confirm order')
    await button('Pack a fruit basket').waitFor()
    assert.equal(await game.locator('.kq-plate svg').count(), 3)
    await page.waitForTimeout(700)
    await shot('magic')
    await click('Pack a fruit basket')
    await example()
    await click('Confirm order')
    await button('Finish challenge').waitFor()
    await page.waitForTimeout(700)
    await shot('fruit')
    await finish()
    console.log(mode, 'Magic Microphone passed')

    await click('Break the Glass')
    await disabled('Check answer')
    await shot('glass')
    await field('Your answer').fill('...')
    await disabled('Check answer')
    if (!mobile) {
      await click('Listen')
      await button('Listen').waitFor()
      await click('Slow')
      await button('Listen').waitFor()
      assert.equal(count('speak'), 1)
      await record()
      assert.equal(count('audio/wav'), 0)
      await transcribe()
      assert.equal(await field('Your answer').inputValue(), alternative)
      assert.equal(count('conversation'), 0)
      await click('Check answer')
      await game.getByRole('alert').waitFor()
      await game.getByText('3 tries before guidance').waitFor()
      assert.equal(await button('Next crystal').count(), 0)
    } else {
      await field('Your answer').fill('one coffee')
      for (let i = 0; i < 3; i++) await click('Check answer')
      await game.getByText('Guided practice').waitFor()
      await shot('guided')
      await click('Use example')
    }
    await click('Check answer')
    await button('Next crystal').waitFor()
    await page.waitForTimeout(1300)
    await shot('cleared')
    await click('Next crystal')
    await example()
    await click('Check answer')
    await finish()
    console.log(mode, 'Break the Glass passed')

    await click('Secret Detective')
    if (!mobile) {
      await disabled('Scan document')
      assert.equal(count('image/png'), 0)
      await shot('scan')
      await consent.check()
      await click('Scan document')
      await disabled('Confirm reviewed text')
      await field('Review extracted text').fill(paper.lines.map(l => l.native).join('\n'))
      await click('Confirm reviewed text')
      assert.equal(count('image/png'), 1)
      await click('Translate clue')
      await game.getByText(/Machine translation/).waitFor()
    } else {
      await click('Use offline clues')
      await click('Market Square')
      await game.getByText(/Look at the highlighted line/).waitFor()
    }
    assert.equal(await button('Next clue').count(), 0)
    await click('Marina Beach')
    await click('Next clue')
    await button('9:15').waitFor()
    await shot('detective')
    await click('9:15')
    await click('Next clue')
    await click('₹15')
    await page.waitForTimeout(620)
    await shot('chest')
    await finish()
    await page.getByText('3/9 stickers').waitFor()
    await click('Close Mini Games')
    if (!await button('Story Mode').isVisible()) await click('Open menu')
    await click('Story Mode')
    await page.getByText(/0 of 6 chapters complete/).waitFor()
    assert.deepEqual(errors, [])
    console.log(mode, 'Secret Detective passed. Story unchanged. Simulated requests', api.join(', '))
  } catch (e) {
    console.error(mode, errors, api, (await page.locator('body').innerText()).slice(-700))
    await page.screenshot({ path: directory + '/' + mode + '-error.png' })
    throw e
  } finally { await page.close() }
}

await mkdir(directory, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args }).catch(() => chromium.launch({ args }))
const server = process.argv.includes('--local') ? null
  : await preview({ preview: { host: '127.0.0.1', port: 4342, open: false } })
const origin = server ? new URL(server.resolvedUrls.local[0]).origin : 'http://127.0.0.1:5174'
try {
  await walkthrough(browser, origin, false)
  await walkthrough(browser, origin, true)
} finally {
  await browser.close()
  await server?.close()
}
