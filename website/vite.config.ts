import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()], server: { port: 5173, strictPort: true, watch: { ignored: ['**/.chrome-qa/**', '**/.visual-qa*/**', '**/.impeccable/review/**'] } }, build: { rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules\/three/ }] } } } } });
