const assert = require('assert');
const Module = require('module');
const { OAuth2Client } = require('google-auth-library');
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
            nonce: session.googleOAuthState.nonce
        };
        userModel.login = async ([email]) => {
            assert.strictEqual(email, 'student@my.cspc.edu.ph');
            return [[{
                id: 17,
                full_name: 'HANAP Student',
                email,
                role: 'student'
            }]];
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

        const unregisteredResponse = {
            redirect(url) {
                this.redirectUrl = url;
                return this;
            }
        };
        userModel.login = async () => [[]];
        identity = {
            email: 'unregistered@my.cspc.edu.ph',
            email_verified: true,
            sub: 'google-subject-456',
            nonce: 'unregistered-nonce'
        };
        await authController.googleLoginCallback({
            query: { code: 'test-authorization-code', state: 'registered-state' },
            session: makeSession({
                googleOAuthState: {
                    state: 'registered-state',
                    nonce: 'unregistered-nonce',
                    codeVerifier: 'test-verifier',
                    category: 'institution'
                }
            })
        }, unregisteredResponse);
        assert.strictEqual(unregisteredResponse.redirectUrl, '/login?google_error=account');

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
