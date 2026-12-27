import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const outDir = '../apps/desktop/phone/build';
await build({
  configFile: false, plugins: [react()], publicDir: 'public',
  build: {
    outDir, emptyOutDir: true, copyPublicDir: false, cssCodeSplit: false,
    rolldownOptions: {
      input: 'src/Companion.tsx',
      output: { entryFileNames: 'phone.js', assetFileNames: 'phone.[ext]' }
    }
  }
});
for (const dependency of ['react', 'react-dom', 'scheduler', 'lucide-react']) {
  await copyFile('node_modules/' + dependency + '/LICENSE', join(outDir, dependency + '-LICENSE.txt'));
}
for (const dir of ['fonts', 'planets']) await mkdir(join(outDir, dir), { recursive: true });
for (const file of ['fonts/nunito-variable.ttf', 'fonts/instrument-sans-latin.woff2', 'fonts/Nunito-OFL.txt',
  'moon-smooth.png', ...['earth','saturn','mars','jupiter','neptune'].map(name => 'planets/' + name + '.webp')]) {
  await copyFile(join('public', file), join(outDir, file));
}
