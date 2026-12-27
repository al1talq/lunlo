'use strict'

const byId = id => document.getElementById(id)
const pair = byId('pair')
const home = byId('home')
const draft = byId('draft')
const session = byId('session')
const error = byId('error')
const retry = byId('retry')
const connection = byId('connection')
const timer = byId('timer')
const planets = ['Moon', 'Saturn', 'Earth', 'Mars', 'Neptune', 'Jupiter']
const messages = {
  queued: ['Queued on PC', 'Choose Ready on your PC. The queue clears at midnight on your PC or when Lunlo closes.'],
  ready: ['Ready to study', 'Check your materials on the PC before starting.'],
  partial: ['Some materials opened', 'Check the missing materials on your PC. You can still start focus.'],
  failed: ['Materials failed to open', 'Open your materials manually on the PC or start focus without them.'],
  focus: ['Focus', ''],
  complete: ['Focus complete', 'Finish on your PC to prepare another space.']
}

let pairingLocked = false
let token = null
try {
  token = sessionStorage.getItem('lunlo')
} catch {
  // Browsers with storage disabled can still pair for the current page.
}
let snapshot = null
let selected = null
let busy = false
let polling = false
let queuedAction = null
let pending = null
// Anchor the countdown to the PC clock, then advance with elapsed browser time.
let pcOffset = null

function show(view) {
  for (const panel of [pair, home, draft, session]) panel.hidden = panel !== view
  if (view !== pair) view.querySelector('h1').focus()
}

function choose(space) {
  selected = space
  draft.querySelector('h1').textContent = space.name
  byId('task').value = space.task
  byId('minutes').value = space.minutes
  byId('prepare').textContent = snapshot.preparation ? 'Replace preparation' : 'Prepare'
  error.textContent = ''
  show(draft)
}

function listSpaces() {
  const { spaces, preparation } = snapshot
  selected = null
  byId('hint').textContent = !spaces.length ? 'Create a study space on your PC to get started.'
    : preparation ? 'Choose a space to replace your queued task.' : 'Choose a space to prepare on your PC.'
  byId('spaces').replaceChildren(...spaces.map(space => {
    const button = document.createElement('button')
    button.dataset.id = space.id
    const title = document.createElement('span')
    title.textContent = space.name
    const detail = document.createElement('small')
    detail.textContent = planets[space.id] + ' · ' + space.minutes + ' min'
    button.append(title, detail)
    button.onclick = () => choose(space)
    return button
  }))
  show(home)
}

function tick() {
  const prep = snapshot?.preparation
  if (prep?.status !== 'focus') return
  const now = pcOffset === null ? Date.now() : performance.now() + pcOffset
  const seconds = Math.max(0, Math.ceil((prep.deadline - now) / 1000))
  timer.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  byId('end').hidden = seconds === 0
  byId('message').textContent = seconds ? '' : 'Checking the end time with your PC…'
}

function render() {
  const prep = snapshot.preparation
  if (!prep) return listSpaces()
  const space = snapshot.spaces.find(item => item.id === prep.spaceId)
  const [heading, message] = messages[prep.status]
  byId('subject').textContent = space?.name || planets[prep.spaceId]
  session.querySelector('h1').textContent = heading
  byId('summary').textContent = prep.task + ' · ' + prep.minutes + ' min'
  byId('message').textContent = message
  byId('replace').hidden = byId('cancel').hidden = prep.status !== 'queued'
  byId('start').hidden = !['ready', 'partial', 'failed'].includes(prep.status)
  byId('limits').hidden = ['queued', 'complete'].includes(prep.status)
  timer.hidden = byId('end').hidden = prep.status !== 'focus'
  tick()
  show(session)
}

function updateControls() {
  const offline = !retry.hidden
  for (const button of document.querySelectorAll('button')) {
    button.disabled = pairingLocked || busy || (button !== retry && (offline || !!pending))
  }
  connection.textContent = pairingLocked ? 'Pairing paused' : offline ? 'PC unavailable' : pending ? 'Waiting for PC'
    : snapshot ? 'Connected to PC' : 'Local preview'
}

async function request(path, body) {
  const headers = {}
  if (token) headers.Authorization = 'Bearer ' + token
  if (body) headers['Content-Type'] = 'application/json'
  const response = await fetch(path, {
    method: body ? 'POST' : 'GET', headers, body: JSON.stringify(body),
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(7000)
  })
  if (!response.ok) throw response.status
  if (path !== '/pair') {
    const pcTime = Number(response.headers.get('X-Lunlo-Time'))
    pcOffset = Number.isSafeInteger(pcTime) && pcTime > 0 ? pcTime - performance.now() : null
  }
  return response.json()
}

// Serialize refreshes with writes. A lost response can mean the PC already acted.
async function sync(action, code) {
  // A tap during a background read must not disappear or repeat a write.
  if (polling && action && !queuedAction) {
    queuedAction = action
    updateControls()
    return
  }
  if (pairingLocked || busy || (!token && !code)) return
  polling = !action && !code
  let canSubmit = false
  busy = true
  if (action || code) updateControls()
  try {
    if (code) {
      const result = await request('/pair', { code })
      token = result.token
      try {
        sessionStorage.setItem('lunlo', token)
      } catch {
        byId('storageWarning').hidden = false
      }
      pair.reset()
      pair.hidden = true
    }
    const next = action ? await request('/action', { version: 1, ...action }) : await request('/state')
    if (next.version !== 1) throw Error()
    const changed = JSON.stringify(snapshot) !== JSON.stringify(next)
    // An edit to another class should not discard a task being typed.
    const editing = !action && selected && !draft.hidden
    const keepDraft = editing && next.spaces.some(space =>
      space.id === selected.id && space.revision === selected.revision) &&
      JSON.stringify(next.preparation) === JSON.stringify(snapshot?.preparation)
    canSubmit = !changed || keepDraft
    const recovered = !retry.hidden
    retry.hidden = true
    if (changed || recovered || action) error.textContent = ''
    // Start and end return before Windows acknowledges the timer change.
    if (['start', 'end'].includes(action?.type)) {
      pending = { id: action.id, status: snapshot.preparation.status, until: performance.now() + 10000 }
    }
    const prep = next.preparation
    if (pending && (prep?.id !== pending.id || prep.status !== pending.status)) pending = null
    if (pending && performance.now() >= pending.until) {
      pending = null
      error.textContent = 'Windows hasn’t confirmed the timer change. Check your PC.'
    }
    snapshot = next
    if (changed && editing && !keepDraft) {
      error.textContent = 'Your space or session changed on the PC. Review it before preparing again.'
    }
    if ((changed && !keepDraft) || action) render()
    else tick()
  } catch (status) {
    if (code && status === 429) {
      pairingLocked = true
      pair.reset()
      byId('code').disabled = true
      error.textContent = 'Five incorrect codes. In PC Settings, choose Disconnect, then Connect phone. Open the new address and enter the new code.'
    } else if (status === 401) {
      try { sessionStorage.removeItem('lunlo') } catch { /* Storage may be unavailable. */ }
      byId('storageWarning').hidden = true
      token = snapshot = pending = null
      retry.hidden = true
      show(pair)
      error.textContent = code ? 'Check the code. If already used, reconnect from PC settings.'
        : 'Connection expired. Get a new code in PC settings.'
    } else if (status === 409) {
      error.textContent = 'The PC declined this change. Check the current session on your PC.'
    } else {
      retry.hidden = !token
      error.textContent = token ? 'Connection lost. Check your PC before trying again.'
        : 'Couldn’t connect. Check the address and code on your PC.'
    }
  } finally {
    polling = busy = false
  }
  const queued = queuedAction
  queuedAction = null
  if (queued && canSubmit && token && retry.hidden) {
    return sync(queued)
  }
  if (queued && token && retry.hidden) {
    error.textContent = 'The session changed. Review it before trying again.'
  }
  updateControls()
}

pair.onsubmit = event => {
  event.preventDefault()
  sync(null, byId('code').value)
}
byId('task').oninput = event => event.target.setCustomValidity('')
draft.onsubmit = event => {
  event.preventDefault()
  const task = byId('task').value.replace(/[\x00-\x1f]+/g, ' ').trim()
  if (!task) {
    byId('task').setCustomValidity('Enter a first task.')
    byId('task').reportValidity()
    return
  }
  const replaceId = snapshot.preparation?.id ?? null
  if (replaceId && !confirm('Replace the queued task “' + snapshot.preparation.task + '”?')) return
  sync({ type: 'prepare', spaceId: selected.id, revision: selected.revision,
    task, minutes: byId('minutes').valueAsNumber, replaceId })
}
byId('back').onclick = () => snapshot.preparation ? render() : listSpaces()
byId('replace').onclick = listSpaces
byId('cancel').onclick = () => sync({ type: 'cancel', id: snapshot.preparation.id })
byId('start').onclick = () => sync({ type: 'start', id: snapshot.preparation.id })
byId('end').onclick = () => {
  if (confirm('End this focus session early on your PC?')) sync({ type: 'end', id: snapshot.preparation.id })
}
retry.onclick = () => sync()
function refresh() {
  tick()
  if (!document.hidden && token) sync()
}
pair.hidden = !!token
document.addEventListener('visibilitychange', refresh)
setInterval(refresh, 1000)
refresh()
