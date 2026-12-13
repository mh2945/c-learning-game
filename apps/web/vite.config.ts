import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// fonts.css points at the woff2 files through this alias, so only the faces it names are bundled.
const galmuriDist = join(dirname(createRequire(import.meta.url).resolve('galmuri/package.json')), 'dist');

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@galmuri': galmuriDist } },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  // The clang loader uses top-level await and dynamic import, which only module workers support.
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['@yowasp/clang'] },
  build: {
    target: 'es2023',
    // The licences of the npm packages in the build; those of the compiler, the font and the effects are in
    // public/licenses. CreditsDialog links them all.
    license: { fileName: 'licenses/packages.txt' },
    // Never inline these: the compile worker matches clang assets by file name for its integrity
    // check, and a small file such as llvm.core4.wasm would otherwise become a data URL.
    assetsInlineLimit: (file) => (/\.(wasm|tar|woff2|pch|o)$/.test(file) ? false : undefined),
  },
});
