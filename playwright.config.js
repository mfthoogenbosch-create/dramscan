// Tests: `npm test`. Draait de app in Chromium tegen een nagemaakte Claude-omgeving (tests/mock-claude.js).
const {defineConfig,devices}=require('@playwright/test');
module.exports=defineConfig({
  testDir:'tests',testMatch:/.*\.spec\.js/,
  timeout:30000,retries:process.env.CI?1:0,workers:process.env.CI?2:undefined,
  reporter:process.env.CI?'list':[['list']],
  use:{baseURL:'http://localhost:8765/',...devices['iPhone 13'],browserName:'chromium',trace:'off'},
  webServer:{command:'node tests/serve.js',url:'http://localhost:8765/index.html',reuseExistingServer:!process.env.CI},
});
