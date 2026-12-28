const db = require('../config/db');
const { getConnection } = require('../models/connectionModel');
const {
    parseChallenges,
    isHashedChallengeAnswer,
    hashChallengeAnswers
} = require('../services/answerMatch');

const ADEQUATE_MYSQL_TEXT_TYPES = new Set(['text', 'mediumtext', 'longtext']);
const CHALLENGE_COLUMNS = ['secret_challenge', 'secret_answer'];

function getColumnField(row, upperName) {
    if (!row) return undefined;
    return row[upperName] !== undefined ? row[upperName] : row[upperName.toLowerCase()];
}

const HASH_PREFIX = 'hanap-scrypt-v1$';

function looksLikeCorruptedHashValue(raw) {
    if (typeof raw !== 'string') return false;
    const trimmed = raw.trim();
    if (!trimmed.includes(HASH_PREFIX)) return false;

    if (trimmed.startsWith('[')) {
        try {
            const parsed = JSON.parse(trimmed);
            if (!Array.isArray(parsed)) return true;
        } catch (_) {
            return true;
        }
        return parseChallenges(trimmed).some(
            (entry) => entry.startsWith(HASH_PREFIX) && !isHashedChallengeAnswer(entry)
        );
    }

    return trimmed.startsWith(HASH_PREFIX) && !isHashedChallengeAnswer(trimmed);
}

async function ensureChallengeColumnsWide(connection, isPostgres) {
    const schemaSql = isPostgres
        ? `SELECT column_name, data_type, character_maximum_length
           FROM information_schema.columns
           WHERE table_schema = current_schema()
             AND table_name = 'item_reports'
             AND column_name IN ('secret_challenge', 'secret_answer')`
        : `SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH
           FROM INFORMATION_SCHEMA.COLUMNS
           WHERE TABLE_SCHEMA = DATABASE()
             AND TABLE_NAME = 'item_reports'
             AND COLUMN_NAME IN ('secret_challenge', 'secret_answer')`;

    const [columnRows] = await connection.execute(schemaSql);
    const columnLimits = { secret_challenge: null, secret_answer: null };

    for (const col of columnRows) {
        const colName = String(getColumnField(col, 'COLUMN_NAME') || '').trim().toLowerCase();
        if (!CHALLENGE_COLUMNS.includes(colName)) continue;

        const dataType = String(getColumnField(col, 'DATA_TYPE') || '').trim().toLowerCase();
        const maxLenRaw = getColumnField(col, 'CHARACTER_MAXIMUM_LENGTH');
        const maxLen = maxLenRaw === null || maxLenRaw === undefined ? null : Number(maxLenRaw);
        const isAdequate = isPostgres
            ? dataType === 'text'
            : ADEQUATE_MYSQL_TEXT_TYPES.has(dataType);

        if (!isAdequate) {
            const typeLabel = maxLen ? `${dataType}(${maxLen})` : dataType || 'unknown';
            console.log(`[MIGRATION] Widening item_reports.${colName} (${typeLabel}) to TEXT...`);
            try {
                const alterSql = isPostgres
                    ? `ALTER TABLE item_reports ALTER COLUMN ${colName} TYPE TEXT`
                    : `ALTER TABLE \`item_reports\` MODIFY COLUMN \`${colName}\` TEXT NULL`;
                await connection.query(alterSql);
            } catch (alterErr) {
                throw new Error(
                    `Cannot widen item_reports.${colName} (${typeLabel}) to TEXT. Widen the column to TEXT before running hashOwnershipAnswers: ${alterErr.message}`
                );
            }
            columnLimits[colName] = isPostgres ? null : 65535;
        } else if (!isPostgres && dataType === 'text') {
            columnLimits[colName] = 65535;
        } else {
            columnLimits[colName] = null;
        }
    }

    return columnLimits;
}

async function hashOwnershipAnswers() {
    const connection = await getConnection();
    const isPostgres = connection.isPostgres !== undefined ? Boolean(connection.isPostgres) : Boolean(db.isPostgres);
    let transactionStarted = false;

    try {
        // Widen secret_challenge and secret_answer BEFORE reading/converting rows
        // (runs outside any transaction because MySQL DDL implicitly commits).
        const columnLimits = await ensureChallengeColumnsWide(connection, isPostgres);

        const [rows] = await connection.execute(
            'SELECT id, secret_answer FROM item_reports WHERE secret_answer IS NOT NULL'
        );
        const updates = [];
        const answerMaxBytes = columnLimits.secret_answer ?? null;

        for (const row of rows) {
            if (looksLikeCorruptedHashValue(row.secret_answer)) {
                throw new Error(
                    `Cannot migrate item_reports #${row.id}: secret_answer appears to be a malformed or truncated hash value. Restore or reset its ownership answers before retrying.`
                );
            }
            const answers = parseChallenges(row.secret_answer);
            if (answers.length === 0) continue;
            // Skip rows where every stored answer is already a valid scrypt hash so re-runs are strict no-ops.
            if (answers.every(isHashedChallengeAnswer)) continue;

            const secretAnswer = await hashChallengeAnswers(answers);
            if (!secretAnswer || secretAnswer === row.secret_answer) continue;

            const serializedBytes = Buffer.byteLength(secretAnswer, 'utf8');
            if (answerMaxBytes !== null && serializedBytes > answerMaxBytes) {
                throw new Error(
                    `Refusing to migrate item_reports #${row.id}: serialized secret_answer requires ${serializedBytes} bytes, exceeding column capacity (${answerMaxBytes} bytes). Widen item_reports.secret_answer to TEXT first.`
                );
            }
            updates.push({ id: row.id, previousAnswer: row.secret_answer, secretAnswer });
        }

        if (updates.length === 0) {
            return 0;
        }

        await connection.beginTransaction();
        transactionStarted = true;
        let updatedCount = 0;
        for (const update of updates) {
            const [result] = await connection.execute(
                'UPDATE item_reports SET secret_answer = ? WHERE id = ? AND secret_answer = ?',
                [update.secretAnswer, update.id, update.previousAnswer]
            );
            updatedCount += Number(result && (result.affectedRows || result.rowCount) || 0);
        }
        await connection.commit();
        transactionStarted = false;
        return updatedCount;
    } catch (err) {
        if (transactionStarted) {
            try {
                await connection.rollback();
            } catch (rollbackErr) {
                console.error('Failed to roll back ownership-answer migration:', rollbackErr);
            }
        }
        throw err;
    } finally {
        connection.release();
    }
}

if (require.main === module) {
    hashOwnershipAnswers()
        .then((updatedCount) => {
            console.log(`Ownership-answer hash migration completed (${updatedCount} record(s) updated).`);
            process.exit(0);
        })
        .catch((err) => {
            console.error('Ownership-answer hash migration failed:', err);
            process.exit(1);
        });
}

module.exports = hashOwnershipAnswers;
