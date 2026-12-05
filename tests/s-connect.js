/* Worker S · every place a mentor looks must agree on "my students" after the office approves one.
   Run: MODE=mock python3 build.py && node tests/s-connect.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const R = require('./rlib.js');
const ROOT = path.join(__dirname, '..', 'site-mock'), PORT = 8791, URL0 = 'http://localhost:' + PORT + '/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
const server = http.createServer((q, s) => { let f = path.join(ROOT, decodeURIComponent(new URL(q.url, URL0).pathname)); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
let pass = 0, fail = 0; const errs = [];
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } };
const OWNER = 'owner@gmail.com', T1 = 'nusrat.teacher@gmail.com', T2 = 'imran.teacher@gmail.com';
const ready = p => p.waitForFunction(() => document.documentElement.classList.contains('fta-on') && window.FTA && FTA.member, null, { timeout: 30000 });
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1360, height: 900 } })).newPage(); await R.setup(p);
  p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  const sync = () => p.evaluate(() => FTA.sync());
  const as = async email => { await p.evaluate(async () => { if (window.FTA && FTA.sync && FTA.member) await FTA.sync(); }); await p.evaluate(e => localStorage.setItem('fta-mock-session', e), email); await p.reload(); await ready(p); };
  const setMember = (e, patch) => p.evaluate(([e, patch]) => { const d = JSON.parse(localStorage.getItem('fta-mock-db')); d.members[e] = Object.assign(d.members[e] || { email: e, created_at: new Date().toISOString() }, patch); localStorage.setItem('fta-mock-db', JSON.stringify(d)); }, [e, patch]);
  const dbTags = (c, id) => p.evaluate(([c, id]) => { const r = JSON.parse(localStorage.getItem('fta-mock-db')).records[c + '\u0001' + id]; return r ? { m: r.mentor_ids, s: r.student_ids } : null; }, [c, id]);
  await p.goto(URL0); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.goto(URL0);
  await p.waitForSelector('#fg-email', { timeout: 30000 }); await p.fill('#fg-email', OWNER); await p.click('#fg-go'); await ready(p);
  await p.evaluate(([T1, T2]) => {
    PROGS.push({ id: 'PRG-01', name: 'IGCSE Mathematics', fee: 6000, type: 'Individual', status: 'Active', subject: 'Maths' }, { id: 'PRG-02', name: 'IGCSE English Language', fee: 5000, type: 'Individual', status: 'Active', subject: 'English' });
    MENTORS.push({ id: 'MEN-01', name: 'Nusrat', gmail: T1, phone: '01712334455', subjects: 'Maths', status: 'Active', model: 'pct_fee', rate: 50, join: '2026-10-01', eff: '2026-10-01', notes: '' }, { id: 'MEN-02', name: 'Imran', gmail: T2, phone: '01712334466', subjects: 'English', status: 'Active', model: 'pct_fee', rate: 50, join: '2026-10-01', eff: '2026-10-01', notes: '' });
    STUDENTS.push({ id: 'STU-1001', name: 'Zara Ahmed', gmail: '', guardian: 'Ahmed', phone: '01711555001', cls: 'Grade 8', board: 'Cambridge', beh: 'good', joined: '2026-10-05', status: 'Active', notes: [] });
    ENROL.push({ id: 'ENR-2001', stu: 'STU-1001', prog: 'PRG-02', mentor: 'MEN-02', type: 'One-to-One', batch: '', start: '2026-10-01', end: '', disc: 0, discEnd: '', discBy: '', classes: 8, freq: 'Monthly', fees: [{ from: '2026-10', fee: 5000, by: 'Owner', note: 'Standard' }], sh: [], status: 'Active' });
    V9G.toGroups('STU-1001'); render();
  }, [T1, T2]);
  await sync(); await setMember(T1, { role: 'Mentor', mentor_id: 'MEN-01', name: 'Nusrat' }); await setMember(T2, { role: 'Mentor', mentor_id: 'MEN-02', name: 'Imran' });

  /* what the mentor sees on every page that lists students */
  const PAGESL = ['tp-home', 'tp-classes', 'tp-students', 'tp-att', 'tp-hw', 'tp-progress', 'tp-notes', 'tp-marks', 'tp-routine', 'tp-profile'];
  const matrix = async (name, sid) => {
    await p.evaluate(() => FTA.sync()); await p.waitForTimeout(200);
    const base = await p.evaluate(sid => ({ rec: !!STUDENTS.find(s => s.id === sid && s.name), mine: V8.myStudents().some(s => s.id === sid), grp: SCH.myGroups().some(g => g.stu.includes(sid)), enr: ENROL.some(e => e.stu === sid && e.mentor === SCH.mentor()), contact: (window.FTA && 1) }), sid);
    ok(base.rec, name + ': student record reached the mentor’s device');
    ok(base.mine, name + ': in My students (V8.myStudents)');
    const seen = {};
    for (const pg of PAGESL) { await p.evaluate(pg => { try { go(pg); } catch (e) { } }, pg); await p.waitForTimeout(350); seen[pg] = (await p.innerText('#view').catch(() => '')).includes(name); }
    ok(seen['tp-students'], name + ': My students page lists the student');
    ok(seen['tp-classes'] || seen['tp-att'], name + ': classes or attendance lists the student');
    console.log('     page presence: ' + Object.entries(seen).map(([k, v]) => k + ':' + (v ? 'Y' : 'n')).join(' '));
    await p.evaluate(() => go('tp-chat')); await p.waitForTimeout(500);
    const typed = await p.evaluate(n => { const q = document.getElementById('zc-q'); if (!q) return 'no search box'; q.value = n.split(' ')[0]; q.dispatchEvent(new Event('input', { bubbles: true })); return 'ok'; }, name);
    await p.waitForTimeout(400);
    ok(typed === 'ok' && (await p.innerText('#zc-rl').catch(() => '')).includes(name), name + ': Messages can start a chat with the student');
    await p.evaluate(sid => { go('tp-hw'); setTimeout(() => SCH.hwForm(), 100); }, sid); await p.waitForTimeout(600);
    const hwTxt = await p.innerText('#sheet').catch(() => '');
    ok(await p.evaluate(sid => SCH.myGroups().some(g => g.stu.includes(sid)), sid) && /Class|class/.test(hwTxt), name + ': Set homework opens with the student’s class available');
    await p.evaluate(() => { try { closeSheet(); } catch (e) { } });
    return base;
  };

  console.log('1. mentor sends a new student with a catalogue subject and a typed subject; office approves');
  await as(T1); await p.evaluate(() => go('tp-students')); await p.waitForTimeout(600); await p.evaluate(() => SCH.newStuForm()); await p.waitForTimeout(400);
  await p.fill('#ns-n', 'Rafi Hasan'); await p.fill('#ns-g', 'Hasan'); await p.fill('#ns-p', '01711999888'); await p.fill('#ns-c', 'Grade 7');
  await p.click('#v9v-sb .v9h-in'); await p.waitForSelector('#v9v-q');
  await p.locator('#v9v-l .v9f-pick', { hasText: /^IGCSE Mathematics/ }).locator('input').check();
  await p.fill('#v9v-q', 'Chess club'); await p.press('#v9v-q', 'Enter'); await p.click('#v9h-pop .btn.p'); await p.waitForTimeout(200);
  await p.click('#ns-go'); await p.waitForTimeout(700); await sync();
  const req = await p.evaluate(() => SCH.PEND.find(x => x.name === 'Rafi Hasan')); ok(req && req.status === 'Pending', 'request saved');
  await as(OWNER); await p.evaluate(id => SCH.pendDo(id, true), req.id); await p.waitForTimeout(300);
  await p.evaluate(() => { const b = [...document.querySelectorAll('.btn')].filter(x => /^Approve$/.test(x.textContent.trim())).pop(); b && b.click(); });
  await p.waitForTimeout(800); await sync();
  const rafi = await p.evaluate(() => (STUDENTS.find(s => s.name === 'Rafi Hasan') || {}).id); ok(!!rafi, 'student created: ' + rafi);
  console.log('   server tags for the new student:', JSON.stringify(await dbTags('students', rafi)));
  await as(T1); await matrix('Rafi Hasan', rafi);

  console.log('2. a second mentor asks for a student the office already has (Zara, taught by Imran): both teachers must see her');
  await p.evaluate(() => go('tp-students')); await p.waitForTimeout(500); await p.evaluate(() => SCH.newStuForm()); await p.waitForTimeout(400);
  await p.fill('#ns-n', 'Zara Ahmed'); await p.fill('#ns-g', 'Ahmed'); await p.fill('#ns-p', '01711555001'); await p.fill('#ns-c', 'Grade 8');
  await p.click('#v9v-sb .v9h-in'); await p.waitForSelector('#v9v-q'); await p.locator('#v9v-l .v9f-pick', { hasText: /^IGCSE Mathematics/ }).locator('input').check(); await p.click('#v9h-pop .btn.p'); await p.waitForTimeout(200);
  await p.click('#ns-go'); await p.waitForTimeout(700); await sync();
  const r2 = await p.evaluate(() => SCH.PEND.find(x => x.name === 'Zara Ahmed' && x.status === 'Pending')); ok(!!r2, 'request saved' + (r2 ? '' : ' (maybe refused as duplicate)'));
  if (r2) { await as(OWNER); await p.evaluate(id => SCH.pendDo(id, true), r2.id); await p.waitForTimeout(300); await p.evaluate(() => { const b = [...document.querySelectorAll('.btn')].filter(x => /^Approve$/.test(x.textContent.trim())).pop(); b && b.click(); }); await p.waitForTimeout(800); await sync(); }
  await as(T1); await matrix('Zara Ahmed', 'STU-1001');
  await as(T2); await p.evaluate(() => go('tp-students')); await p.waitForTimeout(500); ok((await p.innerText('#view')).includes('Zara Ahmed'), 'the first teacher (Imran) still sees Zara');

  console.log('3. old data: the student record has stale tags (written before the class existed); a normal sign-in must repair it');
  await as(OWNER);
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('fta-mock-db')); Object.keys(d.records).forEach(k => { const r = d.records[k]; if (r.collection === 'students' && r.id === 'STU-1002' || (r.collection === 'students' && r.data && r.data.name === 'Rafi Hasan')) { r.mentor_ids = []; } }); localStorage.setItem('fta-mock-db', JSON.stringify(d)); });
  console.log('   tags after damage:', JSON.stringify(await dbTags('students', rafi)));
  await as(T1); await p.evaluate(() => go('tp-students')); await p.waitForTimeout(700);
  ok((await p.innerText('#view')).includes('Rafi Hasan'), 'teacher sees the student even though the stored tags were stale');
  console.log('   tags after the teacher signed in:', JSON.stringify(await dbTags('students', rafi)));

  console.log('4. the office moves an enrolment from one teacher to another: both lists follow');
  await as(OWNER);
  await p.evaluate(() => { const e = ENROL.find(x => x.stu === 'STU-1001' && x.mentor === 'MEN-02'); e.mentor = 'MEN-01'; V8.sync('STU-1001'); render(); }); await sync();
  await as(T2); await p.evaluate(() => go('tp-students')); await p.waitForTimeout(500);
  ok(!(await p.innerText('#view')).includes('Zara Ahmed') || await p.evaluate(() => ENROL.some(e => e.stu === 'STU-1001' && e.mentor === 'MEN-02') || SCH.myGroups().some(g => g.stu.includes('STU-1001'))), 'old teacher no longer lists a moved student (unless still teaching another subject)');
  await as(T1); await p.evaluate(() => go('tp-students')); await p.waitForTimeout(500); ok((await p.innerText('#view')).includes('Zara Ahmed'), 'new teacher lists the moved student');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  console.log(pass + ' passed, ' + fail + ' failed'); await b.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
