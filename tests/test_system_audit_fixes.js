const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const bcrypt = require('bcrypt');
const ejs = require('ejs');

const db = require('../config/db');
const DatabaseSessionStore = require('../config/sessionStore');
const itemReportModel = require('../models/itemReportModel');
const userModel = require('../models/userModel');
const claimModel = require('../models/claimModel');
const authMiddleware = require('../middleware/auth');
const viewLocals = require('../middleware/viewLocals');
const mfaService = require('../services/mfa');
const authController = require('../controllers/authController');
const itemController = require('../controllers/itemController');

const ROOT_DIR = path.resolve(__dirname, '..');
const PAGES_DIR = path.join(ROOT_DIR, 'views', 'pages');

const sharedViewLocals = {
    unreadNotificationCount: 0,
    csrfToken: 'test-csrf-token',
    active: 'claims',
    msg: null,
    error: null,
    q: '',
    status: 'all',
    type: '',
    category: '',
    period: '',
    timeAgo: () => 'Just now'
};

function createMockReq(overrides = {}) {
    let savedCount = 0;
    const req = {
        method: 'POST',
        originalUrl: '/',
        ip: '127.0.0.1',
        query: {},
        params: {},
        body: {},
        session: {
            save(cb) {
                savedCount += 1;
                if (typeof cb === 'function') cb(null);
            }
        },
        ...overrides,
        getSavedCount() {
            return savedCount;
        }
    };
    return req;
}

function createMockRes() {
    return {
        statusCode: 200,
        redirectUrl: null,
        redirectSavedCount: null,
        renderedView: null,
        renderedLocals: null,
        locals: {},
        status(code) {
            this.statusCode = code;
            return this;
        },
        redirect(url) {
            this.redirectUrl = url;
            if (this._req && typeof this._req.getSavedCount === 'function') {
                this.redirectSavedCount = this._req.getSavedCount();
            }
            return this;
        },
        render(view, locals) {
            this.renderedView = view;
            this.renderedLocals = locals;
            return this;
        },
        json(payload) {
            this.jsonPayload = payload;
            return this;
        }
    };
}

function httpGet(port, reqPath, headers = {}) {
    return new Promise((resolve, reject) => {
        const req = http.request({
            hostname: '127.0.0.1',
            port,
            path: reqPath,
            method: 'GET',
            agent: false,
            headers: {
                'Connection': 'close',
                ...headers
            }
        }, (res) => {
            const chunks = [];
            res.on('data', (c) => chunks.push(c));
            res.on('end', () => {
                resolve({
                    status: res.statusCode,
                    headers: res.headers,
                    body: Buffer.concat(chunks).toString('utf8')
                });
            });
        });
        req.on('error', reject);
        req.end();
    });
}

function httpPostJson(port, reqPath, payload, headers = {}) {
    const body = JSON.stringify(payload || {});
    return new Promise((resolve, reject) => {
        const req = http.request({
            hostname: '127.0.0.1',
            port,
            path: reqPath,
            method: 'POST',
            agent: false,
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Connection': 'close',
                'Content-Length': Buffer.byteLength(body),
                ...headers
            }
        }, (res) => {
            const chunks = [];
            res.on('data', (c) => chunks.push(c));
            res.on('end', () => {
                resolve({
                    status: res.statusCode,
                    headers: res.headers,
                    body: Buffer.concat(chunks).toString('utf8')
                });
            });
        });
        const chunks = [];
        req.on('error', reject);
        req.end(body);
    });
}

function httpPostForm(port, reqPath, formObj, headers = {}) {
    const body = new URLSearchParams(formObj || {}).toString();
    return new Promise((resolve, reject) => {
        const req = http.request({
            hostname: '127.0.0.1',
            port,
            path: reqPath,
            method: 'POST',
            agent: false,
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Connection': 'close',
                'Content-Length': Buffer.byteLength(body),
                ...headers
            }
        }, (res) => {
            const chunks = [];
            res.on('data', (c) => chunks.push(c));
            res.on('end', () => {
                resolve({
                    status: res.statusCode,
                    headers: res.headers,
                    body: Buffer.concat(chunks).toString('utf8')
                });
            });
        });
        req.on('error', reject);
        req.end(body);
    });
}

async function runTests() {
    console.log('Running System Audit Regression & Integration Tests...');

    const originalExecute = db.execute.bind(db);
    const executedCalls = [];

    try {
        // 1. Model SQL Checks (PostgreSQL + MySQL Case-Insensitive Queries & Report Type)
        console.log('\n--- Test 1: Case-Insensitive SQL & Chat Report Type ---');
        db.execute = async (sql, params = []) => {
            executedCalls.push({ sql, params });
            return [[], []];
        };

        await itemReportModel.findCatalogReports({ q: 'Wallet', isCatalog: true });
        const catalogCall = executedCalls.pop();
        assert(catalogCall.sql.includes('LOWER(r.item_name) LIKE LOWER(?)'), 'Catalog search must use LOWER() LIKE LOWER(?)');
        assert(catalogCall.sql.includes('LOWER(r.description) LIKE LOWER(?)'), 'Catalog description search must be case-insensitive');
        assert(catalogCall.sql.includes('LOWER(r.location_found_lost) LIKE LOWER(?)'), 'Catalog location search must be case-insensitive');
        assert.deepStrictEqual(catalogCall.params, ['%Wallet%', '%Wallet%', '%Wallet%']);

        await userModel.login(['Mixed.Case@CSPC.edu.ph']);
        const userLoginCall = executedCalls.pop();
        assert(userLoginCall.sql.includes('LOWER(u.email) = LOWER(?)'), 'userModel.login must match email case-insensitively');

        await userModel.register(['Mixed.Case@CSPC.edu.ph']);
        const userRegCall = executedCalls.pop();
        assert(userRegCall.sql.includes('LOWER(email) = LOWER(?)'), 'userModel.register duplicate check must match case-insensitively');

        await claimModel.showClaimChat([42]);
        const chatCall = executedCalls.pop();
        assert(chatCall.sql.includes('r.report_type'), 'showClaimChat must select r.report_type for Lost/Found role labels');
        console.log('✅ PASS: PostgreSQL/MySQL case-insensitive queries and chat report_type verified.');

        // 2. Forgot Password Lowercasing, Session Save & Missing-Session Safety
        console.log('\n--- Test 2: Auth Controller Session Save, Lowercase Reset & Guards ---');
        const originalUserLogin = userModel.login;
        const capturedEmails = [];
        userModel.login = async (params) => {
            capturedEmails.push(params[0]);
            return [[], []];
        };

        try {
            const resetReq = createMockReq({
                body: { email: '  Student.Upper@My.CSPC.Edu.Ph ', category: 'institution' }
            });
            const resetRes = createMockRes();
            await authController.requestPasswordReset(resetReq, resetRes);
            assert.strictEqual(capturedEmails[0], 'student.upper@my.cspc.edu.ph', 'requestPasswordReset must lowercase email before lookup');
            assert.strictEqual(resetRes.statusCode, 404);
        } finally {
            userModel.login = originalUserLogin;
        }

        // Verify delete req.session.pwdReset is persisted via saveSession before redirect
        {
            const req = createMockReq({ query: { reset: '1' } });
            req.session.pwdReset = { userId: 5, email: 'a@b.com', step: 'verify' };
            const res = createMockRes();
            res._req = req;
            await authController.showForgotPassword(req, res);
            assert.strictEqual(res.redirectUrl, '/forgot-password');
            assert.strictEqual(req.session.pwdReset, undefined, 'reset=1 must clear pwdReset');
            assert.strictEqual(res.redirectSavedCount, 1, 'showForgotPassword must save session before redirect');
        }
        for (const handler of [
            authController.resendPasswordResetCode,
            authController.verifyPasswordResetCode,
            authController.completePasswordReset
        ]) {
            const req = createMockReq({});
            req.session.pwdReset = { stale: true };
            const res = createMockRes();
            res._req = req;
            await handler(req, res);
            assert.strictEqual(res.redirectUrl, '/forgot-password');
            assert.strictEqual(req.session.pwdReset, undefined);
            assert.strictEqual(res.redirectSavedCount, 1, 'Forgot-password redirect must save session before redirecting');
        }

        // Guarded req.session?.user when req.session is undefined
        {
            const noSessionReq = { method: 'GET', query: {}, session: undefined };
            const noSessionRes = createMockRes();
            await authController.showLogin(noSessionReq, noSessionRes);
            assert.strictEqual(noSessionRes.statusCode, 200);
            authController.showRegistration(noSessionReq, createMockRes());
            await authController.showForgotPassword(noSessionReq, createMockRes());
        }
        console.log('✅ PASS: Forgot-password lowercase lookup, session saves, and req.session guards verified.');

        // 3. DatabaseSessionStore Expired Session Purge
        console.log('\n--- Test 3: DatabaseSessionStore Expired Session Purge ---');
        {
            const mockPoolQueries = [];
            const store = new DatabaseSessionStore();
            store.pool = {
                isPostgres: true,
                execute: async (sql, params) => {
                    mockPoolQueries.push({ sql, params });
                    return [[], []];
                }
            };
            await store.set('fresh-sid', { cookie: { maxAge: 60000 }, user: { id: 1 } });
            await store.purgeExpired();
            assert(
                mockPoolQueries.some((q) => q.sql.includes('DELETE FROM user_sessions WHERE expires_at < CURRENT_TIMESTAMP')),
                'purgeExpired must delete expired sessions from user_sessions'
            );
        }
        console.log('✅ PASS: DatabaseSessionStore expired session cleanup verified.');

        // 4. Unread Notification Cache Invalidation & Claim Terminal State Guard
        console.log('\n--- Test 4: Notification Cache Invalidation & Claim State Guard ---');
        const originalGetUnread = claimModel.getUnreadNotificationCount;
        const originalGetAdminUnread = claimModel.getAdminNotificationCount;
        let userUnreadCalls = 0;
        let adminUnreadCalls = 0;
        try {
            viewLocals.invalidateAllUnreadCache();
            claimModel.getUnreadNotificationCount = async () => {
                userUnreadCalls += 1;
                return [[{ unread_count: userUnreadCalls }], []];
            };
            claimModel.getAdminNotificationCount = async () => {
                adminUnreadCalls += 1;
                return [[{ unread_count: adminUnreadCalls * 10 }], []];
            };

            const userReq = { session: { user: { id: 77, role: 'student' } } };
            const r1 = createMockRes();
            await viewLocals(userReq, r1, () => {});
            assert.strictEqual(r1.locals.unreadNotificationCount, 1);

            const r2 = createMockRes();
            await viewLocals(userReq, r2, () => {});
            assert.strictEqual(r2.locals.unreadNotificationCount, 1, 'Cached count expected before invalidation');
            assert.strictEqual(userUnreadCalls, 1);

            viewLocals.invalidateUnreadCache([77], { includeAdmins: true });
            const r3 = createMockRes();
            await viewLocals(userReq, r3, () => {});
            assert.strictEqual(r3.locals.unreadNotificationCount, 2, 'Count must refresh immediately after invalidation');
            assert.strictEqual(userUnreadCalls, 2);

            const adminReq = { session: { user: { id: 1, role: 'admin' } } };
            const ar1 = createMockRes();
            await viewLocals(adminReq, ar1, () => {});
            assert.strictEqual(ar1.locals.unreadNotificationCount, 10);
            viewLocals.invalidateUnreadCache([], { includeAdmins: true });
            const ar2 = createMockRes();
            await viewLocals(adminReq, ar2, () => {});
            assert.strictEqual(ar2.locals.unreadNotificationCount, 20, 'Admin count must refresh when includeAdmins=true');
        } finally {
            claimModel.getUnreadNotificationCount = originalGetUnread;
            claimModel.getAdminNotificationCount = originalGetAdminUnread;
            viewLocals.invalidateAllUnreadCache();
        }

        // Terminal claim status escalation guard
        const originalUpdateClaimStatus = claimModel.updateClaimStatus;
        const originalUpdateClaimStatusQuery2 = claimModel.updateClaimStatusQuery2;
        try {
            let statusUpdateExecuted = false;
            claimModel.updateClaimStatus = async () => [[{
                id: 99,
                item_id: 50,
                claimant_id: 22,
                reporter_id: 11,
                status: 'returned',
                item_name: 'Calculator',
                custody_mode: 'peer_meetup',
                report_type: 'found'
            }], []];
            claimModel.updateClaimStatusQuery2 = async () => {
                statusUpdateExecuted = true;
                return [{ affectedRows: 1 }, []];
            };

            const req = createMockReq({
                params: { id: '99' },
                body: { action: 'escalated' },
                session: { user: { id: 22, role: 'student' } }
            });
            const res = createMockRes();
            await itemController.updateClaimStatus(req, res);
            assert.strictEqual(statusUpdateExecuted, false, 'Closed (returned/rejected) claim must not be mutated or escalated');
            assert(res.redirectUrl.includes('cannot%20be%20modified'), 'Must redirect with closed-claim error message');
        } finally {
            claimModel.updateClaimStatus = originalUpdateClaimStatus;
            claimModel.updateClaimStatusQuery2 = originalUpdateClaimStatusQuery2;
        }
        console.log('✅ PASS: Notification cache invalidation and closed-claim state guard verified.');

        // 5. EJS View Regression Checks
        console.log('\n--- Test 5: EJS View Regression Checks ---');
        const guestClaimHtml = ejs.render(
            fs.readFileSync(path.join(PAGES_DIR, 'guestClaim.ejs'), 'utf8'),
            {
                ...sharedViewLocals,
                user: { id: 5, full_name: 'Guest User', email: 'g@gmail.com', role: 'guest' },
                isAdmin: false,
                caseId: 14,
                activeCaseId: 14,
                caseItem: { id: 14, item_name: 'Keys', category: 'Keys', location_found_lost: 'Library Entrance', description: 'Silver key' },
                matchPercentage: 0,
                answered: false,
                guestLimitReached: false,
                guestClaimsRemaining: 2
            },
            { filename: path.join(PAGES_DIR, 'guestClaim.ejs') }
        );
        assert(guestClaimHtml.includes('Library Entrance'), 'guestClaim.ejs must render location_found_lost');
        assert(guestClaimHtml.includes('href="/items/new?type=lost"'), 'guestClaim.ejs must link to /items/new?type=lost');
        assert(!guestClaimHtml.includes('href="/report"'), 'guestClaim.ejs must not link to 404 /report');

        const forgotHtml = ejs.render(
            fs.readFileSync(path.join(PAGES_DIR, 'forgotPassword.ejs'), 'utf8'),
            {
                ...sharedViewLocals,
                user: null,
                isAdmin: false,
                step: 'request',
                tab: 'self_service',
                category: 'institution',
                email: '',
                maskedEmail: '',
                cooldownSeconds: 0,
                attemptsRemaining: 5,
                resetToken: null,
                errorTitle: null,
                errorMessage: null,
                action: null,
                invalidFields: []
            },
            { filename: path.join(PAGES_DIR, 'forgotPassword.ejs') }
        );
        assert(!forgotHtml.includes('parents'), 'forgotPassword.ejs must not reference removed parents role');

        const public404Html = ejs.render(
            fs.readFileSync(path.join(PAGES_DIR, '403.ejs'), 'utf8'),
            {
                httpStatus: 404,
                statusLabel: 'Not Found',
                errorTitle: 'Page Not Found',
                errorMessage: 'Not found',
                attemptedPath: '/nonexistent',
                user: null,
                returnUrl: '/',
                returnLabel: 'Back to Home'
            },
            { filename: path.join(PAGES_DIR, '403.ejs') }
        );
        assert(!public404Html.includes('Sign in with an admin account'), 'Public 404 must not show admin sign-in CTA');
        assert(public404Html.includes('<title>Project HANAP - 404 Not Found</title>'), '404 view must render 404 Not Found title');
        assert(!public404Html.includes('403 Forbidden'), '404 view must not show 403 Forbidden title');
        assert(public404Html.includes('search_off'), '404 view must render search_off icon');
        assert(!public404Html.includes('>lock<') && !public404Html.includes('>shield_lock<'), '404 view must not render lock or shield_lock icons');

        const server500Html = ejs.render(
            fs.readFileSync(path.join(PAGES_DIR, '403.ejs'), 'utf8'),
            {
                httpStatus: 500,
                statusLabel: 'Error',
                errorTitle: 'Request Could Not Be Completed',
                errorMessage: 'Unexpected error',
                attemptedPath: '/boom',
                user: null,
                returnUrl: '/'
            },
            { filename: path.join(PAGES_DIR, '403.ejs') }
        );
        assert(server500Html.includes('<title>Project HANAP - 500 Error</title>'), '500 view must render 500 Error title');
        assert(server500Html.includes('>error<'), '500 view must render error icon');

        const themeSetupSrc = fs.readFileSync(path.join(ROOT_DIR, 'views', 'partials', 'themeSetup.ejs'), 'utf8');
        assert(themeSetupSrc.includes("'search_off': 'search-x'"), 'themeSetup.ejs iconMap must map search_off to Lucide search-x');

        const admin403Html = ejs.render(
            fs.readFileSync(path.join(PAGES_DIR, '403.ejs'), 'utf8'),
            {
                httpStatus: 403,
                statusLabel: 'Forbidden',
                errorTitle: 'Admin Access Only',
                errorMessage: 'Forbidden',
                attemptedPath: '/admin/users',
                user: null,
                returnUrl: '/dashboard'
            },
            { filename: path.join(PAGES_DIR, '403.ejs') }
        );
        assert(admin403Html.includes('<title>Project HANAP - 403 Forbidden</title>'), '403 view must retain 403 Forbidden title');
        assert(admin403Html.includes('>lock<') && admin403Html.includes('>shield_lock<'), '403 view must retain lock/shield_lock icons');
        assert(admin403Html.includes('Sign in with an admin account'), 'Admin 403 without user should show admin sign-in CTA');
        assert(admin403Html.includes('href="/login?auth_required=admin&next=%2Fadmin%2Fusers"'), 'Admin 403 sign-in button must route to admin login with next');

        const loggedInWrongRole403Html = ejs.render(
            fs.readFileSync(path.join(PAGES_DIR, '403.ejs'), 'utf8'),
            {
                httpStatus: 403,
                statusLabel: 'Forbidden',
                errorTitle: 'Admin Access Only',
                errorMessage: 'Please sign in with an authorized account.',
                attemptedPath: '/admin/users',
                user: { id: 5, role: 'student' },
                returnUrl: '/dashboard'
            },
            { filename: path.join(PAGES_DIR, '403.ejs') }
        );
        assert(loggedInWrongRole403Html.includes('Sign in with another account'), 'Role-mismatch 403 must provide a clickable button to switch account / sign in');
        assert(
            loggedInWrongRole403Html.includes('method="POST"')
            && loggedInWrongRole403Html.includes('action="/logout"')
            && loggedInWrongRole403Html.includes('name="_csrf"')
            && loggedInWrongRole403Html.includes('name="next"'),
            'Switch account 403 CTA must use a CSRF-protected POST logout form'
        );

        const postDetailHtml = ejs.render(
            fs.readFileSync(path.join(PAGES_DIR, 'postDetail.ejs'), 'utf8'),
            {
                ...sharedViewLocals,
                user: { id: 3, full_name: 'Student', email: 's@my.cspc.edu.ph', role: 'student' },
                isAdmin: false,
                item: { id: 7, user_id: 9, report_type: 'found', item_name: 'ID', category: 'IDs', location_found_lost: 'Gate', description: 'Blue lace', status: 'active', date_reported: new Date(), secret_challenge: 'Last 4 digits?' },
                itemImages: [],
                existingClaim: null,
                similar: []
            },
            { filename: path.join(PAGES_DIR, 'postDetail.ejs') }
        );
        assert(!postDetailHtml.includes('Officer Mode'), 'postDetail.ejs must not retain dead admin branch inside !isAdminViewer');

        const claimsHtml = ejs.render(
            fs.readFileSync(path.join(PAGES_DIR, 'claims.ejs'), 'utf8'),
            {
                ...sharedViewLocals,
                user: { id: 3, full_name: 'Owner User', email: 'o@my.cspc.edu.ph', role: 'student' },
                isAdmin: false,
                receivedClaims: [
                    { id: 1, item_name: 'Lost Watch', report_type: 'lost', claimant_name: 'Finder One', status: 'pending', proof_details: 'Found near library', created_at: new Date() },
                    { id: 2, item_name: 'Found Wallet', report_type: 'found', claimant_name: 'Claimant Two', status: 'pending', proof_details: 'Has student ID inside', created_at: new Date() }
                ],
                madeClaims: [
                    { id: 3, item_name: 'Lost Phone', report_type: 'lost', reporter_name: 'Real Owner', status: 'returned', proof_details: 'Found in quad', created_at: new Date() },
                    { id: 4, item_name: 'Found Bag', report_type: 'found', reporter_name: 'Finder Two', status: 'escalated', proof_details: 'Blue backpack', created_at: new Date() }
                ]
            },
            { filename: path.join(PAGES_DIR, 'claims.ejs') }
        );
        assert(claimsHtml.includes('Finder: <strong class="text-slate-700">Finder One</strong>'), 'Lost receivedClaim must label finder correctly');
        assert(claimsHtml.includes('Claimant: <strong class="text-slate-700">Claimant Two</strong>'), 'Found receivedClaim must label claimant correctly');
        assert(claimsHtml.includes('Owner: <strong class="text-slate-700">Real Owner</strong>'), 'Lost madeClaim must label owner correctly');
        assert(claimsHtml.includes('Finder: <strong class="text-slate-700">Finder Two</strong>'), 'Found madeClaim must label finder correctly');
        assert(claimsHtml.includes('bg-emerald-100 text-emerald-800'), 'returned badge must render emerald');
        assert(claimsHtml.includes('bg-indigo-100 text-indigo-800'), 'escalated badge must render indigo');

        const lostChatHtml = ejs.render(
            fs.readFileSync(path.join(PAGES_DIR, 'chat.ejs'), 'utf8'),
            {
                ...sharedViewLocals,
                user: { id: 2, full_name: 'Finder', email: 'f@my.cspc.edu.ph', role: 'student' },
                isAdmin: false,
                userIsAdmin: false,
                userIsClaimant: true,
                userIsReporter: false,
                claim: { id: 15, claimant_id: 2, reporter_id: 9, reporter_name: 'Owner Jane', claimant_name: 'Finder', report_type: 'lost', status: 'escalated', item_status: 'active', item_name: 'Keys' },
                messages: []
            },
            { filename: path.join(PAGES_DIR, 'chat.ejs') }
        );
        assert(lostChatHtml.includes('Owner Jane (Owner)'), 'Lost claim chat must label reporter as Owner');
        assert(!lostChatHtml.includes('Escalate to Security'), 'Already-escalated claim chat must hide Escalate button');
        assert(!lostChatHtml.includes('id="menuDropdownWrapper"'), 'Empty overflow menu must not render');

        const adminSettingsHtml = ejs.render(
            fs.readFileSync(path.join(PAGES_DIR, 'settings.ejs'), 'utf8'),
            {
                ...sharedViewLocals,
                user: { id: 1, full_name: 'Admin', email: 'admin@cspc.edu.ph', role: 'admin' },
                profileUser: { id: 1, full_name: 'Admin', email: 'admin@cspc.edu.ph', role: 'admin', role_label: 'System Administrator', department: '', notify_claims: 1, notify_chat: 1, notify_broadcasts: 1 },
                isAdmin: true,
                activeTab: 'security',
                mfaEnabled: true,
                myReports: [],
                claimsMade: [],
                auditHistory: []
            },
            { filename: path.join(PAGES_DIR, 'settings.ejs') }
        );
        assert(!adminSettingsHtml.includes('data-tab="posts"'), 'Admin settings must hide Post & Reports tab');
        assert(!adminSettingsHtml.includes('id="panel-posts"'), 'Admin settings must omit panel-posts');
        assert(adminSettingsHtml.includes("const defaultTab = 'security';"), 'Admin settings must initialize defaultTab to security');
        assert(!adminSettingsHtml.includes('bg-white/80 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#3B82F6] focus:border-[#3B82F6] bg-slate-100/80'), 'Disabled department input must not have conflicting bg-white/80');

        const adminDashSrc = fs.readFileSync(path.join(PAGES_DIR, 'adminDashboard.ejs'), 'utf8');
        assert(adminDashSrc.includes("? 'shrink-0 pb-3"), 'adminDashboard switchAdminTab must retain shrink-0');

        // Guest postDetail.ejs UI: Found item shows Security Desk Guidance instead of P2P challenge; Lost item shows P2P form
        const guestFoundPostHtml = ejs.render(
            fs.readFileSync(path.join(PAGES_DIR, 'postDetail.ejs'), 'utf8'),
            {
                ...sharedViewLocals,
                user: { id: 8, full_name: 'Guest Visitor', email: 'visitor@gmail.com', role: 'guest' },
                isAdmin: false,
                item: { id: 7, user_id: 9, report_type: 'found', item_name: 'Wallet', category: 'Bags & Wallets', location_found_lost: 'Gate', description: 'Black wallet', status: 'active', date_reported: new Date(), secret_challenge: 'ID card inside?' },
                itemImages: [],
                existingClaim: null,
                similar: []
            },
            { filename: path.join(PAGES_DIR, 'postDetail.ejs') }
        );
        assert(guestFoundPostHtml.includes('id="guestSecurityGuidanceCard"'), 'Guest viewing Found item must see Security Desk Guidance card');
        assert(guestFoundPostHtml.includes('href="/claims/guest-claim?case=7"'), 'Guest Security Desk Guidance must link to /claims/guest-claim?case=7');
        assert(!guestFoundPostHtml.includes('id="claimSubmitForm"'), 'Guest viewing Found item must not render P2P claim form');
        assert(!guestFoundPostHtml.includes('match-engine-card'), 'Guest viewing Found item must hide Campus Match Engine card');

        const guestLostPostHtml = ejs.render(
            fs.readFileSync(path.join(PAGES_DIR, 'postDetail.ejs'), 'utf8'),
            {
                ...sharedViewLocals,
                user: { id: 8, full_name: 'Guest Visitor', email: 'visitor@gmail.com', role: 'guest' },
                isAdmin: false,
                item: { id: 12, user_id: 9, report_type: 'lost', item_name: 'ID Card', category: 'IDs & Cards', location_found_lost: 'Library', description: 'CSPC ID', status: 'active', date_reported: new Date(), secret_challenge: '' },
                itemImages: [],
                existingClaim: null,
                similar: []
            },
            { filename: path.join(PAGES_DIR, 'postDetail.ejs') }
        );
        assert(!guestLostPostHtml.includes('id="guestSecurityGuidanceCard"'), 'Guest viewing Lost item must not show Security Desk Guidance block');
        assert(guestLostPostHtml.includes('id="claimSubmitForm"'), 'Guest viewing Lost item must still be able to notify owner');

        // dashboardFeedItems.ejs works when filters is omitted and renders Clear/Reset controls cleanly
        const dashFeedPath = path.join(ROOT_DIR, 'views', 'partials', 'dashboardFeedItems.ejs');
        const dashFeedOmittedFiltersHtml = ejs.render(
            fs.readFileSync(dashFeedPath, 'utf8'),
            { items: [], timeAgo: () => 'Just now' },
            { filename: dashFeedPath }
        );
        assert(dashFeedOmittedFiltersHtml.includes('No matching campus items'), 'dashboardFeedItems.ejs must render cleanly when filters is omitted');
        assert(!dashFeedOmittedFiltersHtml.includes('data-dashboard-clear'), 'Unfiltered empty dashboard feed must not render Clear filters link');

        const dashFeedFilteredEmptyHtml = ejs.render(
            fs.readFileSync(dashFeedPath, 'utf8'),
            { items: [], timeAgo: () => 'Just now', filters: { q: 'laptop', type: '', category: '' } },
            { filename: dashFeedPath }
        );
        assert(dashFeedFilteredEmptyHtml.includes('href="/dashboard" data-dashboard-clear'), 'Filtered empty dashboard feed must render Clear filters control');
        assert(dashFeedFilteredEmptyHtml.includes('Clear filters'), 'Filtered empty dashboard feed must label Clear filters');

        const dashFilteredHtml = ejs.render(
            fs.readFileSync(path.join(PAGES_DIR, 'dashboard.ejs'), 'utf8'),
            {
                ...sharedViewLocals,
                user: { id: 3, full_name: 'Student', email: 's@my.cspc.edu.ph', role: 'student' },
                isAdmin: false,
                isCatalog: false,
                stats: { active_lost: 1, active_found: 1, total_claimed: 0, total_reports: 2 },
                items: [],
                categories: ['Electronics', 'Keys & Lanyards'],
                filters: { q: 'laptop', type: '', category: '', period: 'week', status: 'active' },
                myReports: [],
                totalActiveReportCount: 0,
                recentClaims: []
            },
            { filename: path.join(PAGES_DIR, 'dashboard.ejs') }
        );
        assert(dashFilteredHtml.includes('id="dashboardFeedResetBtn"') && dashFilteredHtml.includes('data-dashboard-clear'), 'Dashboard must render Reset filter button');
        assert(!/id="dashboardFeedResetBtn"[^>]*class="[^"]*\bhidden\b/.test(dashFilteredHtml), 'Dashboard Reset button must be visible when filters are active');
        assert(dashFilteredHtml.includes('overflow-x-clip'), 'Dashboard must use overflow-x-clip so sticky navbar keeps working');

        // navbar.ejs pageshow BFCache reload & theme event/touch alignment
        const navbarPath = path.join(ROOT_DIR, 'views', 'partials', 'navbar.ejs');
        const authNavHtml = ejs.render(
            fs.readFileSync(navbarPath, 'utf8'),
            { ...sharedViewLocals, user: { id: 3, full_name: 'Student', email: 's@my.cspc.edu.ph', role: 'student' }, isAdmin: false, active: 'dashboard' },
            { filename: navbarPath }
        );
        assert(authNavHtml.includes("window.addEventListener('pageshow'") && authNavHtml.includes('if (e.persisted) window.location.reload()'), 'Authenticated navbar must reload BFCache-persisted pages');
        assert(authNavHtml.includes("new CustomEvent('hanap:themechange'"), 'Navbar must emit hanap:themechange event');
        assert(authNavHtml.includes("'Active: Dark'") && authNavHtml.includes("'Active: Light'"), 'Navbar must sync Active: Dark / Active: Light indicator');
        assert(authNavHtml.includes("addEventListener('pointerdown'") && authNavHtml.includes("addEventListener('pointerup'") && authNavHtml.includes('w-11 h-11'), 'Navbar theme toggle must support 44x44px touch pointerup');

        const anonNavHtml = ejs.render(
            fs.readFileSync(navbarPath, 'utf8'),
            { ...sharedViewLocals, user: null, isAdmin: false, active: 'catalog' },
            { filename: navbarPath }
        );
        assert(!anonNavHtml.includes('if (e.persisted) window.location.reload()'), 'Anonymous navbar must not force BFCache reload');

        // Key UI / Dark Mode / Mobile guards across style.css and views
        const styleCssSrc = fs.readFileSync(path.join(ROOT_DIR, 'public', 'css', 'style.css'), 'utf8');
        assert(styleCssSrc.includes('.theme-preview-light') && styleCssSrc.includes('not(.theme-preview-light)'), 'style.css must preserve .theme-preview-light in Dark Mode');
        assert(styleCssSrc.includes('body.guest-claim-page') && styleCssSrc.includes('.guest-claim-contact') && styleCssSrc.includes('.guest-claim-case-banner'), 'style.css must define guest-claim dark mode overrides');
        assert(styleCssSrc.includes('table.admin-responsive-table'), 'style.css must define mobile responsive table rules');
        assert(styleCssSrc.includes('@media (hover: hover)'), 'style.css must gate dark navbar hover styles behind hover-capable devices');

        const guestClaimSrc = fs.readFileSync(path.join(PAGES_DIR, 'guestClaim.ejs'), 'utf8');
        for (const cls of ['guest-claim-page', 'guest-claim-card', 'guest-claim-case-banner', 'guest-claim-procedure', 'guest-claim-contact', 'guest-claim-footer', 'guest-claim-secondary-btn']) {
            assert(guestClaimSrc.includes(cls), `guestClaim.ejs must include ${cls} class contract`);
        }

        const settingsSrc = fs.readFileSync(path.join(PAGES_DIR, 'settings.ejs'), 'utf8');
        assert(settingsSrc.includes('theme-preview-light'), 'settings.ejs must mark Light Horizon preview with theme-preview-light');
        assert(settingsSrc.includes('w-12 h-12 shrink-0'), 'settings.ejs header icon badge must retain shrink-0');
        assert(settingsSrc.includes("window.addEventListener('hanap:themechange'"), 'settings.ejs must listen to hanap:themechange');
        assert(settingsSrc.includes("'Active: Dark'") && settingsSrc.includes("'Active: Light'"), 'settings.ejs must display Active: Dark / Active: Light indicator');

        const registerSrc = fs.readFileSync(path.join(PAGES_DIR, 'register.ejs'), 'utf8');
        const termsInputMatch = registerSrc.match(/<input[\s\S]*?id="termsCheck"[\s\S]*?\/>/);
        assert(termsInputMatch && !/\bchecked\b/.test(termsInputMatch[0]), 'register.ejs #termsCheck must be unchecked by default');
        assert(registerSrc.includes("addEventListener('change', syncRegStrengthMeter)") && registerSrc.includes("addEventListener('pageshow', syncRegStrengthMeter)"), 'register.ejs strength meter must sync on change and pageshow');

        const adminUsersSrc = fs.readFileSync(path.join(PAGES_DIR, 'adminUsers.ejs'), 'utf8');
        assert(adminUsersSrc.includes('admin-responsive-table'), 'adminUsers.ejs must use admin-responsive-table');
        assert(/user-action-select[^>]*\bpr-7\b/.test(adminUsersSrc), 'adminUsers.ejs role select must include pr-7 padding to avoid chevron overlap');

        const adminAuditSrc = fs.readFileSync(path.join(PAGES_DIR, 'adminAuditLogs.ejs'), 'utf8');
        assert(adminAuditSrc.includes('admin-responsive-table'), 'adminAuditLogs.ejs must use admin-responsive-table');

        const adminReportsPath = path.join(PAGES_DIR, 'adminReports.ejs');
        const adminReportsEmptyHtml = ejs.render(
            fs.readFileSync(adminReportsPath, 'utf8'),
            {
                ...sharedViewLocals,
                user: { id: 1, full_name: 'Admin', email: 'admin@cspc.edu.ph', role: 'admin' },
                isAdmin: true,
                active: 'admin-reports',
                reports: [],
                archiveQueue: [],
                auditLogs: [],
                stats: { totalReports: 0, recoveryRate: 0, peerReturns: 0, deskHandovers: 0 }
            },
            { filename: adminReportsPath }
        );
        assert(/id="batchApproveBtn"[^>]*disabled|disabled[^>]*id="batchApproveBtn"/.test(adminReportsEmptyHtml), 'adminReports.ejs #batchApproveBtn must be disabled when archive queue is empty');
        assert(adminReportsEmptyHtml.includes('admin-responsive-table'), 'adminReports.ejs must use admin-responsive-table');

        const adminReportsPendingHtml = ejs.render(
            fs.readFileSync(adminReportsPath, 'utf8'),
            {
                ...sharedViewLocals,
                user: { id: 1, full_name: 'Admin', email: 'admin@cspc.edu.ph', role: 'admin' },
                isAdmin: true,
                active: 'admin-reports',
                reports: [],
                archiveQueue: [{ id: 10, item_name: 'Old Umbrella', status: 'active', category: 'Other', location_found_lost: 'Gym', daysActive: 65 }],
                auditLogs: [],
                stats: { totalReports: 1, recoveryRate: 0, peerReturns: 0, deskHandovers: 0 }
            },
            { filename: adminReportsPath }
        );
        const batchBtnTag = adminReportsPendingHtml.match(/<button[^>]*id="batchApproveBtn"[^>]*>/);
        assert(batchBtnTag && !/\bdisabled\b/.test(batchBtnTag[0]), 'adminReports.ejs #batchApproveBtn must be enabled when pending archive items exist');

        console.log('✅ PASS: All combined EJS template & UI contract regression assertions passed.');

        // 6. Full Express App HTTP Route Integration Tests
        console.log('\n--- Test 6: Express app.js HTTP Integration Smoke Tests ---');
        const memSessions = new Map();
        const studentPasswordHash = await bcrypt.hash('TestPass#2026!', 4);
        db.execute = async (sql, params = []) => {
            if (sql.includes('FROM user_sessions') && sql.includes('SELECT')) {
                const entry = memSessions.get(params[0]);
                if (!entry || entry.expiresAt <= Date.now()) return [[], []];
                return [[{ sess: entry.sess, expires_at: new Date(entry.expiresAt).toISOString() }], []];
            }
            if (sql.includes('INSERT INTO user_sessions')) {
                const expMs = params[2] instanceof Date ? params[2].getTime() : new Date(params[2]).getTime();
                memSessions.set(params[0], { sess: params[1], expiresAt: expMs });
                return [{ affectedRows: 1 }, []];
            }
            if (sql.includes('DELETE FROM user_sessions')) {
                memSessions.delete(params[0]);
                return [{ affectedRows: 1 }, []];
            }
            if (sql.includes('FROM users u') && sql.includes('JOIN account_roles')) {
                if (String(params[0] || '').toLowerCase() === 'qa.student@my.cspc.edu.ph') {
                    return [[{
                        id: 501,
                        full_name: 'QA Student',
                        email: 'qa.student@my.cspc.edu.ph',
                        password_hash: studentPasswordHash,
                        google_id: null,
                        avatar_url: null,
                        role: 'student'
                    }], []];
                }
                return [[], []];
            }
            if (sql.includes('SELECT mfa_enabled FROM users')) {
                return [[{ mfa_enabled: 0 }], []];
            }
            if (sql.includes('unread_count')) {
                return [[{ unread_count: 0 }], []];
            }
            if (sql.includes('COUNT(*) AS active_lost') || sql.includes('SUM(CASE WHEN')) {
                return [[{ active_lost: 1, active_found: 2, total_claimed: 0, total_reports: 3 }], []];
            }
            return [[], []];
        };
        const app = require('../app');
        const server = app.listen(0);
        try {
            const { port } = server.address();
            const landingRes = await httpGet(port, '/');
            assert.strictEqual(landingRes.status, 200);
            assert(landingRes.body.includes('Project HANAP'));

            const catalogRes = await httpGet(port, '/catalog?q=Wallet');
            assert.strictEqual(catalogRes.status, 200);

            const notFoundRes = await httpGet(port, '/missing-route-check');
            assert.strictEqual(notFoundRes.status, 404);
            assert(notFoundRes.body.includes('<title>Project HANAP - 404 Not Found</title>'), 'HTTP 404 must render 404 Not Found title');
            assert(!notFoundRes.body.includes('403 Forbidden'), 'HTTP 404 must not expose 403 Forbidden title');
            assert(notFoundRes.body.includes('search_off'), 'HTTP 404 must render search_off icon');
            assert(!notFoundRes.body.includes('Sign in with an admin account'), 'HTTP 404 must not expose admin sign-in CTA');
            assert(notFoundRes.body.includes('Back to Home'), 'Anonymous HTTP 404 must say Back to Home');

            const logoutGetRes = await httpGet(port, '/logout');
            assert.strictEqual(logoutGetRes.status, 405, 'GET /logout must not change session state');
            assert.strictEqual(logoutGetRes.headers.allow, 'POST');
            const logoutPostWithoutCsrf = await httpPostJson(port, '/logout', {});
            assert.strictEqual(logoutPostWithoutCsrf.status, 403, 'POST /logout must require a CSRF token');

            const assistantNoCsrfRes = await httpPostJson(port, '/api/assistant/chat', { message: 'hello' });
            assert.strictEqual(assistantNoCsrfRes.status, 401);
            const assistantNoCsrfJson = JSON.parse(assistantNoCsrfRes.body);
            assert.strictEqual(assistantNoCsrfJson.code, 'AUTH_REQUIRED', 'Expired assistant sessions must be rejected before CSRF validation');

            const assistantExpiredSessionRes = await httpPostJson(
                port,
                '/api/assistant/chat',
                { messages: [{ role: 'user', text: 'hello' }] },
                { 'X-CSRF-Token': 'stale-tab-csrf-token' }
            );
            assert.strictEqual(assistantExpiredSessionRes.status, 401, 'Expired session with CSRF token must return 401 AUTH_REQUIRED before CSRF failure');
            const assistantExpiredJson = JSON.parse(assistantExpiredSessionRes.body);
            assert.strictEqual(assistantExpiredJson.code, 'AUTH_REQUIRED');
            assert.strictEqual(assistantExpiredJson.loginUrl, '/login?auth_required=1');

            const assistantRoutes = require('../routes/assistantRoutes');
            const chatLayer = assistantRoutes.stack.find((l) => l.route && l.route.path === '/chat');
            assert(chatLayer, 'assistantRoutes must expose /chat route');
            const authGuardMiddleware = chatLayer.route.stack[0].handle;
            const guardRes = createMockRes();
            await authGuardMiddleware({ session: undefined }, guardRes, () => {
                throw new Error('Must not invoke next() when unauthenticated');
            });
            assert.strictEqual(guardRes.statusCode, 401);
            assert.strictEqual(guardRes.jsonPayload.error, 'Please sign in to use the HANAP assistant.');
            assert.strictEqual(guardRes.jsonPayload.code, 'AUTH_REQUIRED');
            assert.strictEqual(guardRes.jsonPayload.loginUrl, '/login?auth_required=1');

            const assistantClientJs = fs.readFileSync(path.join(ROOT_DIR, 'public', 'js', 'assistant.js'), 'utf8');
            const assistantCss = fs.readFileSync(path.join(ROOT_DIR, 'public', 'css', 'assistant.css'), 'utf8');
            assert(assistantClientJs.includes('hanap-assistant__signin-btn') && assistantClientJs.includes('addAuthPromptMessage'), 'Assistant client must render a clickable Sign In button on 401 auth prompts');
            assert(assistantClientJs.includes("response.status === 401 || result.code === 'AUTH_REQUIRED'") && assistantClientJs.includes('response.status === 403'), 'Assistant client must handle both 401 AUTH_REQUIRED and 403 session expiration with Sign In prompt');
            assert(assistantCss.includes('.hanap-assistant__signin-btn'), 'Assistant stylesheet must style the Sign In button');

            const adminRedirectRes = await httpGet(port, '/admin/dashboard');
            assert.strictEqual(adminRedirectRes.status, 302);
            assert(adminRedirectRes.headers.location.startsWith('/login'));

            const adminUsersRedirectRes = await httpGet(port, '/admin/users');
            assert.strictEqual(adminUsersRedirectRes.status, 302);
            assert.strictEqual(adminUsersRedirectRes.headers.location, '/login?auth_required=admin&next=%2Fadmin%2Fusers');
            const redirectCookieHeader = Array.isArray(adminUsersRedirectRes.headers['set-cookie'])
                ? adminUsersRedirectRes.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ')
                : '';

            const directLoginRes = await httpGet(port, '/login', redirectCookieHeader ? { Cookie: redirectCookieHeader } : {});
            assert.strictEqual(directLoginRes.status, 200);
            assert(directLoginRes.body.includes('id="nextInput" value=""'), 'Direct GET /login must not leak stale returnTo into #nextInput');
            assert(!directLoginRes.body.includes('next=%2Fadmin%2Fusers'), 'Direct GET /login must not leak stale returnTo into Google login link');

            const parameterizedLoginRes = await httpGet(port, '/login?next=%2Fclaims', redirectCookieHeader ? { Cookie: redirectCookieHeader } : {});
            assert.strictEqual(parameterizedLoginRes.status, 200);
            assert(parameterizedLoginRes.body.includes('id="nextInput" value="/claims"'), 'GET /login?next=/claims must preserve explicit next param');
            assert(parameterizedLoginRes.body.includes('next=%2Fclaims'), 'GET /login?next=/claims must preserve next in Google login link');

            const claimsRedirectRes = await httpGet(port, '/claims');
            assert.strictEqual(claimsRedirectRes.status, 302);
            assert(claimsRedirectRes.headers.location.startsWith('/login'));

            const loginPostRes = await httpPostForm(port, '/login', {
                email: 'qa.student@my.cspc.edu.ph',
                password: 'TestPass#2026!',
                category: 'institution'
            });
            assert.strictEqual(loginPostRes.status, 302, 'Mock student login should succeed and redirect');
            assert.strictEqual(loginPostRes.headers.location, '/dashboard');
            const authCookieHeader = Array.isArray(loginPostRes.headers['set-cookie'])
                ? loginPostRes.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ')
                : '';
            assert(authCookieHeader.includes('connect.sid='), 'Authenticated login must issue session cookie');

            const authDashRes = await httpGet(port, '/dashboard', { Cookie: authCookieHeader });
            assert.strictEqual(authDashRes.status, 200);
            assert.strictEqual(authDashRes.headers['cache-control'], 'no-store, no-cache, must-revalidate, private', 'Authenticated GET /dashboard must return Cache-Control: no-store');
            assert.strictEqual(authDashRes.headers['pragma'], 'no-cache', 'Authenticated GET /dashboard must set Pragma: no-cache');
            assert.strictEqual(authDashRes.headers['expires'], '0', 'Authenticated GET /dashboard must set Expires: 0');
            assert(authDashRes.body.includes('if (e.persisted) window.location.reload()'), 'Authenticated dashboard HTML must include BFCache pageshow reload');
        } finally {
            server.closeAllConnections?.();
            await new Promise((resolve) => server.close(resolve));
        }
        console.log('✅ PASS: Express HTTP integration checks verified.');

        // 7. QA Bug Fixes: Duplicate Submission Guard, Match Return Flow, Photo Validation & Navbar Layout
        console.log('\n--- Test 7: QA Regression Checks (Deduplication, Draft/Match Return, Photo Limits, Navbar) ---');
        {
            const originalCreateReport = itemReportModel.createItemReport;
            const originalFindDuplicate = itemReportModel.findRecentDuplicateReport;
            const originalCreateClaimLookup = itemReportModel.createClaim;
            const originalClaimExists = claimModel.createClaim;
            let insertCalls = 0;

            try {
                itemReportModel.createItemReport = async () => {
                    insertCalls += 1;
                    await new Promise((r) => setTimeout(r, 25));
                    return [{ insertId: 900 + insertCalls }, []];
                };
                itemReportModel.findRecentDuplicateReport = async () => [insertCalls > 0 ? [{ id: 901 }] : [], []];

                const sharedSession = {
                    user: { id: 44, role: 'student' },
                    save(cb) { if (typeof cb === 'function') cb(null); }
                };
                const makeReportReq = (token) => ({
                    method: 'POST',
                    ip: '127.0.0.1',
                    query: { type: 'lost' },
                    files: [],
                    session: sharedSession,
                    body: {
                        report_type: 'lost',
                        item_name: 'School ID',
                        category: 'IDs & Cards',
                        location_found_lost: 'Auditorium',
                        description: 'Elara Easton ID card',
                        custody_mode: 'peer_meetup',
                        submission_token: token
                    }
                });

                const resA = createMockRes();
                const resB = createMockRes();
                await Promise.all([
                    itemController.createItemReport(makeReportReq('dup-token-123456'), resA),
                    itemController.createItemReport(makeReportReq('dup-token-123456'), resB)
                ]);
                assert.strictEqual(insertCalls, 1, 'Concurrent duplicate submission must insert only 1 report');
                assert(resA.redirectUrl.startsWith('/dashboard?msg='), 'Primary report must redirect cleanly');
                assert(resB.redirectUrl.startsWith('/dashboard?msg='), 'Duplicate concurrent request must redirect cleanly without creating a 2nd post');

                const resC = createMockRes();
                await itemController.createItemReport(makeReportReq('different-token-999'), resC);
                assert.strictEqual(insertCalls, 1, 'Recent identical submission within 20s must not insert a duplicate row');

                // Verify createClaim preserves fromReportMatch query context on redirect
                itemReportModel.createClaim = async () => [[{ id: 40, status: 'found' === 'active' ? 'active' : 'active', report_type: 'found', user_id: 99, secret_challenge: 'Color?', secret_answer: 'Blue' }], []];
                claimModel.createClaim = async () => [[], []];
                const claimReq = createMockReq({
                    params: { id: '40' },
                    session: { user: { id: 44, role: 'student' } },
                    body: { from_report_match: '1', report_return_type: 'lost', proof_details: 'Wrong answer' }
                });
                const claimRes = createMockRes();
                claimRes._req = claimReq;
                await itemController.createClaim(claimReq, claimRes);
                assert(claimRes.redirectUrl.includes('fromReportMatch=1&reportType=lost'), 'createClaim redirect must preserve Back to High Match Items context');
            } finally {
                itemReportModel.createItemReport = originalCreateReport;
                itemReportModel.findRecentDuplicateReport = originalFindDuplicate;
                itemReportModel.createClaim = originalCreateClaimLookup;
                claimModel.createClaim = originalClaimExists;
            }

            // View & client helper checks
            const photoHelperJs = fs.readFileSync(path.join(ROOT_DIR, 'public', 'js', 'photoUploadHelper.js'), 'utf8');
            assert(photoHelperJs.includes('MAX_TOTAL_UPLOAD_BYTES = 3.8 * 1024 * 1024'), 'Photo helper must cap total payload below Vercel 4.5 MB limit');
            assert(photoHelperJs.includes('Each photo must be 5 MB or smaller.'), 'Photo helper must preserve exact 5 MB warning message');

            const reportItemSource = fs.readFileSync(path.join(PAGES_DIR, 'reportItem.ejs'), 'utf8');
            assert(reportItemSource.includes('id="reportSubmissionToken"'), 'reportItem.ejs must include submission_token input');
            assert(reportItemSource.includes('/js/photoUploadHelper.js'), 'reportItem.ejs must load shared photoUploadHelper');
            assert(reportItemSource.includes('restoreReportDraftAndMatches'), 'reportItem.ejs must restore saved draft and match modal on resumeMatches=1');

            const editReportSource = fs.readFileSync(path.join(PAGES_DIR, 'editReport.ejs'), 'utf8');
            assert(editReportSource.indexOf('/js/photoUploadHelper.js') < editReportSource.indexOf('hanapPhotoHelper.bindPhotoInput'), 'editReport.ejs must load photoUploadHelper before inline script');

            const postDetailHtml = ejs.render(
                fs.readFileSync(path.join(PAGES_DIR, 'postDetail.ejs'), 'utf8'),
                {
                    ...sharedViewLocals,
                    user: { id: 44, full_name: 'Tester One', email: 't@my.cspc.edu.ph', role: 'student' },
                    item: { id: 40, user_id: 99, report_type: 'found', item_name: 'Keys', category: 'Keys & Lanyards', location_found_lost: 'Library', description: 'Blue lanyard', status: 'active', date_reported: new Date() },
                    itemImages: [],
                    existingClaim: null,
                    challenges: ['Color?'],
                    hasConfiguredChallenge: true,
                    answerMatchScore: null,
                    answerMatchThreshold: 75,
                    similar: [],
                    fromReportMatches: true,
                    reportReturnType: 'lost'
                },
                { filename: path.join(PAGES_DIR, 'postDetail.ejs') }
            );
            assert(postDetailHtml.includes('href="/items/new?type=lost&amp;resumeMatches=1"'), 'Back to High Match Items must link to /items/new?type=...&resumeMatches=1');
            assert(postDetailHtml.includes('name="from_report_match" value="1"'), 'Claim form must preserve from_report_match state');

            const adminNavHtml = ejs.render(
                fs.readFileSync(path.join(ROOT_DIR, 'views', 'partials', 'navbar.ejs'), 'utf8'),
                {
                    ...sharedViewLocals,
                    user: { id: 1, full_name: 'John Paul Rendon', email: 'admin@cspc.edu.ph', role: 'admin' },
                    isAdmin: true,
                    active: 'admin-audit-logs'
                },
                { filename: path.join(ROOT_DIR, 'views', 'partials', 'navbar.ejs') }
            );
            assert(adminNavHtml.includes('lg:hidden 2xl:inline'), 'Desktop admin navbar must keep subtitle compact below 2xl so Audit Logs never clips at 1280px');
        }
        console.log('✅ PASS: All QA regression checks passed.');

        // 8. Final Combined QA Regressions: returnTo/MFA flow, Guest P2P guards, ?case/?case_id parity
        console.log('\n--- Test 8: Combined QA Regressions (returnTo/MFA, Guest P2P Guards, Case Query Parity) ---');
        {
            // 8a. buildLoginRedirectUrl must NOT persist stale req.session.returnTo
            const guardedReq = { method: 'GET', originalUrl: '/admin/users', session: {} };
            const builtUrl = authMiddleware.buildLoginRedirectUrl(guardedReq, 'admin');
            assert.strictEqual(builtUrl, '/login?auth_required=admin&next=%2Fadmin%2Fusers');
            assert.strictEqual(guardedReq.session.returnTo, undefined, 'buildLoginRedirectUrl must not store stale returnTo in session');

            // 8b. Direct GET /login clears stale returnTo when no MFA challenge is pending
            const staleReq = createMockReq({ method: 'GET', query: {}, session: { returnTo: '/admin/users' } });
            const staleRes = createMockRes();
            authController.showLogin(staleReq, staleRes);
            assert.strictEqual(staleReq.session.returnTo, undefined, 'Direct GET /login must clear stale returnTo');
            assert.strictEqual(staleRes.renderedLocals.nextUrl, '', 'Direct GET /login must not pass stale returnTo to view');

            // 8c. MFA pending session preserves ?next= across showLogin, resend/invalid code retries, verification redirect, and clears on cancel/reset
            const mfaSessionUser = { id: 601, user_id: 601, email: 'mfa@my.cspc.edu.ph', full_name: 'MFA User', role: 'student' };
            const mfaShowReq = createMockReq({
                method: 'GET',
                query: {},
                session: {
                    pendingMfaUser: mfaSessionUser,
                    pendingMfaCategory: 'institution',
                    returnTo: '/claims',
                    mfaAttemptsRemaining: 5,
                    save(cb) { if (typeof cb === 'function') cb(null); }
                }
            });
            const mfaShowRes = createMockRes();
            authController.showLogin(mfaShowReq, mfaShowRes);
            assert.strictEqual(mfaShowRes.renderedLocals.mfaPending, true);
            assert.strictEqual(mfaShowRes.renderedLocals.nextUrl, '/claims', 'MFA pending showLogin must preserve session returnTo');

            // Invalid MFA code retry & valid MFA completion
            const validCode = '654321';
            const validHash = await bcrypt.hash(validCode, 4);
            const originalExecuteForMfa = db.execute;
            const originalQueryForMfa = db.query;
            const originalGetConnectionForMfa = db.getConnection;
            const mockMfaExec = async (sql) => {
                if (sql.includes('FROM user_mfa')) {
                    return [[{
                        user_id: 601,
                        enabled: 1,
                        code_hash: validHash,
                        code_expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
                        code_expired: 0,
                        attempts: 0,
                        last_sent_at: new Date().toISOString()
                    }], []];
                }
                return [{ affectedRows: 1 }, []];
            };
            db.execute = mockMfaExec;
            db.query = mockMfaExec;
            db.getConnection = async () => ({
                execute: mockMfaExec,
                query: mockMfaExec,
                beginTransaction: async () => {},
                commit: async () => {},
                rollback: async () => {},
                release: () => {}
            });
            try {
                const mfaResendReq = createMockReq({
                    body: { resend_code: '1' },
                    headers: {},
                    session: {
                        pendingMfaUser: mfaSessionUser,
                        pendingMfaCategory: 'institution',
                        returnTo: '/claims',
                        validMfaCodeHashes: [validHash],
                        save(cb) { if (typeof cb === 'function') cb(null); }
                    }
                });
                const mfaResendRes = createMockRes();
                await authController.login(mfaResendReq, mfaResendRes);
                assert.strictEqual(mfaResendRes.renderedView, 'login');
                assert.strictEqual(mfaResendRes.renderedLocals.nextUrl, '/claims', 'MFA resend retry must preserve session returnTo even when body.next is absent');

                const mfaInvalidReq = createMockReq({
                    body: { mfa_code: '000000', next: '/claims' },
                    headers: {},
                    session: {
                        pendingMfaUser: mfaSessionUser,
                        pendingMfaCategory: 'institution',
                        returnTo: '/claims',
                        validMfaCodeHashes: [validHash],
                        save(cb) { if (typeof cb === 'function') cb(null); }
                    }
                });
                const mfaInvalidRes = createMockRes();
                await authController.login(mfaInvalidReq, mfaInvalidRes);
                assert.strictEqual(mfaInvalidRes.renderedView, 'login');
                assert.strictEqual(mfaInvalidRes.renderedLocals.errorTitle, 'Invalid verification code');
                assert.strictEqual(mfaInvalidRes.renderedLocals.nextUrl, '/claims', 'Failed MFA verification retry must preserve nextUrl');

                let regenerated = false;
                const mfaValidReq = createMockReq({
                    body: { mfa_code: validCode, next: '/claims' },
                    headers: {},
                    session: {
                        pendingMfaUser: mfaSessionUser,
                        pendingMfaCategory: 'institution',
                        returnTo: '/claims',
                        validMfaCodeHashes: [validHash],
                        regenerate(cb) { regenerated = true; if (typeof cb === 'function') cb(null); },
                        save(cb) { if (typeof cb === 'function') cb(null); }
                    }
                });
                const mfaValidRes = createMockRes();
                mfaValidRes.cookie = () => mfaValidRes;
                await authController.login(mfaValidReq, mfaValidRes);
                assert.strictEqual(regenerated, true, 'Successful MFA verification must regenerate session');
                assert.strictEqual(mfaValidRes.redirectUrl, '/claims', 'Successful MFA verification must redirect to preserved nextUrl');

                // reset_mfa=1 & cancel_mfa=1 must clear pendingMfaUser and returnTo
                const resetMfaReq = createMockReq({
                    method: 'GET',
                    query: { reset_mfa: '1' },
                    session: { pendingMfaUser: mfaSessionUser, returnTo: '/claims' }
                });
                authController.showLogin(resetMfaReq, createMockRes());
                assert.strictEqual(resetMfaReq.session.pendingMfaUser, undefined);
                assert.strictEqual(resetMfaReq.session.returnTo, undefined, 'reset_mfa=1 must clear returnTo');

                const cancelMfaReq = createMockReq({
                    body: { cancel_mfa: '1' },
                    session: {
                        pendingMfaUser: mfaSessionUser,
                        returnTo: '/claims',
                        save(cb) { if (typeof cb === 'function') cb(null); }
                    }
                });
                const cancelMfaRes = createMockRes();
                await authController.login(cancelMfaReq, cancelMfaRes);
                assert.strictEqual(cancelMfaReq.session.pendingMfaUser, undefined);
                assert.strictEqual(cancelMfaReq.session.returnTo, undefined, 'cancel_mfa=1 must clear returnTo');
                assert.strictEqual(cancelMfaRes.redirectUrl, '/login');
            } finally {
                db.execute = originalExecuteForMfa;
                db.query = originalQueryForMfa;
                db.getConnection = originalGetConnectionForMfa;
            }

            // 8d. Guest P2P Guard on previewOwnershipMatch & createClaim + ?case / ?case_id parity
            const originalPreviewModel = itemReportModel.previewOwnershipMatch;
            const originalCreateClaimLookup2 = itemReportModel.createClaim;
            const originalShowItemDetails = itemReportModel.showItemDetails;
            const originalClaimExists2 = claimModel.createClaim;
            try {
                itemReportModel.previewOwnershipMatch = async ([id]) => [[
                    id === 63
                        ? { report_type: 'found', secret_challenge: 'Color?', secret_answer: 'Blue' }
                        : { report_type: 'lost', secret_challenge: 'Sticker?', secret_answer: 'CSPC' }
                ], []];

                const guestFoundPreviewReq = createMockReq({
                    params: { id: '63' },
                    body: { answer: 'Blue' },
                    session: { user: { id: 70, role: 'guest' } }
                });
                const guestFoundPreviewRes = createMockRes();
                await itemController.previewOwnershipMatch(guestFoundPreviewReq, guestFoundPreviewRes);
                assert.strictEqual(guestFoundPreviewRes.statusCode, 403, 'Guest preview on Found item must return 403');
                assert.strictEqual(guestFoundPreviewRes.jsonPayload.code, 'GUEST_SECURITY_DESK_ONLY');
                assert.strictEqual(guestFoundPreviewRes.jsonPayload.redirectUrl, '/claims/guest-claim?case=63');

                const guestLostPreviewReq = createMockReq({
                    params: { id: '61' },
                    body: { answer: 'CSPC' },
                    session: { user: { id: 70, role: 'guest' } }
                });
                const guestLostPreviewRes = createMockRes();
                await itemController.previewOwnershipMatch(guestLostPreviewReq, guestLostPreviewRes);
                assert.strictEqual(guestLostPreviewRes.statusCode, 200, 'Guest preview on Lost item must still be permitted');
                assert.strictEqual(guestLostPreviewRes.jsonPayload.score, 100);

                let claimQueryCalled = false;
                itemReportModel.createClaim = async () => [[{ id: 63, status: 'active', report_type: 'found', user_id: 99, secret_challenge: 'Color?', secret_answer: 'Blue' }], []];
                claimModel.createClaim = async () => {
                    claimQueryCalled = true;
                    return [[], []];
                };
                const guestFoundClaimReq = createMockReq({
                    params: { id: '63' },
                    body: { proof_details: 'Blue' },
                    session: { user: { id: 70, role: 'guest' } }
                });
                const guestFoundClaimRes = createMockRes();
                await itemController.createClaim(guestFoundClaimReq, guestFoundClaimRes);
                assert.strictEqual(claimQueryCalled, false, 'Guest POST /items/:id/claim on Found item must block before claim creation');
                assert.strictEqual(guestFoundClaimRes.redirectUrl, '/claims/guest-claim?case=63');

                // ?case=14 and ?case_id=14 parity in showGuestClaimGuide
                itemReportModel.showItemDetails = async ([id]) => [[{
                    id,
                    item_name: 'Lab Keys',
                    report_type: 'found',
                    category: 'Keys & Lanyards',
                    location_found_lost: 'Library Entrance',
                    status: 'active',
                    custody_mode: 'security_desk',
                    date_reported: new Date(),
                    primary_image_path: null
                }], []];

                for (const queryObj of [{ case: '14' }, { case_id: '14' }]) {
                    const guideReq = createMockReq({ method: 'GET', query: queryObj, session: { user: { id: 70, role: 'guest' } } });
                    const guideRes = createMockRes();
                    await itemController.showGuestClaimGuide(guideReq, guideRes);
                    assert.strictEqual(guideRes.renderedView, 'guestClaim');
                    assert.strictEqual(guideRes.renderedLocals.caseId, '14');
                    assert(guideRes.renderedLocals.caseItem && guideRes.renderedLocals.caseItem.item_name === 'Lab Keys');
                }
            } finally {
                itemReportModel.previewOwnershipMatch = originalPreviewModel;
                itemReportModel.createClaim = originalCreateClaimLookup2;
                itemReportModel.showItemDetails = originalShowItemDetails;
                claimModel.createClaim = originalClaimExists2;
            }
        }
        console.log('✅ PASS: Combined QA regressions (returnTo/MFA, Guest P2P guards, ?case_id parity) verified.');

        console.log('\n================================================================');
        console.log('🏆 ALL SYSTEM AUDIT REGRESSION & INTEGRATION TESTS PASSED');
        console.log('================================================================');
    } finally {
        db.execute = originalExecute;
    }
}

runTests()
    .then(() => process.exit(0))
    .catch((err) => {
        console.error('❌ System Audit Test Failed:', err);
        process.exit(1);
    });
