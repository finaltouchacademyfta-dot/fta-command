/* Worker S2 · a subject removed by the office must disappear for the student, the teacher and the office.
   Run: MODE=mock python3 build.py && node tests/s-connect.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const R = require('./rlib.js');
const ROOT = path.join(__dirname, '..', 'site-mock'), PORT = 8792, URL0 = 'http://localhost:' + PORT + '/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
const server = http.createServer((q, s) => { let f = path.join(ROOT, decodeURIComponent(new URL(q.url, URL0).pathname)); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
let pass = 0, fail = 0; const errs = [];
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } };
const STU = 'zara.student@gmail.com', OWNER = 'owner@gmail.com', T1 = 'nusrat.teacher@gmail.com', T2 = 'imran.teacher@gmail.com';
const ready = p => p.waitForFunction(() => document.documentElement.classList.contains('fta-on') && window.FTA && FTA.member, null, { timeout: 30000 });
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1360, height: 900 } })).newPage(); await R.setup(p);
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type()==='error'||m.type()==='warning') console.log('   [console]', m.text().slice(0,200)); }); p.on('dialog', d => d.accept());
  const sync = () => p.evaluate(() => FTA.sync());
  const as = async email => { await p.evaluate(async () => { if (window.FTA && FTA.sync && FTA.member) await FTA.sync(); }); await p.evaluate(e => localStorage.setItem('fta-mock-session', e), email); await p.reload(); await ready(p); };
  const setMember = (e, patch) => p.evaluate(([e, patch]) => { const d = JSON.parse(localStorage.getItem('fta-mock-db')); d.members[e] = Object.assign(d.members[e] || { email: e, created_at: new Date().toISOString() }, patch); localStorage.setItem('fta-mock-db', JSON.stringify(d)); }, [e, patch]);
  const dbTags = (c, id) => p.evaluate(([c, id]) => { const r = JSON.parse(localStorage.getItem('fta-mock-db')).records[c + '\u0001' + id]; return r ? { m: r.mentor_ids, s: r.student_ids } : null; }, [c, id]);
  await p.goto(URL0); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.goto(URL0);
  await p.waitForSelector('#fg-email', { timeout: 30000 }); await p.fill('#fg-email', OWNER); await p.click('#fg-go'); await ready(p);
  await p.evaluate(([T1, T2]) => {
    PROGS.push({ id: 'PRG-03', name: 'IGCSE Physics', fee: 4000, type: 'Individual', status: 'Active', subject: 'Physics' }, { id: 'PRG-04', name: 'IGCSE Chemistry', fee: 4000, type: 'Individual', status: 'Active', subject: 'Chemistry' }); PROGS.push({ id: 'PRG-01', name: 'IGCSE Mathematics', fee: 6000, type: 'Individual', status: 'Active', subject: 'Maths' }, { id: 'PRG-02', name: 'IGCSE English Language', fee: 5000, type: 'Individual', status: 'Active', subject: 'English' });
    MENTORS.push({ id: 'MEN-01', name: 'Nusrat', gmail: T1, phone: '01712334455', subjects: 'Maths', status: 'Active', model: 'pct_fee', rate: 50, join: '2026-10-01', eff: '2026-10-01', notes: '' }, { id: 'MEN-02', name: 'Imran', gmail: T2, phone: '01712334466', subjects: 'English', status: 'Active', model: 'pct_fee', rate: 50, join: '2026-10-01', eff: '2026-10-01', notes: '' });
    STUDENTS.push({ id: 'STU-1001', name: 'Zara Ahmed', gmail: '', guardian: 'Ahmed', phone: '01711555001', cls: 'Grade 8', board: 'Cambridge', beh: 'good', joined: '2026-10-05', status: 'Active', notes: [] });
    ENROL.push({ id: 'ENR-2001', stu: 'STU-1001', prog: 'PRG-02', mentor: 'MEN-02', type: 'One-to-One', batch: '', start: '2026-10-01', end: '', disc: 0, discEnd: '', discBy: '', classes: 8, freq: 'Monthly', fees: [{ from: '2026-10', fee: 5000, by: 'Owner', note: 'Standard' }], sh: [], status: 'Active' });
    V9G.toGroups('STU-1001'); render();
  }, [T1, T2]);
  await sync(); await setMember(T1, { role: 'Mentor', mentor_id: 'MEN-01', name: 'Nusrat' }); await setMember(T2, { role: 'Mentor', mentor_id: 'MEN-02', name: 'Imran' });


  await p.evaluate(() => {
    const mk = (n, prog) => ({ id: 'ENR-30' + n, stu: 'STU-1001', prog, mentor: 'MEN-01', type: 'One-to-One', batch: '', start: '2026-10-01', end: '', disc: 0, discEnd: '', discBy: '', classes: 8, freq: 'Monthly', fees: [{ from: '2026-10', fee: 4000, by: 'Owner', note: '' }], status: 'Active' });
    ENROL.length = 0; ['PRG-01', 'PRG-02', 'PRG-03', 'PRG-04'].forEach((pr, i) => ENROL.push(mk(i + 1, pr))); SCH.GROUPS.length = 0; V9G.toGroups('STU-1001'); SCH.SPORT.push({ stu: 'STU-1001', gmail: 'zara.student@gmail.com', status: 'Active', by: 'Owner', at: '2026-12-08' }); render();
  });
  await sync(); await setMember(STU, { role: 'Student', student_id: 'STU-1001', name: 'Zara Ahmed' });

  const view = () => p.evaluate(() => ({ enrol: ENROL.filter(e => e.stu === 'STU-1001').length, groups: SCH.GROUPS.filter(g => (g.stu || []).includes('STU-1001')).length, inv: INVOICES.filter(i => i.stu === 'STU-1001').length }));
  console.log('1. the student has 4 subjects');
  try { await as(STU); } catch (e) { console.log('BODY:', await p.evaluate(()=>JSON.stringify({m:window.FTA&&FTA.member,s:localStorage.getItem('fta-mock-session'),mem:Object.keys(JSON.parse(localStorage.getItem('fta-mock-db')).members),on:document.documentElement.className})), errs.slice(0,3), (await p.innerText('body')).slice(0,300)); await p.screenshot({path:'/tmp/stu-fail.png'}); throw e; } let v = await view(); console.log('   student sees', JSON.stringify(v)); ok(v.enrol === 4 && v.groups === 4, 'student sees 4 subjects and 4 classes');
  console.log('2. the office deletes 3 of them');
  await as(OWNER);
  const r = await p.evaluate(() => ['ENR-301', 'ENR-302', 'ENR-303'].map(id => V9V.subjDelCore(id).ok)); console.log('   delete results', JSON.stringify(r)); await sync();
  v = await view(); console.log('   owner sees', JSON.stringify(v)); ok(v.enrol === 1 && v.groups === 1, 'office sees 1 subject');
  const srv = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('fta-mock-db')); const o = { enrol: 0, enrolDel: 0, groups: 0, groupsForStu: 0 }; Object.values(d.records).forEach(x => { if (x.collection === 'enrol' && x.data && x.data.stu === 'STU-1001') { x.deleted ? o.enrolDel++ : o.enrol++; } if (x.collection === 'groups' && !x.deleted) { o.groups++; if ((x.student_ids || []).includes('STU-1001')) o.groupsForStu++; } }); return o; });
  console.log('   server rows', JSON.stringify(srv)); console.log('   server groups', JSON.stringify(await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('fta-mock-db')); return Object.values(d.records).filter(x => x.collection === 'groups').map(x => [x.id, x.deleted, x.data && x.data.prog, x.data && x.data.stu, x.student_ids]); }))); ok(srv.enrol === 1, 'server keeps 1 live enrolment'); ok(srv.groupsForStu === 1, 'class tags follow the removal (only 1 class still tagged for the student)');
  console.log('3. the student opens the app again (from the device copy, then the quiet check)');
  await as(STU); await p.waitForTimeout(2500); v = await view(); console.log('   student sees', JSON.stringify(v));
  ok(v.enrol === 1, 'student sees 1 enrolment'); ok(v.groups === 1, 'student sees 1 class');
  await p.evaluate(() => FTA.pull()); await p.waitForTimeout(800); v = await view(); ok(v.enrol === 1 && v.groups === 1, 'still 1 after a live pull');
  console.log('4. old damage: the class lists still hold the student for the 3 deleted subjects (as on the live site); a normal sign-in must clean them');
  await as(OWNER);
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('fta-mock-db')); Object.values(d.records).forEach(x => { if (x.collection === 'groups' && ['G1', 'G2', 'G3'].includes(x.id)) { x.data.stu = ['STU-1001']; x.student_ids = ['STU-1001']; } }); localStorage.setItem('fta-mock-db', JSON.stringify(d)); });
  await as(STU); await p.waitForTimeout(1500); v = await view(); console.log('   student sees', JSON.stringify(v));
  ok(v.groups === 1 && v.enrol === 1, 'after sign-in the student sees 1 subject and 1 class again');
  console.log('   server groups', JSON.stringify(await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('fta-mock-db')); return Object.values(d.records).filter(x => x.collection === 'groups').map(x => [x.id, x.data.stu, x.student_ids]); })));
  console.log('5. a manual class assignment (student never had an enrolment there) must stay');
  await as(OWNER);
  await p.evaluate(() => { SCH.GROUPS.find(g => g.id === 'G2').stu.push('STU-1002'); STUDENTS.push({ id: 'STU-1002', name: 'Manual Kid', gmail: '', guardian: 'X', phone: '01700000000', cls: 'Grade 5', board: 'Cambridge', beh: 'good', joined: '2026-10-05', status: 'Active', notes: [] }); V8.sync('STU-1002'); render(); }); await sync();
  await as(OWNER); ok(await p.evaluate(() => SCH.GROUPS.find(g => g.id === 'G2').stu.includes('STU-1002')), 'manually placed student is still in the class');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  console.log(pass + ' passed, ' + fail + ' failed'); await b.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
