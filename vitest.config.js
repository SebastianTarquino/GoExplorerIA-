import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    environment: 'node',
    setupFiles: ['dotenv/config'],
    fileParallelism: false,
    testTimeout: 90_000,
  },
});
