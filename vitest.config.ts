import { defineConfig } from 'vitest/config';

const setupFiles = ['./scripts/vitest.setup.ts'];
export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', include: ['{packages,apps}/**/*.test.{ts,tsx}'], setupFiles } },
      { test: { name: 'acceptance', include: ['acceptance/*.test.{ts,tsx}'], setupFiles } },
    ],
  },
});
