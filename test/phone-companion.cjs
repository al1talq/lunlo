'use strict'

// Real browser and HTTP bridge. Drive Windows observations without opening resources.
const assert = require('node:assert/strict')
const { join } = require('node:path')
const { chromium } = require('playwright')
const { handoff } = require('../apps/desktop/native/handoff.cjs')
const { startPhoneServer } = require('../apps/desktop/native/phone-server.cjs')

async function run() {
  const service = handoff()
  const spaces = [{ name: 'Chemistry', task: 'Review', minutes: 25, resources: [] }]
  service.observe({ spaces })
  const start = () => startPhoneServer({
    host: '127.0.0.1', port: 0, phoneDir: join(__dirname, '../apps/desktop/phone'),
    snapshot: service.snapshot, action: service.action
  })
  let server = await start()
  let browser
  try {
    browser = await chromium.launch()
    const phone = await browser.newPage({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true
    })
    phone.setDefaultTimeout(8000)
    const errors = []
    phone.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('/pair')) errors.push(r.url()) })
    phone.on('pageerror', error => errors.push(error.message))
    await phone.addInitScript(() => {
      const wallClock = Date.now
      Date.now = () => wallClock() + 3600000
    })
    await phone.goto('http://127.0.0.1:' + server.port)
    const wrong = server.code === '00000000' ? '00000001' : '00000000'
    for (let attempt = 1; attempt <= 5; attempt++) {
      await phone.fill('#code', wrong)
      const response = phone.waitForResponse(r => r.url().endsWith('/pair'))
      await phone.tap('#pair button')
      assert.equal((await response).status(), attempt === 5 ? 429 : 401)
    }
    await phone.getByText(/five incorrect codes/i).waitFor()
    assert.equal(await phone.isDisabled('#pair button'), true)
    await server.close()
    server = await start()
    await phone.goto('http://127.0.0.1:' + server.port)
    await phone.fill('#code', server.code)
    await phone.tap('#pair button')
    const capture = async name => {
      await phone.evaluate(() => document.fonts.ready)
      if (process.argv.includes('--capture')) await phone.screenshot({ path: 'build/' + name + '.jpg', quality: 92, animations: 'disabled' })
    }
    const tab = name => phone.getByRole('button', { name, exact: true }).tap()
    await phone.waitForSelector('#spaces')
    assert.equal(await phone.innerText('[role=timer]'), '25:00')
    await capture('Study')
    await tab('Activity')
    assert.equal(await phone.locator('.activity-page h1').innerText(), 'Activity')
    await capture('Activity')
    await tab('PC connected')
    await phone.getByText('Windows PC', { exact: true }).waitFor()
    await capture('Devices')
    await tab('Profile')
    await capture('Profile')
    await phone.tap('.profile-identity')
    await phone.fill('dialog input', 'Alex')
    await phone.tap('dialog button.icy')
    await phone.getByText('Alex', { exact: true }).waitFor()
    await tab('Settings')
    await capture('Settings')
    await phone.getByRole('switch', { name: 'Reduce motion' }).tap()
    assert.equal(await phone.locator('.lunlo-mobile').evaluate(el => el.classList.contains('reduce')), true)
    await tab('Study')
    await tab('Prepare')
    await phone.waitForSelector('#draft')
    assert.equal(service.poll().queued, null)
    await tab('Close')
    await tab('Focus')
    assert.equal(await phone.isVisible('#draft'), false, 'Focus must not open Prepare')
    await phone.getByText('Phone only', { exact: true }).waitFor()
    await phone.waitForFunction(() => document.querySelector('[role=timer]').textContent !== '25:00')
    await tab('Pause')
    await tab('Resume')
    await tab('End focus')
    await tab('End session')
    assert.equal(service.poll().queued, null)
    assert.ok(service.poll().request == null)
    await phone.tap('#spaces')
    await tab('Chemistry')
    await phone.fill('#task', 'Draw water')
    await phone.fill('#minutes', '35')
    const nextRead = () => phone.waitForResponse(r => r.url().endsWith('/state') && r.ok())
    spaces.push({ name: 'Physics', task: 'Read', minutes: 20, resources: [] })
    service.observe({ spaces })
    await nextRead()
    await nextRead()
    assert.equal(await phone.isVisible('#draft'), true, 'unrelated edits must preserve the draft')
    assert.equal(await phone.inputValue('#task'), 'Draw water')
    await phone.locator('#minutes').blur()
    await capture('prepare')
    await phone.tap('#prepare')
    await phone.waitForSelector('#cancel')
    const queued = service.poll().queued
    assert.equal(queued.task, 'Draw water')
    assert.equal(queued.minutes, 35)
    assert.ok(service.claim(queued.id))
    const run = { phoneId: queued.id, results: [{ status: 'opened' }] }
    service.observe({ spaces, mode: 'launch', run })
    await phone.waitForSelector('#start')
    const action = () => phone.waitForResponse(r => r.url().endsWith('/action') && r.ok())
    await Promise.all([action(), phone.tap('#start')])
    const { deadline, type } = service.poll().request
    assert.equal(type, 'start')
    run.deadline = deadline
    service.observe({ spaces, mode: 'focus', run })
    await phone.waitForSelector('#timer')
    assert.match(await phone.innerText('#timer'), /^3[45]:/)
    await capture('focus')
    await phone.context().setOffline(true)
    await phone.waitForSelector('#retry')
    assert.equal(await phone.isDisabled('#end'), true)
    await phone.context().setOffline(false)
    await phone.waitForSelector('#retry', { state: 'hidden' })
    await phone.reload()
    await phone.waitForSelector('#timer')
    assert.equal(service.snapshot().preparation.deadline, deadline)
    assert.equal(await phone.isEnabled('#end'), true)

    await phone.tap('#end')
    await tab('Keep studying')
    assert.equal(service.poll().request, null)
    await phone.tap('#end')
    await Promise.all([action(), tab('End session')])
    assert.equal(service.poll().request.type, 'end')
    service.observe({ spaces, mode: 'complete', run })
    await phone.getByText('Focus complete', { exact: true }).waitFor()
    await phone.waitForFunction(() => JSON.parse(localStorage.getItem('lunlo-companion-v1')).history.filter(item => item.preparationId).length === 1)
    await phone.reload()
    await phone.getByText('Focus complete', { exact: true }).waitFor()
    assert.equal(await phone.evaluate(() => JSON.parse(localStorage.getItem('lunlo-companion-v1')).history.length), 2)
    service.observe({ spaces })
    await phone.tap('#openPrepare')
    assert.equal(await phone.inputValue('#task'), 'Review')
    assert.equal(await phone.inputValue('#minutes'), '25')
    spaces[0].name = 'Biology'
    service.observe({ spaces })
    await phone.waitForSelector('#error')
    assert.equal(await phone.isVisible('#draft'), false)
    assert.match(await phone.innerText('#error'), /changed/)
    assert.equal(service.poll().queued, null)
    await server.close()
    server = await start()
    await phone.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', {
        get() { throw new DOMException('Storage blocked', 'SecurityError') }
      })
    })
    await phone.goto('http://127.0.0.1:' + server.port)
    await phone.fill('#code', server.code)
    await phone.tap('#pair button')
    await phone.waitForSelector('#spaces')
    await phone.waitForSelector('#storageWarning')
    await phone.reload()
    await phone.waitForSelector('#pair button')
    assert.deepEqual(errors, [])
    console.log('PASS Chromium lockout recovery, storage-disabled pairing, phone-only Focus, Prepare, focus, clock skew, offline recovery, reload, early exit and defaults')
  } finally {
    await browser?.close()
    await server.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
