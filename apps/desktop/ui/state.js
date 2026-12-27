export const planets = ['Moon', 'Saturn', 'Earth', 'Mars', 'Neptune', 'Jupiter']
export const blankSpace = () => ({ name: '', task: '', resources: [], note: '', minutes: 25, light: 0.55, air: 0.4 })
export const s = {
  version: 1,
  spaces: planets.map(blankSpace),
  index: 0,
  mode: 'orbit',
  run: null,
  motion: false,
  contrast: false,
  large: false,
}
const statuses = ['opened', 'failed', 'unknown', 'skipped']
const string = (x, n) => typeof x === 'string' && x.length <= n
const validId = (id) => string(id, 256) && !!id.trim()
const validItem = (item) =>
  validId(item.id) &&
  ['file', 'url', 'app'].includes(item.kind) &&
  (item.hostname === undefined || (item.kind === 'url' && string(item.hostname, 2048))) &&
  string(item.title, 256) &&
  !!item.title.trim()
const validSpace = (sp) =>
  string(sp.name, 32) &&
  string(sp.task, 92) &&
  string(sp.note, 350) &&
  Number.isInteger(sp.minutes) &&
  sp.minutes >= 15 &&
  sp.minutes <= 120 &&
  [sp.light, sp.air].every((n) => Number.isFinite(n) && n >= 0 && n <= 1) &&
  Array.isArray(sp.resources) &&
  sp.resources.every(validItem)

export async function load() {
  const data = await window.lunlo.load()
  if (data === null) return
  const { run, mode, index, spaces, motion, contrast, large } = data
  // Earlier previews allowed shorter presets. Keep any running deadline intact.
  if (data.version === 1 && Array.isArray(spaces)) {
    for (const sp of spaces) {
      if (Number.isInteger(sp?.minutes) && sp.minutes > 0 && sp.minutes < 15) sp.minutes = 15
    }
  }
  if (
    data.version !== 1 ||
    !Array.isArray(spaces) ||
    spaces.length !== planets.length ||
    !spaces.every(validSpace) ||
    !Number.isInteger(index) ||
    !spaces[index] ||
    ![motion, contrast, large].every((k) => typeof k === 'boolean') ||
    !['orbit', 'study', 'launch', 'focus', 'complete'].includes(mode)
  )
    throw Error('Invalid spaces')
  const ids = spaces.flatMap((sp) => sp.resources.map((item) => item.id))
  if (new Set(ids).size !== ids.length) throw Error('Duplicate material')
  if (['launch', 'focus', 'complete'].includes(mode)) {
    if (
      !spaces[index].name ||
      (run?.phoneId !== undefined && (!validId(run.phoneId) || !string(run.task, 92) ||
        !run.task.trim() || !Number.isInteger(run.minutes) || run.minutes < 15 || run.minutes > 120)) ||
      !Array.isArray(run?.results) ||
      !run.results.every(
        (o) =>
          validId(o.id) && validId(o.operationId) && statuses.includes(o.status) && string(o.message, 512),
      ) ||
      (mode !== 'launch' && !Number.isSafeInteger(run.deadline))
    )
      throw Error('Invalid session')
  } else if (run) throw Error('Unexpected session')
  Object.assign(s, { run, mode, index, spaces, motion, contrast, large })
}

// Roll a rejected write back before accepting another action.
export async function commit(change) {
  const before = structuredClone(s)
  try {
    change()
    if ((await window.lunlo.save(structuredClone(s))) !== true) throw Error('Save rejected')
  } catch (error) {
    Object.assign(s, before)
    throw error
  }
}

export async function register(kind, url, title) {
  const item = kind === 'url' ? await window.lunlo.register(url) : await window.lunlo.pick(kind)
  if (item === null && kind !== 'url') return null
  const resource = { kind, id: item?.id, title: title || item?.label }
  if (kind === 'url') resource.hostname = new URL(url).hostname
  if (item?.kind !== kind || !validItem(resource)) throw Error('Invalid material')
  return resource
}

// Persist uncertainty first. Restarting never dispatches an interrupted operation.
export function intent(item) {
  return {
    id: item.id,
    operationId: crypto.randomUUID(),
    status: 'unknown',
    message: 'Check your windows before retrying.',
  }
}
export async function launch({ id, operationId }) {
  let timer
  try {
    const timeout = new Promise((resolve) => {
      timer = setTimeout(resolve, 30000)
    })
    const result = await Promise.race([window.lunlo.open(id, operationId), timeout])
    if (statuses.includes(result?.status) && string(result.message, 512))
      return { id, operationId, status: result.status, message: result.message }
  } catch {
  } finally {
    clearTimeout(timer)
  }
  return { id, operationId, status: 'unknown', message: 'Check your windows before retrying.' }
}
