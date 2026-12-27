const { getConnection } = require('../models/connectionModel');
const { parseChallenges, hashChallengeAnswers } = require('../services/answerMatch');

async function hashOwnershipAnswers() {
    const connection = await getConnection();
    let transactionStarted = false;

    try {
        const [rows] = await connection.execute(
            'SELECT id, secret_answer FROM item_reports WHERE secret_answer IS NOT NULL'
        );
        const updates = [];
        for (const row of rows) {
            if (parseChallenges(row.secret_answer).length === 0) continue;
            const secretAnswer = await hashChallengeAnswers(row.secret_answer);
            if (secretAnswer && secretAnswer !== row.secret_answer) {
                updates.push({ id: row.id, previousAnswer: row.secret_answer, secretAnswer });
            }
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
