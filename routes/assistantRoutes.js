const express = require('express');
const { rateLimiter } = require('../config/security');
const assistantController = require('../controllers/assistantController');

const router = express.Router();
// Campus Wi-Fi can put many signed-in users behind one IP address.
const chatRateLimiter = rateLimiter({
    max: 15,
    windowMs: 60_000,
    key: req => req.session.user.id
});

router.post('/chat', (req, res, next) => {
    if (!req.session?.user) {
        return res.status(401).json({
            error: 'Please sign in to use the HANAP assistant.',
            code: 'AUTH_REQUIRED',
            loginUrl: '/login?auth_required=1'
        });
    }
    next();
}, chatRateLimiter, assistantController.chat);

module.exports = router;
