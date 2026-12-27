'use strict'
const { app, BrowserWindow, dialog, ipcMain, Menu, powerMonitor, protocol, session, shell } = require('electron')
const path = require('node:path')
const { createStore } = require('./native/store.cjs')
const { entry, serve, allowedSender } = require('./host.cjs')

let win, winCleanup
let closing = false
const pending = new Set()
app.setAppUserModelId('com.lunlo.desktop')
app.enableSandbox()
protocol.registerSchemesAsPrivileged([{
  scheme: 'lunlo', privileges: { standard: true, secure: true, supportFetchAPI: true }
}])

async function choose(kind) {
  if (!['file', 'app'].includes(kind)) throw new Error('Unsupported material.')
  const targetApp = kind === 'app'
  const result = await dialog.showOpenDialog(win, {
    title: targetApp ? 'Choose an installed study app' : 'Choose a course file',
    properties: ['openFile', 'dontAddToRecent'],
    filters: targetApp ? [{ name: 'Windows applications', extensions: ['exe'] }] :
      [{ name: 'Course materials', extensions: ['pdf','txt','md','docx','pptx','xlsx','csv','jpg','jpeg','png','webp','epub'] }]
  })
  return result.canceled ? null : result.filePaths[0] || null
}

async function launch(kind, target) {
  if (kind === 'url') {
    const u = new URL(target)
    if (u.protocol !== 'https:' || u.username || u.password) throw new Error('Invalid link.')
    return shell.openExternal(u.href)
  }
  if (!['file', 'app'].includes(kind) || !path.isAbsolute(target)) throw new Error('Invalid resource.')
  const error = await shell.openPath(target)
  if (error) throw new Error('Windows could not open that material.')
}

// Follow the persisted deadline while the study window is minimized.
// Closing Lunlo never schedules a background process or changes other windows.
let ticker
function syncProgress(state) {
  clearInterval(ticker)
  const end = state?.run?.deadline
  const duration = (state?.run?.minutes ?? state?.spaces?.[state.index]?.minutes) * 60000
  if (state?.mode !== 'focus' || !Number.isSafeInteger(end) || !(duration > 0 && duration <= 7200000)) {
    win.setProgressBar(-1)
    win.flashFrame(false)
    return
  }
  function tick() {
    if (win.isDestroyed()) return clearInterval(ticker)
    const left = end - Date.now()
    if (left > 0) return win.setProgressBar(Math.max(0, 1 - left / duration))
    clearInterval(ticker)
    win.setProgressBar(-1)
    if (!win.isFocused()) win.flashFrame(true)
  }
  ticker = setInterval(tick, 1000)
  tick()
}

function connect(store) {
  const phone = require('./native/handoff.cjs').phoneBridge()
  Object.assign(store, phone)
  winCleanup = () => phone.phoneOff()
  const arities = { phoneOn: 0, phoneOff: 0, phonePoll: 0, phoneClaim: 1, phoneRelease: 0, load: 0, save: 1, pick: 1, register: 1, open: 2, forget: 1 }
  for (const [method, arity] of Object.entries(arities)) {
    ipcMain.handle('study:' + method, async (event, ...args) => {
      if (closing || !allowedSender(event, win) || args.length !== arity) throw new Error('Request refused.')
      const job = Promise.resolve().then(() => store[method](...args))
      pending.add(job)
      try {
        const value = await job
        if (method === 'load' || method === 'save') {
          const state = method === 'load' ? value : args[0]
          phone.observe(state)
          syncProgress(state)
        }
        return value
      } catch {
        // Never return filesystem errors or paths through IPC.
        throw new Error(method === 'register' ? 'Enter a valid HTTPS address without credentials.' :
          'Lunlo could not complete this action on this PC.')
      } finally {
        pending.delete(job)
      }
    })
  }
}

async function boot() {
  Menu.setApplicationMenu(null)
  const ses = session.defaultSession
  ses.setPermissionRequestHandler((_wc, _permission, callback) => callback(false))
  ses.setPermissionCheckHandler(() => false)
  ses.on('will-download', event => event.preventDefault())
  protocol.handle('lunlo', serve)
  const store = await createStore({ dir: path.join(app.getPath('userData'), 'study-v1'), choose, launch })
  connect(store)
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 400, minHeight: 550,
    title: 'Lunlo', backgroundColor: '#050e1e', show: false,
    icon: path.join(__dirname, 'lunlo.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'), sandbox: true, contextIsolation: true,
      nodeIntegration: false, webSecurity: true, webviewTag: false, devTools: !app.isPackaged
    }
  })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  powerMonitor.on('unlock-screen', () => {
    if (!closing && !win.isDestroyed() && win.webContents.getURL() === entry) {
      win.webContents.send('study:unlocked')
    }
  })
  win.on('focus', () => win.flashFrame(false))
  win.on('closed', () => { clearInterval(ticker); winCleanup() })
  win.webContents.on('will-navigate', event => event.preventDefault())
  win.webContents.on('will-attach-webview', event => event.preventDefault())
  win.webContents.on('render-process-gone', (_event, details) => {
    if (closing || details.reason === 'clean-exit') return
    dialog.showErrorBox('Lunlo closed unexpectedly', 'Reopen Lunlo to resume your saved space. Check open materials before retrying.')
    app.exit(1)
  })
  win.on('close', event => {
    if (!pending.size) return
    event.preventDefault()
    if (closing) return
    closing = true
    Promise.allSettled([...pending]).then(() => win.close())
  })
  await win.loadURL(entry)
  win.show()
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!win || win.isDestroyed()) return
    if (win.isMinimized()) win.restore()
    win.focus()
  })
  app.on('window-all-closed', () => app.quit())
  app.whenReady().then(boot).catch(() => {
    dialog.showErrorBox('Could not start Lunlo', 'Check that this PC has free space and that your user folder is writable.')
    app.exit(1)
  })
}
