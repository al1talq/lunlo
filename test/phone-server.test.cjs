'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const { mkdir, mkdtemp, writeFile, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const http = require('node:http')
const { startPhoneServer } = require('../apps/desktop/native/phone-server.cjs')

const space = { id: 0, revision: 'rev', name: 'Chem', task: '', minutes: 25 }
const state = { version: 1, spaces: [space], preparation: null }
const prepare = { version: 1, type: 'prepare', spaceId: 0, revision: 'rev', task: 'Read', minutes: 25, replaceId: null }
const settings = { host: '127.0.0.1', port: 0, snapshot: () => state, action: () => state }

async function setup(t, overrides = {}) {
  const phoneDir = await mkdtemp(join(tmpdir(), 'lunlo-phone-'))
  t.after(() => rm(phoneDir, { recursive: true, force: true }))
  for (const dir of ['fonts', 'planets']) await mkdir(join(phoneDir, 'build', dir), { recursive: true })
  for (const file of ['index.html', 'private', 'build/phone.js', 'build/phone.css', 'build/moon-smooth.png',
    'build/fonts/nunito-variable.ttf', 'build/fonts/instrument-sans-latin.woff2',
    ...['earth', 'saturn', 'mars', 'jupiter', 'neptune'].map(name => 'build/planets/' + name + '.webp')]) {
    await writeFile(join(phoneDir, file), file.replace('build/', ''))
  }
  const server = await startPhoneServer({ ...settings, phoneDir, ...overrides })
  t.after(server.close)
  const origin = 'http://127.0.0.1:' + server.port
  const request = (path, body, headers = {}) => fetch(origin + path, {
    method: body === undefined ? 'GET' : 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { 'content-type': 'application/json', ...headers }
  })
  const pair = async () => {
    const r = await request('/pair', { code: server.code })
    assert.equal(r.status, 200)
    return { authorization: 'Bearer ' + (await r.json()).token }
  }
  return { ...server, origin, request, pair }
}

async function denied(response, status) {
  assert.equal(response.status, status)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const body = await response.json()
  assert.deepEqual(Object.keys(body), ['error'])
  assert.equal(typeof body.error, 'string')
  assert.doesNotMatch(body.error, /private/)
}

test('rejects wildcard, hostname, invalid port, insecure LAN and malformed TLS before binding', async () => {
  for (const config of [{ host: '0.0.0.0' }, { host: 'localhost' }, { port: -1 }]) {
    await assert.rejects(startPhoneServer({ ...settings, ...config }), /settings/)
  }
  await assert.rejects(startPhoneServer({ ...settings, host: '192.168.1.2' }), /TLS/)
  await assert.rejects(startPhoneServer({ ...settings, tls: {} }), /TLS/)
})

test('only same-origin static assets, no query credentials or caching', async t => {
  const { request, origin, port } = await setup(t)
  for (const path of ['/', '/phone.css', '/phone.js']) {
    const r = await request(path, undefined, { origin })
    assert.equal(r.status, 200)
    assert.equal(await r.text(), path === '/' ? 'index.html' : path.slice(1))
    assert.match(r.headers.get('content-security-policy'), /default-src 'self'/)
    assert.equal(r.headers.get('cache-control'), 'no-store')
    assert.equal(r.headers.get('access-control-allow-origin'), null)
  }
  for (const path of ['/private', '/state?token=private', '/pair', '/phone.js?code=private']) {
    await denied(await request(path), 404)
  }
  await denied(await request('/pair', {}, { origin: 'https://other.invalid' }), 403)
  await denied(await request('/', undefined, { 'sec-fetch-site': 'cross-site' }), 403)
  await new Promise((resolve, reject) => {
    http.get({ host: settings.host, port, headers: { host: 'other.invalid' } }, res => {
      res.resume()
      res.statusCode === 403 ? resolve() : reject(Error('Host accepted'))
    }).on('error', reject)
  })
})

test('only one concurrent pairing succeeds, credentials required, close revokes access', async t => {
  const { request, code, close } = await setup(t)
  assert.match(code, /^\d{8}$/)
  await denied(await request('/state'), 401)
  await denied(await request('/action', prepare), 401)
  const results = await Promise.all([request('/pair', { code }), request('/pair', { code })])
  assert.deepEqual(results.map(r => r.status).sort(), [200, 401])
  const { token } = await results.find(r => r.ok).json()
  assert.match(token, /^[\w-]{43}$/)
  await denied(await request('/pair', { code }), 401)
  await denied(await request('/state', undefined, { authorization: 'Bearer wrong' }), 401)
  const auth = { authorization: 'Bearer ' + token }
  assert.deepEqual(await (await request('/state', undefined, auth)).json(), state)
  await close()
  await assert.rejects(request('/state', undefined, auth))
  const next = await setup(t)
  await denied(await next.request('/state', undefined, auth), 401)
})

test('five failed guesses lock pairing until restart', async t => {
  const { request, code } = await setup(t)
  const wrong = code === '00000000' ? '00000001' : '00000000'
  for (let i = 0; i < 4; i++) await denied(await request('/pair', { code: wrong }), 401)
  await denied(await request('/pair', { code: wrong }), 429)
  await denied(await request('/pair', { code }), 429)
})

test('invalid commands never reach the state machine, including oversized chunked data', async t => {
  let calls = 0
  const { request, pair, port } = await setup(t, { action() { calls++; return state } })
  const auth = await pair()
  await denied(await request('/action', prepare, { ...auth, 'content-type': 'text/plain' }), 415)
  await denied(await request('/action', 'x'.repeat(5000), auth), 413)
  await new Promise((resolve, reject) => {
    const req = http.request({
      host: settings.host, port, path: '/action', method: 'POST',
      headers: { ...auth, 'content-type': 'application/json' }
    }, res => {
      res.resume()
      res.statusCode === 413 ? resolve() : reject(Error('Chunk limit failed'))
    })
    req.on('error', reject)
    req.write(' '.repeat(3000))
    req.end(' '.repeat(3000) + JSON.stringify(prepare))
  })
  for (const patch of [{ version: 2 }, { type: 'open' }, { spaceId: 6 }, { spaceId: -1 },
    { revision: '' }, { task: ' ' }, { task: 'a\nb' }, { task: 'a'.repeat(93) },
    { minutes: 14 }, { minutes: 121 }, { minutes: 25.5 }, { replaceId: undefined },
    { replaceId: 2 }, { path: 'private' }]) {
    await denied(await request('/action', { ...prepare, ...patch }, auth), 400)
  }
  for (const value of ['{', null, [], { version: 1, type: 'start', id: '' }]) {
    await denied(await request('/action', value, auth), 400)
  }
  assert.equal(calls, 0)
})

test('valid actions are forwarded once and desktop details and callback errors stay private', async t => {
  const calls = []
  const prep = { id: 'p', spaceId: 0, task: 'Read', minutes: 25, status: 'queued', deadline: null }
  const { request, pair } = await setup(t, {
    snapshot() { throw Error('private') },
    action(body) {
      calls.push(body)
      if (body.id === 'stale') throw Error('private')
      if (body.id === 'invalid') return { ...state, version: 2 }
      return { version: 1, secret: 'private', spaces: [{ ...space, resources: ['private'] }],
        preparation: { ...prep, revision: 'private' } }
    }
  })
  const auth = await pair()
  const commands = [prepare, ...['start', 'end', 'cancel'].map(type => ({ version: 1, type, id: 'p' }))]
  for (const body of commands) {
    const r = await request('/action', body === prepare ? { ...body, task: ' Read ' } : body, auth)
    assert.deepEqual(await r.json(), { ...state, preparation: prep })
  }
  assert.deepEqual(calls, commands)
  await denied(await request('/state', undefined, auth), 409)
  for (const id of ['stale', 'invalid']) {
    await denied(await request('/action', { version: 1, type: 'start', id }, auth), 409)
  }
})

test('authenticated reads and writes supply the PC clock without changing the state payload', async t => {
  const { request, pair } = await setup(t)
  const auth = await pair()
  for (const [path, body] of [['/state', undefined], ['/action', prepare]]) {
    const before = Date.now()
    const response = await request(path, body, auth)
    const time = Number(response.headers.get('X-Lunlo-Time'))
    assert.ok(time >= before && time <= Date.now())
    assert.deepEqual(await response.json(), state)
  }
})
