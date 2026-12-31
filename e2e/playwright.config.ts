import { defineConfig } from '@playwright/test'

export default defineConfig({
  forbidOnly: true,
  use: {
    baseURL: 'http://localhost:4320',
    // The Chrome that is already installed, here and on GitHub's machines, so nothing is downloaded
    channel: 'chrome',
  },
  webServer: { command: 'node ../server/src/journey-server.ts', url: 'http://localhost:4320/api/health' },
})
