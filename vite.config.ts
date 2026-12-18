import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  root: 'app',
  base: '/Bandido/',
  plugins: [react()],
  build: { outDir: '../dist', emptyOutDir: true },
});
