import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173';
export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  testIgnore: ['**/shorelines.spec.ts', '**/series-switch.spec.ts'],
  workers: 1,
  outputDir: '../.review/goal2/production-results',
  use: { ...devices['Desktop Chrome'], channel: process.env.FICTION_ATLAS_BROWSER_CHANNEL, baseURL },
  webServer: {
    command: './node_modules/.bin/vite preview --host 127.0.0.1 --port 4173 --strictPort',
    cwd: process.cwd(),
    url: baseURL,
    reuseExistingServer: true,
    timeout: 30000,
  },
});
