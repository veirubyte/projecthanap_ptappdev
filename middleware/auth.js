const { isAdmin } = require('../config/roles');

const ACCESS_DENIED_MESSAGE = 'Your current account does not have permission to access this page. Please sign in with an authorized account.';

function wantsJson(req) {
    const accept = String(req.headers?.accept || '').toLowerCase();
    return Boolean(req.xhr || accept.includes('application/json'));
}

function renderAccessDenied(req, res, options) {
    if (wantsJson(req)) {
        return res.status(403).json({
            error: options.errorMessage || ACCESS_DENIED_MESSAGE
        });
    }
    return res.status(403).render('403', {
        user: req.session?.user || null,
        attemptedPath: req.originalUrl,
        ...options
    });
}

function getSafeInternalPath(rawPath, fallback = '/dashboard') {
    if (typeof rawPath !== 'string') return fallback;
    const trimmed = rawPath.trim();
    if (!trimmed.startsWith('/') || trimmed.startsWith('//') || /^\/\\/.test(trimmed) || /[\r\n\0]/.test(trimmed)) {
        return fallback;
    }
    const pathOnly = trimmed.split('?')[0].toLowerCase();
    if (pathOnly === '/login' || pathOnly === '/register' || pathOnly === '/logout' || pathOnly.startsWith('/auth/')) {
        return fallback;
    }
    return trimmed;
}

function applyNoStoreHeaders(res) {
    if (!res || typeof res.setHeader !== 'function') return;
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
}

function buildLoginRedirectUrl(req, authMode = '1') {
    const candidatePath = req.method === 'GET' ? req.originalUrl : '/items/new';
    const safeNext = getSafeInternalPath(candidatePath, '/dashboard');
    const params = new URLSearchParams();
    params.set('auth_required', authMode);
    if (safeNext) {
        params.set('next', safeNext);
    }
    return `/login?${params.toString()}`;
}

function requireAuth(req, res, next) {
    if (!wantsJson(req)) {
        applyNoStoreHeaders(res);
    }
    if (!req.session?.user) {
        if (wantsJson(req)) {
            return res.status(401).json({
                error: 'Your session has expired. Please refresh the page and sign in again.',
                code: 'AUTH_REQUIRED',
                loginUrl: '/login?auth_required=1'
            });
        }
        return res.redirect(buildLoginRedirectUrl(req, '1'));
    }
    next();
}

function denyAdmin(req, res, next) {
    if (req.session?.user && isAdmin(req.session.user)) {
        return renderAccessDenied(req, res, {
            errorTitle: 'User Dashboard Access Only',
            errorMessage: 'Administrator accounts cannot access student, staff, or guest pages.',
            returnUrl: '/admin/dashboard',
            returnLabel: 'Back to Admin Dashboard'
        });
    }
    next();
}

function requireNonAdminAuth(req, res, next) {
    if (!wantsJson(req)) {
        applyNoStoreHeaders(res);
    }
    if (!req.session?.user) {
        if (wantsJson(req)) {
            return res.status(401).json({
                error: 'Your session has expired. Please refresh the page and sign in again.',
                code: 'AUTH_REQUIRED',
                loginUrl: '/login?auth_required=1'
            });
        }
        return res.redirect(buildLoginRedirectUrl(req, '1'));
    }
    if (isAdmin(req.session.user)) return denyAdmin(req, res, next);
    next();
}

function requireAdmin(req, res, next) {
    if (!wantsJson(req)) {
        applyNoStoreHeaders(res);
    }
    if (!req.session?.user) {
        if (wantsJson(req)) {
            return res.status(401).json({
                error: 'Your administrator session has expired. Please sign in again.',
                code: 'AUTH_REQUIRED',
                loginUrl: '/login?auth_required=admin'
            });
        }
        return res.redirect(buildLoginRedirectUrl(req, 'admin'));
    }
    if (!isAdmin(req.session.user)) {
        return renderAccessDenied(req, res, {
            errorTitle: 'Admin Access Only',
            errorMessage: ACCESS_DENIED_MESSAGE,
            returnUrl: '/dashboard',
            returnLabel: 'Back to Dashboard'
        });
    }
    next();
}

module.exports = {
    requireAuth,
    denyAdmin,
    requireNonAdminAuth,
    requireAdmin,
    buildLoginRedirectUrl,
    getSafeInternalPath,
    applyNoStoreHeaders
};
