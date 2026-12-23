import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/*.spec.ts'],
    // Each spec compiles and runs a Blood program.
    testTimeout: 60_000,
  },
});
