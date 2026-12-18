const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');
const userModel = require('../models/userModel');
const { getConnection } = require('../models/connectionModel');
const DatabaseSessionStore = require('../config/sessionStore');
const { timingSafeMatch } = require('../config/security');
const {
    CSPC_INSTITUTIONAL_DOMAINS,
    isValidEmailSyntax,
    isInstitutionalEmail,
    validatePasswordStrength,
    isAdmin,
    isInstitutional,
    isGuest
} = require('../config/roles');
const {
    issueCode,
    verifyCode,
    issuePasswordResetCode,
    verifyPasswordResetCode: verifyPasswordResetChallenge
} = require('../services/mfa');
const { isDeviceTrustedForUser, recordDevice2FaVerification, touchDeviceLogin } = require('../services/deviceTrust');
const { getSafeInternalPath } = require('../middleware/auth');

const DUMMY_PASSWORD_HASH = bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10);


/**
 * Helper to render the login view with consistent alert state.
 */
function renderLogin(res, options = {}) {
    return res.status(options.status || 200).render('login', {
        category: options.category || 'institution',
        errorTitle: options.errorTitle || null,
        errorMessage: options.errorMessage || null,
        errorType: options.errorType || null,
        action: options.action || null,
        invalidFields: options.invalidFields || [],
        email: options.email || '',
        mfaPending: options.mfaPending || false,
        mfaEmail: options.mfaEmail || '',
        mfaCooldownSeconds: Math.max(0, Number(options.mfaCooldownSeconds) || 0),
        mfaAttemptsRemaining: Math.max(0, Math.min(5, Number(options.mfaAttemptsRemaining ?? 5))),
        msg: options.msg || null,
        noticeTitle: options.noticeTitle || null,
        noticeMessage: options.noticeMessage || null,
        noticeType: options.noticeType || null,
        noticeBadge: options.noticeBadge || null,
        nextUrl: options.nextUrl || ''
    });
}

function sanitizeAvatarUrl(rawUrl) {
    if (typeof rawUrl !== 'string') return null;
    const trimmed = rawUrl.trim();
    if (!trimmed || trimmed.length > 1000) return null;
    if (!/^https:\/\//i.test(trimmed)) return null;
    return trimmed;
}

function determineGoogleRoleCode(email) {
    const domain = String(email || '').trim().toLowerCase().split('@')[1] || '';
    if (domain === 'my.cspc.edu.ph') return 'student';
    if (domain === 'cspc.edu.ph') return 'staff';
    return 'guest';
}

function resolvePostLoginRedirect(rawNext, isAdminUser) {
    const fallback = isAdminUser ? '/admin/dashboard' : '/dashboard';
    const safeNext = getSafeInternalPath(rawNext, fallback);
    const pathOnly = safeNext.split('?')[0].toLowerCase();
    if (!isAdminUser && pathOnly.startsWith('/admin')) {
        return '/dashboard';
    }
    if (isAdminUser && !pathOnly.startsWith('/admin') && !pathOnly.startsWith('/claims/') && !pathOnly.startsWith('/settings')) {
        return '/admin/dashboard';
    }
    return safeNext;
}

function isDuplicateEntryError(error) {
    if (!error) return false;
    return error.code === 'ER_DUP_ENTRY' || error.code === '23505';
}

function getGoogleOAuthConfig() {
    const clientId = String(process.env.GOOGLE_CLIENT_ID || '').trim();
    const clientSecret = String(process.env.GOOGLE_CLIENT_SECRET || '').trim();
    const redirectUri = String(process.env.GOOGLE_REDIRECT_URI || '').trim();
    if (!clientId || !clientSecret || !redirectUri) {
        const error = new Error('Google OAuth is not configured.');
        error.code = 'GOOGLE_OAUTH_NOT_CONFIGURED';
        throw error;
    }
    return { clientId, clientSecret, redirectUri };
}

function createGoogleOAuthClient(config) {
    return new OAuth2Client(config.clientId, config.clientSecret, config.redirectUri);
}

function saveSessionStrict(req) {
    if (!req.session || typeof req.session.save !== 'function') {
        return Promise.reject(new Error('Cannot persist the authentication session.'));
    }
    return new Promise((resolve, reject) => {
        req.session.save((error) => (error ? reject(error) : resolve()));
    });
}

const GOOGLE_LOGIN_ERRORS = {
    configuration: {
        title: "Google sign-in isn't available yet",
        message: 'Please close this message and choose Register to create a HANAP account. If you already have an account, sign in with your email and password.'
    },
    cancelled: {
        title: 'Google sign-in cancelled',
        message: 'Sign-in was cancelled. You can try again or use your HANAP password.'
    },
    invalid_state: {
        title: 'Unable to verify Google sign-in',
        message: 'The sign-in request expired or could not be verified. Please try again.'
    },
    account: {
        title: 'HANAP account required',
        message: 'A verified Google email or active HANAP account is required to sign in. Please verify your email or register a HANAP account.'
    },
    category: {
        title: 'Choose the correct account type',
        message: 'This Google account does not match the selected Institution or Guest sign-in option.'
    },
    domain: {
        title: 'CSPC account required',
        message: 'Institutional Google sign-in requires a verified CSPC email address.'
    },
    email_service: {
        title: 'Email service is not configured',
        message: 'HANAP verified your Google account, but could not send the required sign-in code. Configure the SMTP settings and try again.'
    },
    failed: {
        title: 'Google sign-in failed',
        message: 'Unable to complete Google sign-in. Please try again or use your HANAP password.'
    }
};

function maskEmail(email) {
    const [name, domain] = email.split('@');
    if (!domain) return email;
    return `${name.slice(0, 1)}${'*'.repeat(Math.max(name.length - 1, 2))}@${domain}`;
}

function recordSessionMfaCode(req, result) {
    if (result && result.codeHash) {
        const now = Date.now();
        const list = Array.isArray(req.session.validMfaCodeHashes) ? req.session.validMfaCodeHashes : [];
        const filtered = list.filter(
            (item) => item && item.codeHash && Number(item.expiresAt) > now && item.codeHash !== result.codeHash
        );
        filtered.push({
            codeHash: result.codeHash,
            expiresAt: result.expiresAt || (now + 10 * 60 * 1000)
        });
        req.session.validMfaCodeHashes = filtered.slice(-5);
    }
}

async function saveSession(req) {
    if (!req.session || typeof req.session.save !== 'function') return;
    await new Promise((resolve) => {
        req.session.save(() => resolve());
    });
}

async function establishAuthenticatedSession(req, res, sessionUser, explicitNextUrl = null) {
    const candidateNext = typeof explicitNextUrl === 'string' ? explicitNextUrl : (req.session?.returnTo || '');
    const destination = resolvePostLoginRedirect(candidateNext, isAdmin(sessionUser));

    if (req.session && typeof req.session.regenerate === 'function') {
        await new Promise((resolve, reject) => {
            req.session.regenerate((err) => (err ? reject(err) : resolve()));
        });
    } else if (req.session) {
        delete req.session.pendingMfaUser;
        delete req.session.pendingMfaCategory;
        delete req.session.mfaCooldownUntil;
        delete req.session.mfaAttemptsRemaining;
        delete req.session.validMfaCodeHashes;
        delete req.session.returnTo;
    }

    req.session.csrfToken = crypto.randomBytes(24).toString('hex');
    res.locals.csrfToken = req.session.csrfToken;
    req.session.user = sessionUser;
    await saveSession(req);

    return res.redirect(destination);
}

/**
 * Helper to render the register view with consistent alert state.
 */
function renderRegister(res, options = {}) {
    return res.status(options.status || 200).render('register', {
        category: options.category || 'institution',
        errorTitle: options.errorTitle || null,
        errorMessage: options.errorMessage || null,
        errorType: options.errorType || null,
        action: options.action || null,
        invalidFields: options.invalidFields || [],
        values: options.values || {},
        success: options.success || null
    });
}

// GET /login

const showLogin = (req, res) => {
    if (req.session && (req.query.reset_mfa === '1' || req.query.cancel_mfa === '1')) {
        delete req.session.pendingMfaUser;
        delete req.session.pendingMfaCategory;
        delete req.session.mfaCooldownUntil;
        delete req.session.mfaAttemptsRemaining;
        delete req.session.validMfaCodeHashes;
        delete req.session.returnTo;
    }

    // If already authenticated, redirect immediately based on authoritative database role
    const accessDenied = req.query.accessDenied === '1';
    if (req.session?.user && !accessDenied) {
        if (isAdmin(req.session.user)) {
            return res.redirect('/admin/dashboard');
        }
        return res.redirect('/dashboard');
    }

    const isMfaPending = Boolean(req.session?.pendingMfaUser);
    if (req.session && !isMfaPending) {
        delete req.session.returnTo;
    }

    const category = req.session?.pendingMfaCategory ||
        (req.query.category === 'guest' ? 'guest' : 'institution');
    const email = typeof req.query.registered_email === 'string' ? req.query.registered_email : (req.query.email || '');
    const nextUrl = getSafeInternalPath(
        typeof req.query.next === 'string' ? req.query.next : (isMfaPending ? (req.session?.returnTo || '') : ''),
        ''
    );
    const authRequired = typeof req.query.auth_required === 'string' ? req.query.auth_required : '';
    const msg = typeof req.query.msg === 'string' ? req.query.msg : null;
    const googleErrorKey = typeof req.query.google_error === 'string' ? req.query.google_error : '';
    const googleError = Object.prototype.hasOwnProperty.call(GOOGLE_LOGIN_ERRORS, googleErrorKey)
        ? GOOGLE_LOGIN_ERRORS[googleErrorKey]
        : null;

    let noticeTitle = null;
    let noticeMessage = null;
    let noticeType = null;
    let noticeBadge = null;
    if (authRequired === '1' || authRequired === 'admin') {
        noticeType = 'warning';
        noticeBadge = 'Sign In Required';
        noticeTitle = authRequired === 'admin' ? 'Administrator Sign In Required' : 'Sign in required';
        noticeMessage = authRequired === 'admin'
            ? 'Please sign in with an administrator account to access this page.'
            : 'Please sign in to access this feature.';
    }

    return renderLogin(res, {
        category,
        email,
        nextUrl,
        mfaPending: Boolean(req.session?.pendingMfaUser),
        mfaEmail: req.session?.pendingMfaUser ? maskEmail(req.session.pendingMfaUser.email) : '',
        mfaCooldownSeconds: req.session?.mfaCooldownUntil
            ? Math.max(0, Math.ceil((req.session.mfaCooldownUntil - Date.now()) / 1000))
            : 0,
        mfaAttemptsRemaining: req.session?.mfaAttemptsRemaining,
        msg: (accessDenied || authRequired) ? null : msg,
        noticeTitle,
        noticeMessage,
        noticeType,
        noticeBadge,
        errorTitle: accessDenied ? 'Access denied' : (googleError ? googleError.title : null),
        errorMessage: accessDenied ? (msg || 'Your account is not authorized to access that page.') : (googleError ? googleError.message : null),
        status: 200
    });
};

const startGoogleLogin = async (req, res) => {
    try {
        const config = getGoogleOAuthConfig();
        const client = createGoogleOAuthClient(config);
        const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();
        const category = req.query.category === 'guest' ? 'guest' : 'institution';
        if (req.session && !req.session.pendingMfaUser) {
            delete req.session.returnTo;
        }
        const returnTo = getSafeInternalPath(
            typeof req.query.next === 'string' ? req.query.next : '',
            ''
        );
        const oauthState = {
            state: crypto.randomBytes(32).toString('hex'),
            nonce: crypto.randomBytes(32).toString('hex'),
            codeVerifier,
            category,
            returnTo
        };

        req.session.googleOAuthState = oauthState;
        await saveSessionStrict(req);

        return res.redirect(client.generateAuthUrl({
            access_type: 'online',
            prompt: 'select_account',
            scope: ['openid', 'email', 'profile'],
            state: oauthState.state,
            nonce: oauthState.nonce,
            code_challenge: codeChallenge,
            code_challenge_method: 'S256'
        }));
    } catch (error) {
        if (error.code !== 'GOOGLE_OAUTH_NOT_CONFIGURED') {
            console.error('Google OAuth start error:', error.message);
        }
        return res.redirect(`/login?google_error=${error.code === 'GOOGLE_OAUTH_NOT_CONFIGURED' ? 'configuration' : 'failed'}`);
    }
};

const googleLoginCallback = async (req, res) => {
    const oauthState = req.session?.googleOAuthState;
    if (req.session) delete req.session.googleOAuthState;

    try {
        await saveSessionStrict(req);
    } catch (error) {
        console.error('Google OAuth session error:', error.message);
        return res.redirect('/login?google_error=failed');
    }

    if (!oauthState || !timingSafeMatch(req.query.state, oauthState.state)) {
        return res.redirect('/login?google_error=invalid_state');
    }
    if (req.query.error === 'access_denied') {
        return res.redirect('/login?google_error=cancelled');
    }
    if (typeof req.query.code !== 'string' || !req.query.code) {
        return res.redirect('/login?google_error=failed');
    }

    try {
        const config = getGoogleOAuthConfig();
        const client = createGoogleOAuthClient(config);
        const { tokens } = await client.getToken({
            code: req.query.code,
            codeVerifier: oauthState.codeVerifier
        });
        if (!tokens.id_token) {
            return res.redirect('/login?google_error=failed');
        }

        const ticket = await client.verifyIdToken({
            idToken: tokens.id_token,
            audience: config.clientId
        });
        const identity = ticket.getPayload();
        if (
            !identity
            || typeof identity.email !== 'string'
            || !identity.email.trim()
            || typeof identity.sub !== 'string'
            || !identity.sub.trim()
            || identity.nonce !== oauthState.nonce
        ) {
            return res.redirect('/login?google_error=failed');
        }
        if (identity.email_verified !== true) {
            return res.redirect('/login?google_error=account');
        }

        const email = identity.email.trim().toLowerCase();
        const googleId = identity.sub.trim();
        const avatarUrl = sanitizeAvatarUrl(identity.picture);
        const displayName = (typeof identity.name === 'string' && identity.name.trim())
            ? identity.name.trim().slice(0, 150)
            : (email.split('@')[0] || 'HANAP Member').slice(0, 150);

        const lookupUser = async () => {
            if (typeof userModel.findUserByGoogleIdOrEmail === 'function') {
                const [found] = await userModel.findUserByGoogleIdOrEmail([googleId, email], []);
                return found;
            }
            const [fallbackRows] = await userModel.login([email], []);
            return fallbackRows;
        };

        let rows = await lookupUser();
        let userRecord = rows[0] || null;

        if (!userRecord) {
            const roleCode = determineGoogleRoleCode(email);
            if (typeof userModel.registerQuery2 !== 'function' || typeof userModel.createGoogleUser !== 'function') {
                return res.redirect('/login?google_error=account');
            }
            const [roleRows] = await userModel.registerQuery2([roleCode], []);
            if (!roleRows || roleRows.length !== 1) {
                throw new Error(`Account role is missing from account_roles: ${roleCode}`);
            }

            const oauthPasswordPlaceholder = `!oauth:${crypto.randomBytes(32).toString('hex')}`;
            try {
                const [insertResult] = await userModel.createGoogleUser(
                    [displayName, email, oauthPasswordPlaceholder, roleRows[0].id, googleId, avatarUrl],
                    []
                );
                userRecord = {
                    id: insertResult && insertResult.insertId ? insertResult.insertId : null,
                    full_name: displayName,
                    email,
                    role: roleCode,
                    google_id: googleId,
                    avatar_url: avatarUrl
                };
                if (!userRecord.id) {
                    rows = await lookupUser();
                    userRecord = rows[0] || null;
                }
            } catch (createErr) {
                if (isDuplicateEntryError(createErr)) {
                    rows = await lookupUser();
                    userRecord = rows[0] || null;
                } else {
                    throw createErr;
                }
            }
        }

        if (!userRecord || (!isInstitutional(userRecord) && !isGuest(userRecord) && !isAdmin(userRecord))) {
            return res.redirect('/login?google_error=account');
        }

        // Link missing google_id and refresh Google profile picture if needed
        if (typeof userModel.linkGoogleIdentity === 'function' && (!userRecord.google_id || (avatarUrl && avatarUrl !== userRecord.avatar_url))) {
            try {
                await userModel.linkGoogleIdentity([googleId, avatarUrl || '', userRecord.id], []);
                if (!userRecord.google_id) userRecord.google_id = googleId;
                if (avatarUrl) userRecord.avatar_url = avatarUrl;
            } catch (linkErr) {
                if (!isDuplicateEntryError(linkErr)) {
                    throw linkErr;
                }
            }
        }

        const sessionUser = {
            id: userRecord.id,
            user_id: userRecord.id,
            email: userRecord.email,
            full_name: userRecord.full_name,
            role: userRecord.role,
            avatar_url: userRecord.avatar_url || avatarUrl || null
        };
        const [mfaRows] = await userModel.loginQuery2([sessionUser.id], []);
        const mfaEnabled = mfaRows.length > 0 && Boolean(mfaRows[0].mfa_enabled);
        const returnTo = getSafeInternalPath(
            typeof oauthState.returnTo === 'string' ? oauthState.returnTo : '',
            ''
        );
        if (req.session) {
            delete req.session.returnTo;
        }

        if (mfaEnabled && !isDeviceTrustedForUser(req, sessionUser.id)) {
            const result = await issueCode(sessionUser.id, sessionUser.email);
            req.session.pendingMfaUser = sessionUser;
            req.session.pendingMfaCategory = isGuest(userRecord) ? 'guest' : 'institution';
            req.session.returnTo = returnTo;
            req.session.mfaCooldownUntil = Date.now() + result.retryAfterSeconds * 1000;
            req.session.mfaAttemptsRemaining = result.attemptsRemaining;
            recordSessionMfaCode(req, result);
            await saveSessionStrict(req);
            return res.redirect('/login');
        }

        if (mfaEnabled) touchDeviceLogin(req, res, sessionUser.id);
        return await establishAuthenticatedSession(req, res, sessionUser, returnTo);
    } catch (error) {
        if (error.code === 'SMTP_CONFIGURATION_MISSING') {
            return res.redirect('/login?google_error=email_service');
        }
        console.error('Google OAuth callback error:', error.message);
        return res.redirect('/login?google_error=failed');
    }
};

const login = async (req, res) => {
    if (req.body.cancel_mfa === '1' || req.query.reset_mfa === '1' || req.query.cancel_mfa === '1') {
        if (req.session) {
            delete req.session.pendingMfaUser;
            delete req.session.pendingMfaCategory;
            delete req.session.mfaCooldownUntil;
            delete req.session.mfaAttemptsRemaining;
            delete req.session.validMfaCodeHashes;
            delete req.session.returnTo;
            await saveSession(req);
        }
        return res.redirect('/login');
    }

    // If a duplicate/concurrent MFA verification POST arrives right after the first request already authenticated the session
    if (req.session?.user && !req.session?.pendingMfaUser && req.body.mfa_code && !req.body.email) {
        return res.redirect(isAdmin(req.session.user) ? '/admin/dashboard' : '/dashboard');
    }

    if (req.session?.pendingMfaUser) {
        const pendingUser = req.session.pendingMfaUser;
        const category = req.session.pendingMfaCategory || 'institution';
        const rawMfaNext = (typeof req.body.next === 'string' && req.body.next.trim())
            ? req.body.next
            : ((typeof req.query.next === 'string' && req.query.next.trim())
                ? req.query.next
                : (req.session?.returnTo || ''));
        const mfaNextUrl = getSafeInternalPath(rawMfaNext, '');

        try {
            if (req.body.resend_code === '1') {
                const result = await issueCode(pendingUser.id, pendingUser.email);
                recordSessionMfaCode(req, result);
                req.session.mfaCooldownUntil = Date.now() + result.retryAfterSeconds * 1000;
                req.session.mfaAttemptsRemaining = result.attemptsRemaining;
                await saveSession(req);
                return renderLogin(res, {
                    category,
                    nextUrl: mfaNextUrl,
                    mfaPending: true,
                    mfaEmail: maskEmail(pendingUser.email),
                    mfaCooldownSeconds: result.retryAfterSeconds,
                    mfaAttemptsRemaining: result.attemptsRemaining,
                    msg: result.sent
                        ? 'A new verification code was sent to your email.'
                        : (result.codeAvailable
                            ? `A recent code is still valid. Try again in ${result.retryAfterSeconds} seconds before requesting another.`
                            : `Please wait ${result.retryAfterSeconds} seconds, then request a new code.`)
                });
            }

            const code = typeof req.body.mfa_code === 'string' ? req.body.mfa_code.trim() : '';
            const verification = await verifyCode(pendingUser.id, code, req.session.validMfaCodeHashes);
            req.session.mfaAttemptsRemaining = verification.attemptsRemaining;
            if (verification.status === 'verified') {
                recordDevice2FaVerification(req, res, pendingUser.id);
                return await establishAuthenticatedSession(req, res, pendingUser, mfaNextUrl);
            }

            if (verification.status === 'not_pending') {
                const reissue = await issueCode(pendingUser.id, pendingUser.email);
                recordSessionMfaCode(req, reissue);
                req.session.mfaCooldownUntil = Date.now() + (reissue.retryAfterSeconds || 30) * 1000;
                req.session.mfaAttemptsRemaining = reissue.attemptsRemaining;
                await saveSession(req);
                return renderLogin(res, {
                    category,
                    nextUrl: mfaNextUrl,
                    mfaPending: true,
                    mfaEmail: maskEmail(pendingUser.email),
                    mfaCooldownSeconds: reissue.retryAfterSeconds || 30,
                    mfaAttemptsRemaining: reissue.attemptsRemaining,
                    msg: 'Your previous code was no longer active. A fresh verification code has been sent to your email.'
                });
            }

            if (verification.status === 'expired') req.session.mfaCooldownUntil = Date.now();
            if (verification.status === 'locked') {
                req.session.mfaCooldownUntil = Date.now();
                req.session.mfaAttemptsRemaining = 0;
                delete req.session.validMfaCodeHashes;
            }
            await saveSession(req);

            const errorMessage = verification.status === 'expired'
                ? 'Your code expired. Request a new code to continue.'
                : verification.status === 'locked'
                    ? 'You have used all five attempts. Request a new code to continue.'
                    : 'Enter the six-digit code from your email.';

            return renderLogin(res, {
                category,
                nextUrl: mfaNextUrl,
                mfaPending: true,
                mfaEmail: maskEmail(pendingUser.email),
                mfaCooldownSeconds: req.session.mfaCooldownUntil
                    ? Math.max(0, Math.ceil((req.session.mfaCooldownUntil - Date.now()) / 1000))
                    : 0,
                mfaAttemptsRemaining: req.session.mfaAttemptsRemaining,
                errorTitle: verification.status === 'invalid' ? 'Invalid verification code' : 'Verification required',
                errorMessage
            });
        } catch (error) {
            console.error('MFA login verification error:', error);
            if (error.code === 'SMTP_CONFIGURATION_MISSING') {
                return renderLogin(res, {
                    category,
                    nextUrl: mfaNextUrl,
                    mfaPending: true,
                    mfaEmail: maskEmail(pendingUser.email),
                    mfaCooldownSeconds: req.session.mfaCooldownUntil
                        ? Math.max(0, Math.ceil((req.session.mfaCooldownUntil - Date.now()) / 1000))
                        : 0,
                    mfaAttemptsRemaining: req.session.mfaAttemptsRemaining,
                    errorTitle: 'Email service not configured',
                    errorMessage: 'The sign-in code cannot be sent yet. Configure SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASSWORD in .env, then restart HANAP.'
                });
            }
            return renderLogin(res, {
                category,
                nextUrl: mfaNextUrl,
                mfaPending: true,
                mfaEmail: maskEmail(pendingUser.email),
                mfaCooldownSeconds: req.session.mfaCooldownUntil
                    ? Math.max(0, Math.ceil((req.session.mfaCooldownUntil - Date.now()) / 1000))
                    : 0,
                mfaAttemptsRemaining: req.session.mfaAttemptsRemaining,
                errorTitle: 'Verification error',
                errorMessage: 'Unable to verify your code right now. Please try again.'
            });
        }
    }

    if (req.session) {
        delete req.session.returnTo;
    }
    const rawCategory = typeof req.body.category === 'string' ? req.body.category.trim().toLowerCase() : 'institution';
    const category = rawCategory === 'guest' ? 'guest' : 'institution';
    const nextUrl = getSafeInternalPath(
        (typeof req.body.next === 'string' && req.body.next.trim())
            ? req.body.next
            : (typeof req.query.next === 'string' ? req.query.next : ''),
        ''
    );
    const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
    const cleanEmail = email.toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    const invalidFields = [];
    const missingErrors = [];

    // 1. Strict required fields validation
    if (!email) {
        invalidFields.push('email');
        missingErrors.push('Please enter your email address.');
    }
    if (!password) {
        invalidFields.push('password');
        missingErrors.push('Please enter your password.');
    }

    if (missingErrors.length > 0) {
        return renderLogin(res, {
            category,
            email,
            nextUrl,
            invalidFields,
            errorTitle: 'Complete the required information',
            errorMessage: missingErrors.join('\n'),
            errorType: 'missing_fields',
            status: 400
        });
    }

    // 2. Strict email format validation
    if (!isValidEmailSyntax(cleanEmail)) {
        return renderLogin(res, {
            category,
            email,
            nextUrl,
            invalidFields: ['email'],
            errorTitle: 'Invalid email format',
            errorMessage: 'Please enter a valid email address.',
            errorType: 'invalid_format',
            status: 400
        });
    }

    // 3. Category-specific domain validation
    if (category === 'institution') {
        if (!isInstitutionalEmail(cleanEmail)) {
            return renderLogin(res, {
                category: 'institution',
                email,
                nextUrl,
                invalidFields: ['email'],
                errorTitle: 'Institutional account required',
                errorMessage: 'The email you entered is not a recognized CSPC institutional email.\nIf you are a campus visitor or external guest, please select "Guest" to continue.',
                errorType: 'institutional_domain_required',
                action: 'switch_to_guest',
                status: 400
            });
        }
    }

    try {
        // 4. Query user from database
        const [rows] = await userModel.login([cleanEmail], []);

        // Account does not exist
        if (rows.length === 0) {
            await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
            if (category === 'institution') {
                return renderLogin(res, {
                    category: 'institution',
                    email,
                    nextUrl,
                    invalidFields: ['email'],
                    errorTitle: 'Account not found',
                    errorMessage: 'This CSPC institutional email is valid, but no registered HANAP account was found.\nPlease register first or contact the appropriate administrator.',
                    errorType: 'account_not_found',
                    action: 'register',
                    status: 404
                });
            } else {
                return renderLogin(res, {
                    category: 'guest',
                    email,
                    nextUrl,
                    invalidFields: ['email', 'password'],
                    errorTitle: 'Unable to sign in',
                    errorMessage: 'The email or password is incorrect.\nPlease check your credentials and try again.',
                    errorType: 'invalid_credentials',
                    status: 401
                });
            }
        }

        const userRecord = rows[0];

        // 5. Verify password hash using bcrypt
        const passwordMatches = await bcrypt.compare(password, userRecord.password_hash);
        if (!passwordMatches) {
            return renderLogin(res, {
                category,
                email,
                nextUrl,
                invalidFields: ['password'],
                errorTitle: 'Unable to sign in',
                errorMessage: 'The email or password is incorrect.\nPlease check your credentials and try again.',
                errorType: 'invalid_credentials',
                status: 401
            });
        }

        // 6. Cross-category validation against database role
        // Case A: User selected Guest, but account has an institutional role or is an admin.
        if (category === 'guest' && (isInstitutional(userRecord) || isAdmin(userRecord))) {
            return renderLogin(res, {
                category: 'guest',
                email,
                nextUrl,
                invalidFields: ['email'],
                errorTitle: 'Institution account detected',
                errorMessage: 'This account belongs to the CSPC institutional community.\nPlease select "Institution" to sign in.',
                errorType: 'institution_account_detected',
                action: 'switch_to_institution',
                status: 403
            });
        }

        // Case B: User selected Institution, but account has a Guest role.
        if (category === 'institution' && isGuest(userRecord)) {
            return renderLogin(res, {
                category: 'institution',
                email,
                nextUrl,
                invalidFields: ['email'],
                errorTitle: 'Institutional account required',
                errorMessage: 'Your email is not a recognized CSPC institutional email. If you are a campus visitor or guest, please select Guest.',
                errorType: 'guest_account_detected',
                action: 'switch_to_guest',
                status: 403
            });
        }

        const sessionUser = {
            id: userRecord.id,
            user_id: userRecord.id,
            email: userRecord.email,
            full_name: userRecord.full_name,
            role: userRecord.role,
            avatar_url: userRecord.avatar_url || null
        };

        const [mfaRows] = await userModel.loginQuery2([sessionUser.id], []);

        const mfaEnabled = mfaRows.length > 0 && Boolean(mfaRows[0].mfa_enabled);

        if (mfaEnabled) {
            const isTrusted = isDeviceTrustedForUser(req, sessionUser.id);
            if (!isTrusted) {
            const initialCode = typeof req.body.mfa_code === 'string' ? req.body.mfa_code.trim() : '';
            if (initialCode && /^\d{6}$/.test(initialCode)) {
                const verification = await verifyCode(sessionUser.id, initialCode, req.session.validMfaCodeHashes);
                if (verification.status === 'verified') {
                    recordDevice2FaVerification(req, res, sessionUser.id);
                    return await establishAuthenticatedSession(req, res, sessionUser, nextUrl);
                }
            }

            const result = await issueCode(sessionUser.id, sessionUser.email);
            delete req.session.user;
            req.session.csrfToken = req.session.csrfToken || crypto.randomBytes(24).toString('hex');
            res.locals.csrfToken = req.session.csrfToken;
            req.session.pendingMfaUser = sessionUser;
            req.session.pendingMfaCategory = category;
            req.session.returnTo = nextUrl;
            req.session.mfaCooldownUntil = Date.now() + result.retryAfterSeconds * 1000;
            req.session.mfaAttemptsRemaining = result.attemptsRemaining;
            recordSessionMfaCode(req, result);
            await saveSession(req);

            return renderLogin(res, {
                category,
                nextUrl,
                mfaPending: true,
                mfaEmail: maskEmail(sessionUser.email),
                mfaCooldownSeconds: result.retryAfterSeconds,
                mfaAttemptsRemaining: result.attemptsRemaining,
                msg: result.sent
                    ? 'A six-digit verification code was sent to your email.'
                    : result.codeAvailable
                        ? 'A recent verification code is still valid. Check your email.'
                        : `Please wait ${result.retryAfterSeconds} seconds before requesting a new code.`
            });
            } else {
                touchDeviceLogin(req, res, sessionUser.id);
                return await establishAuthenticatedSession(req, res, sessionUser, nextUrl);
            }
        }

        return await establishAuthenticatedSession(req, res, sessionUser, nextUrl);
    } catch (error) {
        console.error('Login system error:', error);
        if (error.code === 'SMTP_CONFIGURATION_MISSING') {
            return renderLogin(res, {
                category,
                email,
                nextUrl,
                errorTitle: 'Email service not configured',
                errorMessage: 'The sign-in code cannot be sent yet. Configure SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASSWORD in .env, then restart HANAP.'
            });
        }
        return renderLogin(res, {
            category,
            email,
            nextUrl,
            errorTitle: 'System error',
            errorMessage: 'Unable to process your sign in at this time. Please try again later.',
            status: 500
        });
    }
};

const showRegistration = (req, res) => {
    if (req.session?.user) {
        if (isAdmin(req.session.user)) {
            return res.redirect('/admin/dashboard');
        }
        return res.redirect('/dashboard');
    }

    const category = req.query.category === 'guest' ? 'guest' : 'institution';
    return renderRegister(res, { category });
};

const register = async (req, res) => {
    const rawCategory = typeof req.body.category === 'string' ? req.body.category.trim().toLowerCase() : 'institution';
    const category = rawCategory === 'guest' ? 'guest' : 'institution';
    const rawFullName = typeof req.body.full_name === 'string' ? req.body.full_name.trim() : '';
    const rawEmail = typeof req.body.email === 'string' ? req.body.email.trim() : '';
    const cleanEmail = rawEmail.toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const confirmPassword = typeof req.body.confirm_password === 'string' ? req.body.confirm_password : '';
    const institutionalRole = typeof req.body.institutional_role === 'string'
        ? req.body.institutional_role.trim().toLowerCase()
        : '';

    const values = {
        full_name: rawFullName,
        email: rawEmail,
        institutional_role: institutionalRole
    };

    const invalidFields = [];
    const missingErrors = [];

    // 1. Required fields check
    if (!rawFullName) {
        invalidFields.push('full_name');
        missingErrors.push('Please enter your full name.');
    }
    if (!cleanEmail) {
        invalidFields.push('email');
        missingErrors.push('Please enter your email.');
    }
    if (!password) {
        invalidFields.push('password');
        missingErrors.push('Please create a strong password.');
    }
    if (!confirmPassword) {
        invalidFields.push('confirm_password');
        missingErrors.push('Please confirm your password.');
    }
    if (category === 'institution' && !['student', 'staff'].includes(institutionalRole)) {
        invalidFields.push('institutional_role');
        missingErrors.push('Please select whether you are a Student or Staff member.');
    }

    if (missingErrors.length > 0) {
        return renderRegister(res, {
            category,
            values,
            invalidFields,
            errorTitle: 'Complete the required information',
            errorMessage: missingErrors.map((e) => `• ${e}`).join('\n'),
            errorType: 'missing_fields',
            status: 400
        });
    }

    // 2. Full Name length validation
    if (rawFullName.length > 150) {
        return renderRegister(res, {
            category,
            values,
            invalidFields: ['full_name'],
            errorTitle: 'Name too long',
            errorMessage: 'Full name must not exceed 150 characters.',
            status: 400
        });
    }

    // 3. Email syntax validation
    if (!isValidEmailSyntax(cleanEmail)) {
        return renderRegister(res, {
            category,
            values,
            invalidFields: ['email'],
            errorTitle: 'Invalid email format',
            errorMessage: 'Please enter a valid email address.',
            status: 400
        });
    }

    if (category === 'guest' && isInstitutionalEmail(cleanEmail)) {
        return renderRegister(res, {
            category: 'guest',
            values,
            invalidFields: ['email'],
            errorTitle: 'Institutional email detected',
            errorMessage: 'CSPC institutional email addresses cannot be used for Guest registration.\nPlease switch to Student / Staff registration to continue.',
            errorType: 'institutional_email_guest_registration',
            action: 'switch_to_institution',
            status: 400
        });
    }

    // 4. Institutional domain validation if category is Institution
    if (category === 'institution') {
        if (!isInstitutionalEmail(cleanEmail)) {
            return renderRegister(res, {
                category: 'institution',
                values,
                invalidFields: ['email'],
                errorTitle: 'Institutional email required',
                errorMessage: 'Institution registration requires an official @my.cspc.edu.ph or @cspc.edu.ph email address.\nIf you are a campus visitor or guest, please switch to the Guest registration tab.',
                errorType: 'institutional_domain_required',
                action: 'switch_to_guest',
                status: 400
            });
        }
    }

    // 5. Password strength validation (all 3 segments required)
    const strength = validatePasswordStrength(password);
    if (!strength.valid) {
        return renderRegister(res, {
            category,
            values,
            invalidFields: ['password'],
            errorTitle: 'Password does not meet requirements',
            errorMessage: 'Please create a strong password containing:\n• Minimum 8 characters\n• At least one uppercase letter\n• At least one lowercase letter\n• At least one number\n• At least one special character',
            errorType: 'weak_password',
            status: 400
        });
    }

    // 6. Password match validation
    if (password !== confirmPassword) {
        return renderRegister(res, {
            category,
            values,
            invalidFields: ['confirm_password'],
            errorTitle: 'Passwords do not match',
            errorMessage: 'Please enter the same password in both fields.',
            errorType: 'mismatched_password',
            status: 400
        });
    }

    // 7. Duplicate email verification
    try {
        const [existing] = await userModel.register([cleanEmail], []);
        if (existing.length > 0) {
            return renderRegister(res, {
                category,
                values,
                invalidFields: ['email'],
                errorTitle: 'Account already exists',
                errorMessage: 'An account with this email already exists. Please sign in instead.',
                errorType: 'duplicate_email',
                action: 'sign_in',
                status: 409
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const connection = await getConnection();
        try {
            await connection.beginTransaction();

            const roleCode = category === 'institution' ? institutionalRole : 'guest';
            const [roleRows] = await userModel.registerQuery2([roleCode], [], connection);
            if (roleRows.length !== 1) {
                throw new Error(`Account role is missing from account_roles: ${roleCode}`);
            }

            await userModel.registerQuery4([rawFullName, cleanEmail, passwordHash, roleRows[0].id], [], connection);

            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }

        // 9. Redirect to login with explicit success parameters
        const successMsg = 'Your HANAP account has been created. You can now sign in using your registered credentials.';
        return res.redirect(`/login?msg=${encodeURIComponent(successMsg)}&registered_email=${encodeURIComponent(cleanEmail)}&category=${category}`);
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return renderRegister(res, {
                category,
                values,
                invalidFields: ['email'],
                errorTitle: 'Account already exists',
                errorMessage: 'An account with this email already exists. Please sign in instead.',
                errorType: 'duplicate_email',
                action: 'sign_in',
                status: 409
            });
        }
        console.error('Registration database error:', error);
        return renderRegister(res, {
            category,
            values,
            errorTitle: 'Registration error',
            errorMessage: 'Unable to complete registration at this time. Please try again.',
            status: 500
        });
    }
};

const logout = (req, res, next) => {
    const rawNext = typeof req.query?.next === 'string' ? req.query.next.trim() : '';
    const isSafeLoginRedirect = rawNext.startsWith('/login') && !rawNext.startsWith('//') && !/^\/\\/.test(rawNext) && !/[\r\n\0]/.test(rawNext);
    req.session.destroy((error) => {
        if (error) return next(error);
        res.clearCookie('connect.sid');
        return res.redirect(isSafeLoginRedirect ? rawNext : '/login');
    });
};

/**
 * Helper to render the password recovery view with consistent states.
 */
function renderForgotPassword(res, options = {}) {
    return res.status(options.status || 200).render('forgotPassword', {
        step: options.step || 'request', // 'request', 'verify', 'reset', 'success'
        tab: options.tab || 'self_service', // 'self_service' or 'institutional_info'
        category: options.category || 'institution',
        email: options.email || '',
        maskedEmail: options.maskedEmail || '',
        cooldownSeconds: Math.max(0, Number(options.cooldownSeconds) || 0),
        attemptsRemaining: Math.max(0, Math.min(5, Number(options.attemptsRemaining ?? 5))),
        errorTitle: options.errorTitle || null,
        errorMessage: options.errorMessage || null,
        errorType: options.errorType || null,
        action: options.action || null,
        invalidFields: options.invalidFields || [],
        msg: options.msg || null,
        resetToken: options.resetToken || null
    });
}

// GET /forgot-password
const showForgotPassword = async (req, res) => {
    if (req.session?.user) {
        return res.redirect(isAdmin(req.session.user) ? '/admin/dashboard' : '/dashboard');
    }

    if (req.query.reset === '1') {
        if (req.session) {
            delete req.session.pwdReset;
            await saveSession(req);
        }
        return res.redirect('/forgot-password');
    }

    const resetState = req.session?.pwdReset;
    const tab = req.query.tab === 'institutional' ? 'institutional_info' : 'self_service';
    const initialEmail = typeof req.query.email === 'string' ? req.query.email : '';
    const initialCategory = req.query.category === 'guest' || (!isInstitutionalEmail(initialEmail) && initialEmail.length > 0) ? 'guest' : 'institution';

    if (!resetState) {
        return renderForgotPassword(res, {
            step: 'request',
            tab,
            category: initialCategory,
            email: initialEmail
        });
    }

    const cooldownSeconds = resetState.cooldownUntil
        ? Math.max(0, Math.ceil((resetState.cooldownUntil - Date.now()) / 1000))
        : 0;

    return renderForgotPassword(res, {
        step: resetState.step || 'request',
        tab,
        category: resetState.category || 'institution',
        email: resetState.email || '',
        maskedEmail: resetState.email ? maskEmail(resetState.email) : '',
        cooldownSeconds,
        attemptsRemaining: resetState.attemptsRemaining ?? 5,
        resetToken: resetState.resetToken || null
    });
};

// POST /forgot-password/request
const requestPasswordReset = async (req, res) => {
    const rawEmail = typeof req.body.email === 'string' ? req.body.email.trim() : '';
    const cleanEmail = rawEmail.toLowerCase();
    const category = req.body.category === 'guest' ? 'guest' : 'institution';

    if (!rawEmail || !isValidEmailSyntax(rawEmail)) {
        return renderForgotPassword(res, {
            step: 'request',
            tab: 'self_service',
            category,
            email: rawEmail,
            invalidFields: ['email'],
            errorTitle: 'Valid email required',
            errorMessage: 'Please enter a valid email address to request password recovery.',
            status: 400
        });
    }

    try {
        const [rows] = await userModel.login([cleanEmail]);
        if (rows.length === 0) {
            return renderForgotPassword(res, {
                step: 'request',
                tab: 'self_service',
                category,
                email: rawEmail,
                invalidFields: ['email'],
                errorTitle: 'Account not found',
                errorMessage: 'No Project HANAP account was found with this email address. Please double-check your email or register a new account.',
                action: 'register',
                status: 404
            });
        }

        const user = rows[0];
        if (isAdmin(user)) {
            return renderForgotPassword(res, {
                step: 'request',
                tab: 'institutional_info',
                category: 'institution',
                email: rawEmail,
                errorTitle: 'Administrator account protected',
                errorMessage: 'For security reasons, administrator passwords cannot be reset via public self-service. Please contact the CSPC MIS / ICT Office directly.',
                status: 403
            });
        }
        const issueResult = await issuePasswordResetCode(user.id, user.email);

        req.session.pwdReset = {
            userId: user.id,
            email: user.email,
            fullName: user.full_name,
            role: user.role,
            category: isInstitutionalEmail(user.email) ? 'institution' : 'guest',
            step: 'verify',
            verified: false,
            cooldownUntil: Date.now() + ((issueResult.retryAfterSeconds || 60) * 1000),
            attemptsRemaining: issueResult.attemptsRemaining ?? 5,
            validCodeHashes: issueResult.codeHash
                ? [{ codeHash: issueResult.codeHash, expiresAt: issueResult.expiresAt || (Date.now() + 10 * 60 * 1000) }]
                : []
        };
        await saveSession(req);

        return res.redirect('/forgot-password');
    } catch (error) {
        console.error('Password reset request error:', error);
        return renderForgotPassword(res, {
            step: 'request',
            tab: 'self_service',
            category,
            email: rawEmail,
            errorTitle: 'Service error',
            errorMessage: 'Could not send verification code at this time. Please try again later or contact the campus helpdesk.',
            status: 500
        });
    }
};

// POST /forgot-password/resend
const resendPasswordResetCode = async (req, res) => {
    const resetState = req.session?.pwdReset;
    if (!resetState || !resetState.userId || isAdmin(resetState)) {
        if (req.session) {
            delete req.session.pwdReset;
            await saveSession(req);
        }
        return res.redirect('/forgot-password');
    }

    const now = Date.now();
    if (resetState.cooldownUntil && resetState.cooldownUntil > now) {
        return res.redirect('/forgot-password');
    }

    try {
        const result = await issuePasswordResetCode(resetState.userId, resetState.email);
        resetState.cooldownUntil = Date.now() + ((result.retryAfterSeconds || 60) * 1000);
        resetState.attemptsRemaining = result.attemptsRemaining ?? 5;
        if (result.codeHash) {
            const list = Array.isArray(resetState.validCodeHashes) ? resetState.validCodeHashes : [];
            list.push({ codeHash: result.codeHash, expiresAt: result.expiresAt || (Date.now() + 10 * 60 * 1000) });
            resetState.validCodeHashes = list.slice(-5);
        }
        await saveSession(req);
        return res.redirect('/forgot-password');
    } catch (error) {
        console.error('Resend reset code error:', error);
        return renderForgotPassword(res, {
            step: 'verify',
            category: resetState.category,
            email: resetState.email,
            maskedEmail: maskEmail(resetState.email),
            errorTitle: 'Delivery error',
            errorMessage: 'Unable to resend verification code right now. Please try again.',
            status: 500
        });
    }
};

// POST /forgot-password/verify
const verifyPasswordResetCode = async (req, res) => {
    const resetState = req.session?.pwdReset;
    if (!resetState || !resetState.userId || isAdmin(resetState)) {
        if (req.session) {
            delete req.session.pwdReset;
            await saveSession(req);
        }
        return res.redirect('/forgot-password');
    }

    const submittedCode = typeof req.body.code === 'string' ? req.body.code.trim() : '';

    if (!/^\d{6}$/.test(submittedCode)) {
        return renderForgotPassword(res, {
            step: 'verify',
            category: resetState.category,
            email: resetState.email,
            maskedEmail: maskEmail(resetState.email),
            attemptsRemaining: resetState.attemptsRemaining,
            cooldownSeconds: resetState.cooldownUntil ? Math.max(0, Math.ceil((resetState.cooldownUntil - Date.now()) / 1000)) : 0,
            invalidFields: ['code'],
            errorTitle: 'Invalid code format',
            errorMessage: 'Please enter the full 6-digit numerical verification code sent to your email.',
            status: 400
        });
    }

    try {
        const outcome = await verifyPasswordResetChallenge(resetState.userId, submittedCode, resetState.validCodeHashes);

        if (outcome.status === 'verified') {
            const token = crypto.randomBytes(32).toString('hex');
            resetState.step = 'reset';
            resetState.verified = true;
            resetState.resetToken = token;
            await saveSession(req);
            return res.redirect('/forgot-password');
        }

        resetState.attemptsRemaining = outcome.attemptsRemaining;

        if (outcome.status === 'expired') {
            return renderForgotPassword(res, {
                step: 'verify',
                category: resetState.category,
                email: resetState.email,
                maskedEmail: maskEmail(resetState.email),
                attemptsRemaining: outcome.attemptsRemaining,
                cooldownSeconds: 0,
                errorTitle: 'Code expired',
                errorMessage: 'This verification code has expired. Please request a new code to continue.',
                status: 410
            });
        }

        if (outcome.status === 'locked') {
            return renderForgotPassword(res, {
                step: 'verify',
                category: resetState.category,
                email: resetState.email,
                maskedEmail: maskEmail(resetState.email),
                attemptsRemaining: 0,
                errorTitle: 'Verification attempts exceeded',
                errorMessage: 'Too many incorrect verification attempts. For security reasons, please request a new verification code.',
                status: 429
            });
        }

        return renderForgotPassword(res, {
            step: 'verify',
            category: resetState.category,
            email: resetState.email,
            maskedEmail: maskEmail(resetState.email),
            attemptsRemaining: outcome.attemptsRemaining,
            cooldownSeconds: resetState.cooldownUntil ? Math.max(0, Math.ceil((resetState.cooldownUntil - Date.now()) / 1000)) : 0,
            invalidFields: ['code'],
            errorTitle: 'Incorrect verification code',
            errorMessage: `The 6-digit code entered is incorrect. You have ${outcome.attemptsRemaining} attempt(s) remaining.`,
            status: 400
        });
    } catch (error) {
        console.error('Password reset code verify error:', error);
        return renderForgotPassword(res, {
            step: 'verify',
            category: resetState.category,
            email: resetState.email,
            maskedEmail: maskEmail(resetState.email),
            errorTitle: 'Verification error',
            errorMessage: 'An unexpected error occurred while verifying your code. Please try again.',
            status: 500
        });
    }
};

// POST /forgot-password/reset
const completePasswordReset = async (req, res) => {
    const resetState = req.session?.pwdReset;
    if (!resetState || !resetState.userId || !resetState.verified || !resetState.resetToken || isAdmin(resetState)) {
        if (req.session) {
            delete req.session.pwdReset;
            await saveSession(req);
        }
        return res.redirect('/forgot-password');
    }

    const { new_password, confirm_password, token } = req.body;

    if (!token || !timingSafeMatch(token, resetState.resetToken)) {
        return renderForgotPassword(res, {
            step: 'reset',
            category: resetState.category,
            email: resetState.email,
            maskedEmail: maskEmail(resetState.email),
            resetToken: resetState.resetToken,
            errorTitle: 'Security token mismatch',
            errorMessage: 'Your recovery session has expired or is invalid. Please restart the recovery process.',
            status: 403
        });
    }

    const passwordVal = typeof new_password === 'string' ? new_password : '';
    const confirmVal = typeof confirm_password === 'string' ? confirm_password : '';

    if (passwordVal !== confirmVal) {
        return renderForgotPassword(res, {
            step: 'reset',
            category: resetState.category,
            email: resetState.email,
            maskedEmail: maskEmail(resetState.email),
            resetToken: resetState.resetToken,
            invalidFields: ['confirm_password'],
            errorTitle: 'Passwords do not match',
            errorMessage: 'The new password and confirmation password do not match. Please re-enter both.',
            status: 400
        });
    }

    const strength = validatePasswordStrength(passwordVal);
    if (!strength.valid) {
        return renderForgotPassword(res, {
            step: 'reset',
            category: resetState.category,
            email: resetState.email,
            maskedEmail: maskEmail(resetState.email),
            resetToken: resetState.resetToken,
            invalidFields: ['new_password'],
            errorTitle: 'Password does not meet campus security standards',
            errorMessage: `Password requirements not satisfied:\n• ${strength.errors.join('\n• ')}`,
            status: 400
        });
    }

    try {
        const passwordHash = await bcrypt.hash(passwordVal, 10);
        await userModel.updateSecurityQuery2([passwordHash, resetState.userId]);
        await DatabaseSessionStore.destroyUserSessionsForUser(resetState.userId, null, req.sessionStore);

        // Clean up reset session
        delete req.session.pwdReset;

        return renderForgotPassword(res, {
            step: 'success',
            category: resetState.category,
            msg: 'Your password has been reset successfully! You can now log into Project HANAP with your new credentials.'
        });
    } catch (error) {
        console.error('Password reset completion error:', error);
        return renderForgotPassword(res, {
            step: 'reset',
            category: resetState.category,
            email: resetState.email,
            maskedEmail: maskEmail(resetState.email),
            resetToken: resetState.resetToken,
            errorTitle: 'Update error',
            errorMessage: 'Failed to update your password at this time. Please try again.',
            status: 500
        });
    }
};

module.exports = {
    showLogin,
    startGoogleLogin,
    googleLoginCallback,
    login,
    showRegistration,
    register,
    logout,
    showForgotPassword,
    requestPasswordReset,
    resendPasswordResetCode,
    verifyPasswordResetCode,
    completePasswordReset
};
