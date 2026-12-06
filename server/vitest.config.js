import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    setupFiles: ['./tests/setup.js'],
    testTimeout: 35000,
    hookTimeout: 35000,
    fileParallelism: false,
    poolOptions: {
      forks: {
        singleFork: true
      }
    }
  }
});
