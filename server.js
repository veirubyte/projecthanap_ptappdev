const app = require('./app');
const { flagStaleItems } = require('./services/lifecycle');

const PORT = Number(process.env.PORT || 3000);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
}

app.listen(PORT, () => {
    console.log(`================================================================`);
    console.log(`[HANAP] Server active on http://localhost:${PORT}`);
    console.log(`[HANAP] Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`================================================================`);
});

// Daily background job: archives item reports active for more than 60 days
setInterval(() => {
    flagStaleItems().catch((e) => console.error('Lifecycle job error:', e));
}, 24 * 60 * 60 * 1000);