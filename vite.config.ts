import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

import { resolve } from 'node:path';

export default defineConfig({
  root: 'app',
  base: '/Bandido/',
  plugins: [react()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), 'app/index.html'),
        ezra: resolve(process.cwd(), 'app/ezra.html'),
        ezraPath: resolve(process.cwd(), 'app/EZRA/index.html'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/@firebase/firestore')) return 'firebase-firestore';
          if (id.includes('/node_modules/@firebase/auth')) return 'firebase-auth';
          if (id.includes('/node_modules/@firebase/storage')) return 'firebase-storage';
          if (id.includes('/node_modules/@firebase/app')) return 'firebase-app';
          if (id.includes('/node_modules/react')) return 'react-vendor';
        },
      },
    },
  },
});
