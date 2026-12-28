import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const dir = 'dist/mobile-app';
await mkdir(dir, { recursive: true });
const { output } = await build({
  configFile: false, plugins: [react()],
  build: { write: false, copyPublicDir: false, cssCodeSplit: false,
    rolldownOptions: { input: 'src/Standalone.tsx', output: { format: 'iife' } } }
});
const code = output.find(file => file.type === 'chunk').code;
let css = output.find(file => file.fileName.endsWith('.css')).source;
const embed = async (path, mime) => 'data:' + mime + ';base64,' + (await readFile('public/' + path)).toString('base64');
for (const [font, format] of [['nunito-variable.ttf', 'ttf'], ['instrument-sans-latin.woff2', 'woff2']]) {
  const path = 'fonts/' + font;
  css = css.replace('/' + path, await embed(path, 'font/' + format));
}
const art = { Moon: await embed('moon-smooth.png', 'image/png') };
for (const name of ['Earth', 'Saturn', 'Mars', 'Jupiter', 'Neptune']) {
  art[name] = await embed('planets/' + name.toLowerCase() + '.webp', 'image/webp');
}
const notices = await Promise.all(['react', 'react-dom', 'scheduler', 'lucide-react']
  .map(name => 'node_modules/' + name + '/LICENSE')
  .concat(['../LICENSE', 'public/fonts/Nunito-OFL.txt', 'public/fonts/InstrumentSans-OFL.txt'])
  .map(async path => path + '\n' + await readFile(path, 'utf8')));
const html = `<!doctype html>
<html lang="en" class="mobile-preview" data-standalone><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Lunlo · Study</title><meta name="theme-color" content="#06090f">
<meta name="description" content="Plan your study session, focus and save a note for next time.">
<style>${css}</style></head><body><div id="root"></div>
<noscript>Enable JavaScript in your browser to run Lunlo.</noscript>
<small hidden id="offline-warning">Offline installation unavailable. Keep this page open.</small>
<script>window.lunloArtwork=${JSON.stringify(art)};\n${code.replace(/<\/script/gi, '<\\/script')}</script>
<template id="licenses">${notices.join('\n').replace(/[ \t]+$/gm, '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</template>
</body></html>`;
await writeFile('dist/Lunlo.html', html);
const hosted = html.replace('</head>', '<link rel="manifest" href="./app.webmanifest"><link rel="apple-touch-icon" href="./icon.png"></head>');
await writeFile(dir + '/index.html', hosted);
await copyFile('../apps/desktop/lunlo.png', dir + '/icon.png');
await copyFile('mobile/app.webmanifest', dir + '/app.webmanifest');
const cache = createHash('sha256');
for (const path of ['index.html','app.webmanifest','icon.png']) cache.update(await readFile(dir + '/' + path));
await writeFile(dir + '/sw.js', (await readFile('mobile/sw.js','utf8')).replace('CACHE_ID', cache.digest('hex').slice(0,16)));
