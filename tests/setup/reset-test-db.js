// tests/setup/reset-test-db.js
const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

async function openTestConnection() {
  const configuredHost = (process.env.DB_HOST || '127.0.0.1').trim();
  const hosts = configuredHost === 'localhost' ? ['127.0.0.1', 'localhost'] : [configuredHost];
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
      return await mysql.createConnection({ ...baseConfig, host });
    } catch (error) {
      lastError = error;
      if (!['ETIMEDOUT', 'ECONNREFUSED', 'ENOTFOUND', 'EHOSTUNREACH'].includes(error?.code)) {
        throw error;
      }
    }
  }
  throw lastError;
}

module.exports = async function setup() {
  if (process.env.DB_NAME !== 'campus_system_test') {
    throw new Error('Refusing to reset ' + process.env.DB_NAME + ' — tests must use campus_system_test');
  }

  const conn = await openTestConnection();

  try {
    await conn.query(
      'CREATE DATABASE IF NOT EXISTS `campus_system_test` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; USE `campus_system_test`;'
    );

    const schema = fs.readFileSync(path.join(__dirname, '../../db/schema.sql'), 'utf8');
    await conn.query(schema);

    const hash = await bcrypt.hash('test-password', 10);

    await conn.query(
      `INSERT INTO users (id, email, password_hash, full_name, role_id) VALUES
        (1, 's1@my.cspc.edu.ph', ?, 'Ana Reyes', (SELECT id FROM account_roles WHERE role_code = 'student')),
        (2, 's2@my.cspc.edu.ph', ?, 'Marco Villanueva', (SELECT id FROM account_roles WHERE role_code = 'student')),
        (3, 'staff1@cspc.edu.ph', ?, 'Liza Bautista', (SELECT id FROM account_roles WHERE role_code = 'staff')),
        (4, 'admin1@cspc.edu.ph', ?, 'Admin Officer', (SELECT id FROM account_roles WHERE role_code = 'admin')),
        (5, 'guest1@cspc.edu.ph', ?, 'Guest Visitor', (SELECT id FROM account_roles WHERE role_code = 'guest'))`,
      [hash, hash, hash, hash, hash]
    );

    await conn.query(
      `INSERT INTO item_reports
        (id, user_id, report_type, item_name, category, description, location_found_lost, status, custody_mode)
       VALUES
        (7, 1, 'found', 'Blue Hydroflask', 'Tumblers & Bottles', 'Found near CS Lab door', 'CS Lab', 'active', 'peer_meetup'),
        (12, 2, 'lost', 'Black Casio Calculator', 'Electronics', 'Lost during exam week', 'ITLAB1', 'active', 'peer_meetup')`
    );
  } finally {
    await conn.end();
  }
};