'use strict'
const path = require('node:path')
const { readFile } = require('node:fs/promises')

const origin = 'lunlo://study/'
const entry = origin + 'index.html'
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.json': 'application/json'
}
const assets = new Set([
  'index.html', 'app.js', 'state.js', 'ui.css', 'instrument-sans-latin.woff2',
  'scene.js', 'skyfield.js', 'terrain.js', 'models.js', 'earth.js', 'land-110m.json',
  'three.module.min.js', 'three.core.min.js'
])
for (let i = 0; i < 6; i++) {
  assets.add('shots/world' + i + '.jpg')
  assets.add('shots/land' + i + '.jpg')
}
const csp = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"

async function serve({ url, method }) {
  const file = url.slice(origin.length)
  if (method !== 'GET' || !url.startsWith(origin) || !assets.has(file)) {
    return new Response(null, { status: 404 })
  }
  try {
    return new Response(await readFile(path.join(__dirname, 'ui', file)), {
      headers: { 'Content-Type': types[path.extname(file)], 'Content-Security-Policy': csp,
        'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' }
    })
  } catch {
    return new Response(null, { status: 404 })
  }
}

function allowedSender(event, window) {
  return !!window && !window.isDestroyed() && event.sender === window.webContents &&
    !!event.senderFrame && event.senderFrame === window.webContents.mainFrame &&
    event.senderFrame.url === entry
}

module.exports = { entry, serve, allowedSender, assets }
