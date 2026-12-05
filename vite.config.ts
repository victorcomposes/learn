import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// The site lives under a sub-path on GitHub Pages, so every URL stays relative.
export default defineConfig({
  base: './',
  plugins: [react()],
  // The lazy Labs chunk holds CodeMirror (about 520 kB, 175 kB gzip) and loads only on a lab page.
  build: { target: 'es2022', chunkSizeWarningLimit: 600 },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
