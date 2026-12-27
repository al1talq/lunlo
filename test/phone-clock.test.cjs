'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')

test('phone follows Windows despite clock skew, lost connectivity and sleep', async () => {
  const elements = {}
  const document = {
    getElementById(id) {
      return elements[id] ??= { hidden: true, querySelector: () => ({ focus() {} }) }
    },
    querySelectorAll: () => [],
    addEventListener() {}
  }
  let elapsed = 0
  let pc = 1800000000000
  const deadline = pc + 900000
  const context = vm.createContext({
    document, sessionStorage: { getItem: () => null }, setInterval() {},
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
  const run = source => vm.runInContext(source, context)
  run(readFileSync(join(__dirname, '../apps/desktop/phone/phone.js'), 'utf8'))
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
