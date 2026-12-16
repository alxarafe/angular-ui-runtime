import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
    testDir: '.', testMatch: 'consumer.spec.mjs', workers: 1, retries: 0,
    reporter: [['list'], ['json', { outputFile: '/artifacts/results.json' }]],
    outputDir: '/artifacts/test-results',
    use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
    projects: [
        { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
        { name: 'mobile', use: { ...devices['Pixel 7'], browserName: 'chromium', viewport: { width: 390, height: 844 } } },
    ],
    webServer: { command: 'node server.mjs', url: 'http://127.0.0.1:4173', reuseExistingServer: false },
});
