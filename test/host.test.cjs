'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { entry, serve, allowedSender, assets } = require('../apps/desktop/host.cjs')

test('only the local top frame can call the study bridge', () => {
  const mainFrame = { url: entry }
  const sender = { mainFrame }
  const win = { webContents: sender, isDestroyed: () => false }
  const event = { sender, senderFrame: mainFrame }
  assert.ok(allowedSender(event, win))
  assert.ok(!allowedSender({ sender, senderFrame: { url: entry } }, win))
  assert.ok(!allowedSender({ ...event, sender: {} }, win))
  mainFrame.url = 'https://example.org/'
  assert.ok(!allowedSender(event, win))
})

test('renderer assets are local, allowlisted, and served with a restrictive policy', async () => {
  for (const file of assets) {
    const response = await serve({ url: 'lunlo://study/' + file, method: 'GET' })
    assert.equal(response.status, 200, file)
    assert.match(response.headers.get('content-security-policy'), /script-src 'self'/)
    assert.ok((await response.arrayBuffer()).byteLength > 0, file)
  }
  for (const url of ['file:///index.html', 'lunlo://study/../main.cjs', 'lunlo://study/%2e%2e/native/store.cjs',
    'lunlo://evil/index.html', 'lunlo://study/preload.cjs', 'https://study/index.html']) {
    assert.equal((await serve({ url, method: 'GET' })).status, 404)
  }
  assert.equal((await serve({ url: entry, method: 'POST' })).status, 404)
})
