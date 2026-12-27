import * as M from './state.js'
const { s, commit } = M
const $ = (x) => document.querySelector(x),
  main = $('main'),
  dialog = $('dialog'),
  nav = $('#planets'),
  canvas = $('canvas')
let scene,
  panel = '',
  back,
  edit,
  busy = false,
  timed,
  opening = false,
  entryPointer = null
const motion = matchMedia('(prefers-reduced-motion:reduce)')
const accent = ['#e3f2fa', '#ffe6be', '#dcf4df', '#ffdbc8', '#ceefff', '#ffe4cf']
const esc = (x) =>
  String(x ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const symbols = {
  left: 'M15 5 8 12l7 7',
  right: 'M9 5l7 7-7 7',
  next: 'M4 12h16m-7-7 7 7-7 7',
  prev: 'M20 12H4m7-7-7 7 7 7',
  close: 'M6 6l12 12M6 18 18 6',
  spaces: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  settings:
    'M3 7h5m5 0h8M3 17h9m5 0h4M13 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2',
  edit: 'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1ZM14 6l4 4',
  folder: 'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2Z',
  list: 'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
}
const icon = (n) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  symbols[n] +
  '"/></svg>'
const btn = (a, t, c = '', i = '', disabled = false) =>
  '<button data-act="' +
  a +
  '" class="' +
  c +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  (i ? icon(i) : '') +
  t +
  '</button>'
const tool = (a, t, i, hide = false) =>
  '<button data-act="' +
  a +
  '" aria-label="' +
  esc(t) +
  '" title="' +
  esc(t) +
  '">' +
  icon(i) +
  (hide ? '' : '<span class="label">' + esc(t) + '</span>') +
  '</button>'
const primary = (a, t, dis = false) => btn(a, t + icon('next'), 'primary', '', dis)
const row = (a, t, h = '', i = '') => btn(a, t + '<small>' + h + '</small>', 'line', i)
const actions = (...x) => '<div class="actions">' + x.join('') + '</div>'
const meta = (t) => '<div class="meta">' + t + '</div>'
const para = (t) => '<p>' + t + '</p>'
const head = (k, h, t = '') =>
  (k ? '<div class="kicker">' + esc(k) + '</div>' : '') +
  '<h1 tabindex="-1" class="' +
  (h.length > 11 ? 'long' : '') +
  '">' +
  esc(h) +
  '</h1>' +
  (t ? '<p class="task">' + esc(t) + '</p>' : '')
const input = (label, id, val = '', limit = 60) =>
  '<label>' + label + '<input id="' + id + '" maxlength="' + limit + '" value="' + esc(val) + '"></label>'
const toggle = (t, id, checked) =>
  '<label class="toggle"><input type="checkbox" data-toggle="' +
  id +
  '" ' +
  (checked ? 'checked' : '') +
  '>' +
  t +
  '</label>'
const choice = (label, id, values, current) =>
  '<label>' +
  label +
  '<select id="' +
  id +
  '">' +
  values.map((x) => '<option ' + (x === current ? 'selected' : '') + '>' + x + '</option>').join('') +
  '</select></label>'
const local = () => s.spaces[current()]
let browsing = null
// One-shot opt-in. Quitting the app or leaving this space cancels it.
let queued = null
let phone = null, invitation = null
function cancelQueue() {
  clearTimeout(queued?.timeout)
  queued = null
}
const current = () => browsing ?? s.index
const browsingRun = () => !!s.run && browsing !== null
const inRun = () => !!s.run && !browsingRun()
const canBrowse = () => !s.run || s.mode === 'focus'
const subject = (i) => s.spaces[i]
const materialTools = () => btn('resources', 'Course materials', 'plain materials', 'folder')
const planetButton = () =>
  '<button data-act="edit" class="kicker planetEdit" aria-label="Edit ' +
  M.planets[current()] +
  ' space">' +
  M.planets[current()] +
  icon('edit') +
  '</button>'
const now = Date.now
const format = (ms) => {
  let n = Math.max(0, Math.ceil(ms / 1000))
  return [Math.floor(n / 60), n % 60].map((k) => String(k).padStart(2, '0')).join(':')
}
const expired = () => s.run && now() >= s.run.deadline
const reduced = () => s.motion || motion.matches
const surface = () => !browsingRun() && s.mode !== 'orbit'
function toast(t) {
  clearTimeout(timed)
  $('#toast').textContent = t
  timed = setTimeout(() => ($('#toast').textContent = ''), 4700)
}
function prefs() {
  document.documentElement.classList.toggle('large', s.large)
  document.body.classList.toggle('contrast', s.contrast)
  document.body.classList.toggle('reduce', reduced())
  document.documentElement.style.setProperty('--ice', accent[current()])
  document.body.classList.toggle('surface', surface())
  const sp = edit || local()
  scene?.set(
    current(),
    surface(),
    inRun() && ['focus', 'complete'].includes(s.mode),
    reduced(),
    sp.light,
    sp.air,
  )
  if (canvas.hidden)
    $('#sky').style.backgroundImage =
      'url(shots/' +
      (surface() ? 'land' : 'world') +
      current() +
      '.jpg), radial-gradient(ellipse at 68% 40%, #183456, #071529 55%, #040c18)'
}
function planets() {
  nav.inert = surface()
  nav.dataset.hero = current()
  scene?.hover(-1)
  nav.innerHTML = M.planets
    .map((n, i) => {
      const selected = current() === i,
        label = subject(i).name || n
      const action = selected
        ? s.run
          ? 'Return to session'
          : subject(i).name
            ? 'Edit space'
            : 'Create Space'
        : label
      return (
        '<button aria-pressed="' +
        selected +
        '" data-act="go:' +
        i +
        '" aria-label="' +
        esc(!selected && !subject(i).name ? 'Select ' + n : action + ' on ' + n) +
        '"><span>' +
        (selected ? icon(s.run ? 'prev' : 'edit') + ' ' : '') +
        esc(action) +
        (selected || !subject(i).name ? '' : '<small>' + n + '</small>') +
        '</span></button>'
      )
    })
    .join('')
}
function hit(i, x, y, r) {
  const b = nav.children[i]
  if (!b) return
  b.hidden = !r
  if (!r) return
  b.classList.toggle('hero', current() === i)
  const d = Math.max(44, r * 2),
    below = i === current() || y - d / 2 < (x > innerWidth * 0.56 ? innerHeight * 0.22 : 115)
  b.style.cssText =
    'width:' +
    d +
    'px;--radius:' +
    r +
    'px;left:' +
    x +
    'px;top:' +
    y +
    'px;--edge:' +
    Math.min(Math.max(0, innerWidth * 0.11 - x), innerWidth * 0.89 - x) +
    'px'
  b.classList.toggle('below', below)
  b.classList.toggle('lowerSlot', i !== current() && y > innerHeight * 0.71 && x < innerWidth * 0.5)
}

const labels = { opened: 'Opened', failed: 'Failed', unknown: 'Unknown', skipped: 'Skipped' }
const resume = (sp) => (sp.note ? meta('Resume · ' + esc(sp.note)) : '')
function runContent() {
  const sp = local(),
    r = s.run
  if (s.mode === 'launch') {
    const count = r.results.filter((o) => o.status === 'opened').length
    const lines = sp.resources
      .map((item, i) => {
        const result = r.results.find((o) => o.id === item.id)
        const status = result ? labels[result.status] : 'Not opened'
        const detail = result?.message && result.status !== 'opened' ? ' · ' + esc(result.message) : ''
        return (
          '<div class="launchLine"><span class="grow">' +
          esc(item.title) +
          (item.hostname && item.hostname !== item.title ? '<small>' + esc(item.hostname) + '</small>' : '') +
          '<small class="' +
          (status === 'Opened' ? '' : 'attention') +
          '">' +
          status +
          detail +
          '</small></span>' +
          (status === 'Opened' ? '' : btn('retry:' + i, result ? 'Retry' : 'Open', 'ghost')) +
          '</div>'
        )
      })
      .join('')
    return (
      head(
        sp.name,
        opening
          ? 'Opening materials…'
          : lines
            ? count + ' of ' + sp.resources.length + ' opened'
            : 'Ready to study',
        r.task ?? sp.task,
      ) +
      resume(sp) +
      (opening ? '' : lines) +
      actions(primary('continue', r.phoneId && phone ? 'Start on PC' : 'Start focus', opening), btn('cancelPrep', 'Back', '', '', opening)) +
      materialTools()
    )
  }
  if (s.mode === 'complete')
    return (
      head('Study complete', 'Nicely done.', sp.name) +
      noteBox('Where should you start next time?', 'Write your next step.') +
      actions(primary('finish', 'Save and finish'), btn('skip', 'Skip'))
    )
  return (
    '<div class="kicker">' +
    esc(sp.name) +
    '</div><h1 class="timer" tabindex="-1" role="timer">' +
    format(r.deadline - now()) +
    '</h1><p class="task">' +
    esc(r.task ?? sp.task) +
    '</p>' +
    actions(
      expired() ? primary('finishTimer', 'Finish') : btn('exit', 'End early', 'ghost'),
      materialTools(),
      btn('memo', 'Resume note', 'plain', 'edit'),
    )
  )
}
function noteBox(label, placeholder) {
  return (
    '<label class="note">' +
    label +
    '<textarea id="note" maxlength="350" placeholder="' +
    esc(placeholder) +
    '">' +
    esc(local().note) +
    '</textarea></label>'
  )
}
function content() {
  if (inRun()) return runContent()
  const i = current(),
    task = local(),
    assigned = !!task.name
  const heading = !assigned
    ? head('', M.planets[i])
    : s.run
      ? head(M.planets[i], task.name, task.task)
      : planetButton() + head('', task.name, task.task)
  const summary = assigned
    ? '<div class="summary"><span>' +
      icon('clock') +
      task.minutes +
      ' min</span>' +
      (s.run ? '' : materialTools()) +
      '</div>'
    : ''
  if (browsingRun())
    return (
      heading +
      summary +
      actions(primary('resume', 'Return to session')) +
      meta(
        esc(subject(s.index).name) +
          ' · <span id="remaining">' +
          format(s.run.deadline - now()) +
          '</span> left',
      )
    )
  const start = !assigned
    ? primary('edit', 'Create Space')
    : !surface()
      ? primary('enter', 'Enter space')
      : primary('ready', 'Ready')
  const waiting = queued ? btn('cancelQueue', 'Opens on next unlock · Cancel', 'plain', 'clock') : ''
  return heading + summary + actions(start) + waiting + (surface() ? resume(task) : '')
}
function orbitDock() {
  const arrow = (action, label, glyph) =>
    `<button class="nav" data-act="${action}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`
  const worlds = M.planets.map((planet, index) => {
    const name = subject(index).name
    const label = esc(name ? planet + ' · ' + name : planet)
    const selected = index === current()
    return `<button class="destination" data-act="pick:${index}" aria-current="${selected}"
      aria-label="${label}" title="${label}" tabindex="${selected ? 0 : -1}"><span class="orb" aria-hidden="true"></span></button>`
  })
  return '<nav class="orbitDock" aria-label="Planets">' +
    arrow('previous', 'Previous planet', 'left') + worlds.join('') + arrow('next', 'Next planet', 'right') + '</nav>'
}
function draw() {
  if (!s.run) browsing = null
  document.body.classList.toggle('preview', !surface())
  document.body.classList.toggle('complete', s.mode === 'complete')
  planets()
  prefs()
  const orbit = !surface()
  main.innerHTML =
    '<header><div class="brand">lunlo.</div>' +
    (surface() && canBrowse() ? tool('back', 'Orbit', 'prev') : '') +
    '<div class="grow"></div>' +
    tool('settings', 'Settings', 'settings', true) +
    '</header><section class="content" aria-label="Study space">' +
    (invitation && !s.run
      ? head('From your phone', subject(invitation.spaceId).name, invitation.task) +
        meta(invitation.minutes + ' min · ' + subject(invitation.spaceId).resources.length + ' materials') +
        actions(primary('phoneReady', 'Ready'), btn('phoneOff', 'Disconnect'))
      : content()) +
    '</section><footer>' +
    (orbit ? orbitDock() : '') +
    '</footer>'
}
function close() {
  if (dialog.open) dialog.close()
  panel = ''
  edit = null
  prefs()
  const restore = back
  back = ''
  if (restore) document.querySelector('[data-act="' + restore + '"]')?.focus({ preventScroll: true })
}
function present(name, title, body) {
  if (!dialog.open) back = document.activeElement?.dataset.act
  panel = name
  dialog.innerHTML =
    '<div class="row"><h2 id="title">' +
    title +
    '</h2>' +
    tool('close', 'Close', 'close', true) +
    '</div>' +
    body +
    '<div class="notice" id="feedback" role="status"></div>'
  if (!dialog.open) dialog.showModal()
  const target = dialog.querySelector('input,textarea,select') || dialog.querySelector('button')
  target?.focus({ preventScroll: true })
  dialog.scrollTop = 0
}
const feedback = (t) => {
  if (dialog.open) $('#feedback').textContent = t
  else toast(t)
}
function show(name) {
  const sp = local()

  switch (name) {
    case 'switch':
      return present(
        name,
        'Study spaces',
        M.planets
          .map((n, i) =>
            row(
              'pick:' + i,
              esc(subject(i).name || 'Create Space'),
              n + (i === current() ? ' · Selected' : ''),
            ),
          )
          .join('') + meta('Use ↑ ↓ and Enter. Press Esc to close.'),
      )
    case 'settings':
      return present(
        name,
        'Settings',
        (phone ? para(phone.secure ? 'Open on your phone' : 'Preview on this PC only') +
          '<p id="phoneUrl">' + esc(phone.url) + '</p><strong id="phoneCode">' + esc(phone.code) + '</strong>' +
          meta('Single-use code · Shares space names, first tasks and durations until disconnected.') +
          btn('phoneOff', 'Disconnect')
          : row('phoneOn', 'Connect phone', 'Share spaces for this visit · LAN requires TLS')) +
        meta('Saved on this PC') +
          toggle('Reduce motion', 'motion', s.motion) +
          toggle('Higher contrast', 'contrast', s.contrast) +
          toggle('Larger text', 'large', s.large) +
          meta('Ctrl + K · Spaces'),
      )
    case 'exit':
      return present(
        name,
        'End early?',
        para('The timer will stop. Your materials will stay open.') +
          noteBox('Resume note (optional)', 'Where should you start next time?') +
          actions(btn('close', 'Keep studying'), primary('end', 'End early')),
      )
    case 'memo':
      return present(
        name,
        'Resume note',
        noteBox('Where should you start next time?', 'Continue from question 12.') +
          actions(primary('saveNote', 'Save note')),
      )
    case 'edit':
      edit = structuredClone(sp)
      return present(
        name,
        sp.name ? 'Edit space' : 'Create Space',
        input('Subject', 'subject', sp.name, 32) +
          input('First task', 'task', sp.task, 92) +
          '<label>Focus minutes<input type="number" id="minutes" min="15" max="120" value="' +
          sp.minutes +
          '"></label>' +
          ['light', 'air']
            .map(
              (k, i) =>
                '<label>' +
                (i ? 'Atmosphere' : 'Lighting') +
                '<input type="range" min="0" max="100" id="' +
                k +
                '" value="' +
                sp[k] * 100 +
                '"></label>',
            )
            .join('') +
          meta('Saved on this PC.') +
          actions(primary('saveSpace', sp.name ? 'Save space' : 'Create Space'), btn('close', 'Cancel')) +
          (sp.name ? row('removeSpace', 'Remove space') : ''),
      )

    case 'resources': {
      const list = sp.resources
        .map(
          (item, i) =>
            '<div class="materialRow">' +
            row(
              'open:' + i,
              '<span class="grow">' +
                esc(item.title) +
                '<small class="kind">' +
                esc(item.hostname && item.hostname !== item.title ? item.hostname : kinds[item.kind]) +
                '</small></span>',
              'Open',
            ) +
            tool('map:' + i, 'Edit ' + item.title, 'edit', true) +
            '</div>',
        )
        .join('')
      return present(
        name,
        'Course materials',
        meta(esc(sp.name)) +
          (list || para('Add a link, file or app to open with Ready.')) +
          actions(btn('add', 'Add material', 'ghost')) +
          (!s.run && !phone && list && window.lunlo.onUnlock
            ? queued ? row('cancelQueue', 'Cancel next unlock') : row('queue', 'Open on next unlock', '', 'clock')
            : ''),
      )
    }
    case 'add':
      return present(
        name,
        'Add material',
        choice('Type', 'kind', Object.values(kinds), kinds.url) +
          input('Name (optional)', 'label', '', 256) +
          '<div id="address">' +
          input('HTTPS address', 'url', '', 2048) +
          '</div>' +
          actions(primary('register', 'Save material'), btn('resources', 'Cancel')),
      )
  }
}
const kinds = { url: 'HTTPS link', file: 'File', app: 'App' }
async function saveMaterial(index, item) {
  cancelQueue()
  const list = local().resources,
    previous = list[index]
  const known = (id) => s.spaces.some((sp) => sp.resources.some((o) => o.id === id))
  if (item && previous?.id !== item.id && known(item.id)) return feedback('That material is already saved.')
  try {
    await commit(() => {
      list.splice(index, previous ? 1 : 0, ...(item ? [item] : []))
      if (s.run && previous && previous.id !== item?.id)
        s.run.results = s.run.results.filter((o) => o.id !== previous.id)
    })
  } catch (error) {
    if (item && !known(item.id)) await window.lunlo.forget(item.id)
    throw error
  }
  draw()
  show('resources')
  if (previous && previous.id !== item?.id) {
    try {
      if ((await window.lunlo.forget(previous.id)) === true) return
    } catch {}
    feedback('Removed from this space. Windows could not clear the old registration.')
  }
}
async function register(index, kind, title, url) {
  if (kind === 'url') {
    try {
      const link = new URL(url)
      if (link.protocol !== 'https:' || link.username || link.password) throw Error()
    } catch {
      return feedback('Use an HTTPS address without credentials.')
    }
  }
  let item
  try {
    item = await M.register(kind, url, title)
  } catch {
    return feedback(
      'Could not save this ' +
        (kind === 'url' ? 'link. Check the address.' : kind + '. Try another selection.'),
    )
  }
  if (item) await saveMaterial(index, item)
}
async function launch(items, ready, incoming) {
  const requests = items.map(M.intent)
  await commit(() => {
    if (ready) {
      s.mode = 'launch'
      s.run = { results: [] }
      if (incoming) {
        s.index = incoming.spaceId
        Object.assign(s.run, { phoneId: incoming.id, task: incoming.task, minutes: incoming.minutes, pending: true })
      }
    }
    s.run.results = s.run.results.filter((o) => !requests.some((x) => x.id === o.id)).concat(requests)
  })
  opening = true
  draw()
  try {
    const results = await Promise.all(requests.map(M.launch))
    await commit(() => {
      if (s.run.phoneId) s.run.pending = false
      s.run.results = s.run.results.map((o) => results.find((x) => x.id === o.id) || o)
    })
  } finally {
    opening = false
    draw()
  }
}
async function handle(a) {
  toast('')
  const [act, arg] = a.split(':'),
    r = s.run,
    sp = local(),
    item = sp.resources[arg]
  const get = (id) => $('#' + id).value.trim()
  if (['settings', 'memo', 'edit', 'resources', 'exit', 'switch', 'add'].includes(act)) return show(act)
  let msg = ''
  switch (act) {
    case 'removeSpace':
      return present('removeSpace', 'Remove this space?',
        para('Remove ' + esc(sp.name) + ' and its saved note from Lunlo? Your files and apps will stay on this PC.') +
        actions(btn('close', 'Cancel'), btn('clearSpace', 'Remove space', 'ghost')))
    case 'clearSpace': {
      if (r || panel !== 'removeSpace') return
      cancelQueue()
      await commit(() => {
        s.spaces[s.index] = M.blankSpace()
        s.mode = 'orbit'
      })
      const removed = await Promise.allSettled(sp.resources.map(o => window.lunlo.forget(o.id)))
      msg = removed.some(o => o.status === 'rejected')
        ? 'Space removed. Some local registrations could not be cleared.' : 'Space removed.'
      break
    }
    case 'queue':
      if (r || !sp.resources.length) return
      return present('queue', 'Open on next unlock?',
        para('Keep Lunlo open in this space. The next time you unlock this PC today, Lunlo will open the saved materials once. The timer stays off.') +
        actions(btn('close', 'Cancel'), primary('armQueue', 'Set up unlock')))
    case 'armQueue': {
      if (r || phone || panel !== 'queue' || !sp.resources.length) return
      const expiry = new Date().setHours(24, 0, 0, 0)
      cancelQueue()
      queued = { index: s.index, expiry, timeout: setTimeout(() => {
        cancelQueue()
        draw()
        toast('Unlock request expired.')
      }, expiry - now()) }
      break
    }
    case 'cancelQueue':
      cancelQueue()
      break
    case 'close':
      return close()
    case 'skipTravel':
      scene?.skip?.()
      $('main h1')?.focus({ preventScroll: true })
      return
    case 'resume':
      browsing = null
      break
    case 'back':
      if (!canBrowse()) return
      cancelQueue()
      if (r) browsing = s.index
      else s.mode = 'orbit'
      break
    case 'previous':
    case 'next':
    case 'go':
    case 'pick':
    case 'enter':
      if (inRun()) return
      if (act === 'enter') {
        if (r || surface()) return
        s.mode = 'study'
      } else {
        const selected = arg !== undefined ? Number(arg) : (current() + (act === 'next' ? 1 : 5)) % 6
        if (act === 'go' && selected === current()) return r ? handle('resume') : show('edit')
        if (selected !== current()) cancelQueue()
        if (r) browsing = selected
        else {
          s.index = selected
          s.mode = 'orbit'
        }
      }
      break
    case 'saveSpace': {
      const name = get('subject'),
        task = get('task'),
        minutes = +get('minutes')
      if (!name || !task) return feedback('Enter a subject and first task.')
      if (!Number.isInteger(minutes) || minutes < 15 || minutes > 120)
        return feedback('Choose 15 to 120 minutes.')
      await commit(() => {
        s.spaces[s.index] = { ...edit, name, task, minutes }
      })
      cancelQueue()
      msg = 'Space saved.'
      break
    }
    case 'register':
      return register(
        sp.resources.length,
        Object.keys(kinds).find((k) => kinds[k] === get('kind')),
        get('label'),
        get('url'),
      )
    case 'map':
      return present(
        'map',
        'Edit material',
        input('Name', 'label', item.title, 256) +
          (item.kind === 'url'
            ? meta(esc(item.hostname || 'Hostname unavailable. Replace the link to show it.')) +
              input('Replacement HTTPS address (optional)', 'url', '', 2048)
            : row('replace:' + arg, 'Choose replacement ' + item.kind)) +
          actions(primary('updateItem:' + arg, 'Save'), btn('resources', 'Cancel')) +
          row('forget:' + arg, 'Remove from space'),
      )
    case 'replace':
      return register(+arg, item.kind, get('label'))
    case 'updateItem':
      if (!get('label')) return feedback('Enter a name.')
      if (item.kind === 'url' && get('url')) return register(+arg, item.kind, get('label'), get('url'))
      return saveMaterial(+arg, { ...item, title: get('label') })
    case 'forget':
      return present(
        'forget',
        'Remove material?',
        para(
          esc(sp.resources[arg].title) + ' will be removed from this space. Your original stays where it is.',
        ) + actions(btn('resources', 'Cancel'), btn('deleteItem:' + arg, 'Remove', 'ghost')),
      )
    case 'deleteItem':
      return saveMaterial(+arg, null)
    case 'open':
    case 'retry': {
      if (s.mode === 'launch') {
        await launch([item], false)
        if (dialog.open) close()
      } else {
        const outcome = await M.launch(M.intent(item))
        return feedback(item.title + ' · ' + labels[outcome.status] + ' ' + outcome.message)
      }
      break
    }
    case 'phoneOn':
      try {
        phone = await window.lunlo.phoneOn()
        cancelQueue()
        return show('settings')
      } catch {
        return feedback('Could not connect. Check the LAN address, certificate and port.')
      }
    case 'phoneOff':
      await window.lunlo.phoneOff()
      phone = invitation = null
      break
    case 'phoneReady': {
      if (r || !invitation) return
      const incoming = await window.lunlo.phoneClaim(invitation.id)
      invitation = null
      draw()
      if (!incoming) return feedback('This request changed. Review it again.')
      cancelQueue()
      try {
        await launch(subject(incoming.spaceId).resources, true, incoming)
      } finally {
        await window.lunlo.phoneRelease()
      }
      break
    }
    case 'ready':
      if (r || s.mode !== 'study') return
      cancelQueue()
      await launch(sp.resources, true)
      break
    case 'cancelPrep':
      if (s.mode !== 'launch') return
      await commit(() => {
        s.run = null
        s.mode = 'study'
      })
      break
    case 'continue':
      if (s.mode !== 'launch') return
      await commit(() => {
        r.deadline = now() + (r.minutes ?? sp.minutes) * 60000
        s.mode = 'focus'
      })
      break
    case 'finishTimer':
      if (!expired()) return
      await commit(() => {
        s.mode = 'complete'
      })
      break
    case 'saveNote':
      await commit(() => {
        sp.note = get('note')
      })
      msg = 'Note saved.'
      break
    case 'end':
    case 'finish':
    case 'skip':
      await commit(() => {
        if (act !== 'skip') sp.note = get('note')
        s.run = null
        s.mode = 'orbit'
      })
      msg = 'Session finished.'
      break
  }
  const dockFocus = document.activeElement?.matches('.orbitDock .destination')
  const restore = back || document.activeElement?.dataset.act
  close()
  draw()
  if (msg) toast(msg)
  if (['go', 'pick', 'previous', 'next'].includes(act)) scene?.hover(-1)
  const focusTarget =
    dockFocus && ['pick', 'next', 'previous'].includes(act)
      ? main.querySelector('.destination[aria-current=true]')
      : act === 'pick'
      ? main.querySelector('[data-act=enter],[data-act=resume],[data-act=edit]')
      : ['next', 'previous'].includes(act)
        ? document.querySelector('[data-act="' + act + '"]')
        : restore && document.querySelector('[data-act="' + restore + '"]')
  ;(focusTarget || $('main h1'))?.focus({ preventScroll: true })
}

async function perform(action) {
  if (busy) return
  busy = true
  dialog.setAttribute('aria-busy', 'true')
  try {
    await action()
  } catch {
    feedback('Could not save changes on this PC. Check storage and try again.')
  } finally {
    busy = false
    dialog.removeAttribute('aria-busy')
  }
}
const dispatch = (a) => perform(() => handle(a))

window.lunlo.onUnlock?.(() => {
  if (!queued) return
  const request = queued
  cancelQueue()
  if (busy || dialog.open || s.run || request.index !== s.index || now() >= request.expiry) {
    draw()
    return feedback('Nothing opened on unlock. Use Ready to open your materials.')
  }
  perform(() => launch(local().resources, true))
})

try {
  await M.load()
} catch {
  main.innerHTML =
    '<section class="content">' +
    head('Lunlo', 'Couldn’t load spaces', 'Check local storage and reopen Lunlo.') +
    actions(primary('reload', 'Try again')) +
    '</section>'
  main.querySelector('button').onclick = () => location.reload()
  throw Error('Local state unavailable')
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]')
  if (
    !b ||
    b.disabled ||
    busy ||
    (e.detail > 1 && ['open', 'retry', 'ready', 'continue'].includes(b.dataset.act.split(':')[0]))
  )
    return
  const a = b.dataset.act
  if (
    e.detail &&
    entryPointer &&
    entryPointer.action !== a &&
    ['ready', 'continue', 'enter'].includes(a) &&
    performance.now() - entryPointer.t < 420 &&
    Math.hypot(e.clientX - entryPointer.x, e.clientY - entryPointer.y) < 12
  )
    return
  entryPointer =
    e.detail && (a === 'ready' || a === 'enter' || a.startsWith('go:'))
      ? { action: a, x: e.clientX, y: e.clientY, t: performance.now() }
      : null
  dispatch(a)
})
dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  if (!busy) close()
})
dialog.addEventListener('input', (e) => {
  const field = e.target
  if (field.id === 'kind') {
    const link = field.value === kinds.url
    $('#address').hidden = !link
    $('[data-act=register]').innerHTML =
      (link ? 'Save material' : 'Choose ' + field.value.toLowerCase()) + icon('next')
  }
  if (edit && ['light', 'air'].includes(field.id)) {
    edit[field.id] = +field.value / 100
    prefs()
  }
  const key = field.dataset.toggle
  if (key) {
    if (busy) {
      field.checked = s[key]
      return
    }
    perform(async () => {
      try {
        await commit(() => {
          s[key] = field.checked
        })
      } finally {
        field.checked = s[key]
        prefs()
      }
    })
  }
})
addEventListener('keydown', (e) => {
  if (busy) return
  if (dialog.open) {
    if (panel === 'switch' && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault()
      const list = Array.from(dialog.querySelectorAll('.line'))
      list[(list.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : 5)) % 6].focus()
    }
    return
  }
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return
  if (e.repeat && e.key === 'Enter') {
    e.preventDefault()
    return
  }
  if (e.ctrlKey && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    if (canBrowse()) show('switch')
    return
  }
  if (e.key === 'Escape') {
    if (browsingRun()) dispatch('resume')
    else if (s.mode === 'launch') dispatch('cancelPrep')
    else if (s.mode === 'focus' && !expired()) show('exit')
    else if (surface()) dispatch('back')
    else if (current()) dispatch('go:0')
    else document.activeElement?.blur()
  }
  if (!surface() && ['ArrowLeft', 'ArrowRight'].includes(e.key))
    dispatch(e.key === 'ArrowRight' ? 'next' : 'previous')
})
nav.addEventListener('focusin', (e) => {
  if (e.target.matches(':focus-visible')) scene?.hover(+e.target.dataset.act.slice(3))
})
nav.addEventListener('focusout', () => scene?.hover(-1))
nav.addEventListener('pointerover', (e) => {
  const b = e.target.closest('button')
  if (b) scene?.hover(+b.dataset.act.slice(3))
})
nav.addEventListener('pointerout', () => scene?.hover(-1))
let lastWheel = 0
addEventListener('wheel', (e) => {
  if (
    !dialog.open &&
    !surface() &&
    !document.body.classList.contains('bare') &&
    !e.ctrlKey &&
    !e.target.closest('.content') &&
    Math.abs(e.deltaY) > 12 &&
    performance.now() - lastWheel > 790
  ) {
    lastWheel = performance.now()
    dispatch(e.deltaY > 0 ? 'next' : 'previous')
  }
})
// A phone request can change a timer but cannot dispatch a native launch.
let polling = false
setInterval(async () => {
  if (!phone || busy || polling) return
  polling = true
  const session = phone
  try {
    const update = await window.lunlo.phonePoll()
    if (busy || session !== phone || !update) return
    if (invitation?.id !== update.queued?.id) {
      invitation = update.queued
      if (invitation) cancelQueue()
      draw()
    }
    const command = update.request
    if (!command || s.run?.phoneId !== command.id) return
    const start = command.type === 'start' && s.mode === 'launch'
    const end = command.type === 'end' && s.mode === 'focus'
    if (!(start || end)) return
    await perform(async () => {
      await commit(() => {
        s.run.deadline = command.deadline
        s.mode = start && !expired() ? 'focus' : 'complete'
      })
      browsing = null
      draw()
    })
  } catch {
    feedback('Phone connection interrupted. Check Settings.')
  } finally {
    polling = false
  }
}, 600)
motion.onchange = prefs
setInterval(() => {
  if (s.mode !== 'focus' || busy) return
  const timer = browsingRun() ? $('#remaining') : $('.timer')
  if (timer) timer.textContent = format(s.run.deadline - now())
  if (!browsingRun() && expired() && !$('[data-act=finishTimer]')) draw()
}, 500)
draw()
addEventListener('coasts-missing', () => {
  scene = null
  canvas.hidden = true
  nav.hidden = true
  document.body.classList.remove('travel')
  prefs()
})
import('./scene.js')
  .then(({ stage }) => {
    scene = stage(canvas, hit)
    prefs()
    canvas.addEventListener('webglcontextlost', () => {
      scene = null
      canvas.hidden = true
      nav.hidden = true
      document.body.classList.remove('travel')
      prefs()
    })
  })
  .catch((err) => {
    console.warn(err)
    canvas.hidden = true
    nav.hidden = true
    prefs()
  })
