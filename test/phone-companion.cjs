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
    await phone.tap('#spaces button')
    await phone.fill('#task', 'Draw water')
    await phone.fill('#minutes', '35')
    const nextRead = () => phone.waitForResponse(r => r.url().endsWith('/state') && r.ok())
    spaces.push({ name: 'Physics', task: 'Read', minutes: 20, resources: [] })
    service.observe({ spaces })
    await nextRead()
    await nextRead()
    assert.equal(await phone.isVisible('#draft'), true, 'unrelated edits must preserve the draft')
    assert.equal(await phone.inputValue('#task'), 'Draw water')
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
    await phone.context().setOffline(true)
    await phone.waitForSelector('#retry')
    assert.equal(await phone.isDisabled('#end'), true)
    await phone.context().setOffline(false)
    await phone.waitForSelector('#retry', { state: 'hidden' })
    await phone.reload()
    await phone.waitForSelector('#timer')
    assert.equal(service.snapshot().preparation.deadline, deadline)
    assert.equal(await phone.isEnabled('#end'), true)
    phone.once('dialog', dialog => dialog.dismiss())
    await phone.tap('#end')
    assert.equal(service.poll().request, null)
    phone.once('dialog', dialog => dialog.accept())
    await Promise.all([action(), phone.tap('#end')])
    assert.equal(service.poll().request.type, 'end')
    service.observe({ spaces, mode: 'complete', run })
    await phone.getByText('Focus complete', { exact: true }).waitFor()
    service.observe({ spaces })
    await phone.tap('#spaces button')
    assert.equal(await phone.inputValue('#task'), 'Review')
    assert.equal(await phone.inputValue('#minutes'), '25')
    spaces[0].name = 'Biology'
    service.observe({ spaces })
    await phone.waitForSelector('#spaces button')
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
    await phone.waitForSelector('#spaces button')
    await phone.waitForSelector('#storageWarning')
    await phone.reload()
    await phone.waitForSelector('#pair button')
    assert.deepEqual(errors, [])
    console.log('PASS Chromium lockout recovery, storage-disabled pairing, Prepare, focus, clock skew, offline recovery, reload, early exit and defaults')
  } finally {
    await browser?.close()
    await server.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
