const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');

// Enforce test environment exclusively before loading reset logic.
const envTestPath = path.join(__dirname, '../../.env.test');
if (fs.existsSync(envTestPath)) {
  dotenv.config({ path: envTestPath, override: false });
}

const resetTestDb = require('./reset-test-db');

const TRANSIENT_CONNECT_CODES = new Set([
  'ETIMEDOUT',
  'ECONNREFUSED',
  'ENOTFOUND',
  'EHOSTUNREACH',
  'ECONNRESET'
]);

function isDbUnreachableError(error) {
  if (!error) return false;
  if (TRANSIENT_CONNECT_CODES.has(error.code)) return true;
  if (Array.isArray(error.errors)) {
    return error.errors.some((nested) => isDbUnreachableError(nested));
  }
  return false;
}

resetTestDb().catch((error) => {
  // Never swallow environment safety violations (non-test NODE_ENV, remote URL, non-loopback host, wrong DB_NAME).
  if (/^Refusing to /i.test(String(error?.message || ''))) {
    console.error('Failed safety check before test database reset:', error.message);
    process.exitCode = 1;
    return;
  }

  const requireDb = ['1', 'true'].includes(String(process.env.REQUIRE_TEST_DB || '').toLowerCase());
  if (!requireDb && isDbUnreachableError(error)) {
    const host = process.env.DB_HOST || '127.0.0.1';
    const port = process.env.DB_PORT || 3306;
    console.warn(
      `[test-db] Skipping test database reset (${error.code || error.message}): MySQL is not reachable at ${host}:${port}. Start MySQL to enable live DB reset, or set REQUIRE_TEST_DB=1 to enforce.`
    );
    return;
  }

  console.error('Failed to reset the test database:', error);
  process.exitCode = 1;
});
