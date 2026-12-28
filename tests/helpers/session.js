// tests/helpers/session.js
const request = require('supertest');
const app = require('../../app');

function extractCsrfToken(html) {
  if (!html) return null;
  const match = html.match(/name="_csrf"[^>]*value="([^"]+)"/) ||
                html.match(/value="([^"]+)"[^>]*name="_csrf"/) ||
                html.match(/data-csrf="([^"]+)"/);
  return match ? match[1] : null;
}

function saveCookies(cookieStore, responseHeaders) {
  const setCookie = responseHeaders && responseHeaders['set-cookie'];
  if (!setCookie) return cookieStore;
  const cookieHeaders = Array.isArray(setCookie) ? setCookie : [setCookie];
  for (const header of cookieHeaders) {
    const cookiePair = String(header).split(';')[0];
    const separator = cookiePair.indexOf('=');
    if (separator < 1) continue;
    cookieStore.set(cookiePair.slice(0, separator).trim(), cookiePair.slice(separator + 1).trim());
  }
  return cookieStore;
}

function getCookieHeader(cookieStore) {
  return Array.from(cookieStore.entries())
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');
}

function createAgent() {
  return request.agent(app);
}

// Reads the real hidden _csrf value out of any form page without disabling CSRF.
async function csrfFrom(agent, targetPath) {
  const res = await agent.get(targetPath);
  const token = extractCsrfToken(res.text);
  if (!token) throw new Error(`No _csrf field found on ${targetPath} (status ${res.status})`);
  return token;
}

// Returns one Supertest agent (preserving cookies) signed in via real /login CSRF token.
async function loginAs(email, password = 'test-password', category = 'institution') {
  const agent = createAgent();
  const _csrf = await csrfFrom(agent, '/login');
  const res = await agent
    .post('/login')
    .type('form')
    .send({ _csrf, email, password, category });
  if (res.status !== 302 && res.status !== 303) {
    throw new Error(`Login failed for ${email} (status ${res.status})`);
  }
  return agent;
}

module.exports = {
  extractCsrfToken,
  saveCookies,
  getCookieHeader,
  createAgent,
  csrfFrom,
  loginAs
};
