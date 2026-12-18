const crypto = require('crypto');

function rateLimiter(options = {}) {
    const max = options.max || 15;
    const windowMs = options.windowMs || 15 * 60 * 1000;
    const hits = new Map();

    const interval = setInterval(() => {
        const now = Date.now();
        for (const [key, data] of hits.entries()) {
            if (now > data.resetTime) {
                hits.delete(key);
            }
        }
    }, 5 * 60 * 1000);
    interval.unref();

    return (req, res, next) => {
        if (process.env.NODE_ENV === 'test') {
            return next();
        }
        const key = options.key?.(req) ?? (req.ip || req.socket.remoteAddress || 'unknown');
        const now = Date.now();
        let data = hits.get(key);
        if (!data || now >= data.resetTime) {
            data = { count: 1, resetTime: now + windowMs };
            hits.set(key, data);
            return next();
        }

        data.count += 1;
        if (data.count > max) {
            const retrySecs = Math.ceil((data.resetTime - now) / 1000);
            res.set('Retry-After', String(retrySecs));
            if ((req.headers.accept || '').includes('application/json')) {
                return res.status(429).json({ error: 'Too many requests. Please try again later.' });
            }
            return res.status(429).send('Too many requests. Please try again later.');
        }

        return next();
    };
}

function csrfTokenInjector(req, res, next) {
    if (!req.session) return next();
    if (!req.session.csrfToken) {
        req.session.csrfToken = crypto.randomBytes(24).toString('hex');
    }
    res.locals.csrfToken = req.session.csrfToken;
    next();
}

function timingSafeMatch(provided, expected) {
    if (typeof provided !== 'string' || typeof expected !== 'string') return false;
    const providedBuf = Buffer.from(provided, 'utf8');
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (providedBuf.length === 0 || providedBuf.length !== expectedBuf.length) {
        return false;
    }
    return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

function csrfProtection(req, res, next) {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        return next();
    }

    const sessionToken = req.session ? req.session.csrfToken : null;
    if (!sessionToken) {
        if ((req.headers.accept || '').includes('application/json')) {
            return res.status(403).json({ error: 'CSRF token missing from session.' });
        }
        return res.status(403).send('CSRF token missing from session.');
    }

    const providedToken = (req.body && req.body._csrf) ||
                          req.headers['x-csrf-token'] ||
                          req.headers['csrf-token'];

    if (!timingSafeMatch(providedToken, sessionToken)) {
        if ((req.headers.accept || '').includes('application/json')) {
            return res.status(403).json({ error: 'Invalid or missing CSRF token.' });
        }
        return res.status(403).send('Invalid or missing CSRF token.');
    }

    return next();
}

function csrfProtectionExcept(exemptPaths) {
    const exempt = new Set(exemptPaths);
    return (req, res, next) => {
        if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || exempt.has(req.path)) {
            return next();
        }
        return csrfProtection(req, res, next);
    };
}

module.exports = {
    rateLimiter,
    timingSafeMatch,
    csrfTokenInjector,
    csrfProtection,
    csrfProtectionExcept
};
