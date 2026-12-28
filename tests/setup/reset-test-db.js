// tests/setup/reset-test-db.js
const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

const TEST_DB_NAME = 'campus_system_test';
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1']);
const REMOTE_URL_VARS = [
  'DATABASE_URL',
  'SUPABASE_DB_URL',
  'POSTGRES_URL',
  'SUPABASE_DATABASE_URL'
];
const TABLES_CHILD_FIRST = [
  'claim_messages',
  'claims',
  'report_matches',
  'item_report_images',
  'item_reports',
  'audit_logs',
  'password_resets',
  'user_mfa',
  'user_sessions',
  'users',
  'departments',
  'account_roles'
];

function assertSafeTestEnvironment(env = process.env) {
  if (env.NODE_ENV !== 'test') {
    throw new Error(`Refusing to reset database with NODE_ENV="${env.NODE_ENV}". Expected NODE_ENV="test".`);
  }

  for (const varName of REMOTE_URL_VARS) {
    if (String(env[varName] || '').trim()) {
      throw new Error(`Refusing to reset test database while ${varName} is set.`);
    }
  }

  const dbClient = String(env.DB_CLIENT || '').trim().toLowerCase();
  if (['postgres', 'postgresql', 'supabase'].includes(dbClient)) {
    throw new Error(`Refusing to reset database with DB_CLIENT="${env.DB_CLIENT}". Tests must use local MySQL.`);
  }

  const rawHost = String(env.DB_HOST === undefined ? '127.0.0.1' : env.DB_HOST).trim().toLowerCase();
  if (!LOOPBACK_HOSTS.has(rawHost)) {
    throw new Error(`Refusing to reset non-loopback DB_HOST="${env.DB_HOST}". Allowed hosts: 127.0.0.1, localhost, ::1.`);
  }

  if (env.DB_NAME !== TEST_DB_NAME) {
    throw new Error(`Refusing to reset "${env.DB_NAME}" — tests must use ${TEST_DB_NAME}.`);
  }

  return { host: rawHost, dbName: TEST_DB_NAME };
}

async function openTestConnection(validatedHost) {
  const hosts = validatedHost === 'localhost' ? ['127.0.0.1', 'localhost'] : [validatedHost];
  const baseConfig = {
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT_MS || 2500),
    multipleStatements: true
  };

  let lastError;
  for (const host of hosts) {
    try {
      return await mysql.createConnection({ ...baseConfig, host, database: TEST_DB_NAME });
    } catch (error) {
      if (error && error.code === 'ER_BAD_DB_ERROR') {
        const bootstrapConn = await mysql.createConnection({ ...baseConfig, host });
        try {
          await bootstrapConn.query(
            `CREATE DATABASE IF NOT EXISTS \`${TEST_DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
          );
        } finally {
          await bootstrapConn.end();
        }
        return await mysql.createConnection({ ...baseConfig, host, database: TEST_DB_NAME });
      }
      lastError = error;
      if (!['ETIMEDOUT', 'ECONNREFUSED', 'ENOTFOUND', 'EHOSTUNREACH'].includes(error?.code)) {
        throw error;
      }
    }
  }
  throw lastError;
}

async function setup() {
  const { host } = assertSafeTestEnvironment(process.env);
  const conn = await openTestConnection(host);

  try {
    await conn.query(`USE \`${TEST_DB_NAME}\`;`);
    const [dbRows] = await conn.query('SELECT DATABASE() AS active_db');
    const activeDb = dbRows && dbRows[0] ? dbRows[0].active_db : null;
    if (activeDb !== TEST_DB_NAME) {
      throw new Error(`Refusing to execute schema SQL against "${activeDb}". Confirmed DATABASE() must be ${TEST_DB_NAME}.`);
    }

    // Rebuild child tables first before parent tables on every run.
    for (const tableName of TABLES_CHILD_FIRST) {
      await conn.query(`DROP TABLE IF EXISTS \`${tableName}\``);
    }

    const schema = fs.readFileSync(path.join(__dirname, '../../db/schema.sql'), 'utf8');
    await conn.query(schema);

    const hash = await bcrypt.hash('test-password', 10);

    await conn.query(
      `INSERT INTO users (id, email, password_hash, full_name, role_id) VALUES
        (1, 's1@my.cspc.edu.ph', ?, 'Ana Reyes', (SELECT id FROM account_roles WHERE role_code = 'student')),
        (2, 's2@my.cspc.edu.ph', ?, 'Marco Villanueva', (SELECT id FROM account_roles WHERE role_code = 'student')),
        (3, 'staff1@cspc.edu.ph', ?, 'Liza Bautista', (SELECT id FROM account_roles WHERE role_code = 'staff')),
        (4, 'admin1@cspc.edu.ph', ?, 'Admin Officer', (SELECT id FROM account_roles WHERE role_code = 'admin')),
        (5, 'guest1@cspc.edu.ph', ?, 'Guest Visitor', (SELECT id FROM account_roles WHERE role_code = 'guest')),
        (6, 's3@my.cspc.edu.ph', ?, 'Carlo Mendoza', (SELECT id FROM account_roles WHERE role_code = 'student'))`,
      [hash, hash, hash, hash, hash, hash]
    );

    await conn.query(
      `INSERT INTO item_reports
        (id, user_id, report_type, item_name, category, description, location_found_lost, status, custody_mode, custody_received_at, custody_received_by)
       VALUES
        (7, 1, 'found', 'Blue Hydroflask', 'Tumblers & Bottles', 'Found near CS Lab door', 'CS Lab', 'active', 'peer_meetup', NULL, NULL),
        (12, 2, 'lost', 'Black Casio Calculator', 'Electronics', 'Lost during exam week', 'ITLAB1', 'active', 'peer_meetup', NULL, NULL),
        (20, 1, 'found', 'Navy Leather Wallet', 'Bags & Wallets', 'Found on reading table 3', 'Main Library', 'active', 'peer_meetup', NULL, NULL),
        (21, 1, 'found', 'Red Canvas Backpack', 'Bags & Wallets', 'Left beside locker row B', 'Student Pavilion', 'active', 'peer_meetup', NULL, NULL),
        (22, 3, 'found', 'Silver Wristwatch', 'Clothing & Accessories', 'Surrendered at security desk', 'Main Gate Guardhouse', 'active', 'security_desk', CURRENT_TIMESTAMP, 4),
        (23, 3, 'found', 'Wireless Earbuds Case', 'Electronics', 'Turned in after morning class', 'Main Gate Guardhouse', 'active', 'security_desk', CURRENT_TIMESTAMP, 4),
        (24, 3, 'found', 'Graphing Calculator', 'Electronics', 'Held in campus vault', 'Main Gate Guardhouse', 'active', 'security_desk', CURRENT_TIMESTAMP, 4),
        (25, 1, 'found', 'Green Tumbler', 'Tumblers & Bottles', 'Turned in for custody verification', 'Main Gate Guardhouse', 'active', 'security_desk', CURRENT_TIMESTAMP, 4),
        (26, 1, 'found', 'USB-C Laptop Charger', 'Electronics', 'Turned in at security office', 'Main Gate Guardhouse', 'active', 'security_desk', CURRENT_TIMESTAMP, 4),
        (27, 3, 'found', 'Pending Custody Umbrella', 'Other', 'Not yet received by Security Desk', 'Main Gate Guardhouse', 'active', 'security_desk', NULL, NULL),
        (28, 3, 'found', 'Student Ticket Prefix Notebook', 'Books & Documents', 'DEF-006 student handover fixture', 'Main Gate Guardhouse', 'active', 'security_desk', CURRENT_TIMESTAMP, 4)`
    );

    // Seed isolated claims & chat messages so cross-account and handover tests never rely on prior tests.
    await conn.query(
      `INSERT INTO claims (id, item_id, claimant_id, proof_details, status) VALUES
        (101, 20, 2, 'PRIVATE-TC042-PROOF-9841: Initials MV stamped inside card fold', 'pending'),
        (102, 22, 2, 'H01-HANDOVER-PROOF: Engraved initials on backplate', 'escalated'),
        (103, 23, 5, 'H04-RACE-PROOF: Serial suffix 7742', 'escalated'),
        (104, 24, 6, 'H04-ROLLBACK-PROOF: Yellow battery cover tape', 'escalated'),
        (105, 25, 2, 'H05-STALE-PROOF: Scratched base rim', 'pending'),
        (106, 26, 6, 'H05-ESCALATE-PATH-PROOF: Blue cable tie near plug', 'pending'),
        (107, 27, 5, 'H01-UNRECEIVED-PROOF: Missing custody receipt test', 'escalated'),
        (108, 28, 1, 'DEF-006-STUDENT-PROOF: Name written on inside cover', 'escalated')`
    );

    await conn.query(
      `INSERT INTO claim_messages (id, claim_id, sender_id, message) VALUES
        (101, 101, 2, 'PRIVATE-TC042-CHAT-9841: Meet at Main Library lobby?'),
        (102, 102, 2, 'Requesting Security Desk release for claim #102.'),
        (103, 103, 5, 'Guest handover verification ready for claim #103.'),
        (104, 104, 6, 'Handover rollback verification thread for claim #104.'),
        (105, 105, 2, 'Initial message for stale status update verification.'),
        (106, 106, 6, 'Initial message for approved-escalated-handover path.'),
        (107, 107, 5, 'Pending physical receipt at Security Desk.'),
        (108, 108, 1, 'DEF-006 student handover ticket prefix verification.')`
    );
  } finally {
    await conn.end();
  }
}

setup.assertSafeTestEnvironment = assertSafeTestEnvironment;
setup.TEST_DB_NAME = TEST_DB_NAME;
setup.TABLES_CHILD_FIRST = TABLES_CHILD_FIRST;

module.exports = setup;
