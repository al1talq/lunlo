import { writeFile, mkdir } from 'node:fs/promises';
import { Buffer } from 'node:buffer';
import { setTimeout } from 'node:timers';
import console from 'node:console';
const { fetch, WebSocket } = globalThis;

const targets = await fetch('http://127.0.0.1:9333/json').then(r => r.json());
const target = targets.find(t => t.type === 'page');
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(resolve => socket.addEventListener('open', resolve, { once: true }));
let sequence = 0;
const pending = new Map();
socket.addEventListener('message', e => {
  const value = JSON.parse(String(e.data));
  if (value.id && pending.has(value.id)) {
    const { resolve, reject } = pending.get(value.id);
    pending.delete(value.id);
    if (value.error) reject(new Error(JSON.stringify(value.error))); else resolve(value.result);
  }
});
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});
const evaluate = async expression => {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
};
const settle = async () => {
  for (let attempt = 0; attempt < 40; attempt++) {
    if (await evaluate("document.readyState === 'complete' && !!document.querySelector('main h1')")) break;
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  await evaluate('document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))');
};
const output = '.impeccable/review';
await mkdir(output, { recursive: true });
await send('Page.enable');
await send('Runtime.enable');
const report = [];
const paths = ['/', '/how-it-works', '/the-idea', '/faq', '/waitlist'];
for (const width of [1440, 390, 320, 768, 1024]) {
  await send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: width < 761 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  for (const path of paths) {
    await send('Page.navigate', { url: `http://127.0.0.1:4173${path}` });
    await settle();
    const state = await evaluate(`({path:location.pathname,width:innerWidth,scrollWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,h1:document.querySelector('h1')?.innerText,oldCTA:document.body.innerText.includes('Get Lunlo'),badImages:[...document.images].filter(i=>!i.complete||!i.naturalWidth).length,links:[...document.querySelectorAll('a[href^="/"]')].map(a=>a.getAttribute('href')),clipped:[...document.querySelectorAll('main p,main h1,main h2,main h3,input,select')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.left< -1)}).map(e=>({tag:e.tagName,text:e.innerText,left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right}))})`);
    report.push(state);
    if (width === 1440 || width === 390) {
      const name = path === '/' ? 'home' : path.slice(1);
      const screenshot = await send('Page.captureScreenshot', { captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: state.height, scale: 1 } });
      await writeFile(`${output}/${name}-${width}.png`, Buffer.from(screenshot.data, 'base64'));
    }
  }
}
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 1000, deviceScaleFactor: 1, mobile: true });
await send('Page.navigate', { url: 'http://127.0.0.1:4173/faq' });
await settle();
const faq = await evaluate(`(()=>{const b=document.querySelector('#question-3');b.click();return new Promise(r=>requestAnimationFrame(()=>r({expanded:b.getAttribute('aria-expanded'),answerVisible:!document.querySelector('#answer-3').hidden})))})()`);
const menu = await evaluate(`(()=>{document.querySelector('.menu-toggle').click();return new Promise(r=>requestAnimationFrame(()=>r({expanded:document.querySelector('.menu-toggle').getAttribute('aria-expanded'),links:document.querySelectorAll('#mobile-navigation a').length})))})()`);
await send('Page.navigate', { url: 'http://127.0.0.1:4173/waitlist' });
await settle();
const emptyForm = await evaluate(`document.querySelector('form').checkValidity()`);
const emailField = await evaluate(`(()=>{const e=document.querySelector('#email');e.focus();return e.getBoundingClientRect().toJSON()})()`);
await send('Input.insertText', { text: 'preview@example.com' });
await evaluate(`document.querySelector('form').requestSubmit()`);
await new Promise(resolve => setTimeout(resolve, 100));
const waitlist = await evaluate(`({confirmation:document.querySelector('.form-success')?.innerText,focused:document.activeElement?.textContent,storedKeys:Object.keys(localStorage)})`);
await send('Page.navigate', { url: 'http://127.0.0.1:4173/' });
await settle();
for (let attempt = 0; attempt < 30; attempt++) {
  if (await evaluate("!!document.querySelector('.moon-canvas canvas')")) break;
  await new Promise(resolve => setTimeout(resolve, 200));
}
const moon = await evaluate(`({canvas:!!document.querySelector('.moon-canvas canvas'),paused:document.querySelector('[aria-label="Resume moon rotation"]')?.getAttribute('aria-pressed')})`);
await writeFile(`${output}/checks.json`, JSON.stringify({ layouts: report, faq, menu, emptyForm, emailField, waitlist, moon }, null, 2));
console.log(JSON.stringify({ layouts: report.map(({path,width,scrollWidth,clipped,badImages,oldCTA})=>({path,width,scrollWidth,clipped,badImages,oldCTA})),faq,menu,emptyForm,waitlist,moon }, null, 2));
socket.close();
