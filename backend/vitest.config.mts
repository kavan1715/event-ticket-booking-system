import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'src/tests/**/*.test.ts'],
    fileParallelism: false,
    clearMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/generated/**',
        'src/tests/**',
        'src/scripts/**',
        'src/types/**',
        'src/server.ts',
      ],
    },
  },
});
