import { defineConfig, devices } from '@playwright/test'

const PORT = 4173

// E2E always runs against the production build in local data mode (PRD 12.4),
// so the tests never depend on the network or on Supabase.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    env: { VITE_DATA_SOURCE: 'local' },
    timeout: 120_000,
  },
})
