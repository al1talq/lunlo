'use strict'
// Exercise the packaged binary in its own empty profile, including a restart.
const { chromium } = require('playwright')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const path = require('node:path')
const fs = require('node:fs/promises')
const os = require('node:os')
const assert = require('node:assert/strict')
const delay = require('node:timers/promises').setTimeout

async function run(profile, step) {
  const exe = path.resolve(process.env.LUNLO_EXE || 'dist/win-unpacked/Lunlo.exe')
  const child = spawn(exe, ['--user-data-dir=' + profile, '--remote-debugging-port=0'], { windowsHide: true, stdio: 'ignore' })
  const exit = once(child, 'exit')
  let browser
  try {
    const portFile = path.join(profile, 'DevToolsActivePort')
    let port
    for (let i = 0; i < 100 && child.exitCode == null && !port; i++) {
      await delay(100)
      port = Number((await fs.readFile(portFile, 'utf8').catch(() => '')).split('\n')[0])
    }
    assert.ok(port, 'No test endpoint. Exit code ' + child.exitCode)
    await fs.unlink(portFile)
    browser = await chromium.connectOverCDP('http://127.0.0.1:' + port, { timeout: 8000 })
    const context = browser.contexts()[0]
    const page = context.pages()[0] || await context.waitForEvent('page', { timeout: 8000 })
    page.setDefaultTimeout(15000)
    const errors = []
    page.on('pageerror', err => errors.push(err.message))
    await page.waitForSelector('main h1')
    assert.equal(page.url(), 'lunlo://study/index.html')
    assert.equal(await page.evaluate(() => typeof window.require), 'undefined')
    assert.doesNotMatch(await page.locator('body').innerText(), /phone|cleanup pending|demo/i)
    await step(page, action => page.locator('[data-act="' + action + '"]:visible').last().click())
    assert.deepEqual(errors, [])
    await page.close()
    const result = await Promise.race([exit, delay(6000, null, { ref: false })])
    assert.equal(result?.[0], 0, 'Lunlo did not exit normally')
  } finally {
    await browser?.close()
    if (child.exitCode == null) child.kill()
  }
}

async function test() {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'lunlo-packaged-'))
  let deadline
  await run(profile, async (p, click) => {
    assert.equal(await p.locator('main h1').innerText(), 'Moon')
    await p.waitForSelector('canvas.lit, canvas[hidden]', { state: 'attached' })
    console.log('Renderer:', await p.locator('canvas').getAttribute('class') || 'fallback')
    await click('edit')
    await p.fill('#subject', 'Geography')
    await p.fill('#task', 'Review the map')
    await click('saveSpace')
    await click('resources')
    await click('add')
    await p.fill('#url', 'https://example.org/lesson')
    await click('register')
    await click('map:0')
    await click('forget:0')
    await click('deleteItem:0')
    await click('close')
    await click('enter')
    await p.waitForTimeout(1800)
    await click('ready')
    await p.waitForTimeout(500)
    await click('continue')
    await p.waitForSelector('.timer')
    deadline = await p.evaluate(async () => (await window.lunlo.load()).run.deadline)
    assert.ok(deadline > Date.now())
  })
  await run(profile, async (p, click) => {
    await p.waitForSelector('.timer')
    assert.equal(await p.evaluate(async () => (await window.lunlo.load()).run.deadline), deadline)
    await click('exit')
    await p.fill('#note', 'Next continent')
    await click('end')
    await p.waitForSelector('[data-act=enter]')
    assert.equal(await p.evaluate(async () => (await window.lunlo.load()).spaces[0].note), 'Next continent')
  })
  await fs.rm(profile, { force: true, recursive: true, maxRetries: 3 })
  console.log('PASS packaged workspace, material registration, focus, restart, exit and note')
}
test().catch(error => { console.error(error); process.exitCode = 1 })
