// Offline UI check. Use --public to exercise the published text-only bundle.
import assert from 'node:assert/strict'
import { existsSync, statSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer, preview } from 'vite'

// Check both source and hashed build URLs against the current local exports.
const sources = ['en','ta'].map(lang =>
  new URL('../src/data/narration/chennai-intro-' + lang + '.wav', import.meta.url))
const published = process.argv.includes('--public')
const built = published || process.argv.includes('--built')
const textOnly = published || !sources.some(file => existsSync(file))
const sizes = textOnly ? [] : sources.map(file => statSync(file).size)
const review = process.argv.find(arg => /^--review=review-[\w-]+$/.test(arg))?.slice(9)
const outDir = review ? 'tmp/' + review + '/dist' : published ? 'dist' : 'tmp/kili-browser-check/app'
const welcome = /\/chennai-intro-(en|ta)(?:-[\w-]+)?\.wav$/
const args = ['--mute-audio', '--disable-background-networking']
const browser = await chromium.launch({ channel:'chrome', args }).catch(() => chromium.launch({ args }))
const isolated = { envDir:false, envPrefix:'KARKA_TEST_PUBLIC_ONLY_' }
const settings = { host:'127.0.0.1', port:4353, open:false }
const server = built
  ? await preview({ ...isolated, build:{outDir}, preview:settings })
  : await (await createServer({ ...isolated, server:{...settings, hmr:false} })).listen()
const origin = new URL(server.resolvedUrls.local[0]).origin
try {
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
      viewport:mobile ? {width:390,height:844} : {width:1366,height:800},
      isMobile:mobile, hasTouch:mobile, reducedMotion:'reduce', serviceWorkers:'block',
    })
    const page = await context.newPage()
    const errors = [], requests = [], loaded = {}
    let fail = false
    page.on('pageerror',e => errors.push(e.name))
    await page.routeWebSocket('**/*', socket => {
      // Vite's injected development client tries an HMR handshake at /.
      // Block it too, but flag every other socket, including any in a build.
      const url = new URL(socket.url())
      if (built || url.protocol !== 'ws:' || url.host !== new URL(origin).host
        || url.pathname !== '/' || !url.searchParams.has('token')) errors.push('unexpected WebSocket')
      return socket.close()
    })
    page.on('response', response => {
      const lang = new URL(response.url()).pathname.match(welcome)?.[1]
      if (!lang || !response.ok() || response.request().resourceType() !== 'media') return
      const headers = response.headers()
      loaded[lang] = Number(headers['content-range']?.split('/').at(-1) ?? headers['content-length'])
    })
    await page.route('**/*', async route => {
      const req = route.request(), url = new URL(req.url())
      if (url.origin !== origin) { errors.push('external request'); return route.abort() }
      if (url.pathname === '/api/tea' && req.method() === 'POST' && req.headers()['content-type'] === 'application/json') {
        const body = req.postDataJSON()
        if (body?.action === 'health' && Object.keys(body).length === 1)
          return route.fulfill({json:{ready:false}})
      }
      if (req.method() !== 'GET' || url.pathname.startsWith('/api/')) {
        errors.push('unexpected API request')
        return route.abort()
      }
      if (welcome.test(url.pathname) && req.resourceType() === 'media') {
        requests.push(url.pathname)
        if (fail) return route.abort()
      }
      return route.continue()
    })
    await page.addInitScript(() => {
      // Hold a simulated permission prompt. Never open a real microphone.
      Object.defineProperty(navigator, 'mediaDevices', { value: {
        getUserMedia: () => new Promise((_,reject) => {
          window.denyInput = () => reject(new DOMException('Test denial','NotAllowedError'))
        }),
      } })
      window.clips = []
      window.Audio = class extends Audio {
        constructor(...args) { super(...args); window.clips.push(this) }
      }
      window.currentClip = () => window.clips.find(c => c.src.includes('chennai-intro-') && !c.paused)
    })
    const button = name => page.getByRole('button',{name,exact:true})
    const click = name => mobile ? button(name).tap() : button(name).click()
    const panel = page.getByRole('region',{name:'Chennai introduction'})
    const caption = (lang, text) => panel.locator('.ci-caption[lang="' + lang + '"]').filter({hasText:text}).waitFor()
    const seek = seconds => page.evaluate(seconds => { window.currentClip().currentTime = seconds }, seconds)
    const checkWidth = async () => {
      const layout = await panel.evaluate(el => ({
        overflow: el.scrollWidth - el.clientWidth,
        edge: el.getBoundingClientRect().right - window.innerWidth,
        buttons: [...el.querySelectorAll('button')].map(button => [button.offsetWidth,button.offsetHeight]),
      }))
      assert(layout.overflow <= 1 && layout.edge <= 0 &&
        layout.buttons.every(([w,h]) => w >= 44 && h >= 44), JSON.stringify(layout))
    }
    const listening = lang => page.waitForFunction(lang => {
      const clip = window.currentClip()
      return clip?.src.includes('chennai-intro-' + lang) && Math.abs(clip.duration - 17.568) < .01 && clip.currentTime > .12
    }, lang)
    const silent = () => page.waitForFunction(() => !window.currentClip())
    // Simulate changing voice volume in another tab. Chromium’s --mute-audio
    // alone leaves the in-game voice channel enabled.
    const voiceLevel = voice => page.evaluate(voice => {
      const key = 'karka:sound:v1'
      const sound = JSON.parse(localStorage.getItem(key) || '{}')
      localStorage.setItem(key, JSON.stringify({...sound, voice}))
      window.dispatchEvent(new StorageEvent('storage', {key}))
    }, voice)
    const progress = () => page.evaluate(() => {
      const {course, completed, steps, history, coins, xp, stickers, adventure} =
        JSON.parse(localStorage.getItem('karka:city:v2'))
      return {course, completed, steps, history, coins, xp, stickers, adventure}
    })
    try {
      await page.goto(origin)
      await page.getByLabel('Display name').fill('Tester')
      await click('Let’s explore')
      await click('Travel to Kochi')
      await button('Start exploring').waitFor()
      assert.equal(await panel.count(), 0)
      await page.locator('.kp-back').click()
      await click('Travel to Chennai')
      await panel.waitFor()
      await checkWidth()
      assert.equal(requests.length,0)
      if (textOnly) {
        const read = async () => {
          await panel.waitFor()
          assert.equal(await panel.locator('button').count(), 0)
          await panel.locator('summary').click()
          await panel.locator('details [lang=en]').filter({hasText:/Welcome to Chennai/}).waitFor()
          await panel.locator('details [lang=ta]').filter({hasText:/சென்னை/}).waitFor()
          await checkWidth()
        }
        await read()
        await click('Start exploring')
        await button('Story Mode').or(button('Open menu')).first().waitFor()
        if (!await button('Story Mode').isVisible()) await click('Open menu')
        await click('Story Mode')
        const initial = await progress()
        await read()
        assert.equal(await page.locator('.ka-chapter').count(), 6)
        await click('Close Story Mode')
        await button('Learning Path').or(button('Open menu')).first().waitFor()
        if (!await button('Learning Path').isVisible()) await click('Open menu')
        await click('Learning Path')
        const index = initial.adventure?.active ? 1 : 0
        const words = page.locator('[data-unit="' + index + '"] [data-node="words"] button')
        if (mobile) await words.tap()
        else await words.click()
        await read()
        await panel.getByText(index ? /Find ஆட்டோ/ : /Find தேநீர்/).waitFor()
        assert.deepEqual(await progress(), initial)
        assert.deepEqual(requests, [])
        assert.deepEqual(errors, [])
        console.log('PASS', mobile ? 'mobile' : 'desktop', 'Chennai bilingual arrival, story and lesson with no private media')
        continue
      }
      await click('Play English introduction')
      await listening('en')
      await caption('en','Welcome to Chennai!')
      assert(requests.every(path => path.match(welcome)[1] === 'en'))
      await click('Mute introduction')
      assert(await page.evaluate(() => window.currentClip().muted))
      await seek(6)
      await caption('en','streets of Chennai')
      await click('Pause English introduction')
      await silent()
      await caption('en','streets of Chennai')
      await click('Resume English introduction')
      await listening('en')
      assert(await page.evaluate(() => window.currentClip().currentTime >= 6 && window.currentClip().muted))
      await click('Unmute introduction')
      assert(!await page.evaluate(() => window.currentClip().muted))
      await voiceLevel(0)
      await panel.getByText('Voice muted').waitFor()
      await silent()
      for (const name of ['Resume English introduction','Play Tamil introduction','Restart introduction'])
        assert(await button(name).isDisabled())
      await voiceLevel(100)
      await panel.getByText('Voice muted').waitFor({state:'hidden'})
      await silent()
      await click('Play Tamil introduction')
      await listening('ta')
      await caption('ta','சென்னைக்கு')
      await seek(10.75)
      await caption('ta','தேநீர்')
      await checkWidth()
      assert.equal(await page.evaluate(() => window.clips.filter(c => !c.paused).length),1)
      await click('Restart introduction')
      await listening('ta')
      await caption('ta','சென்னைக்கு')
      await checkWidth()
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
      await silent()
      await click('Resume Tamil introduction')
      await listening('ta')
      await click('Start exploring')
      await silent()
      await button('Story Mode').or(button('Open menu')).first().waitFor()
      if (!await button('Story Mode').isVisible()) await click('Open menu')
      await click('Story Mode')
      await panel.waitFor()
      const initial = await progress()
      assert.equal(initial.course, 'ta')
      assert.equal(await page.locator('.ka-chapter').count(), 6)
      await page.getByText(/0 of 6 chapters complete/).waitFor()
      await panel.locator('summary').click()
      await panel.locator('details [lang=en]').filter({hasText:/Welcome to Chennai/}).waitFor()
      await panel.locator('details [lang=ta]').filter({hasText:/சென்னை/}).waitFor()
      await checkWidth()
      await click('Play Tamil introduction')
      await listening('ta')
      await page.evaluate(() => {
        const clip = window.currentClip()
        clip.currentTime = clip.duration - .2
      })
      await button('Play Tamil introduction').waitFor()
      await silent()
      assert.equal(await panel.locator('.ci-caption').count(),0)
      fail = true
      await click('Play English introduction')
      await panel.getByText(/Couldn’t play/).waitFor()
      fail = false
      await click('Play English introduction')
      await listening('en')
      await click('Close Story Mode')
      await silent()
      await button('Learning Path').or(button('Open menu')).first().waitFor()
      if (!await button('Learning Path').isVisible()) await click('Open menu')
      await click('Learning Path')
      const index = initial.adventure?.active ? 1 : 0
      const words = page.locator('[data-unit="' + index + '"] [data-node="words"] button')
      if (mobile) await words.tap()
      else await words.click()
      await panel.getByText(index ? /Listen for ஆட்டோ/ : /Listen for தேநீர்/).waitFor()
      await checkWidth()
      await click('Play Tamil introduction')
      await listening('ta')
      await seek(6)
      await caption('ta','சாகசப் பயணம்')
      await checkWidth()
      await click('Record & compare')
      await silent()
      await panel.getByText('Finish recording to listen.').waitFor()
      assert(await button('Resume Tamil introduction').isDisabled())
      await page.evaluate(() => window.denyInput())
      await button('Retry recording').waitFor()
      await silent()
      await click('Resume Tamil introduction')
      await listening('ta')
      await click('Next')
      await silent()
      assert.equal(await panel.count(),0)
      await click('Close lesson')
      await button('Mini Games').or(button('Open menu')).first().waitFor()
      if (!await button('Mini Games').isVisible()) await click('Open menu')
      await click('Mini Games')
      await button('Story Cinema').waitFor()
      assert(await button('Story Cinema').isDisabled())
      assert.equal(await panel.count(), 0)
      assert.deepEqual(await progress(), initial)
      assert.deepEqual(errors,[])
      assert.deepEqual([loaded.en,loaded.ta], sizes)
      console.log('PASS', mobile ? 'mobile' : 'desktop', 'Chennai arrival, story and lesson, both WAVs, synced subtitles, mute, simulated mic interruption, cleanup, fallback, unchanged story and no online voice')
    } finally { await context.close() }
  }
} finally {
  await browser.close()
  await server.close()
}
