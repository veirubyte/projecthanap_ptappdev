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

// Reads the hidden _csrf value out of any page that contains a form.
async function csrfFrom(agent, path) {
  const res = await agent.get(path);
  const token = extractCsrfToken(res.text);
  if (!token) throw new Error(`No _csrf field found on ${path} (status ${res.status})`);
  return token;
}

// Returns a Supertest agent (keeps cookies) that is already logged in.
async function loginAs(email, password = 'test-password', category = 'institution') {
  const agent = request.agent(app);
  const _csrf = await csrfFrom(agent, '/login');
  const res = await agent.post('/login').type('form').send({ _csrf, email, password, category });
  if (![302, 303].includes(res.status)) {
    throw new Error(`Login failed for ${email} (status ${res.status})`);
  }
  return agent;
}

module.exports = {
  extractCsrfToken,
  saveCookies,
  getCookieHeader,
  csrfFrom,
  loginAs
};