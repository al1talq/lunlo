'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')

// Isolate the renderer singleton for each simulated page load.
async function renderer(t, lunlo) {
  global.window = { lunlo }
  t.after(() => { delete global.window })
  return import('../apps/desktop/ui/state.js?' + randomUUID())
}

test('an unsuccessful save rolls back nested workspace changes', async t => {
  const { s, commit } = await renderer(t, {
    save: async () => { throw new Error('Write failed') }
  })
  const before = structuredClone(s)
  await assert.rejects(commit(() => {
    s.spaces[0].name = 'Calculus'
    s.spaces[0].resources.push({ id: randomUUID(), title: 'Lesson', kind: 'url' })
  }), /Write failed/)
  assert.deepEqual(s, before)
})

test('interrupted preparation restores uncertainty without opening again', async t => {
  let stored = null
  const calls = []
  const bridge = {
    load: async () => structuredClone(stored),
    save: async state => { stored = structuredClone(state); return true },
    open: async (...args) => { calls.push(args); throw new Error('Connection lost') }
  }
  const { s, commit, intent, launch } = await renderer(t, bridge)
  const item = { id: randomUUID(), title: 'Lesson', kind: 'url' }
  const request = intent(item)
  await commit(() => {
    Object.assign(s.spaces[0], { name: 'Calculus', task: 'Review', resources: [item] })
    s.mode = 'launch'
    s.run = { results: [request] }
  })
  assert.equal((await launch(request)).status, 'unknown')
  const restored = await renderer(t, bridge)
  await restored.load()
  assert.equal(restored.s.run.results[0].status, 'unknown')
  assert.deepEqual(calls, [[item.id, request.operationId]])
  assert.notEqual(intent(item).operationId, request.operationId)
})

test('invalid saved state cannot replace the current workspace', async t => {
  const { s, load } = await renderer(t, { load: async () => saved })
  const before = structuredClone(s)
  const saved = structuredClone(s)
  saved.spaces[0].name = 'Calculus'
  saved.mode = 'focus'
  saved.run = { results: [], deadline: null }
  await assert.rejects(load())
  assert.deepEqual(s, before)
})
