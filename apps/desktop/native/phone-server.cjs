'use strict'

const http = require('node:http')
const https = require('node:https')
const { isIPv4 } = require('node:net')
const { randomBytes, randomInt, timingSafeEqual } = require('node:crypto')
const { readFile } = require('node:fs/promises')
const { join } = require('node:path')

const MAX_BODY = 4096
const validId = value => typeof value === 'string' && value.trim().length > 0
const planet = id => Number.isInteger(id) && id >= 0 && id <= 5
const duration = minutes => Number.isInteger(minutes) && minutes >= 15 && minutes <= 120
const taskText = task => validId(task) && task.length <= 92 && !/[\x00-\x1f]/.test(task)

function exact(value, keys) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key))
}

function parseAction(body) {
  if (body?.version !== 1) return null
  if (body.type === 'prepare') {
    if (!exact(body, ['version', 'type', 'spaceId', 'revision', 'task', 'minutes', 'replaceId']) ||
        !planet(body.spaceId) || !validId(body.revision) || !taskText(body.task) ||
        !duration(body.minutes) || !(body.replaceId === null || validId(body.replaceId))) return null
    return { ...body, task: body.task.trim() }
  }
  return ['start', 'end', 'cancel'].includes(body.type) &&
    exact(body, ['version', 'type', 'id']) && validId(body.id) ? body : null
}

// Project each object explicitly so desktop-only fields never cross the bridge.
function publicState({ version, spaces, preparation }) {
  if (version !== 1 || !Array.isArray(spaces) || spaces.length > 6) throw Error()
  const seen = new Set()
  const result = spaces.map(({ id, revision, name, task, minutes }) => {
    if (!planet(id) || seen.has(id) || !validId(revision) || !validId(name) ||
        typeof task !== 'string' || task.length > 92 || !duration(minutes)) throw Error()
    seen.add(id)
    return { id, revision, name, task, minutes }
  })
  if (preparation === null) return { version, spaces: result, preparation }
  const { id, spaceId, task, minutes, status, deadline } = preparation
  if (!validId(id) || !planet(spaceId) || !taskText(task) || !duration(minutes) ||
      !['queued', 'ready', 'partial', 'failed', 'focus', 'complete'].includes(status) ||
      !(deadline === null || Number.isSafeInteger(deadline))) throw Error()
  const shared = { id, spaceId, task, minutes, status, deadline }
  if (status === 'complete' && Number.isSafeInteger(preparation.completedAt)) {
    shared.completedAt = preparation.completedAt
  }
  return { version, spaces: result, preparation: shared }
}

function matches(input, expected) {
  if (typeof input !== 'string' || !expected) return false
  const bytes = Buffer.from(input)
  return bytes.length === expected.length && timingSafeEqual(bytes, Buffer.from(expected))
}

async function startPhoneServer({ host, port, tls, phoneDir, snapshot, action }) {
  if (!isIPv4(host) || host === '0.0.0.0' || !Number.isInteger(port) || port < 0 || port > 65535 ||
      typeof snapshot !== 'function' || typeof action !== 'function') throw Error('Invalid phone server settings')
  if (tls === undefined) {
    if (!host.startsWith('127.')) throw Error('LAN requires TLS')
  } else if (!Buffer.isBuffer(tls?.key) || !tls.key.length || !Buffer.isBuffer(tls?.cert) || !tls.cert.length) {
    throw Error('Missing TLS key or certificate')
  }

  const assets = new Map([['/', ['text/html', await readFile(join(phoneDir, 'index.html'))]]])
  // Serve only the companion bundle and its local artwork, never arbitrary paths.
  for (const [file, mime] of [
    ['phone.js', 'text/javascript'], ['phone.css', 'text/css'],
    ['fonts/nunito-variable.ttf', 'font/ttf'], ['fonts/instrument-sans-latin.woff2', 'font/woff2'],
    ['moon-smooth.png', 'image/png'],
    ...['earth', 'saturn', 'mars', 'jupiter', 'neptune'].map(name => ['planets/' + name + '.webp', 'image/webp'])
  ]) {
    assets.set('/' + file, [mime, await readFile(join(phoneDir, 'build', file))])
  }
  const code = String(randomInt(100000000)).padStart(8, '0')
  let attempts = 5
  let authorization
  let closing
  let authority, origin

  async function handle(req, res) {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Security-Policy', "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    function json(status, data) {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(data))
    }
    function fail(status, error) {
      res.setHeader('Connection', 'close')
      json(status, { error })
    }

    const { headers, method, url } = req
    if (headers.host !== authority || (headers.origin !== undefined && headers.origin !== origin) ||
        (headers['sec-fetch-site'] && !['none', 'same-origin'].includes(headers['sec-fetch-site']))) {
      return fail(403, 'Forbidden')
    }
    if (method === 'GET' && assets.has(url)) {
      const [type, bytes] = assets.get(url)
      res.writeHead(200, { 'Content-Type': type.startsWith('text/') ? type + '; charset=utf-8' : type })
      return res.end(bytes)
    }
    const pair = method === 'POST' && url === '/pair'
    const state = method === 'GET' && url === '/state'
    if (!pair && !state && !(method === 'POST' && url === '/action')) return fail(404, 'Not found')
    if (!pair && !matches(headers.authorization, authorization)) return fail(401, 'Pair again')

    let command
    if (!state) {
      if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(headers['content-type'])) {
        return fail(415, 'JSON required')
      }
      if (Number(headers['content-length']) > MAX_BODY) return fail(413, 'Request too large')
      let body
      try {
        const chunks = []
        let size = 0
        for await (const chunk of req.iterator({ destroyOnReturn: false })) {
          size += chunk.length
          if (size > MAX_BODY) return fail(413, 'Request too large')
          chunks.push(chunk)
        }
        body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)))
      } catch {
        return fail(400, 'Invalid JSON')
      }
      if (closing) return fail(401, 'Pair again')
      if (pair) {
        // Consume the code synchronously after reading, including racing requests.
        if (authorization) return fail(401, 'Already paired')
        if (!attempts) return fail(429, 'Restart phone handoff on PC')
        if (!exact(body, ['code']) || !matches(body.code, code)) {
          attempts--
          return attempts ? fail(401, 'Invalid code') : fail(429, 'Restart phone handoff on PC')
        }
        const token = randomBytes(32).toString('base64url')
        authorization = 'Bearer ' + token
        return json(200, { token })
      }
      command = parseAction(body)
      if (!command) return fail(400, 'Invalid action')
    }
    try {
      const current = publicState(state ? snapshot() : action(command))
      res.setHeader('X-Lunlo-Time', String(Date.now()))
      json(200, current)
    } catch {
      fail(409, 'Refresh and try again')
    }
  }

  const options = { requestTimeout: 10000, headersTimeout: 10000, connectionsCheckingInterval: 1000 }
  const server = tls
    ? https.createServer({ ...options, key: tls.key, cert: tls.cert, handshakeTimeout: 10000 }, handle)
    : http.createServer(options, handle)
  server.maxConnections = 32
  server.setTimeout(10000)
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, host, () => {
      server.off('error', reject)
      resolve()
    })
  })
  const bound = server.address().port
  authority = host + (bound === (tls ? 443 : 80) ? '' : ':' + bound)
  origin = (tls ? 'https://' : 'http://') + authority

  function close() {
    if (!closing) {
      authorization = undefined
      closing = new Promise(resolve => server.close(resolve))
      server.closeAllConnections()
    }
    return closing
  }
  return { code, port: bound, close }
}

module.exports = { startPhoneServer }
