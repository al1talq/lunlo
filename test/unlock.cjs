'use strict'
const { _electron: electron } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs/promises')
const os = require('node:os')

async function run() {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'Lunlo-unlock-'))
  const app = await electron.launch({ args: ['.', '--user-data-dir=' + profile] })
  try {
    const p = await app.firstWindow()
    p.setDefaultTimeout(15000)
    const click = a => p.locator('[data-act="' + a + '"]:visible').last().click()
    const unlock = () => app.evaluate(({ powerMonitor }) => {
      powerMonitor.emit('unlock-screen')
      powerMonitor.emit('unlock-screen')
    })
    await app.evaluate(({ shell }) => {
      globalThis.launchCount = 0
      shell.openExternal = async () => { globalThis.launchCount++ }
    })
    const count = () => app.evaluate(() => globalThis.launchCount)
    const arm = async () => {
      await click('queue')
      await click('armQueue')
      await p.waitForSelector('[data-act=cancelQueue]')
    }
    await click('edit')
    await p.fill('#subject', 'Astronomy')
    await p.fill('#task', 'Read about planets')
    await click('saveSpace')
    await click('resources')
    await click('add')
    await p.fill('#url', 'https://example.org/')
    await click('register')
    await arm()
    await click('next')
    await unlock()
    await click('previous')
    assert.equal(await count(), 0)
    await click('resources')
    await arm()
    await unlock()
    await p.waitForSelector('[data-act=continue]:enabled')
    assert.equal(await count(), 1)
    assert.equal(await p.locator('.timer').count(), 0)
    await click('cancelPrep')
    await unlock()
    await click('edit')
    await click('removeSpace')
    await click('clearSpace')
    await p.getByRole('button', { name: 'Create Space', exact: true }).waitFor()
    assert.equal(await count(), 1)
    assert.equal(await p.evaluate(async () => (await window.lunlo.load()).spaces[0].resources.length), 0)
    console.log('PASS simulated unlock, cancellation, duplicate delivery, no timer, clear space')
  } finally {
    await app.close()
    await fs.rm(profile, { recursive: true, force: true, maxRetries: 3 })
  }
}
run().catch(err => { console.error(err); process.exitCode = 1 })
