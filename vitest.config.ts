import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: '.',
  test: {
    include: ['app/src/**/*.test.ts', 'worker/src/**/*.test.ts'],
    environment: 'node',
  },
});
