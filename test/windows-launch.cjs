'use strict'
// Manual opt-in smoke. Opens one public example URL, a scratch note and a
// no-window test application. The file picker is substituted, never the launcher.
const { _electron: electron } = require('playwright')
const { randomUUID } = require('node:crypto')
const fs = require('node:fs/promises')
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const os = require('node:os')
const assert = require('node:assert/strict')

async function main() {
  if (process.platform !== 'win32' || !process.argv.includes('--open-test-materials')) {
    throw new Error('Use Windows and --open-test-materials to opt in to native launches.')
  }
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'Lunlo-verify-'))
  const profile = path.join(root, 'profile')
  const exe = path.join(root, 'StudyFixture.exe')
  const note = path.join(root, 'Lunlo test note.txt')
  const source = path.join(root, 'Fixture.cs')
  const marker = path.join(root, 'started.txt')
  await fs.writeFile(note, 'Lunlo test note. You can close this file.')
  await fs.writeFile(source, 'using System; using System.IO; class Fixture { static void Main() { File.AppendAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"started.txt"),"1"); } }')
  execFileSync(path.join(process.env.WINDIR, 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe'),
    ['/nologo', '/target:winexe', '/out:' + exe, source], { windowsHide: true })
  const executablePath = process.env.LUNLO_EXE || require('electron')
  const args = [...(process.env.LUNLO_EXE ? [] : ['.']), '--user-data-dir=' + profile]
  const operations = []
  for (let round = 0; round < 2; round++) {
    const app = await electron.launch({ executablePath, args, timeout: 18000 })
    try {
      const page = await app.firstWindow({ timeout: 10000 })
      page.setDefaultTimeout(8000)
      await page.waitForSelector('main h1')
      assert.equal(await app.evaluate(({ app }) => app.getPath('userData')), profile)
      assert.equal(await page.evaluate(() => typeof window.require), 'undefined')
      assert.equal(await page.evaluate(() => window.open('https://example.org/') === null), true)
      console.log('Home:', await page.locator('main h1').textContent(), 'WebGL:', await page.locator('canvas').getAttribute('class'))
      if (!round) {
        await app.evaluate(({ dialog }, choices) => {
          dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [choices.shift()] })
        }, [exe, note])
        const ids = await page.evaluate(async () => [
          await window.lunlo.pick('app'), await window.lunlo.pick('file'),
          await window.lunlo.register('https://example.org/')
        ])
        for (const { id, kind } of ids) operations.push({ id, kind, operation: randomUUID() })
      }
      for (const item of operations) {
        const result = await page.evaluate(({ id, operation }) => window.lunlo.open(id, operation), item)
        console.log(item.kind, result.status)
        assert.equal(result.status, round === 0 ? 'opened' : 'skipped')
      }
    } finally {
      await app.close()
    }
  }
  assert.equal(await fs.readFile(marker, 'utf8'), '1')
  console.log('PASS native dispatch and restart deduplication')
  await fs.rm(root, { recursive: true, force: true })
}
main().catch(error => { console.error(error); process.exitCode = 1 })
