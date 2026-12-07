const assert = require('assert');
const Module = require('module');
const path = require('path');
const fs = require('fs');
const ejs = require('ejs');
const { OAuth2Client } = require('google-auth-library');
const { requireNonAdminAuth } = require('../middleware/auth');
const userModel = {};

function stubModule(modulePath, exports) {
    const filename = require.resolve(modulePath);
    const stub = new Module(filename, module);
    stub.filename = filename;
    stub.loaded = true;
    stub.exports = exports;
    require.cache[filename] = stub;
}

stubModule('../models/userModel', userModel);
stubModule('../models/connectionModel', { getConnection: async () => { throw new Error('Unexpected database connection'); } });
stubModule('../config/sessionStore', class DatabaseSessionStore {});
stubModule('../services/mfa', {
    issueCode: async () => { throw new Error('Unexpected MFA request'); },
    verifyCode: async () => { throw new Error('Unexpected MFA verification'); },
    issuePasswordResetCode: async () => { throw new Error('Unexpected password reset'); },
    verifyPasswordResetCode: async () => { throw new Error('Unexpected password reset verification'); }
});
stubModule('../services/deviceTrust', {
    isDeviceTrustedForUser: () => false,
    recordDevice2FaVerification: () => {},
    touchDeviceLogin: () => {}
});

const authController = require('../controllers/authController');

function makeSession(initial = {}) {
    const session = { ...initial };
    session.save = (callback) => callback(null);
    session.regenerate = (callback) => {
        const save = session.save;
        const regenerate = session.regenerate;
        Object.keys(session).forEach((key) => delete session[key]);
        session.save = save;
        session.regenerate = regenerate;
        callback(null);
    };
    return session;
}

async function runGoogleOAuthTests() {
    const originalEnv = {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        redirectUri: process.env.GOOGLE_REDIRECT_URI
    };
    const originalGoogleMethods = {
        generateCodeVerifierAsync: OAuth2Client.prototype.generateCodeVerifierAsync,
        generateAuthUrl: OAuth2Client.prototype.generateAuthUrl,
        getToken: OAuth2Client.prototype.getToken,
        verifyIdToken: OAuth2Client.prototype.verifyIdToken
    };
    const originalUserModelMethods = {
        login: userModel.login,
        findUserByGoogleIdOrEmail: userModel.findUserByGoogleIdOrEmail,
        linkGoogleIdentity: userModel.linkGoogleIdentity,
        createGoogleUser: userModel.createGoogleUser,
        registerQuery2: userModel.registerQuery2,
        loginQuery2: userModel.loginQuery2
    };

    try {
        process.env.GOOGLE_CLIENT_ID = 'test-client-id';
        process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret';
        process.env.GOOGLE_REDIRECT_URI = 'http://localhost:3000/auth/google/callback';

        let authRequest;
        let tokenRequest;
        let identity = {};
        OAuth2Client.prototype.generateCodeVerifierAsync = async () => ({
            codeVerifier: 'test-verifier',
            codeChallenge: 'test-challenge'
        });
        OAuth2Client.prototype.generateAuthUrl = (options) => {
            authRequest = options;
            return 'https://accounts.google.test/oauth';
        };
        OAuth2Client.prototype.getToken = async (options) => {
            tokenRequest = options;
            return { tokens: { id_token: 'test-id-token' } };
        };
        OAuth2Client.prototype.verifyIdToken = async () => ({
            getPayload: () => identity
        });

        const session = makeSession();
        const response = {
            locals: {},
            redirect(url) {
                this.redirectUrl = url;
                return this;
            }
        };
        await authController.startGoogleLogin({
            query: { category: 'institution' },
            session
        }, response);

        assert.strictEqual(response.redirectUrl, 'https://accounts.google.test/oauth');
        assert.strictEqual(authRequest.code_challenge, 'test-challenge');
        assert.strictEqual(authRequest.code_challenge_method, 'S256');
        assert.strictEqual(authRequest.scope.includes('openid'), true);
        assert(session.googleOAuthState.state, 'OAuth state must be stored before redirect');
        assert(session.googleOAuthState.nonce, 'OIDC nonce must be stored before redirect');

        identity = {
            email: 'student@my.cspc.edu.ph',
            email_verified: true,
            sub: 'google-subject-123',
            name: 'HANAP Student',
            picture: 'https://lh3.googleusercontent.com/a/student-avatar',
            nonce: session.googleOAuthState.nonce
        };
        let linkedArgs = null;
        userModel.findUserByGoogleIdOrEmail = async ([googleId, email]) => {
            assert.strictEqual(googleId, 'google-subject-123');
            assert.strictEqual(email, 'student@my.cspc.edu.ph');
            return [[{
                id: 17,
                full_name: 'HANAP Student',
                email,
                role: 'student',
                google_id: null,
                avatar_url: null
            }]];
        };
        userModel.linkGoogleIdentity = async (params) => {
            linkedArgs = params;
            return [{ affectedRows: 1 }];
        };
        userModel.loginQuery2 = async () => [[{ mfa_enabled: 0 }]];

        await authController.googleLoginCallback({
            query: {
                code: 'test-authorization-code',
                state: session.googleOAuthState.state
            },
            session
        }, response);

        assert.strictEqual(tokenRequest.code, 'test-authorization-code');
        assert.strictEqual(tokenRequest.codeVerifier, 'test-verifier');
        assert.strictEqual(response.redirectUrl, '/dashboard');
        assert.strictEqual(session.user.id, 17);
        assert.strictEqual(session.user.role, 'student');
        assert.strictEqual(session.user.avatar_url, 'https://lh3.googleusercontent.com/a/student-avatar');
        assert.deepStrictEqual(linkedArgs, ['google-subject-123', 'https://lh3.googleusercontent.com/a/student-avatar', 17]);

        const invalidStateResponse = {
            redirect(url) {
                this.redirectUrl = url;
                return this;
            }
        };
        await authController.googleLoginCallback({
            query: { code: 'unused-code', state: 'attacker-state' },
            session: makeSession({
                googleOAuthState: {
                    state: 'expected-state',
                    nonce: 'expected-nonce',
                    codeVerifier: 'test-verifier',
                    category: 'institution'
                }
            })
        }, invalidStateResponse);
        assert.strictEqual(invalidStateResponse.redirectUrl, '/login?google_error=invalid_state');

        // Auto-create new student account from verified @my.cspc.edu.ph Google identity
        const autoCreateStudentSession = makeSession({
            googleOAuthState: {
                state: 'registered-state',
                nonce: 'new-student-nonce',
                codeVerifier: 'test-verifier',
                category: 'institution',
                returnTo: '/claims'
            }
        });
        const autoCreateStudentResponse = {
            locals: {},
            redirect(url) {
                this.redirectUrl = url;
                return this;
            }
        };
        let createdUserPayload = null;
        userModel.findUserByGoogleIdOrEmail = async () => [[]];
        userModel.registerQuery2 = async ([roleCode]) => {
            if (roleCode === 'student') return [[{ id: 1 }]];
            if (roleCode === 'staff') return [[{ id: 2 }]];
            if (roleCode === 'guest') return [[{ id: 4 }]];
            return [[]];
        };
        userModel.createGoogleUser = async (params) => {
            createdUserPayload = params;
            return [{ insertId: 204 }];
        };
        userModel.linkGoogleIdentity = async () => [{ affectedRows: 1 }];
        identity = {
            email: 'newstudent@my.cspc.edu.ph',
            email_verified: true,
            sub: 'google-subject-456',
            name: 'New Student',
            picture: 'https://lh3.googleusercontent.com/a/new-student',
            nonce: 'new-student-nonce'
        };
        await authController.googleLoginCallback({
            query: { code: 'test-authorization-code', state: 'registered-state' },
            session: autoCreateStudentSession
        }, autoCreateStudentResponse);
        assert.strictEqual(autoCreateStudentResponse.redirectUrl, '/claims', 'Google login must preserve safe returnTo destination');
        assert.strictEqual(createdUserPayload[0], 'New Student');
        assert.strictEqual(createdUserPayload[1], 'newstudent@my.cspc.edu.ph');
        assert(createdUserPayload[2].startsWith('!oauth:'), 'OAuth password_hash sentinel must be non-empty and unguessable');
        assert.strictEqual(createdUserPayload[3], 1, '@my.cspc.edu.ph Google account must receive student role');
        assert.strictEqual(createdUserPayload[4], 'google-subject-456');
        assert.strictEqual(createdUserPayload[5], 'https://lh3.googleusercontent.com/a/new-student');
        assert.strictEqual(autoCreateStudentSession.user.id, 204);
        assert.strictEqual(autoCreateStudentSession.user.role, 'student');

        // Centralized Google OAuth must bypass Institution vs Guest pathway mismatch and assign @gmail.com -> guest
        const gmailSession = makeSession({
            googleOAuthState: {
                state: 'gmail-state',
                nonce: 'gmail-nonce',
                codeVerifier: 'test-verifier',
                category: 'institution',
                returnTo: '/dashboard'
            }
        });
        const gmailResponse = {
            locals: {},
            redirect(url) {
                this.redirectUrl = url;
                return this;
            }
        };
        identity = {
            email: 'visitor@gmail.com',
            email_verified: true,
            sub: 'google-subject-gmail',
            name: 'Campus Visitor',
            picture: 'https://lh3.googleusercontent.com/a/visitor',
            nonce: 'gmail-nonce'
        };
        await authController.googleLoginCallback({
            query: { code: 'gmail-code', state: 'gmail-state' },
            session: gmailSession
        }, gmailResponse);
        assert.strictEqual(gmailResponse.redirectUrl, '/dashboard', 'Google OAuth must work seamlessly regardless of Institution vs Guest toggle');
        assert.strictEqual(gmailSession.user.role, 'guest');

        // Auto-create @cspc.edu.ph -> staff
        const staffSession = makeSession({
            googleOAuthState: {
                state: 'staff-state',
                nonce: 'staff-nonce',
                codeVerifier: 'test-verifier',
                category: 'guest',
                returnTo: ''
            }
        });
        const staffResponse = {
            locals: {},
            redirect(url) {
                this.redirectUrl = url;
                return this;
            }
        };
        identity = {
            email: 'faculty@cspc.edu.ph',
            email_verified: true,
            sub: 'google-subject-staff',
            name: 'CSPC Faculty',
            nonce: 'staff-nonce'
        };
        await authController.googleLoginCallback({
            query: { code: 'staff-code', state: 'staff-state' },
            session: staffSession
        }, staffResponse);
        assert.strictEqual(staffResponse.redirectUrl, '/dashboard');
        assert.strictEqual(staffSession.user.role, 'staff', '@cspc.edu.ph Google account must receive staff role');

        // Duplicate race condition recovery (ER_DUP_ENTRY / 23505)
        let lookupCount = 0;
        userModel.findUserByGoogleIdOrEmail = async () => {
            lookupCount += 1;
            if (lookupCount === 1) return [[]];
            return [[{
                id: 309,
                full_name: 'Race User',
                email: 'race@my.cspc.edu.ph',
                role: 'student',
                google_id: 'google-race',
                avatar_url: null
            }]];
        };
        userModel.createGoogleUser = async () => {
            const dupErr = new Error('duplicate key value');
            dupErr.code = '23505';
            throw dupErr;
        };
        const raceSession = makeSession({
            googleOAuthState: {
                state: 'race-state',
                nonce: 'race-nonce',
                codeVerifier: 'test-verifier',
                category: 'institution'
            }
        });
        const raceResponse = {
            locals: {},
            redirect(url) {
                this.redirectUrl = url;
                return this;
            }
        };
        identity = {
            email: 'race@my.cspc.edu.ph',
            email_verified: true,
            sub: 'google-race',
            nonce: 'race-nonce'
        };
        await authController.googleLoginCallback({
            query: { code: 'race-code', state: 'race-state' },
            session: raceSession
        }, raceResponse);
        assert.strictEqual(raceResponse.redirectUrl, '/dashboard');
        assert.strictEqual(raceSession.user.id, 309);

        // Unverified Google email edge case must still return google_error=account
        const unverifiedResponse = {
            redirect(url) {
                this.redirectUrl = url;
                return this;
            }
        };
        identity = {
            email: 'unverified@my.cspc.edu.ph',
            email_verified: false,
            sub: 'google-unverified',
            nonce: 'unverified-nonce'
        };
        await authController.googleLoginCallback({
            query: { code: 'unverified-code', state: 'unverified-state' },
            session: makeSession({
                googleOAuthState: {
                    state: 'unverified-state',
                    nonce: 'unverified-nonce',
                    codeVerifier: 'test-verifier',
                    category: 'institution'
                }
            })
        }, unverifiedResponse);
        assert.strictEqual(unverifiedResponse.redirectUrl, '/login?google_error=account');

        // Unauthenticated /dashboard guard + warning modal + no Success! badge + returnTo preservation
        let guardRedirect = null;
        let nextCalled = false;
        requireNonAdminAuth(
            { method: 'GET', originalUrl: '/dashboard', headers: {}, session: {} },
            { redirect(url) { guardRedirect = url; return this; } },
            () => { nextCalled = true; }
        );
        assert.strictEqual(nextCalled, false, 'Unauthenticated /dashboard request must be blocked before controller');
        assert.strictEqual(guardRedirect, '/login?auth_required=1&next=%2Fdashboard');

        const authRequiredLoginRes = {
            status(code) { this.statusCode = code; return this; },
            render(view, locals) { this.view = view; this.locals = locals; return this; }
        };
        authController.showLogin({
            query: { auth_required: '1', next: '/dashboard' },
            session: {}
        }, authRequiredLoginRes);
        assert.strictEqual(authRequiredLoginRes.locals.msg, null);
        assert.strictEqual(authRequiredLoginRes.locals.noticeType, 'warning');
        assert.strictEqual(authRequiredLoginRes.locals.noticeBadge, 'Sign In Required');
        assert.strictEqual(authRequiredLoginRes.locals.nextUrl, '/dashboard');

        const loginViewPath = path.join(__dirname, '..', 'views', 'pages', 'login.ejs');
        const authRequiredHtml = ejs.render(
            fs.readFileSync(loginViewPath, 'utf8'),
            {
                ...authRequiredLoginRes.locals,
                csrfToken: 'test-csrf',
                unreadNotificationCount: 0
            },
            { filename: loginViewPath }
        );
        assert(authRequiredHtml.includes('data-mode="warning"'), 'Unauthenticated login modal must use warning mode');
        assert(authRequiredHtml.includes('Sign In Required'), 'Unauthenticated modal badge must say Sign In Required');
        assert(!authRequiredHtml.includes('>Success!<'), 'Unauthenticated login modal must never show Success! title');
        assert(/class="hanap-message-actions "\s*id="hanapMessageActions"/.test(authRequiredHtml), 'Sign-in warning modal must display clickable action bar');
        assert(authRequiredHtml.includes('Continue to Sign In'), 'Sign-in warning modal must provide an explicit Continue to Sign In button');

        const messagePartialPath = path.join(__dirname, '..', 'views', 'partials', 'message.ejs');
        const offLoginSignInHtml = ejs.render(
            fs.readFileSync(messagePartialPath, 'utf8'),
            {
                noticeType: 'warning',
                noticeBadge: 'Sign In Required',
                noticeTitle: 'Sign in required',
                noticeMessage: 'Please sign in to access this feature.',
                actionUrl: '/login?auth_required=1&next=%2Fitems%2F42',
                actionText: 'Sign In'
            },
            { filename: messagePartialPath }
        );
        assert(offLoginSignInHtml.includes('id="hanapMessageActionLink"'), 'Off-login sign-in modal must expose clickable action link button');
        assert(offLoginSignInHtml.includes('href="/login?auth_required=1&amp;next=%2Fitems%2F42"'), 'Modal Sign In button must point directly to login with next');
        assert(offLoginSignInHtml.includes('promptSignIn('), 'hanapMessage helper must expose promptSignIn');

        const postDetailViewPath = path.join(__dirname, '..', 'views', 'pages', 'postDetail.ejs');
        const guestPostDetailHtml = ejs.render(
            fs.readFileSync(postDetailViewPath, 'utf8'),
            {
                user: null,
                isAdmin: false,
                csrfToken: 'test-csrf',
                unreadNotificationCount: 0,
                timeAgo: () => 'Just now',
                item: {
                    id: 42,
                    user_id: 9,
                    report_type: 'found',
                    item_name: 'Student ID',
                    category: 'IDs & Cards',
                    location_found_lost: 'Library',
                    description: 'CSPC ID',
                    status: 'active',
                    date_reported: new Date(),
                    secret_challenge: 'ID number?'
                },
                itemImages: [],
                existingClaim: null,
                similar: []
            },
            { filename: postDetailViewPath }
        );
        assert(
            guestPostDetailHtml.includes('href="/login?next=%2Fitems%2F42"'),
            'Guest prompt on postDetail must link to /login preserving next=/items/42'
        );

        const logoutSafeRes = {
            clearCookie() {},
            redirect(url) { this.redirectUrl = url; return this; }
        };
        await authController.logout({
            query: { next: '/login?auth_required=admin&next=%2Fadmin%2Fusers' },
            session: { destroy(cb) { cb(null); } }
        }, logoutSafeRes, (err) => { if (err) throw err; });
        assert.strictEqual(
            logoutSafeRes.redirectUrl,
            '/login?auth_required=admin&next=%2Fadmin%2Fusers',
            'Logout must honor safe internal /login next redirect'
        );

        const logoutUnsafeRes = {
            clearCookie() {},
            redirect(url) { this.redirectUrl = url; return this; }
        };
        await authController.logout({
            query: { next: '//evil.example/phish' },
            session: { destroy(cb) { cb(null); } }
        }, logoutUnsafeRes, (err) => { if (err) throw err; });
        assert.strictEqual(logoutUnsafeRes.redirectUrl, '/login', 'Logout must reject unsafe redirect targets');

        // Open-redirect rejection + valid next preservation on login
        const openRedirectSession = makeSession();
        const openRedirectRes = {
            locals: {},
            redirect(url) { this.redirectUrl = url; return this; }
        };
        userModel.login = async () => [[{
            id: 55,
            full_name: 'Manual Student',
            email: 'manual@my.cspc.edu.ph',
            password_hash: await require('bcrypt').hash('StrongPass1!', 4),
            role: 'student',
            avatar_url: null
        }]];
        await authController.login({
            body: { category: 'institution', email: 'manual@my.cspc.edu.ph', password: 'StrongPass1!', next: '//evil.com' },
            query: {},
            session: openRedirectSession
        }, openRedirectRes);
        assert.strictEqual(openRedirectRes.redirectUrl, '/dashboard', 'Unsafe external next URL must fall back to /dashboard');

        const configErrorResponse = {
            status(code) {
                this.statusCode = code;
                return this;
            },
            render(view, locals) {
                this.view = view;
                this.locals = locals;
                return this;
            }
        };
        authController.showLogin({
            query: { google_error: 'configuration' },
            session: {}
        }, configErrorResponse);
        assert.strictEqual(configErrorResponse.locals.errorTitle, "Google sign-in isn't available yet");
        assert(configErrorResponse.locals.errorMessage.includes('choose Register'), 'Configuration errors must give users an actionable next step');
        assert(!configErrorResponse.locals.errorMessage.includes('GOOGLE_CLIENT_ID'), 'Configuration messages must not expose developer environment variable names');
    } finally {
        OAuth2Client.prototype.generateCodeVerifierAsync = originalGoogleMethods.generateCodeVerifierAsync;
        OAuth2Client.prototype.generateAuthUrl = originalGoogleMethods.generateAuthUrl;
        OAuth2Client.prototype.getToken = originalGoogleMethods.getToken;
        OAuth2Client.prototype.verifyIdToken = originalGoogleMethods.verifyIdToken;
        userModel.login = originalUserModelMethods.login;
        userModel.findUserByGoogleIdOrEmail = originalUserModelMethods.findUserByGoogleIdOrEmail;
        userModel.linkGoogleIdentity = originalUserModelMethods.linkGoogleIdentity;
        userModel.createGoogleUser = originalUserModelMethods.createGoogleUser;
        userModel.registerQuery2 = originalUserModelMethods.registerQuery2;
        userModel.loginQuery2 = originalUserModelMethods.loginQuery2;

        if (originalEnv.clientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
        else process.env.GOOGLE_CLIENT_ID = originalEnv.clientId;
        if (originalEnv.clientSecret === undefined) delete process.env.GOOGLE_CLIENT_SECRET;
        else process.env.GOOGLE_CLIENT_SECRET = originalEnv.clientSecret;
        if (originalEnv.redirectUri === undefined) delete process.env.GOOGLE_REDIRECT_URI;
        else process.env.GOOGLE_REDIRECT_URI = originalEnv.redirectUri;
    }
}

runGoogleOAuthTests().then(() => {
    console.log('PASS: Google OAuth uses PKCE/state, creates an authenticated session for a verified registered user, and rejects invalid state or unknown accounts.');
}).catch((error) => {
    console.error('FAIL: Google OAuth regression tests', error);
    process.exitCode = 1;
});
