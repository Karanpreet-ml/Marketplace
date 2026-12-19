import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./e2e', use:{baseURL:process.env.BASE_URL||'http://localhost:3001',launchOptions:{...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']}},
 webServer:process.env.BASE_URL?undefined:{command:'DB_FILE=:memory: PORT=3001 npm start',url:'http://localhost:3001/api/health',reuseExistingServer:false},
 reporter:'list',workers:1
});
