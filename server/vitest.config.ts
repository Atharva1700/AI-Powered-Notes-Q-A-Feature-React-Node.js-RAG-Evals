import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test_db',
      ANTHROPIC_API_KEY: 'test-key-not-used-in-unit-tests',
    },
  },
});
