// vitest.config.js
const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');
const { defineConfig } = require('vitest/config');

// Load .env.test exclusively so tests never fall back to development .env.
const envTestPath = path.join(__dirname, '.env.test');
if (fs.existsSync(envTestPath)) {
  dotenv.config({ path: envTestPath, override: false });
}

module.exports = defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.js'],
    globalSetup: ['./tests/setup/reset-test-db.js'],
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 20000
  }
});
