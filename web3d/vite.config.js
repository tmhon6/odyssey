import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// base './' so the build works from any folder, e.g. tmhon6.github.io/odyssey/3d/
// Each level is its own page: index.html is Level 1, then level12.html, level17.html, level18.html.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        level12: resolve(import.meta.dirname, 'level12.html'),
        level17: resolve(import.meta.dirname, 'level17.html'),
        level18: resolve(import.meta.dirname, 'level18.html'),
      },
    },
  },
});
