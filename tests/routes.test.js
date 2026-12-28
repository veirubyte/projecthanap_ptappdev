const fs = require('node:fs');
const path = require('node:path');
const db = require('../config/db');
const app = require('../app');
const auditLogModel = require('../models/auditLogModel');
const { isHashedChallengeAnswer, parseChallenges } = require('../services/answerMatch');
const { createAgent, loginAs, csrfFrom } = require('./helpers/session');

const UPLOAD_DIR = path.join(__dirname, '../public/uploads');
const MINIMAL_PNG_HEADER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

it('TC-100 unknown API and JSON requests return a neutral 404 while browser pages stay HTML', async () => {
  const agent = createAgent();
  for (const [url, accept] of [
    ['/api/unknown-catalog', '*/*'],
    ['/api/unknown-claims', 'application/json'],
    ['/unknown-dashboard', 'application/json']
  ]) {
    const res = await agent.get(url).set('Accept', accept);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Endpoint not found.' });
  }
  const page = await agent.get('/unknown-dashboard').set('Accept', 'text/html');
  expect(page.status).toBe(404);
  expect(page.type).toBe('text/html');
});

function listUploadFiles() {
  if (!fs.existsSync(UPLOAD_DIR)) return [];
  return fs.readdirSync(UPLOAD_DIR).sort();
}

afterAll(async () => {
  if (db && typeof db.end === 'function') {
    await db.end();
  }
});

describe('Happy GET, health, and seeded account access (TC-004, TC-018, TC-066, TC-084)', () => {
  it('TC-095 invalid institutional sign-ins have identical status and feedback', async () => {
    const alerts = [];
    for (const email of ['s1@my.cspc.edu.ph', 'absent@my.cspc.edu.ph']) {
      const agent = createAgent();
      const _csrf = await csrfFrom(agent, '/login');
      const res = await agent.post('/login').type('form').send({
        _csrf, email, category: 'institution', password: 'wrong-test-input'
      });
      expect(res.status).toBe(401);
      expect(res.text).toContain('The email or password is incorrect.');
      expect(res.text).not.toContain('Account not found');
      const alert = res.text.match(/id="serverErrorBox"[^>]*>([\s\S]*?)<\/div>/);
      expect(alert).not.toBeNull();
      alerts.push(alert[1]);
      expect((await agent.get('/dashboard')).status).toBe(302);
    }
    expect(alerts[0]).toBe(alerts[1]);
  });

  it('GET /health returns exact 200 { status: "ok" }', async () => {
    const res = await createAgent().get('/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it.each([
    ['s1@my.cspc.edu.ph', 'institution', '/dashboard'],
    ['s2@my.cspc.edu.ph', 'institution', '/dashboard'],
    ['staff1@cspc.edu.ph', 'institution', '/dashboard'],
    ['admin1@cspc.edu.ph', 'institution', '/admin/dashboard'],
    ['guest1@cspc.edu.ph', 'guest', '/dashboard']
  ])('TC-004 seeded %s (%s) signs in and gets exact 200 on %s', async (email, category, protectedPath) => {
    const agent = await loginAs(email, 'test-password', category);
    const res = await agent.get(protectedPath);

    expect(res.status).toBe(200);
    if (email === 'admin1@cspc.edu.ph') {
      expect(res.text).toContain('Admin');
    } else {
      expect(res.text).toContain('Project HANAP');
    }
  });

  it('TC-018 signed-in student sees protected dashboard content', async () => {
    const agent = await loginAs('s1@my.cspc.edu.ph');
    const res = await agent.get('/dashboard');

    expect(res.status).toBe(200);
    expect(res.text).toContain('<title>Dashboard');
    expect(res.text).toContain('Ana Reyes');
  });

  it('TC-084 signed-in student GET /admin/dashboard returns exact 403 with no admin data', async () => {
    const agent = await loginAs('s1@my.cspc.edu.ph');
    const res = await agent.get('/admin/dashboard');

    expect(res.status).toBe(403);
    expect(res.text).toContain('Admin Access Only');
    expect(res.text).not.toContain('Recent Audit Logs');
    expect(res.text).not.toContain('Surrendered Custody');
  });

  it('TC-066 signed-in admin GET /admin/dashboard returns exact 200', async () => {
    const agent = await loginAs('admin1@cspc.edu.ph');
    const res = await agent.get('/admin/dashboard');

    expect(res.status).toBe(200);
    expect(res.text).toContain('Admin');
  });
});

it('TC-101 dashboard keeps empty chats and breaks latest-message ties by ID', async () => {
  const claims = require('../models/claimModel');
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute("UPDATE claims SET created_at = '2035-01-02 00:00:00' WHERE id = 105");
    await connection.execute('DELETE FROM claim_messages WHERE claim_id = 105');
    await connection.execute(`INSERT INTO claim_messages (claim_id, sender_id, message, sent_at)
      VALUES (101, 2, 'first', '2035-01-03 00:00:00'), (101, 2, 'second', '2035-01-03 00:00:00')`);
    const [rows] = await claims.showDashboardQuery2([1, 1], [], connection);
    expect(rows.map(row => [row.id, row.last_message])).toEqual([[101, 'second'], [105, null]]);
    expect(rows[1].last_message_at).toBeNull();
  } finally {
    await connection.rollback();
    connection.release();
  }
});

describe('Item report PRG & validation routes (TC-028, TC-030, M1)', () => {
  it('TC-028 valid POST /items/report returns exact 303 to /dashboard, persists exactly 1 report, and guards duplicate refresh', async () => {
    const agent = await loginAs('s1@my.cspc.edu.ph');
    const csrf = await csrfFrom(agent, '/items/new');
    const uniqueName = 'TC-028 Route Umbrella 9042';
    const payload = {
      _csrf: csrf,
      submission_token: 'tc028-route-token-9042',
      report_type: 'lost',
      item_name: uniqueName,
      category: 'Other',
      location_found_lost: 'Main Library 2F',
      description: 'Black umbrella left near reading table',
      custody_mode: 'peer_meetup'
    };

    const res = await agent.post('/items/report').type('form').send(payload);
    expect(res.status).toBe(303);
    const decodedLocation = decodeURIComponent(res.headers.location || '');
    expect(decodedLocation).toContain('/dashboard');
    expect(decodedLocation).toContain('Successfully reported');

    const [rowsAfterFirst] = await db.execute(
      'SELECT id, user_id, item_name, location_found_lost FROM item_reports WHERE user_id = ? AND item_name = ?',
      [1, uniqueName]
    );
    expect(rowsAfterFirst).toHaveLength(1);

    // Duplicate/refresh replay with the same submission token must not create a second row.
    const dupRes = await agent.post('/items/report').type('form').send(payload);
    expect(dupRes.status).toBe(303);
    expect(decodeURIComponent(dupRes.headers.location || '')).toContain('/dashboard');

    const [rowsAfterDup] = await db.execute(
      'SELECT id FROM item_reports WHERE user_id = ? AND item_name = ?',
      [1, uniqueName]
    );
    expect(rowsAfterDup).toHaveLength(1);
  });

  it('TC-030 invalid POST /items/report with only item_name blank returns exact 422, retains safe values, and inserts zero rows', async () => {
    const agent = await loginAs('s1@my.cspc.edu.ph');
    const csrf = await csrfFrom(agent, '/items/new');
    const uniqueDesc = 'TC-030 retained safe description 7315';

    const [beforeRows] = await db.execute('SELECT COUNT(*) AS cnt FROM item_reports');
    const beforeCount = Number(beforeRows[0].cnt);

    const res = await agent
      .post('/items/report')
      .type('form')
      .send({
        _csrf: csrf,
        report_type: 'lost',
        item_name: '',
        category: 'Electronics',
        location_found_lost: 'ITLAB1 Safe Room',
        description: uniqueDesc,
        custody_mode: 'peer_meetup'
      });

    expect(res.status).toBe(422);
    expect(res.text).toContain('Please fill in all required fields.');
    expect(res.text).toContain('ITLAB1 Safe Room');
    expect(res.text).toContain(uniqueDesc);
    expect(res.text).toContain('Electronics');

    const [afterRows] = await db.execute('SELECT COUNT(*) AS cnt FROM item_reports');
    expect(Number(afterRows[0].cnt)).toBe(beforeCount);
  });

  it('M1 POST /items/:id/claim with empty proof returns exact 422 via shared validateClaim and inserts zero rows', async () => {
    const agent = await loginAs('s3@my.cspc.edu.ph');
    const csrf = await csrfFrom(agent, '/items/21');

    const res = await agent
      .post('/items/21/claim')
      .type('form')
      .send({ _csrf: csrf, proof_details: '' });

    expect(res.status).toBe(422);
    expect(res.text).toContain('Proof of ownership details are required.');

    const [rows] = await db.execute(
      'SELECT COUNT(*) AS cnt FROM claims WHERE item_id = 21 AND claimant_id = 6'
    );
    expect(Number(rows[0].cnt)).toBe(0);
  });
});

describe('Anonymous access, CSRF enforcement, and cross-account isolation (TC-085, TC-042, M2)', () => {
  it('TC-085 fresh anonymous agent GET /dashboard returns exact 302 to /login with no protected content', async () => {
    const res = await createAgent().get('/dashboard');

    expect(res.status).toBe(302);
    expect(res.headers.location).toMatch(/^\/login(\?|$)/);
    expect(res.text).not.toContain('Ana Reyes');
    expect(res.text).not.toContain('PRIVATE-TC042-CHAT-9841');
  });

  it('Missing CSRF on POST /items/report returns exact 403 and keeps session intact', async () => {
    const agent = await loginAs('s1@my.cspc.edu.ph');

    const res = await agent
      .post('/items/report')
      .type('form')
      .send({
        report_type: 'lost',
        item_name: 'No CSRF Attempt',
        category: 'Other',
        location_found_lost: 'Library',
        description: 'Should be rejected'
      });

    expect(res.status).toBe(403);
    const dash = await agent.get('/dashboard');
    expect(dash.status).toBe(200);
    expect(dash.text).toContain('Ana Reyes');
  });

  it('Missing CSRF on POST /login returns exact 403', async () => {
    const agent = createAgent();
    await agent.get('/login');
    const res = await agent
      .post('/login')
      .type('form')
      .send({
        email: 's1@my.cspc.edu.ph',
        password: 'test-password',
        category: 'institution'
      });

    expect(res.status).toBe(403);
  });

  it('TC-042/M2 participant can read seeded private claim/chat 101 containing unique private markers', async () => {
    const claimant = await loginAs('s2@my.cspc.edu.ph');
    const claimantRes = await claimant.get('/claims/101');
    expect(claimantRes.status).toBe(200);
    expect(claimantRes.text).toContain('PRIVATE-TC042-CHAT-9841');
    expect(claimantRes.text).toContain('PRIVATE-TC042-PROOF-9841');

    const owner = await loginAs('s1@my.cspc.edu.ph');
    const ownerRes = await owner.get('/claims/101');
    expect(ownerRes.status).toBe(200);
    expect(ownerRes.text).toContain('PRIVATE-TC042-CHAT-9841');
  });

  it('TC-042/M2 unrelated student s3 is denied seeded private claim/chat 101 with zero marker leak', async () => {
    const stranger = await loginAs('s3@my.cspc.edu.ph');
    const res = await stranger.get('/claims/101');

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/claims?error=Unauthorized%20to%20view%20this%20claim.');
    expect(res.text).not.toContain('PRIVATE-TC042-CHAT-9841');
    expect(res.text).not.toContain('PRIVATE-TC042-PROOF-9841');
  });

  it('TC-042 student s1 cannot delete user 2 item 12 and row survives in DB', async () => {
    const agent = await loginAs('s1@my.cspc.edu.ph');
    const csrf = await csrfFrom(agent, '/my-reports');

    const res = await agent
      .post('/items/12/delete')
      .type('form')
      .send({ _csrf: csrf });

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/my-reports?error=Unauthorized.');

    const [rows] = await db.execute('SELECT id, user_id, item_name FROM item_reports WHERE id = 12');
    expect(rows).toHaveLength(1);
    expect(rows[0].user_id).toBe(2);
  });
});

describe('H-01 Custody handover verification enforcement', () => {
  it.each([
    { label: 'both checkboxes omitted', body: {} },
    { label: 'verify_item_match omitted', body: { verify_ownership: 'confirmed' } },
    { label: 'verify_ownership omitted', body: { verify_item_match: 'confirmed' } }
  ])('H-01 confirmHandover rejects when $label with exact 422 and zero writes', async ({ body }) => {
    const admin = await loginAs('admin1@cspc.edu.ph');
    const csrf = await csrfFrom(admin, '/admin/handover/102');

    const res = await admin
      .post('/admin/handover/102/confirm')
      .type('form')
      .send({ _csrf: csrf, ...body });

    expect(res.status).toBe(422);
    expect(res.text).toContain('Identity and custody verification evidence is required before confirming handover.');

    const [claimRows] = await db.execute('SELECT status FROM claims WHERE id = 102');
    const [itemRows] = await db.execute('SELECT status FROM item_reports WHERE id = 22');
    const [auditRows] = await db.execute(
      "SELECT COUNT(*) AS cnt FROM audit_logs WHERE action_description LIKE '%claim #102%'"
    );
    expect(claimRows[0].status).toBe('escalated');
    expect(itemRows[0].status).toBe('active');
    expect(Number(auditRows[0].cnt)).toBe(0);
  });

  it('H-01 confirmHandover rejects found security_desk item without physical custody receipt (exact 422, zero writes)', async () => {
    const admin = await loginAs('admin1@cspc.edu.ph');
    const csrf = await csrfFrom(admin, '/admin/handover/107');

    const res = await admin
      .post('/admin/handover/107/confirm')
      .type('form')
      .send({
        _csrf: csrf,
        verify_item_match: 'confirmed',
        verify_ownership: 'confirmed'
      });

    expect(res.status).toBe(422);
    expect(res.text).toContain('Physical custody receipt at the Security Desk is required before confirming handover.');

    const [claimRows] = await db.execute('SELECT status FROM claims WHERE id = 107');
    const [itemRows] = await db.execute('SELECT status FROM item_reports WHERE id = 27');
    expect(claimRows[0].status).toBe('escalated');
    expect(itemRows[0].status).toBe('active');
  });

  it('H-01 eligible admin with both confirmations releases claim 102 once; repeat confirm leaves DB unchanged', async () => {
    const admin = await loginAs('admin1@cspc.edu.ph');
    const csrf = await csrfFrom(admin, '/admin/handover/102');

    const confirmRes = await admin
      .post('/admin/handover/102/confirm')
      .type('form')
      .send({
        _csrf: csrf,
        verify_item_match: 'confirmed',
        verify_ownership: 'confirmed'
      });

    expect(confirmRes.status).toBe(302);
    expect(confirmRes.headers.location).toBe(
      `/admin/handover?msg=${encodeURIComponent('Physical custody release confirmed for claim #102.')}`
    );

    const [claimAfter] = await db.execute('SELECT status FROM claims WHERE id = 102');
    const [itemAfter] = await db.execute('SELECT status FROM item_reports WHERE id = 22');
    const [auditAfterFirst] = await db.execute(
      "SELECT COUNT(*) AS cnt FROM audit_logs WHERE action_description LIKE '%claim #102%'"
    );
    expect(claimAfter[0].status).toBe('approved');
    expect(itemAfter[0].status).toBe('claimed');
    expect(Number(auditAfterFirst[0].cnt)).toBe(1);

    // Second confirmation on already-completed claim must not create a second release or audit log.
    const repeatRes = await admin
      .post('/admin/handover/102/confirm')
      .type('form')
      .send({
        _csrf: csrf,
        verify_item_match: 'confirmed',
        verify_ownership: 'confirmed'
      });

    expect(repeatRes.status).toBe(302);
    expect(repeatRes.headers.location).toBe(
      `/admin/handover?error=${encodeURIComponent('This handover is already complete, ineligible, or is no longer pending.')}`
    );

    const [auditAfterRepeat] = await db.execute(
      "SELECT COUNT(*) AS cnt FROM audit_logs WHERE action_description LIKE '%claim #102%'"
    );
    expect(Number(auditAfterRepeat[0].cnt)).toBe(1);
  });
});

describe('DEF-006 / TC-103 Role-appropriate handover ticket prefixes', () => {
  it('DEF-006 / TC-103 shows Ticket #G- for guest1 and Ticket #S- (never #G-) for s1 on handover queue and detail views', async () => {
    const admin = await loginAs('admin1@cspc.edu.ph');

    const queueRes = await admin.get('/admin/handover');
    expect(queueRes.status).toBe(200);
    expect(queueRes.text).toContain('Ticket #G-107');
    expect(queueRes.text).toContain('Ticket #S-108');
    expect(queueRes.text).not.toContain('Ticket #G-108');

    const guestDetailRes = await admin.get('/admin/handover/107');
    expect(guestDetailRes.status).toBe(200);
    expect(guestDetailRes.text.match(/Ticket #G-107/g)).toHaveLength(2);
    expect(guestDetailRes.text).not.toContain('Ticket #S-107');

    const studentDetailRes = await admin.get('/admin/handover/108');
    expect(studentDetailRes.status).toBe(200);
    expect(studentDetailRes.text.match(/Ticket #S-108/g)).toHaveLength(2);
    expect(studentDetailRes.text).not.toContain('Ticket #G-108');
  });
});

describe('H-02 Oversized upload rejection and cleanup', () => {
  it('H-02 rejects >5 MB photo upload with clean error, zero DB inserts, and cleans up temp files', async () => {
    const agent = await loginAs('s1@my.cspc.edu.ph');
    const csrf = await csrfFrom(agent, '/items/new');
    const filesBefore = listUploadFiles();
    const [countBeforeRows] = await db.execute('SELECT COUNT(*) AS cnt FROM item_reports');
    const countBefore = Number(countBeforeRows[0].cnt);

    const oversizedBuffer = Buffer.alloc(5 * 1024 * 1024 + 1, 0x41);
    MINIMAL_PNG_HEADER.copy(oversizedBuffer, 0);

    const res = await agent
      .post('/items/report')
      .field('_csrf', csrf)
      .field('report_type', 'lost')
      .field('item_name', 'H02 Oversized Upload Item')
      .field('category', 'Electronics')
      .field('location_found_lost', 'ComLab 2')
      .field('description', 'Should not persist due to oversized upload')
      .field('custody_mode', 'peer_meetup')
      .attach('photos', oversizedBuffer, { filename: 'oversized.png', contentType: 'image/png' });

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe(
      `/items/new?type=lost&error=${encodeURIComponent('Each photo must be 5 MB or smaller.')}`
    );

    const formAfterRedirect = await agent.get(res.headers.location);
    expect(formAfterRedirect.status).toBe(200);
    expect(formAfterRedirect.text).toContain('Each photo must be 5 MB or smaller.');
    expect(formAfterRedirect.text).toContain('H02 Oversized Upload Item');

    const [countAfterRows] = await db.execute('SELECT COUNT(*) AS cnt FROM item_reports');
    expect(Number(countAfterRows[0].cnt)).toBe(countBefore);
    expect(listUploadFiles()).toEqual(filesBefore);
  });
});

describe('H-03 POST-only CSRF-protected logout', () => {
  it('H-03 GET /logout returns exact 405 keeping session intact; missing-CSRF POST returns 403 keeping session intact; valid POST logs out', async () => {
    const agent = await loginAs('s1@my.cspc.edu.ph');

    const getLogout = await agent.get('/logout');
    expect(getLogout.status).toBe(405);
    expect(getLogout.headers.allow).toBe('POST');
    expect((await agent.get('/dashboard')).status).toBe(200);

    const postNoCsrf = await agent.post('/logout').type('form').send({});
    expect(postNoCsrf.status).toBe(403);
    expect((await agent.get('/dashboard')).status).toBe(200);

    const csrf = await csrfFrom(agent, '/dashboard');
    const validLogout = await agent.post('/logout').type('form').send({ _csrf: csrf });
    expect(validLogout.status).toBe(302);
    expect(validLogout.headers.location).toBe('/login');

    const afterLogout = await agent.get('/dashboard');
    expect(afterLogout.status).toBe(302);
    expect(afterLogout.headers.location).toMatch(/^\/login(\?|$)/);
  });
});

describe('H-04 Atomic handover confirm vs reject and rollback', () => {
  it('H-04 concurrent confirm vs reject yields exactly one winner in MySQL', async () => {
    const adminConfirm = await loginAs('admin1@cspc.edu.ph');
    const adminReject = await loginAs('admin1@cspc.edu.ph');
    const confirmCsrf = await csrfFrom(adminConfirm, '/admin/handover/103');
    const rejectCsrf = await csrfFrom(adminReject, '/admin/handover/103');

    const [confirmRes, rejectRes] = await Promise.all([
      adminConfirm
        .post('/admin/handover/103/confirm')
        .type('form')
        .send({ _csrf: confirmCsrf, verify_item_match: 'confirmed', verify_ownership: 'confirmed' }),
      adminReject
        .post('/admin/handover/103/reject')
        .type('form')
        .send({ _csrf: rejectCsrf })
    ]);

    expect(confirmRes.status).toBe(302);
    expect(rejectRes.status).toBe(302);

    const [claimRows] = await db.execute('SELECT status FROM claims WHERE id = 103');
    const [itemRows] = await db.execute('SELECT status FROM item_reports WHERE id = 23');
    const [auditRows] = await db.execute(
      "SELECT COUNT(*) AS cnt FROM audit_logs WHERE action_description LIKE '%claim #103%'"
    );
    const [securityMsgs] = await db.execute(
      "SELECT message FROM claim_messages WHERE claim_id = 103 AND message LIKE '[SECURITY LOG]%'"
    );

    expect(Number(auditRows[0].cnt)).toBe(1);
    expect(securityMsgs).toHaveLength(1);
    if (claimRows[0].status === 'approved') {
      expect(itemRows[0].status).toBe('claimed');
      expect(securityMsgs[0].message).toContain('confirmed physical custody release');
    } else {
      expect(claimRows[0].status).toBe('rejected');
      expect(itemRows[0].status).toBe('active');
      expect(securityMsgs[0].message).toContain('rejected physical custody release');
    }
  });

  it('H-04 rolls back claim, item, and message writes when audit log write fails inside transaction', async () => {
    const admin = await loginAs('admin1@cspc.edu.ph');
    const csrf = await csrfFrom(admin, '/admin/handover/104');
    const auditSpy = vi.spyOn(auditLogModel, 'logAudit').mockRejectedValueOnce(new Error('Simulated audit failure'));
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const res = await admin
        .post('/admin/handover/104/confirm')
        .type('form')
        .send({ _csrf: csrf, verify_item_match: 'confirmed', verify_ownership: 'confirmed' });

      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/admin/handover/104?error=Failed%20to%20confirm%20release.');
    } finally {
      auditSpy.mockRestore();
      errSpy.mockRestore();
    }

    const [claimRows] = await db.execute('SELECT status FROM claims WHERE id = 104');
    const [itemRows] = await db.execute('SELECT status FROM item_reports WHERE id = 24');
    const [msgRows] = await db.execute(
      "SELECT COUNT(*) AS cnt FROM claim_messages WHERE claim_id = 104 AND message LIKE '[SECURITY LOG]%'"
    );
    const [auditRows] = await db.execute(
      "SELECT COUNT(*) AS cnt FROM audit_logs WHERE action_description LIKE '%claim #104%'"
    );
    expect(claimRows[0].status).toBe('escalated');
    expect(itemRows[0].status).toBe('active');
    expect(Number(msgRows[0].cnt)).toBe(0);
    expect(Number(auditRows[0].cnt)).toBe(0);
  });
});

describe('H-05 Stale claim status protection and approved->escalated->handover path', () => {
  it('H-05 fresh escalation succeeds and stale expected_status update is rejected without overwriting newer status', async () => {
    const owner = await loginAs('s1@my.cspc.edu.ph');
    const csrf = await csrfFrom(owner, '/claims/105');

    // Fresh escalation pending -> escalated works.
    const escRes = await owner
      .post('/claims/105/status')
      .type('form')
      .send({ _csrf: csrf, action: 'escalated', expected_status: 'pending' });

    expect(escRes.status).toBe(302);
    expect(escRes.headers.location).toBe(
      `/claims/105?msg=${encodeURIComponent('Claim has been updated: escalated.')}`
    );

    const [afterEsc] = await db.execute('SELECT status FROM claims WHERE id = 105');
    expect(afterEsc[0].status).toBe('escalated');

    const [msgCountBeforeRows] = await db.execute(
      'SELECT COUNT(*) AS cnt FROM claim_messages WHERE claim_id = 105'
    );
    const msgCountBefore = Number(msgCountBeforeRows[0].cnt);

    // Stale reject claiming expected_status='pending' must be rejected with zero side effects.
    const staleRes = await owner
      .post('/claims/105/status')
      .type('form')
      .send({ _csrf: csrf, action: 'rejected', expected_status: 'pending' });

    expect(staleRes.status).toBe(302);
    expect(decodeURIComponent(staleRes.headers.location || '')).toContain('/claims/105?error=');

    const [afterStale] = await db.execute('SELECT status FROM claims WHERE id = 105');
    const [msgCountAfterRows] = await db.execute(
      'SELECT COUNT(*) AS cnt FROM claim_messages WHERE claim_id = 105'
    );
    expect(afterStale[0].status).toBe('escalated');
    expect(Number(msgCountAfterRows[0].cnt)).toBe(msgCountBefore);
  });

  it('H-05 approved -> escalated -> handover path completes cleanly while preserving claimed item state', async () => {
    const admin = await loginAs('admin1@cspc.edu.ph');
    const adminClaimCsrf = await csrfFrom(admin, '/claims/106');

    const approveRes = await admin
      .post('/claims/106/status')
      .type('form')
      .send({ _csrf: adminClaimCsrf, action: 'approved', expected_status: 'pending' });
    expect(approveRes.status).toBe(302);
    expect(approveRes.headers.location).toBe(
      `/claims/106?msg=${encodeURIComponent('Claim has been updated: approved.')}`
    );

    const [midClaim] = await db.execute('SELECT status FROM claims WHERE id = 106');
    const [midItem] = await db.execute('SELECT status FROM item_reports WHERE id = 26');
    expect(midClaim[0].status).toBe('approved');
    expect(midItem[0].status).toBe('claimed');

    const claimant = await loginAs('s3@my.cspc.edu.ph');
    const claimantCsrf = await csrfFrom(claimant, '/claims/106');
    const escRes = await claimant
      .post('/claims/106/status')
      .type('form')
      .send({ _csrf: claimantCsrf, action: 'escalated', expected_status: 'approved' });
    expect(escRes.status).toBe(302);
    expect(escRes.headers.location).toBe(
      `/claims/106?msg=${encodeURIComponent('Claim has been updated: escalated.')}`
    );

    const [escClaim] = await db.execute('SELECT status FROM claims WHERE id = 106');
    const [escItem] = await db.execute('SELECT status FROM item_reports WHERE id = 26');
    expect(escClaim[0].status).toBe('escalated');
    expect(escItem[0].status).toBe('claimed');

    const handoverCsrf = await csrfFrom(admin, '/admin/handover/106');
    const confirmRes = await admin
      .post('/admin/handover/106/confirm')
      .type('form')
      .send({ _csrf: handoverCsrf, verify_item_match: 'confirmed', verify_ownership: 'confirmed' });
    expect(confirmRes.status).toBe(302);
    expect(confirmRes.headers.location).toBe(
      `/admin/handover?msg=${encodeURIComponent('Physical custody release confirmed for claim #106.')}`
    );

    const [finalClaim] = await db.execute('SELECT status FROM claims WHERE id = 106');
    const [finalItem] = await db.execute('SELECT status FROM item_reports WHERE id = 26');
    expect(finalClaim[0].status).toBe('approved');
    expect(finalItem[0].status).toBe('claimed');
  });
});

describe('H-06 Expired assistant session handling (external AI stubbed)', () => {
  it('H-06 unauthenticated/expired POST /api/assistant/chat returns exact 401 AUTH_REQUIRED with loginUrl without calling AI', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockRejectedValue(new Error('External AI must not be called'));
    try {
      const noSessionRes = await createAgent()
        .post('/api/assistant/chat')
        .send({ messages: [{ role: 'user', text: 'How do I report a lost item?' }] });

      expect(noSessionRes.status).toBe(401);
      expect(noSessionRes.body).toEqual({
        error: 'Please sign in to use the HANAP assistant.',
        code: 'AUTH_REQUIRED',
        loginUrl: '/login?auth_required=1'
      });

      const staleCsrfRes = await createAgent()
        .post('/api/assistant/chat')
        .set('X-CSRF-Token', 'stale-expired-token')
        .send({ messages: [{ role: 'user', text: 'How do I report a lost item?' }] });

      expect(staleCsrfRes.status).toBe(401);
      expect(staleCsrfRes.body.code).toBe('AUTH_REQUIRED');
      expect(staleCsrfRes.body.loginUrl).toBe('/login?auth_required=1');

      // Authenticated users still must supply CSRF.
      const student = await loginAs('s1@my.cspc.edu.ph');
      const authNoCsrf = await student
        .post('/api/assistant/chat')
        .set('Accept', 'application/json')
        .send({ messages: [{ role: 'user', text: 'How do I report a lost item?' }] });
      expect(authNoCsrf.status).toBe(403);

      // Authenticated user with valid CSRF gets 200 without invoking external fetch (shortcut reply).
      const csrf = await csrfFrom(student, '/dashboard');
      const authOk = await student
        .post('/api/assistant/chat')
        .set('Accept', 'application/json')
        .set('X-CSRF-Token', csrf)
        .send({ messages: [{ role: 'user', text: 'How do I report a lost item?' }] });
      expect(authOk.status).toBe(200);
      expect(authOk.body.source).toBe('guide');
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

describe('H-11 1/4/5 hashed ownership answers persistence and non-leakage', () => {
  it.each([
    {
      count: 1,
      itemName: 'H11 One-Question Keychain',
      questions: ['What color charm is attached?'],
      answers: ['H11-SECRET-ONE-991']
    },
    {
      count: 4,
      itemName: 'H11 Four-Question Pouch',
      questions: ['Q1 color?', 'Q2 brand?', 'Q3 sticker?', 'Q4 zipper tag?'],
      answers: ['H11-FOUR-A-1', 'H11-FOUR-B-2', 'H11-FOUR-C-3', 'H11-FOUR-D-4']
    },
    {
      count: 5,
      itemName: 'H11 Five-Question Binder',
      questions: ['Q1 cover?', 'Q2 tab?', 'Q3 pen?', 'Q4 sticker?', 'Q5 owner mark?'],
      answers: ['H11-FIVE-A-1', 'H11-FIVE-B-2', 'H11-FIVE-C-3', 'H11-FIVE-D-4', 'H11-FIVE-E-5']
    }
  ])('H-11 stores $count hashed answer(s) without truncation and never leaks plaintext answers', async ({
    count,
    itemName,
    questions,
    answers
  }) => {
    const owner = await loginAs('s1@my.cspc.edu.ph');
    const csrf = await csrfFrom(owner, '/items/new');

    const reportRes = await owner
      .post('/items/report')
      .type('form')
      .send({
        _csrf: csrf,
        submission_token: `h11-token-count-${count}`,
        report_type: 'found',
        item_name: itemName,
        category: 'Other',
        location_found_lost: 'CS Lab',
        description: `H-11 verification fixture with ${count} question(s)`,
        custody_mode: 'peer_meetup',
        secret_challenges: questions,
        secret_answers: answers
      });

    expect(reportRes.status).toBe(303);
    expect(decodeURIComponent(reportRes.headers.location || '')).toContain('/dashboard');

    const [rows] = await db.execute(
      'SELECT id, secret_challenge, secret_answer FROM item_reports WHERE item_name = ? ORDER BY id DESC LIMIT 1',
      [itemName]
    );
    expect(rows).toHaveLength(1);
    const saved = rows[0];
    const parsedQuestions = parseChallenges(saved.secret_challenge);
    const parsedHashes = parseChallenges(saved.secret_answer);

    expect(parsedQuestions).toEqual(questions);
    expect(parsedHashes).toHaveLength(count);
    const expectedBytes = { 1: 113, 4: 465, 5: 581 };
    expect(Buffer.byteLength(saved.secret_answer, 'utf8')).toBe(expectedBytes[count]);
    for (let i = 0; i < count; i += 1) {
      expect(isHashedChallengeAnswer(parsedHashes[i])).toBe(true);
      expect(saved.secret_answer).not.toContain(answers[i]);
    }

    if (count === 5) {
      // Submit a valid matching claim and confirm secret answers are never copied into public proof or chat.
      const claimant = await loginAs('s3@my.cspc.edu.ph');
      const claimCsrf = await csrfFrom(claimant, `/items/${saved.id}`);
      const claimRes = await claimant
        .post(`/items/${saved.id}/claim`)
        .type('form')
        .send({ _csrf: claimCsrf, proof_answers: answers });

      expect(claimRes.status).toBe(302);
      expect(decodeURIComponent(claimRes.headers.location || '')).toContain(`/items/${saved.id}?msg=`);

      const [claimRows] = await db.execute(
        'SELECT id, proof_details FROM claims WHERE item_id = ? AND claimant_id = 6 ORDER BY id DESC LIMIT 1',
        [saved.id]
      );
      expect(claimRows).toHaveLength(1);
      const claimId = claimRows[0].id;
      expect(claimRows[0].proof_details).toContain('[Match Score: 100%]');
      expect(claimRows[0].proof_details).toContain('withheld from shared proof and chat');

      const [msgRows] = await db.execute(
        'SELECT message FROM claim_messages WHERE claim_id = ?',
        [claimId]
      );
      expect(msgRows.length).toBeGreaterThanOrEqual(1);
      const allMsgText = msgRows.map((row) => row.message).join('\n');
      expect(allMsgText).toContain('withheld from chat');

      const chatRes = await claimant.get(`/claims/${claimId}`);
      expect(chatRes.status).toBe(200);

      for (const secret of answers) {
        expect(claimRows[0].proof_details).not.toContain(secret);
        expect(allMsgText).not.toContain(secret);
        expect(chatRes.text).not.toContain(secret);
      }
    }
  });
});
