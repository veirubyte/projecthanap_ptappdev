const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ejs = require('ejs');
const { spawn } = require('child_process');

function findBrowserExe() {
  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
  ];
  return candidates.find((p) => fs.existsSync(p)) || candidates[0];
}

const viewsDir = path.resolve('views');
const pagesDir = path.join(viewsDir, 'pages');

const pages = [
  { name: '403', role: 'guest' },
  { name: 'adminAnalytics', role: 'admin' },
  { name: 'adminAuditLogs', role: 'admin' },
  { name: 'adminDashboard', role: 'admin' },
  { name: 'adminReports', role: 'admin' },
  { name: 'adminUsers', role: 'admin' },
  { name: 'chat', role: 'student' },
  { name: 'claims', role: 'student' },
  { name: 'custodyHandover', role: 'admin' },
  { name: 'dashboard', role: 'student', isCatalog: false },
  { name: 'dashboard', role: 'student', isCatalog: true },
  { name: 'editReport', role: 'student' },
  { name: 'forgotPassword', role: 'guest' },
  { name: 'guestClaim', role: 'guest' },
  { name: 'landing', role: 'guest' },
  { name: 'login', role: 'guest' },
  { name: 'myReports', role: 'student' },
  { name: 'postDetail', role: 'student' },
  { name: 'register', role: 'guest' },
  { name: 'reportItem', role: 'student' },
  { name: 'settings', role: 'student' }
];

function getFullLocals(role, isCatalog) {
  const isAdmin = role === 'admin';
  const user = {
    id: isAdmin ? 99 : 1,
    full_name: isAdmin ? 'Security Admin Officer' : 'Juan Dela Cruz',
    email: isAdmin ? 'admin.hanap@cspc.edu.ph' : 'juan@my.cspc.edu.ph',
    role: isAdmin ? 'admin' : (role === 'guest' ? 'guest' : 'student'),
    role_code: isAdmin ? 'admin' : 'student',
    student_id: '2023-0001',
    phone: '09123456789'
  };
  const categories = ['Electronics', 'Keys & Lanyards', 'IDs & Cards', 'Bags & Wallets', 'Tumblers & Bottles', 'Books & Documents', 'Clothing & Accessories', 'Other'];
  return {
    user,
    profileUser: user,
    isAdmin,
    isCatalog: Boolean(isCatalog),
    categories,
    categoryCounts: { 'Electronics': 5, 'Keys & Lanyards': 2 },
    unreadNotificationCount: 2,
    csrfToken: 'test-csrf-token',
    msg: null,
    error: null,
    filters: { q: '', type: '', category: '', period: '', status: '' },
    items: [
      { id: 1, item_name: 'Casio Scientific Calculator', category: 'Electronics', report_type: 'found', location_found_lost: 'Library 2F', status: 'active', date_reported: new Date(), image_path: null, reporter_name: 'Juan Dela Cruz' }
    ],
    item: { id: 1, item_name: 'Casio Scientific Calculator', category: 'Electronics', report_type: 'found', location_found_lost: 'Library 2F', status: 'active', date_reported: new Date(), description: 'Calculator found on desk', secret_challenge: 'Color?', secret_answer: 'Black', custody_mode: 'security_desk', reporter_id: 1, reporter_name: 'Juan Dela Cruz' },
    itemImages: [],
    reports: [
      { id: 1, item_name: 'Casio Scientific Calculator', category: 'Electronics', report_type: 'found', location_found_lost: 'Library 2F', status: 'active', date_reported: new Date(), daysActive: 5 }
    ],
    myReports: [
      { id: 1, item_name: 'Casio Scientific Calculator', category: 'Electronics', report_type: 'found', location_found_lost: 'Library 2F', status: 'active', date_reported: new Date(), claims_count: 0 }
    ],
    madeClaims: [],
    receivedClaims: [],
    claim: { id: 1, item_name: 'Casio Calculator', status: 'pending', claimant_id: 1, reporter_id: 99, proof_details: 'Sticker on back' },
    messages: [
      { id: 1, sender_id: 1, message: 'Hello, this is my calculator', sent_at: new Date() }
    ],
    guardianRequests: [],
    guardianLinks: [],
    auditLogs: [],
    logs: [],
    stats: { totalReports: 1, recoveryRate: 85, peerReturns: 10, deskHandovers: 5, totalUsers: 10, lockedQuotas: 0, pendingVerification: 0 },
    users: [user],
    roleCounts: { student: 5, staff: 2, parent: 1, guest: 1, admin: 1 },
    archiveQueue: [],
    verificationHandovers: [],
    verificationQueue: [],
    activeClaimHandovers: [],
    timeAgo: () => '2 hours ago',
    active: 'dashboard',
    step: 'request',
    tab: 'self_service',
    existingClaim: null,
    answerMatchScore: null,
    mfaEnabledForView: false,
    mfaPending: false,
    mfaEmail: '',
    mfaAttemptsRemaining: 5,
    category: role === 'guest' ? 'guest' : 'institution',
    httpStatus: 403,
    statusLabel: 'Forbidden',
    errorTitle: 'Forbidden',
    errorMessage: 'Forbidden error message',
    attemptedPath: '/test',
    returnUrl: '/dashboard',
    returnLabel: 'Back to Dashboard'
  };
}

let currentPage = null;

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/js/') || req.url.startsWith('/css/') || req.url.startsWith('/images/')) {
    const f = path.join(path.resolve('public'), req.url);
    if (fs.existsSync(f)) {
      const ext = path.extname(f);
      const mime = ext === '.css' ? 'text/css' : (ext === '.js' ? 'application/javascript' : (ext === '.png' ? 'image/png' : 'text/plain'));
      res.writeHead(200, { 'Content-Type': mime });
      return fs.createReadStream(f).pipe(res);
    }
  }
  
  if (req.url === '/render' && currentPage) {
    const filePath = path.join(pagesDir, currentPage.name + '.ejs');
    const raw = fs.readFileSync(filePath, 'utf8');
    const locals = getFullLocals(currentPage.role, currentPage.isCatalog);
    try {
      const rendered = ejs.render(raw, locals, { filename: filePath });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(rendered);
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      return res.end('Render error: ' + e.message);
    }
  }
  res.writeHead(404);
  res.end('Not found');
});

server.listen(0, '127.0.0.1', async () => {
  const port = server.address().port;
  const edgeExe = findBrowserExe();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hanap-edge-icons-'));
  const brokenPerPage = {};

  try {
    for (const p of pages) {
      currentPage = p;
      const pageLabel = p.name + (p.isCatalog ? ' (catalog)' : '');
      
      await new Promise((resolve) => {
        const proc = spawn(edgeExe, [
          '--headless',
          '--disable-gpu',
          '--no-sandbox',
          '--no-first-run',
          '--no-default-browser-check',
          '--disable-extensions',
          `--user-data-dir=${userDataDir}`,
          '--virtual-time-budget=2500',
          '--dump-dom',
          'http://127.0.0.1:' + port + '/render'
        ]);
        
        let dom = '';
        let resolved = false;

        function finish() {
          if (resolved) return;
          resolved = true;
          clearTimeout(timer);
          try { proc.kill(); } catch (_) {}
          const domWithoutScripts = dom.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
          const unrendered = domWithoutScripts.match(/<i[^>]*data-lucide="([^"]+)"[^>]*>[^<]*<\/i>/g) || [];
          const unrenderedMaterial = domWithoutScripts.match(/class="[^"]*material-symbols-outlined[^"]*"[^>]*>[^<]+</g) || [];
          const unrenderedIcons = unrendered.map(tag => {
            const m = tag.match(/data-lucide="([^"]+)"/);
            return m ? m[1] : tag;
          }).concat(unrenderedMaterial.map(tag => 'material:' + tag));
          brokenPerPage[pageLabel] = unrenderedIcons;
          resolve();
        }

        const timer = setTimeout(finish, 8000);
        proc.stdout.on('data', d => dom += d.toString());
        proc.on('close', finish);
        proc.on('error', finish);
      });
    }
  } finally {
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
  }

  console.log('================================================================');
  console.log('🔍 PRODUCTION ICON INTEGRITY AUDIT (POST-FIX)');
  console.log('================================================================');
  let totalBroken = 0;
  for (const [p, icons] of Object.entries(brokenPerPage)) {
    if (icons.length > 0) {
      console.log(`❌ ${p.padEnd(25)}: ${icons.length} invisible icons! [${icons.join(', ')}]`);
      totalBroken += icons.length;
    } else {
      console.log(`✅ ${p.padEnd(25)}: All icons rendered cleanly.`);
    }
  }
  console.log('================================================================');
  console.log(`Total Invisible Icons Across System: ${totalBroken}`);

  // Additional UI & Emoji Integrity Guards
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}]/gu;
  const walkFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walkFiles(full) : [full];
  });
  const emojiViolations = [];
  for (const target of ['app.js', 'views', 'public/js', 'public/css', 'controllers', 'services', 'middleware', 'routes']) {
    const files = fs.statSync(target).isDirectory() ? walkFiles(target) : [target];
    for (const file of files) {
      if (!/\.(js|ejs|css)$/.test(file) || file.endsWith('lucide.min.js')) continue;
      const content = fs.readFileSync(file, 'utf8');
      const matches = content.match(emojiRegex);
      if (matches) {
        emojiViolations.push(`${path.relative('.', file)} (${matches.join(' ')})`);
      }
    }
  }
  if (emojiViolations.length > 0) {
    console.error(`Emoji characters found in app source/views: ${emojiViolations.join(', ')}`);
    totalBroken += emojiViolations.length;
  } else {
    console.log('Emoji check: 0 emojis in source/views.');
  }

  // Verify every [data-password-field] / [data-password-toggle] button keeps explicit right-* positioning
  for (const pwView of ['views/pages/login.ejs', 'views/pages/register.ejs', 'views/pages/forgotPassword.ejs', 'views/pages/settings.ejs']) {
    const src = fs.readFileSync(pwView, 'utf8');
    const buttonMatches = src.match(/<button\b[\s\S]*?(?:data-password-field|data-password-toggle)=[\s\S]*?>/g) || [];
    for (const btnTag of buttonMatches) {
      if (!/\bright-\d/.test(btnTag)) {
        console.error(`Missing right-* class on password toggle button in ${pwView}: ${btnTag}`);
        totalBroken += 1;
      }
    }
  }

  server.close();
  if (totalBroken > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
});
