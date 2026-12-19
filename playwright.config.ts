import { defineConfig } from '@playwright/test'

const port = Number(process.env.BUFFET_TEST_PORT || 4197)
const baseURL = 'http://127.0.0.1:' + port

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL,
    channel: process.env.BROWSER_CHANNEL ?? 'chrome',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port ' + port + ' --strictPort',
    url: baseURL,
  },
})
