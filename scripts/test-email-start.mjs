// Run against a production build with the fictional origin and public key in docs/EMAIL_AND_TOOLS.md.
// There is no network pass-through. Auth, quota and health are all in-memory.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { resolve, sep } from 'node:path'
import { existsSync } from 'node:fs'
const args = ['--disable-background-networking', '--mute-audio', '--disable-gpu']
let browser, stage = 'browser setup'
try {
  browser = await chromium.launch({ executablePath: process.env.KARKA_TEST_CHROMIUM || undefined, args })
  await checkEmail()
} catch (error) {
  // Browser errors can contain page text, sign-in details and request URLs.
  const line = error?.stack?.match(/test-email-start\.mjs:(\d+):/)?.[1]
  console.error('FAIL email checks at ' + stage + (line ? ' (line ' + line + ')' : '') +
    (error?.name === 'TimeoutError' ? ' timed out' : '') + '. Browser details withheld.')
  process.exitCode = 1
} finally {
  await browser?.close().catch(() => { process.exitCode = 1 })
}

async function checkEmail() {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })
  let errors = 0, blocked = 0
  await context.routeWebSocket('**/*', socket => {
    blocked++
    void socket.close().catch(() => {})
  })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  // Exercise the standard map fallback in headless browsers, independent of GPU support.
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(kind, ...rest) {
      if (/webgl/.test(kind)) return null
      return context.call(this,kind,...rest)
    }
  })
  const signup = 'https://game.invalid'
  let sent = 0, verified = 0, logout = 0
  let rejectLogout = false, limited = '', attempts = 0
  let email = ''
  let sessionHeader = '', snapshot
  const activity = { save: 0, read: 0, translate: 0, upload: 0, scan: 0 }
  const tamil = 'அண்ணா, ஒரு டீ கொடுங்க.'
  const ticket = 'fixture-scan.1900000000000.' + 'A'.repeat(43)
  page.on('pageerror', () => { errors++ })
  const fixture = 'learner@example.com'
  const accounts = new Map([
    [fixture,'learner-a'], ['second@example.com','learner-b'],
    ['queued@example.com','learner-c'], ['copy@example.com','learner-d'],
    ['fresh@example.com','learner-e'], ['unconfirmed@example.com','learner-f'],
    ['anonymous@example.com','learner-g'],
  ])
  const root = resolve('dist')
  const headers = {
    'access-control-allow-origin': signup, 'access-control-allow-headers': '*',
    'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  }
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url')
  await context.route('**/*', route => intercept(route).catch(() => {
    blocked++
    return route.abort().catch(() => {})
  }))
  async function intercept(route) {
    const request = route.request(), url = new URL(request.url())
    const path = url.pathname
    if (url.origin === signup) {
      if (path === '/api/tea') {
        const h = request.headers()
        const upload = h['content-type'] === 'image/png'
        const data = upload ? {action:'upload'} : request.postDataJSON() ?? {}
        if (data.action === 'health') return route.fulfill({json:{ready:true, languageTools:true}})
        if (data.action === 'assistance') return route.fulfill({json:{prism:false, embeddings:false, dictate:false}})
        assert(sessionHeader && h.authorization === sessionHeader && email === fixture)
        if (data.action === 'translate' && data.target === 'ta' && data.text === 'Please give me a tea.') {
          activity.translate++
          return route.fulfill({ json: {translation:tamil} })
        }
        if (upload && h['x-karka-target'] === 'ta' && h['x-karka-consent'] === 'yes') {
          activity.upload++
          return route.fulfill({ json: {status:'pending', ticket} })
        }
        if (data.action === 'scan' && data.target === 'ta' && data.ticket === ticket) {
          activity.scan++
          return route.fulfill({ json: {status:'partial', text:tamil, truncated:false} })
        }
      } else {
        const file = resolve(root, '.' + (path === '/' ? '/index.html' : path))
        if (file.startsWith(root + sep) && existsSync(file)) return route.fulfill({path:file})
        if (path === '/favicon.ico') return route.fulfill({status:204})
      }
    }
    if (url.origin === 'https://offline.invalid') {
      if (request.method() === 'OPTIONS') return route.fulfill({status:204, headers})
      const data = request.postDataJSON() ?? {}
      if (path === '/rest/v1/karka_progress') {
        assert(sessionHeader && request.headers().authorization === sessionHeader && email === fixture)
        if (request.method() === 'GET') {
          assert(url.searchParams.get('user_id') === 'eq.learner-a')
          activity.read++
        } else {
          assert(request.method() === 'POST' && data.user_id === 'learner-a')
          assert(data.snapshot?.version === 1 && data.snapshot.game.name === 'Maya')
          assert(data.snapshot.game.course === 'ta' && !JSON.stringify(data.snapshot).includes(fixture))
          activity.save++
          snapshot = {...data, revision:1, saved_at:new Date().toISOString()}
        }
        const single = request.headers().accept?.includes('vnd.pgrst.object')
        return route.fulfill({headers, json:snapshot ? (single ? snapshot : [snapshot]) : []})
      }
      if (path === '/auth/v1/otp' && data.create_user && accounts.has(data.email) && url.searchParams.get('redirect_to') === signup + '/') {
        attempts++
        if (limited === 'send') return route.fulfill({status:429,headers,json:{message:'Limited'}})
        sent++
        email = data.email
        return route.fulfill({headers, json:{}})
      }
      if (path === '/auth/v1/verify' && data.email === email && data.type === 'email') {
        attempts++
        if (limited === 'verify') return route.fulfill({status:429,headers,json:{message:'Limited'}})
        if (data.token !== '12345678') return route.fulfill({status:403,headers,json:{message:'Invalid code'}})
        verified++
        const now = Math.floor(Date.now()/1000)
        const user = {id: accounts.get(email), email, role:'authenticated', aud:'authenticated',
          is_anonymous: email === 'anonymous@example.com',
          email_confirmed_at: email === 'unconfirmed@example.com' ? null : new Date().toISOString()}
        const access = [
          b64({alg:'HS256',typ:'JWT'}),b64({sub:user.id,iat:now,exp:now+3600,role:user.role}),b64('fixture')
        ].join('.')
        sessionHeader = 'Bearer ' + access
        return route.fulfill({headers,json:{access_token:access, token_type:'bearer', refresh_token:'fixture', expires_in:3600, user}})
      }
      if (path === '/auth/v1/logout' && url.searchParams.get('scope') === 'local') {
        if (rejectLogout) return route.fulfill({status:400,headers,json:{message:'Unable to sign out'}})
        sessionHeader = ''
        logout++
        return route.fulfill({status:204,headers})
      }
    }
    blocked++
    await route.abort()
  }
  const button = name => page.getByRole('button',{name,exact:true})
  const enter = page.getByLabel('Email address')
  const name = page.getByLabel('Display name')
  const otp = page.getByLabel('Email code')
  async function requestCode(address) {
    await enter.waitFor()
    assert.equal(await name.count(), 0)
    assert.equal(await page.locator('input[type=password]').count(),0)
    assert.equal(await page.getByText(/Continue with Google/).count(),0)
    await enter.fill(address)
    await button('Continue').click()
  }
  async function signIn(address, retry = false) {
    await requestCode(address)
    await otp.waitFor()
    assert.equal(await name.count(), 0)
    assert.equal(await page.getByRole('button', {name:/^Resend in /}).isDisabled(),true)
    if (retry) {
      await otp.fill('99999999')
      await button('Verify and continue').click()
      await page.getByRole('alert').waitFor()
      assert.equal(await name.count(),0)
    }
    await otp.fill('12345678')
    await button('Verify and continue').click()
  }
  async function blankProfile(address) {
    await name.waitFor()
    assert.equal(await name.inputValue(),'')
    await page.getByText(address,{exact:true}).waitFor()
  }
  async function openProfile(address) {
    await page.locator('.k-game[data-screen="Explore"]').waitFor({state:'attached',timeout:30000})
    await page.locator('button[aria-label$="and settings"]:visible').first().click()
    await page.getByRole('region',{name:'Account'}).getByText(address).waitFor()
    assert.equal(await name.inputValue(),'Maya')
  }
  async function signOut() {
    await button('Sign out').click()
    await enter.waitFor()
  }
  async function checkLimit() {
    await page.getByRole('alert').filter({hasText:'Too many requests'}).waitFor()
    assert.equal(await page.getByRole('button',{name:/^Try again in /}).isDisabled(),true)
    const before = attempts
    await page.locator('form').evaluate(form => form.requestSubmit())
    assert.equal(attempts,before)
    assert.equal(await name.count(),0)
  }

  stage = 'mobile email and incorrect code'
  await page.goto(signup)
  await enter.waitFor()
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true)
  await signIn(fixture,true)
  await blankProfile(fixture)
  stage = 'profile and city'
  await page.setViewportSize({width:1280,height:800})
  await name.fill('Maya')
  await button('Let’s explore').click()
  await page.getByRole('radio',{name:'Tamil',exact:true}).check({force:true})
  await button('Continue').click()
  await button('Start exploring').click()
  stage = 'account-scoped save and restore'
  await button('Player progress').click()
  await page.getByText('No cloud save yet.').waitFor()
  await button('Save to cloud').click()
  assert.equal(activity.save,0)
  await button('Confirm').click()
  await page.getByText('Saved to your account.').waitFor()
  await button('Refresh').click()
  await button('Restore').click()
  await button('Confirm').click()
  await page.getByText(/Restored cloud progress/).waitFor()
  assert.equal(activity.save,1)
  assert(activity.read >= 2)
  await button('Close progress').click()
  stage = 'authenticated tools and one-file consent'
  await button('Language tools').click()
  const tools = page.getByRole('dialog',{name:'Language tools'})
  await tools.getByLabel('Text to translate').fill('Please give me a tea.')
  await button('Translate').click()
  await tools.getByText(tamil,{exact:true}).waitFor()
  await button('Scan & Learn').click()
  await button('Try sample menu').click()
  await button('Scan page').waitFor()
  assert(await button('Scan page').isDisabled())
  assert.equal(activity.upload,0)
  await tools.getByLabel(/Send this page to Sarvam/).check()
  await button('Scan page').click()
  await tools.getByLabel('Extracted text').waitFor()
  assert.equal(await tools.getByLabel('Extracted text').inputValue(),tamil)
  assert.deepEqual([activity.translate,activity.upload,activity.scan],[1,1,1])
  await button('Close tools').click()
  await openProfile(fixture)
  stage = 'reload'
  await page.reload()
  await openProfile(fixture)
  stage = 'blocked local sign-out'
  rejectLogout = true
  // A real local storage failure should leave the player in control of the
  // current screen and offer a retry. Fail only inside this disposable page.
  await page.evaluate(() => {
    const remove = Storage.prototype.removeItem
    window.restoreRemove = () => { Storage.prototype.removeItem = remove }
    Storage.prototype.removeItem = function (key) {
      if (this === localStorage && key.endsWith('-auth-token')) throw Error('Fixture storage failure')
      return remove.call(this, key)
    }
  })
  await button('Sign out').click()
  await page.getByRole('region',{name:'Account'}).getByRole('alert').waitFor()
  assert.equal(await enter.count(),0)
  assert.equal(await name.inputValue(),'Maya')
  await page.evaluate(() => window.restoreRemove())
  rejectLogout = false
  stage = 'switch accounts and restore original progress'
  await signOut()
  await signIn('second@example.com')
  await blankProfile('second@example.com')
  assert.equal(await page.getByText(fixture).count(),0)
  assert.deepEqual([sent,verified,logout],[2,2,1])
  await signOut()
  await signIn(fixture)
  await openProfile(fixture)
  // Supabase local sign-out removes this device's session before revocation.
  // A server error must not restore access to a previous player's account.
  stage = 'failed remote revocation'
  rejectLogout = true
  const revoked = page.waitForResponse(r => new URL(r.url()).pathname === '/auth/v1/logout'
    && r.request().method() === 'POST')
  await signOut()
  assert.equal((await revoked).status(),400)
  rejectLogout = false
  await page.reload()
  await enter.waitFor()
  assert.equal(await name.count(),0)

  stage = 'queued guest import and sign-out'
  // Seed a fictional device save inside the isolated test origin only.
  await page.evaluate(() => {
    const save = localStorage.getItem('karka:city:v2:user:learner-a')
    if (!save) throw Error('Missing fixture')
    localStorage.setItem('karka:city:v2', save)
  })
  stage = 'offline return without email delivery'
  const beforeOffline = { ...activity, attempts }
  await button('Practise offline').click()
  await page.locator('.k-game[data-screen="Explore"]').waitFor({state:'attached',timeout:30000})
  await button('Offline practice').first().waitFor()
  await button('Language tools').click()
  await page.getByLabel('Text to translate').fill('Please give me a tea.')
  assert(await button('Translate').isDisabled())
  await button('Scan & Learn').click()
  assert.equal(await page.locator('input[type=file]').count(),0)
  await button('Close tools').click()
  await page.locator('button[aria-label$="and settings"]:visible').first().click()
  assert.equal(await name.inputValue(),'Maya')
  assert.equal(await button('Sign out').count(),0)
  await button('Sign in with email').click()
  await enter.waitFor()
  assert.deepEqual({ ...activity, attempts },beforeOffline)
  stage = 'queued guest import and sign-out'
  // Offline movement can change the saved position. Compare the original from here.
  const beforeImport = await page.evaluate(() => localStorage.getItem('karka:city:v2'))
  await signIn('queued@example.com')
  const copy = button('Continue my game')
  await copy.waitFor()
  await page.evaluate(() => new Promise(ready => {
    void navigator.locks.request('karka:import-save', () => new Promise(release => {
      window.releaseImport = release
      ready()
    }))
  }))
  await copy.click()
  assert.equal(await copy.isDisabled(),true)
  await signOut()
  await page.evaluate(async () => {
    window.releaseImport()
    await navigator.locks.request('karka:import-save', () => {})
  })
  assert.equal(await page.evaluate(() => localStorage.getItem('karka:city:v2:imported') === null &&
    localStorage.getItem('karka:city:v2:user:learner-c') === null),true)
  stage = 'decline import and preserve original'
  await signIn('queued@example.com')
  await button('Start a new game').click()
  await blankProfile('queued@example.com')
  await signOut()
  stage = 'explicit one-time import'
  await signIn('copy@example.com')
  await copy.click()
  await openProfile('copy@example.com')
  await signOut()
  assert.equal(await page.evaluate(() => localStorage.getItem('karka:city:v2')),beforeImport)
  stage = 'claimed game stays private during offline practice'
  await button('Practise offline').click()
  await button('Let’s explore').waitFor()
  assert.equal(await name.count(),0)
  assert.equal(await page.getByText('Maya',{exact:true}).count(),0)
  await button('Sign in with email').click()
  await enter.waitFor()
  assert.equal(await page.evaluate(() => localStorage.getItem('karka:city:v2')),beforeImport)
  await signIn('fresh@example.com')
  await blankProfile('fresh@example.com')
  assert.equal(await copy.count(),0)
  await signOut()

  stage = 'send rate limit'
  limited = 'send'
  await requestCode(fixture)
  await checkLimit()
  assert.equal(await otp.count(),0)
  stage = 'verification rate limit'
  await page.reload()
  limited = 'verify'
  await signIn(fixture)
  await checkLimit()
  assert.equal(await page.getByRole('button',{name:/^Resend in /}).isDisabled(),true)
  await button('Change email').click()
  assert.equal(await page.getByRole('button',{name:/^Try again in /}).isDisabled(),true)
  limited = ''

  stage = 'unconfirmed and anonymous sessions'
  for (const address of ['unconfirmed@example.com','anonymous@example.com']) {
    await page.reload()
    await signIn(address)
    await page.getByRole('alert').waitFor()
    assert.equal(await name.count(),0)
    assert.equal(await button('Sign out').count(),0)
    await page.reload()
    await enter.waitFor()
    assert.equal(await name.count(),0)
  }
  stage = 'browser errors and intercepted traffic'
  assert.equal(errors,0)
  assert.equal(blocked,0)
  console.log('PASS mocked email, OTP, profile, city, cloud save and restore, translation, consent and scan, reload, account switching, failed sign-out, imports, throttling and invalid sessions. No unexpected HTTP or WebSocket requests.')
}
