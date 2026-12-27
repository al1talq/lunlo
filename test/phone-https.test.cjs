'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const { mkdtemp, readFile, rm } = require('node:fs/promises')
const https = require('node:https')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { startPhoneServer } = require('../apps/desktop/native/phone-server.cjs')

test('HTTPS companion pairs on a trusted IP and rejects a previous listener token', async t => {
  const cwd = await mkdtemp(join(tmpdir(), 'lunlo-https-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  const generated = spawnSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes',
    '-keyout', 'key.pem', '-out', 'cert.pem', '-days', '1', '-subj', '/CN=localhost',
    '-addext', 'subjectAltName=IP:127.0.0.1'], { cwd, encoding: 'utf8' })
  if (generated.error?.code === 'ENOENT') return t.skip('Requires OpenSSL with req -addext')
  assert.equal(generated.status, 0, generated.stderr)
  const cert = await readFile(join(cwd, 'cert.pem'))
  const key = await readFile(join(cwd, 'key.pem'))
  const state = { version: 1, spaces: [], preparation: null }
  const start = async () => {
    const server = await startPhoneServer({
      host: '127.0.0.1', port: 0, tls: { key, cert },
      phoneDir: join(__dirname, '../apps/desktop/phone'),
      snapshot: () => state, action: () => state
    })
    t.after(server.close)
    return server
  }
  const request = (server, path, token, ca = cert) => new Promise((resolve, reject) => {
    const origin = 'https://127.0.0.1:' + server.port
    const headers = { origin, 'content-type': 'application/json' }
    if (token) headers.authorization = 'Bearer ' + token
    const req = https.request(origin + path, {
      ca, rejectUnauthorized: true, agent: false, headers, method: path === '/pair' ? 'POST' : 'GET'
    }, res => {
      let body = ''
      res.on('data', chunk => { body += chunk })
      res.on('end', () => resolve({ status: res.statusCode, body }))
      res.on('error', reject)
    })
    req.on('error', reject)
    req.end(path === '/pair' ? JSON.stringify({ code: server.code }) : undefined)
  })
  const first = await start()
  await assert.rejects(request(first, '/', null, []), { code: 'DEPTH_ZERO_SELF_SIGNED_CERT' })
  assert.equal((await request(first, '/')).status, 200)
  const paired = await request(first, '/pair')
  assert.equal(paired.status, 200)
  const { token } = JSON.parse(paired.body)
  assert.deepEqual(JSON.parse((await request(first, '/state', token)).body), state)
  await first.close()
  const second = await start()
  assert.equal((await request(second, '/state', token)).status, 401)
  assert.equal((await request(second, '/pair')).status, 200)
})
