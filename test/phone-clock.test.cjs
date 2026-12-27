'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { createPhone } = require('../website/src/phoneClient.ts')

function phone(fetch) {
  let elapsed = 0
  const client = createPhone({
    fetch, sessionStorage: { getItem: () => 'paired' },
    performance: { now: () => elapsed }
  })
  return { ...client, advance(ms) { elapsed += ms } }
}

test('phone follows Windows despite clock skew, lost connectivity and sleep', async () => {
  let pc = 1800000000000
  const deadline = pc + 900000
  const client = phone(async () => {
    if (!pc) throw Error('offline')
    return Response.json({
      version: 1, spaces: [],
      preparation: { id: 'a', spaceId: 0, status: 'focus', deadline, task: 'Read', minutes: 15 }
    }, { headers: { 'X-Lunlo-Time': String(pc) } })
  })
  const remaining = () => client.read().snapshot.preparation.deadline - client.read().now
  await client.sync()
  assert.equal(remaining(), 900000)
  pc = null
  client.advance(5000)
  await client.sync()
  assert.equal(remaining(), 895000)
  assert.equal(client.read().offline, true)
  pc = deadline - 30000
  await client.sync()
  assert.equal(remaining(), 30000)
  assert.equal(client.read().offline, false)
  client.advance(31000)
  pc = null
  await client.sync()
  assert.ok(remaining() < 0)
  assert.equal(client.read().snapshot.preparation.status, 'focus', 'wait for Windows confirmation')
})

test('a tap during a poll submits once only if the PC still shows the same session', async () => {
  const state = { version: 1, spaces: [], preparation: {
    id: 'original', spaceId: 0, status: 'ready', task: 'Read', minutes: 15
  } }
  let finish
  const writes = []
  const client = phone(async (path, options) => {
    if (path === '/state') return new Promise(resolve => { finish = resolve })
    writes.push(JSON.parse(options.body))
    return Response.json({ ...state, preparation: { ...state.preparation, status: 'complete' } })
  })
  const initial = client.sync()
  finish(Response.json(state))
  await initial
  for (const outcome of ['lost', 'changed', 'same']) {
    const poll = client.sync()
    const action = { type: 'start', id: state.preparation.id }
    await client.sync(action)
    await client.sync(action)
    assert.equal(writes.length, 0)
    if (outcome === 'changed') state.preparation.id = 'replacement'
    finish(outcome === 'lost' ? Response.error() : Response.json(state))
    await poll
    if (outcome === 'lost') {
      assert.equal(client.read().offline, true)
      const retry = client.sync()
      finish(Response.json(state))
      await retry
    }
    if (outcome === 'changed') assert.match(client.read().error, /session changed/)
  }
  assert.deepEqual(writes, [{ version: 1, type: 'start', id: 'replacement' }])
})
