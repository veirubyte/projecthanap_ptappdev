// vitest.config.js
const { defineConfig } = require('vitest/config');
require('dotenv').config({ path: '.env.test' });

module.exports = defineConfig({
  test: {
    globals: true,
    environment: 'node',
    globalSetup: ['./tests/setup/reset-test-db.js'],
    fileParallelism: false 
  }
});