import { defineConfig, devices } from '@playwright/test';

// Con BASE_URL las pruebas apuntan a otro ambiente y no se levanta el mock.
const baseURL = process.env.BASE_URL ?? 'http://localhost:4010';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.BASE_URL
    ? undefined
    : { command: 'node mock/servidor.js', url: `${baseURL}/financiacion/simulador` },
});
