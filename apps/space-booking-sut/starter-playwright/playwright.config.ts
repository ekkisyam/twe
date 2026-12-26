import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import fs from 'node:fs';

dotenv.config();

const BASE_URL = process.env.BASE_URL ?? 'https://labs.testingwithekki.com';
const SANDBOX_ID = process.env.SANDBOX_ID ?? 'starter-lokal';
const SYSTEM_CHROME = '/usr/bin/google-chrome';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    extraHTTPHeaders: {
      'X-Sandbox-Id': SANDBOX_ID,
    },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...(process.env.PLAYWRIGHT_USE_SYSTEM_CHROME === 'true' && fs.existsSync(SYSTEM_CHROME)
      ? { launchOptions: { executablePath: SYSTEM_CHROME } }
      : {}),
  },
  projects: [
    {
      name: 'api',
      testMatch: /tests\/api\/.*\.spec\.ts/,
    },
    {
      name: 'chromium',
      testMatch: /tests\/web\/.*\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],
});
