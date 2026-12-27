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
  const requireDb = ['1', 'true'].includes(String(process.env.REQUIRE_TEST_DB || '').toLowerCase());
  if (!requireDb && isDbUnreachableError(error)) {
    const host = process.env.DB_HOST || 'localhost';
    const port = process.env.DB_PORT || 3306;
    console.warn(
      `[test-db] Skipping test database reset (${error.code || error.message}): MySQL is not reachable at ${host}:${port}. Start MySQL to enable live DB reset, or set REQUIRE_TEST_DB=1 to enforce.`
    );
    return;
  }

  console.error('Failed to reset the test database:', error);
  process.exitCode = 1;
});
