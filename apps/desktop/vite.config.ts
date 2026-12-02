import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { dirname, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';

const desktopRoot = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [vue()],
  root: resolvePath(desktopRoot, 'src/renderer'),
  publicDir: resolvePath(desktopRoot, 'assets'),
  build: { outDir: resolvePath(desktopRoot, 'dist/renderer'), emptyOutDir: true },
});
