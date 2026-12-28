'use strict'
const { chromium, webkit } = require('playwright')
const { createServer } = require('node:http')
const { readFile } = require('node:fs/promises')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')

const files = {
  'index.html': 'text/html', 'sw.js': 'text/javascript',
  'app.webmanifest': 'application/manifest+json', 'icon.png': 'image/png'
}
const server = createServer(async (req, res) => {
  const file = req.url === '/' ? 'index.html' : req.url.slice(1)
  if (!Object.hasOwn(files, file)) return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': files[file] })
  res.end(await readFile('website/dist/mobile-app/' + file))
})

async function check(engine, origin) {
  const browser = await engine.launch(engine === webkit && process.env.WEBKIT_BIN ?
    { executablePath: process.env.WEBKIT_BIN } : {})
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    page.setDefaultTimeout(7000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const tap = name => page.getByRole('button', { name, exact: true }).click()
    const data = () => page.evaluate(() => JSON.parse(localStorage.getItem('lunlo-standalone-v1')))
    await page.goto(origin)
    await page.waitForSelector('[role=timer]')
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    assert.equal((await data()).history.length, 0)
    assert.equal((await data()).spaces.length, 0)
    await tap('Prepare')
    await page.fill('[name=space]', 'Chemistry')
    await tap('Add space')
    await page.fill('[name=task]', 'Read chapter 2')
    await tap('Prepare session')
    assert.equal((await data()).timer, null)
    await tap('Focus')
    await page.waitForFunction(() => document.querySelector('[role=timer]').textContent !== '25:00')
    await tap('Pause')
    await page.context().setOffline(true)
    await page.reload()
    await tap('Resume')
    await tap('End focus')
    await tap('End session')
    assert.equal((await data()).history.length, 1)
    await tap('Resume note')
    await page.fill('textarea', 'Review page 12')
    await tap('Save note')
    await page.reload()
    await page.waitForSelector('[role=timer]')
    assert.equal((await data()).notes.Chemistry, 'Review page 12')
    assert.equal((await data()).task, 'Read chapter 2')
    assert.equal(await page.evaluate(() => [...document.images].every(image => image.naturalWidth > 0)), true)
    await tap('Settings')
    page.once('dialog', dialog => dialog.accept())
    await tap('Clear local data')
    await page.waitForSelector('[role=timer]')
    assert.equal((await data()).history.length, 0)
    assert.deepEqual((await data()).notes, {})
    const local = await browser.newPage({ viewport: { width: 360, height: 740 } })
    await local.context().setOffline(true)
    local.on('pageerror', e => errors.push(e.message))
    await local.goto(pathToFileURL(resolve('website/dist/Lunlo.html')).href)
    await local.getByRole('button', { name: 'Focus', exact: true }).click({ timeout: 7000 })
    await local.getByRole('button', { name: 'Pause', exact: true }).waitFor({ timeout: 7000 })
    assert.deepEqual(errors, [])
    console.log('PASS', engine.name(), 'standalone download, offline reload, focus, history, notes and local reset')
  } finally { await browser.close() }
}

server.listen(0, '127.0.0.1', async () => {
  try {
    for (const engine of [chromium, webkit]) await check(engine, 'http://127.0.0.1:' + server.address().port)
  } catch (error) { console.error(error); process.exitCode = 1 }
  finally { server.close() }
})
