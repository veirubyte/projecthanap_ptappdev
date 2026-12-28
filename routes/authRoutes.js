const controller = require('../controllers/authController');

const router = require('express').Router();

router.get('/login', controller.showLogin);
router.get('/auth/google', controller.startGoogleLogin);
router.get('/auth/google/callback', controller.googleLoginCallback);

// POST /login
router.post('/login', controller.login);

// GET /register
router.get('/register', controller.showRegistration);

// POST /register
router.post('/register', controller.register);

router.get('/logout', (req, res) => res.set('Allow', 'POST').sendStatus(405));
router.post('/logout', controller.logout);

// Password Reset Routes
router.get('/forgot-password', controller.showForgotPassword);
router.post('/forgot-password/request', controller.requestPasswordReset);
router.post('/forgot-password/resend', controller.resendPasswordResetCode);
router.post('/forgot-password/verify', controller.verifyPasswordResetCode);
router.post('/forgot-password/reset', controller.completePasswordReset);

module.exports = router;
