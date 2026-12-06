import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { readdirSync } from 'node:fs';

// base './' so the build works from any folder, e.g. tmhon6.github.io/odyssey/3d/
// Each level is its own page: index.html is Level 1, then level2.html ... level18.html.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      // every levelN.html next to index.html is its own page
      input: Object.fromEntries([
        ['main', 'index.html'],
        ...readdirSync(import.meta.dirname).filter((f) => /^level\d+\.html$/.test(f)).map((f) => [f.replace('.html', ''), f]),
      ].map(([k, f]) => [k, resolve(import.meta.dirname, f)])),
    },
  },
});
