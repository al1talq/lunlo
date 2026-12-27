'use strict'
const { randomUUID } = require('node:crypto')
const { readFile } = require('node:fs/promises')
const path = require('node:path')
const { isIPv4 } = require('node:net')

function handoff(clock = Date.now) {
  let spaces = [], prep = null, expiry, request, claimed, occupied
  function current() {
    if (prep?.status === 'queued' && !claimed && !occupied && clock() >= expiry) prep = null
    if (prep?.status === 'focus' && clock() >= prep.deadline) prep.status = 'complete'
    if (prep?.status === 'complete' && prep.deadline != null) {
      prep.completedAt ??= Math.min(clock(), prep.deadline)
    }
    return prep
  }
  function observe(state) {
    occupied = !!state?.run
    const previous = spaces
    spaces = (state?.spaces || []).flatMap(({ name, task, minutes, resources }, id) => {
      if (!name) return []
      const signature = JSON.stringify([name, task, minutes, resources])
      const old = previous.find(x => x.id === id && x.signature === signature)
      return [old || { id, name, task, minutes, signature, revision: randomUUID() }]
    })
    if (!current()) return
    const run = state?.run
    if (run?.phoneId !== prep.id) {
      if (prep.status !== 'queued' || run || !spaces.some(x => x.revision === prep.revision)) {
        prep = request = claimed = null
      }
      return
    }
    claimed = false
    if (state.mode === 'launch') {
      const ok = run.results.filter(x => x.status === 'opened').length
      prep.status = run.pending ? 'queued' : ok === run.results.length ? 'ready' : ok ? 'partial' : 'failed'
    } else {
      prep.status = state.mode
      prep.deadline = run.deadline
      current()
    }
    if ((request?.type === 'start' && state.mode === 'focus') || state.mode === 'complete') request = null
  }
  const snapshot = () => ({
    version: 1, spaces: spaces.map(({signature, ...fields}) => fields),
    preparation: current() && { ...prep },
  })
  function action(body) {
    const reject = () => { throw Error('Check the PC and refresh.') }
    if (!body || body.version !== 1 || Array.isArray(body) || claimed) reject()
    const exact = keys => {
      if (Object.keys(body).sort().join() !== keys.split(' ').sort().join()) reject()
    }
    current()
    if (body.type === 'prepare') {
      exact('type version spaceId revision task minutes replaceId')
      const {spaceId, revision, task, minutes, replaceId} = body
      if (occupied || (prep && prep.status !== 'queued') || replaceId !== (prep?.id ?? null) ||
        !spaces.some(x => x.id === spaceId && x.revision === revision) ||
        typeof task !== 'string' || !task.trim() || task.length > 92 || /[\x00-\x1f]/.test(task) ||
        !Number.isInteger(minutes) || minutes < 15 || minutes > 120) reject()
      expiry = new Date(clock()).setHours(24, 0, 0, 0)
      prep = { id: randomUUID(), spaceId, revision, task: task.trim(), minutes, status: 'queued', deadline: null }
    } else {
      exact('type version id')
      if (!prep || prep.id !== body.id) reject()
      if (body.type === 'cancel' && prep.status === 'queued' && !occupied) prep = null
      else if ((body.type === 'start' && ['ready','partial','failed'].includes(prep.status)) ||
        (body.type === 'end' && prep.status === 'focus')) {
        request ??= { type: body.type, id: prep.id, deadline: body.type === 'start' ? clock() + prep.minutes * 60000 : clock() }
      } else reject()
    }
    return snapshot()
  }
  return {
    observe, snapshot, action,
    poll: () => ({ queued: current()?.status === 'queued' && !occupied ? prep : null, request }),
    claim(id) {
      if (claimed || occupied || current()?.status !== 'queued' || prep.id !== id) return null
      claimed = true
      return prep
    },
    release() { claimed = false },
  }
}

function phoneBridge() {
  let server, link, state, info
  return {
    observe(next) { state = next; link?.observe(next) },
    async phoneOn() {
      if (server) return info
      const { startPhoneServer } = require('./phone-server.cjs')
      const host = process.env.LUNLO_PHONE_IP || '127.0.0.1'
      if (!isIPv4(host) || !/^(127\.0\.0\.1$|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host))
        throw Error('Choose a private IPv4 address')
      const secure = host !== '127.0.0.1'
      const tls = secure ? {
        key: await readFile(process.env.LUNLO_PHONE_KEY),
        cert: await readFile(process.env.LUNLO_PHONE_CERT),
      } : undefined
      const session = handoff()
      session.observe(state)
      server = await startPhoneServer({host, port: secure ? 4173 : 0, tls,
        phoneDir: path.join(__dirname, '..', 'phone'), snapshot: session.snapshot, action: session.action})
      link = session
      info = { url: (secure ? 'https://' : 'http://') + host + ':' + server.port, code: server.code, secure }
      return info
    },
    async phoneOff() {
      const old = server
      server = link = info = null
      await old?.close()
    },
    phonePoll: () => link?.poll() ?? null,
    phoneClaim: id => link?.claim(id) ?? null,
    phoneRelease: () => link?.release(),
  }
}
module.exports = { handoff, phoneBridge }
