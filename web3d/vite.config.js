import { defineConfig } from 'vite';

// base './' so the build works from any folder, e.g. tmhon6.github.io/odyssey/3d/
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
});
