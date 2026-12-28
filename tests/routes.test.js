const request = require('supertest');
const app = require('../app');
const { loginAs, csrfFrom } = require('./helpers/session');

describe('TC-004 seeded account login coverage', () => {
  it.each([
    ['s1@my.cspc.edu.ph', 'institution', '/dashboard'],
    ['s2@my.cspc.edu.ph', 'institution', '/dashboard'],
    ['staff1@cspc.edu.ph', 'institution', '/dashboard'],
    ['admin1@cspc.edu.ph', 'institution', '/admin/dashboard'],
    ['guest1@cspc.edu.ph', 'guest', '/dashboard']
  ])('TC-004 seeded %s (%s) logs in and opens %s', async (email, category, protectedPath) => {
    const agent = await loginAs(email, 'test-password', category);
    const res = await agent.get(protectedPath);

    expect(res.status).toBe(200);
    console.log(`${email} opened ${protectedPath}; response status: ${res.status}`);

    if (email !== 'admin1@cspc.edu.ph') {
      const adminAttempt = await agent.get('/admin/dashboard');
      expect([403, 404]).toContain(adminAttempt.status);
      console.log(`${email} tried to use /admin/dashboard; response status: ${adminAttempt.status}`);
    } else {
      console.log(`${email} accessed /admin/dashboard; response status: ${res.status}`);
    }
  });
});

describe('TC-018/020/028 route integration', () => {
  it('TC-018 authenticated student opens the protected dashboard and receives 200', async () => {
    const agent = await loginAs('s1@my.cspc.edu.ph');
    const res = await agent.get('/dashboard');

    expect(res.status).toBe(200);
    expect(res.text).toContain('<title>Dashboard');
    expect(res.text).toContain('Project HANAP');
    console.log(`s1@my.cspc.edu.ph opened /dashboard; response status: ${res.status}`);
  });

  it('TC-028 valid logged-in item report submission redirects successfully', async () => {
    const agent = await loginAs('s1@my.cspc.edu.ph');
    const csrf = await csrfFrom(agent, '/items/new');

    const res = await agent
      .post('/items/report')
      .type('form')
      .send({
        _csrf: csrf,
        report_type: 'lost',
        item_name: 'Route test umbrella',
        category: 'Other',
        location_found_lost: 'Library',
        description: 'Black umbrella left near the entrance',
        custody_mode: 'peer_meetup'
      });

    expect([302, 303]).toContain(res.status);
    expect(decodeURIComponent(res.headers.location)).toContain('/dashboard');
    expect(decodeURIComponent(res.headers.location)).toContain('Successfully reported');
    console.log(`s1@my.cspc.edu.ph submitted a valid item report; response status: ${res.status}, location: ${res.headers.location}`);
  });

  it('TC-030 invalid logged-in item report returns the required-field validation response', async () => {
    const agent = await loginAs('s1@my.cspc.edu.ph');
    const csrf = await csrfFrom(agent, '/items/new');

    const res = await agent
      .post('/items/report')
      .type('form')
      .send({
        _csrf: csrf,
        report_type: 'lost',
        item_name: '',
        category: 'Other',
        location_found_lost: '',
        description: '',
        custody_mode: 'peer_meetup'
      });

    expect([302, 303, 400, 422]).toContain(res.status);
    expect(decodeURIComponent(res.headers.location || res.text)).toContain('Please fill in all required fields.');
    console.log(`s1@my.cspc.edu.ph submitted an invalid item report; response status: ${res.status}`);
  });
});

describe('TC-042/066 route access control', () => {
  it('TC-042 anonymous access to a protected route is redirected to login', async () => {
    const res = await request(app).get('/dashboard');

    expect([302, 303, 401]).toContain(res.status);
    if (res.status >= 300 && res.status < 400) {
      expect(res.headers.location).toContain('/login');
    }
    console.log(`anonymous user tried to open /dashboard; response status: ${res.status}`);
  });

  it('TC-CSRF authenticated protected POST without a token is rejected', async () => {
    const agent = await loginAs('s1@my.cspc.edu.ph');
    const res = await agent
      .post('/items/not-a-number/match-preview')
      .set('Accept', 'application/json')
      .send({});

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('Invalid or missing CSRF token.');
  });

  it('TC-042 student cannot delete another user report', async () => {
    const agent = await loginAs('s1@my.cspc.edu.ph');
    const csrf = await csrfFrom(agent, '/my-reports');

    const res = await agent
      .post('/items/12/delete')
      .type('form')
      .send({ _csrf: csrf });

    expect([302, 303, 403, 404]).toContain(res.status);
    expect(decodeURIComponent(res.headers.location || res.text)).toContain('Unauthorized');
    console.log(`s1@my.cspc.edu.ph tried to delete another user's item (id 12); response status: ${res.status}`);
  });

  it('TC-066 non-admin is refused access to the admin dashboard', async () => {
    const agent = await loginAs('s1@my.cspc.edu.ph');
    const res = await agent.get('/admin/dashboard');

    expect([302, 303, 403]).toContain(res.status);
    if (res.status === 403) {
      expect(res.text).toContain('Admin Access Only');
    } else {
      expect(res.headers.location).toBeDefined();
    }
    console.log(`s1@my.cspc.edu.ph tried to use /admin/dashboard; response status: ${res.status}`);
  });
});
