'use strict'

// node test/phone-flow.cjs [integrated checkout]
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const { createRequire } = require('node:module')
const { setTimeout: delay } = require('node:timers/promises')

const root = path.resolve(process.argv[2] || path.join(__dirname, '..'))
const { _electron: electron } = createRequire(path.join(root, 'package.json'))('playwright')
const lesson = 'https://example.invalid/chemistry'

async function walkthrough(app) {
  const page = await app.firstWindow({ timeout: 10000 })
  page.setDefaultTimeout(15000)
  const control = action => page.locator(`[data-act="${action}"]:visible`).last()
  const click = action => control(action).click()
  await app.evaluate(({ shell }) => {
    globalThis.opened = []
    shell.openExternal = async url => { globalThis.opened.push(url) }
  })
  const launches = () => app.evaluate(() => globalThis.opened)

  await click('edit')
  await page.fill('#subject', 'Chemistry')
  await page.fill('#task', 'Review bonds')
  await click('saveSpace')
  await click('resources')
  await click('add')
  await page.fill('#url', lesson)
  await click('register')
  await page.locator('.materialRow').first().waitFor()
  await page.keyboard.press('Escape')
  await click('settings')
  await click('phoneOn')
  await page.locator('#phoneCode').filter({ hasText: /\d{8}/ }).waitFor()
  const code = (await page.innerText('#phoneCode')).trim()
  const url = new URL((await page.innerText('#phoneUrl')).trim())
  assert.ok(/^\d{8}$/.test(code), 'Expected an eight-digit pairing code')
  assert.ok(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname))
  assert.ok(!url.search && !url.hash && !url.username && !url.password)

  let token
  async function request(route, body, expected = 200) {
    const headers = {}
    if (body) headers['Content-Type'] = 'application/json'
    if (token && route !== '/pair') headers.Authorization = 'Bearer ' + token
    const response = await fetch(new URL(route, url), {
      method: body ? 'POST' : 'GET',
      headers,
      body: JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(3000)
    })
    const result = await response.json()
    if (expected === 'error') {
      assert.ok(response.status >= 400 && response.status < 500, route + ' should reject')
      assert.equal(typeof result.error, 'string')
    } else {
      assert.equal(response.status, expected, route)
    }
    return result
  }

  await request('/state', undefined, 401)
  token = (await request('/pair', { code })).token
  assert.ok(typeof token === 'string' && token.length > 0)
  await request('/pair', { code }, 'error')
  await page.keyboard.press('Escape')
  const state = () => request('/state')
  // The renderer polls pending requests and acknowledges them after saving.
  async function waitForStatus(status) {
    const until = Date.now() + 5000
    do {
      const { preparation } = await state()
      if (preparation?.status === status) return preparation
      await delay(100)
    } while (Date.now() < until)
    assert.fail('Timed out waiting for ' + status)
  }
  const snapshot = await state()
  assert.equal(snapshot.version, 1)
  assert.equal(snapshot.preparation, null)
  assert.equal(snapshot.spaces.length, 1)
  const [space] = snapshot.spaces
  assert.equal(space.name, 'Chemistry')
  assert.ok(space.revision)
  assert.ok(!JSON.stringify(snapshot).includes(lesson))

  const prepare = {
    version: 1, type: 'prepare', spaceId: space.id, revision: space.revision,
    task: 'Draw Lewis structures', minutes: 25, replaceId: null
  }
  const queued = (await request('/action', prepare)).preparation
  assert.equal(queued.status, 'queued')
  assert.equal(queued.deadline, null)
  assert.equal(queued.task, prepare.task)
  assert.ok(queued.id)
  const action = (type, expected) => request('/action', { version: 1, type, id: queued.id }, expected)
  await action('start', 'error')
  await request('/action', { ...prepare, task: 'Unconfirmed replacement' }, 'error')
  await control('phoneReady').waitFor()
  assert.deepEqual((await state()).preparation, queued)
  assert.deepEqual(await launches(), [])

  await click('phoneReady')
  await control('continue').and(page.locator(':enabled')).waitFor()
  const ready = await waitForStatus('ready')
  assert.equal(ready.id, queued.id)
  assert.equal(ready.deadline, null)
  assert.deepEqual(await launches(), [lesson])
  await action('cancel', 'error')

  const before = Date.now()
  await action('start')
  const focus = await waitForStatus('focus')
  const started = focus.deadline - prepare.minutes * 60000
  assert.ok(started >= before && started <= Date.now(), 'Expected absolute focus deadline')
  await page.locator('.timer').waitFor()
  assert.deepEqual((await state()).preparation, focus)
  await action('end')
  await waitForStatus('complete')
  await page.locator('.timer').waitFor({ state: 'hidden' })
  assert.deepEqual(await launches(), [lesson])
  await click('settings')
  await click('phoneOff')
  await page.locator('#phoneUrl').waitFor({ state: 'hidden' })
  if (!(await control('phoneOn').isVisible())) await click('settings')
  await control('phoneOn').waitFor()
  console.log('PASS loopback pairing, queue, manual Ready, single mocked launch, focus and early end')
}

async function run() {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'Lunlo-phone-'))
  let app
  try {
    app = await electron.launch({
      cwd: root,
      env: { ...process.env, LUNLO_PHONE_IP: '127.0.0.1' },
      args: ['.', '--user-data-dir=' + profile],
      timeout: 15000
    })
    await walkthrough(app)
  } finally {
    try {
      await app?.close()
    } finally {
      await fs.rm(profile, { recursive: true, force: true, maxRetries: 5 })
    }
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
