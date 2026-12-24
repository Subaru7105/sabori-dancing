import { defineConfig, devices } from '@playwright/test';

const PORT = 5199;

// インストール済みの Chrome を使うため、ブラウザの追加ダウンロードは不要
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 3,
  timeout: 30_000,
  reporter: 'list',
  use: { locale: 'ja-JP', baseURL: `http://localhost:${PORT}`, channel: 'chrome', actionTimeout: 8_000, trace: 'retain-on-failure' },
  projects: [
    { name: 'pc', use: { ...devices['Desktop Chrome'], channel: 'chrome', viewport: { width: 1280, height: 720 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`, port: PORT, reuseExistingServer: false,
    // 実在しない接続先。応答はテスト側で用意する
    env: { SUPABASE_URL: 'http://ranking.test', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' },
  },
});
