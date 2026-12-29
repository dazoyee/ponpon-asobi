import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173/ponpon-asobi/',
    locale: 'ja-JP',
  },
  projects: [
    { name: 'iPhone', testIgnore: 'sound.spec.ts', use: { ...devices['iPhone 15'] } },
    { name: 'iPhone landscape', testIgnore: 'sound.spec.ts', use: { ...devices['iPhone 15 landscape'] } },
    // Windows 版の WebKit には Web Audio がないため、音は Chromium で確かめる。
    { name: 'sound', testMatch: 'sound.spec.ts', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173/ponpon-asobi/',
    reuseExistingServer: !process.env.CI,
  },
});
