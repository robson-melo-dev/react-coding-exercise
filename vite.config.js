import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base` must match the GitHub Pages subpath in package.json#homepage,
// otherwise the published bundle requests its assets from the domain root.
export default defineConfig({
  plugins: [react()],
  base: '/react-coding-exercise/',
  build: {
    outDir: 'dist',
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.{js,jsx}'],
  },
});
