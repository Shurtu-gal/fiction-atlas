import { defineConfig, devices } from '@playwright/test';

const origin = 'http://127.0.0.1:4181';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  use: {
    ...devices['Desktop Chrome'],
    channel: process.env.FICTION_ATLAS_BROWSER_CHANNEL || undefined,
    baseURL: origin,
  },
  webServer: {
    command: 'npm run atlas:build && vite --host 127.0.0.1 --port 4181 --strictPort',
    url: origin,
    timeout: 20_000,
  },
});
