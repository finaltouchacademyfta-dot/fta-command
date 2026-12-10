/* An enrolment whose student no longer exists (deleted by the office while a teacher's device still sent the enrolment)
   must not blank the Dashboard. Run: MODE=mock python3 build.py && node tests/s-orphan.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const R = require('./rlib.js');
const ROOT = path.join(__dirname, '..', 'site-mock'), PORT = 8793, URL0 = 'http://localhost:' + PORT + '/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
const server = http.createServer((q, s) => { let f = path.join(ROOT, decodeURIComponent(new URL(q.url, URL0).pathname)); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } };
const ready = p => p.waitForFunction(() => document.documentElement.classList.contains('fta-on') && window.FTA && FTA.member, null, { timeout: 30000 });
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1360, height: 900 } })).newPage(); await R.setup(p);
  await p.goto(URL0); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.goto(URL0);
  await p.waitForSelector('#fg-email', { timeout: 30000 }); await p.fill('#fg-email', 'owner@gmail.com'); await p.click('#fg-go'); await ready(p);
  await p.evaluate(() => {
    STUDENTS.push({ id: 'STU-1001', name: 'Zara Ahmed', gmail: '', guardian: 'Ahmed', phone: '01711555001', cls: 'Grade 8', board: 'Cambridge', beh: 'good', joined: '2026-10-05', status: 'Active', notes: [] });
    ENROL.push({ id: 'ENR-2001', stu: 'STU-1001', prog: 'PRG-02', mentor: 'MEN-02', type: 'One-to-One', batch: '', start: '2026-10-01', end: '', disc: 0, discEnd: '', discBy: '', classes: 8, freq: 'Mon', fees: [{ from: '2026-10', fee: 4000, by: '', note: '' }], status: 'Active' });
    ENROL.push({ id: 'ENR-2002', stu: 'STU-9999', prog: 'PRG-02', mentor: 'MEN-02', type: 'One-to-One', batch: '', start: '2026-10-01', end: '', disc: 0, discEnd: '', discBy: '', classes: 8, freq: 'Mon', fees: [{ from: '2026-10', fee: 4000, by: '', note: '' }], status: 'Active' });
  });
  const res = await p.evaluate(() => {
    const out = { dash: 'ok', pages: {} };
    try { render(); go('dashboard'); } catch (e) { out.dash = 'ERR ' + e.message; }
    out.text = (document.querySelector('#view') || {}).innerText.length;
    out.errs = (FTA.errors || []).filter(x => /enrActive|pausedFrom/.test(String(x))).length;
    ['students', 'invoices', 'payments', 'reports', 'mentors', 'programmes'].forEach(k => { try { if (PAGES[k]) PAGES[k](); out.pages[k] = 'ok'; } catch (e) { out.pages[k] = 'ERR ' + e.message; } });
    try { activeIn(CUR); out.activeIn = 'ok'; } catch (e) { out.activeIn = 'ERR ' + e.message; }
    return out;
  });
  console.log('   ', JSON.stringify(res));
  ok(res.dash === 'ok' && res.errs === 0, 'Dashboard renders without the enrActive error');
  ok(res.text > 200, 'Dashboard shows content, not "Nothing here yet"');
  ok(res.activeIn === 'ok', 'monthly active-student count works with an orphan enrolment');
  ok(Object.values(res.pages).every(v => v === 'ok'), 'other pages render');
  await b.close(); server.close();
  console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
