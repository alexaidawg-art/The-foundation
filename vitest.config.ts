import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Some tests replay whole recorded lives. The default of 5 seconds is too short for that on a busy machine.
    testTimeout: 30000,
  },
})
