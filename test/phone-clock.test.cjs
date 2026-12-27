'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')

function phone() {
  const elements = {}
  const document = {
    getElementById(id) {
      return elements[id] ??= { hidden: true, querySelector: () => ({ focus() {} }) }
    },
    querySelectorAll: () => [],
    addEventListener() {}
  }
  const context = vm.createContext({ document, sessionStorage: { getItem: () => null }, setInterval() {}, AbortSignal })
  const run = source => vm.runInContext(source, context)
  run(readFileSync(join(__dirname, '../apps/desktop/phone/phone.js'), 'utf8'))
  return { context, elements, run }
}

test('phone follows Windows despite clock skew, lost connectivity and sleep', async () => {
  const { context, elements, run } = phone()
  let elapsed = 0
  let pc = 1800000000000
  const deadline = pc + 900000
  Object.assign(context, {
    performance: { now: () => elapsed }, AbortSignal,
    Date: { now: () => deadline + 3600000 },
    fetch: async () => {
      if (!pc) throw Error('offline')
      return Response.json({
        version: 1, spaces: [],
        preparation: { id: 'a', spaceId: 0, status: 'focus', deadline, task: 'Read', minutes: 15 }
      }, { headers: { 'X-Lunlo-Time': String(pc) } })
    }
  })
  await run("token = 'paired'; sync()")
  assert.equal(elements.timer.textContent, '15:00')
  assert.equal(elements.end.hidden, false)
  pc = null
  elapsed += 5000
  run('tick()')
  await run('sync()')
  assert.equal(elements.timer.textContent, '14:55')
  assert.equal(elements.retry.hidden, false)
  // A sleeping browser may pause performance.now(). The PC deadline stays fixed.
  pc = deadline - 30000
  await run('sync()')
  assert.equal(elements.timer.textContent, '0:30')
  assert.equal(elements.retry.hidden, true)
  elapsed += 31000
  run('tick()')
  assert.equal(elements.timer.textContent, '0:00')
  assert.equal(elements.end.hidden, true)
  assert.match(elements.message.textContent, /Checking/)
})

test('a tap during a poll submits once only if the PC still shows the same session', async () => {
  const { context, elements, run } = phone()
  const state = { version: 1, spaces: [], preparation: {
    id: 'original', spaceId: 0, status: 'ready', task: 'Read', minutes: 15
  } }
  let finish
  const writes = []
  context.fetch = async (path, options) => {
    if (path === '/state') return new Promise(resolve => { finish = resolve })
    writes.push(JSON.parse(options.body))
    return Response.json({ ...state, preparation: { ...state.preparation, status: 'complete' } })
  }
  const initial = run("token = 'paired'; sync()")
  finish(Response.json(state))
  await initial
  for (const outcome of ['lost', 'changed', 'same']) {
    const poll = run('sync()')
    elements.start.onclick()
    elements.start.onclick()
    assert.equal(writes.length, 0)
    if (outcome === 'changed') state.preparation.id = 'replacement'
    finish(outcome === 'lost' ? Response.error() : Response.json(state))
    await poll
    if (outcome === 'lost') {
      assert.equal(elements.retry.hidden, false)
      const retry = run('sync()')
      finish(Response.json(state))
      await retry
    }
    if (outcome === 'changed') assert.match(elements.error.textContent, /session changed/)
  }
  assert.deepEqual(writes, [{ version: 1, type: 'start', id: 'replacement' }])
})
