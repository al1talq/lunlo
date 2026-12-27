'use strict'
const { _electron: electron, chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const os = require('node:os')

async function run() {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'Lunlo-browser-'))
  let app, browser
  try {
    app = await electron.launch({
      args: ['.', '--user-data-dir=' + profile],
      env: {...process.env, LUNLO_PHONE_IP: '127.0.0.1'}
    })
    const pc = await app.firstWindow()
    pc.setDefaultTimeout(7000)
    const click = action => pc.locator('[data-act="' + action + '"]:visible').last().click()
    const capture = async (page, name) => {
      if (!process.argv.includes('--capture')) return
      await fs.mkdir('docs/images', {recursive:true})
      await page.screenshot({path:'docs/images/' + name + '.jpg',quality:92})
    }
    await click('edit')
    await pc.fill('#subject','Chemistry')
    await pc.fill('#task','Review the periodic table')
    await click('saveSpace')
    if (process.argv.includes('--capture')) await pc.waitForFunction(() => !document.querySelector('#toast').textContent)
    await capture(pc,'orbit')
    await click('settings')
    await click('phoneOn')
    browser = await chromium.launch({channel:'msedge'})
    const phone = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
    phone.setDefaultTimeout(8000)
    await phone.goto(await pc.innerText('#phoneUrl'))
    await phone.fill('#code',await pc.innerText('#phoneCode'))
    await phone.click('#pair button')
    await pc.keyboard.press('Escape')
    await phone.click('#openPrepare')
    await phone.fill('#task','Draw the Lewis structure of water')
    await phone.fill('#minutes','35')
    await phone.locator('#minutes').blur()
    await capture(phone,'prepare')
    await phone.click('#prepare')
    await phone.locator('#cancel').waitFor()
    await pc.locator('[data-act=phoneReady]').waitFor()
    await capture(pc,'ready')
    await click('phoneReady')
    await phone.click('#start')
    await phone.locator('#timer').waitFor()
    await pc.locator('.timer').waitFor()
    assert.match(await pc.innerText('.timer'),/^3[45]:/)
    assert.match(await pc.innerText('main'),/Lewis structure/)
    await phone.reload()
    await phone.locator('#timer').waitFor()
    await capture(phone,'focus')
    await phone.click('#end')
    await phone.getByRole('button',{name:'End session'}).click()
    await pc.locator('[data-act=skip]').waitFor()
    await click('skip')
    await phone.locator('#openPrepare').waitFor()
    await phone.click('#openPrepare')
    assert.equal(await phone.inputValue('#task'),'Review the periodic table')
    assert.equal(await phone.inputValue('#minutes'),'25')
    console.log('PASS Edge phone UI, Electron Ready, focus, reload, early exit and unchanged defaults')
  } finally {
    await browser?.close()
    await app?.close()
    await fs.rm(profile,{recursive:true,force:true,maxRetries:5})
  }
}
run().catch(error => {console.error(error);process.exitCode=1})
