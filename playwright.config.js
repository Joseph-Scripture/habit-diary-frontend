import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'
import {
  API_PORT,
  API_URL,
  APP_PORT,
  APP_URL,
  AUTH_FILE,
  MOCK_AI_PORT,
  MOCK_AI_URL,
} from './e2e/config.js'

const configDir = path.dirname(fileURLToPath(import.meta.url))
const backendDir = process.env.E2E_BACKEND_DIR
  ? path.resolve(process.env.E2E_BACKEND_DIR)
  : path.resolve(configDir, '..')
const channel = process.env.PLAYWRIGHT_CHANNEL ?? (process.env.CI ? '' : 'chrome')
const browserChannel = channel ? { channel } : {}

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: APP_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  webServer: [
    {
      command: 'node e2e/mock-ai-server.mjs',
      url: `${MOCK_AI_URL}/health`,
      reuseExistingServer: false,
      timeout: 15_000,
      env: { PORT: String(MOCK_AI_PORT) },
    },
    {
      command: 'node src/server.js',
      cwd: backendDir,
      url: `${API_URL}/healthz`,
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        NODE_ENV: 'test',
        HOST: '127.0.0.1',
        PORT: String(API_PORT),
        DOCS_ENABLED: 'false',
        CORS_ORIGINS: APP_URL,
        APP_URL,
        AI_ENABLED: 'true',
        AI_PROVIDER: 'openai-compatible',
        AI_BASE_URL: `${MOCK_AI_URL}/v1`,
        AI_API_KEY: 'test-key',
        AI_MODEL: 'mock-model',
        AI_TIMEOUT_MS: '10000',
        AI_USER_LIMIT_PER_MINUTE: '20',
        AI_USER_LIMIT_PER_DAY: '100',
        // Avoid contacting a real email transport in tests (local .env may
        // contain live SL_API_KEY/SL_FROM values, so explicitly blank them).
        SL_API_KEY: '',
        SL_FROM: '',
        SMTP_HOST: '127.0.0.1',
        SMTP_PORT: '1',
        // Keep E2E deterministic: browser push registration needs a real push service.
        PUSH_ENABLED: 'false',
      },
    },
    {
      command: `npm run dev -- --host 127.0.0.1 --port ${APP_PORT} --strictPort --bypass-lock`,
      url: APP_URL,
      reuseExistingServer: false,
      timeout: 45_000,
      env: { VITE_API_BASE_URL: API_URL },
    },
  ],
  projects: [
    {
      name: 'setup',
      testMatch: /.*\.setup\.js$/,
      teardown: 'cleanup',
      use: {
        baseURL: API_URL,
        extraHTTPHeaders: { Origin: APP_URL },
      },
    },
    {
      name: 'cleanup',
      testMatch: /.*\.teardown\.js$/,
      use: {
        baseURL: API_URL,
        extraHTTPHeaders: { Origin: APP_URL },
      },
    },
    {
      name: 'desktop',
      testMatch: /.*\.spec\.js$/,
      testIgnore: /.*\.mobile\.spec\.js$/,
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        ...browserChannel,
        baseURL: APP_URL,
        storageState: AUTH_FILE,
      },
    },
    {
      name: 'mobile',
      testMatch: /.*\.mobile\.spec\.js$/,
      dependencies: ['setup'],
      use: {
        ...devices['Pixel 7'],
        ...browserChannel,
        baseURL: APP_URL,
        storageState: AUTH_FILE,
      },
    },
  ],
})
