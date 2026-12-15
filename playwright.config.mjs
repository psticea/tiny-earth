import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  timeout: 90000,
  workers: 2,
  fullyParallel: true,
  use: {
    baseURL: 'http://127.0.0.1:4193',
    isMobile: true,
    hasTouch: true,
    screenshot: 'only-on-failure',
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4193 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4193',
  },
})
