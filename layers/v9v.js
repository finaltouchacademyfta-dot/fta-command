/* ===== V9V · a mentor adds a student: the same form as the office, without any money ======================
   Subjects: type to see suggestions (English-academy subjects first), tick several, or type your own (even a
   misspelling) and it is kept exactly as typed. The request carries the subjects; the office creates the classes
   when it approves, so nothing here touches fees, invoices or payments.                                      */
const V9V = window.V9V = { M: new Map(), S: [] };
V9V.EN = (() => {
  const base = ['English Language', 'English Literature', 'English as a Second Language (ESL)', 'Spoken English', 'English Grammar', 'Vocabulary Building', 'Creative Writing', 'Academic Writing', 'Reading Comprehension', 'Phonics', 'Handwriting', 'Public Speaking', 'IELTS Academic', 'IELTS General Training', 'TOEFL', 'PTE Academic', 'Duolingo English Test', 'SAT English (Reading & Writing)', 'Business English', 'English for Kids', 'Mathematics', 'Additional Mathematics', 'Further Mathematics', 'Statistics', 'Physics', 'Chemistry', 'Biology', 'Combined Science', 'General Science', 'Computer Science', 'ICT', 'Economics', 'Business Studies', 'Accounting', 'History', 'Geography', 'Sociology', 'Psychology', 'Law', 'Social Studies', 'Environmental Management', 'Global Perspectives', 'Art & Design', 'Bangla', 'Islamic Studies', 'Religious Studies'];
  const ig = ['English Language', 'Literature in English', 'English as a Second Language', 'Mathematics', 'Additional Mathematics', 'Physics', 'Chemistry', 'Biology', 'Combined Science', 'Computer Science', 'ICT', 'Economics', 'Business Studies', 'Accounting', 'History', 'Geography', 'Sociology', 'Environmental Management', 'Islamic Studies', 'Bangla', 'Religious Studies', 'Art & Design', 'Statistics'];
  const al = ['English Language', 'Literature in English', 'English General Paper', 'Mathematics', 'Further Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'Information Technology', 'Economics', 'Business', 'Accounting', 'History', 'Geography', 'Sociology', 'Psychology', 'Law', 'Global Perspectives & Research'];
  const out = base.slice();
  ['Cambridge IGCSE', 'Cambridge O Level', 'Edexcel IGCSE'].forEach(q => ig.forEach(x => out.push(q + ' ' + x)));
  ['Cambridge AS Level', 'Cambridge A Level', 'Edexcel IAL'].forEach(q => al.forEach(x => out.push(q + ' ' + x)));
  return out;
})();
const v9vKey = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const v9vEsc = s => (typeof esc === 'function' ? esc(s) : String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
V9V.names = () => {
  const seen = new Map(), add = n => { n = String(n || '').trim(); const k = v9vKey(n); if (n && k && !seen.has(k)) seen.set(k, n); };
  V9V.M.forEach(v => add(v)); V9V.EN.forEach(add);
  try { PROGS.filter(p => p.status !== 'Archived').forEach(p => add(String(p.name || '').replace(/ · .*$/, ''))); } catch (e) { }
  try { SCH.myGroups().forEach(g => add(g.name)); } catch (e) { }
  return [...seen.values()];
};
V9V.canon = typed => { const k = v9vKey(typed), hit = V9V.names().find(n => v9vKey(n) === k); return hit || String(typed).trim().replace(/\s+/g, ' ').slice(0, 60); };
V9V.match = (name, q) => { const w = v9vKey(name).split(' '), t = v9vKey(q).split(' ').filter(Boolean); return t.every(x => w.some(y => y.indexOf(x) === 0)); };   /* each typed piece starts a word: "igcse phy" finds Physics, not Geography */
V9V.shown = [];
V9V.draw = () => {
  const box = document.getElementById('v9v-l'); if (!box) return;
  const q = (document.getElementById('v9v-q') || {}).value || '', k = v9vKey(q);
  let list = V9V.names().filter(n => !k || V9V.match(n, k));
  list.sort((a, b) => (V9V.M.has(v9vKey(b)) - V9V.M.has(v9vKey(a))) || ((v9vKey(b).startsWith(k) ? 1 : 0) - (v9vKey(a).startsWith(k) ? 1 : 0)));
  V9V.shown = list;
  const exact = !!k && V9V.names().some(n => v9vKey(n) === k);
  box.innerHTML = (k && !exact ? `<button type="button" class="v9v-addrow" onclick="V9V.addTyped()">${ic('plus')}<span>Use “${v9vEsc(q.trim())}” as a new subject</span></button>` : '') +
    (list.length ? list.map((n, i) => `<label class="v9f-pick"><input type="checkbox" ${V9V.M.has(v9vKey(n)) ? 'checked' : ''} onchange="V9V.tog(${i},this.checked)"><span>${v9vEsc(n)}</span></label>`).join('') : (k ? '' : '<p class="v9h-ph">No subjects yet</p>'));
  const c = document.getElementById('v9v-cnt'); if (c) c.textContent = V9V.M.size ? V9V.M.size + ' selected' : 'None selected yet';
};
V9V.tog = (i, on) => { const n = V9V.shown[i]; if (!n) return; const k = v9vKey(n); if (on) V9V.M.set(k, n); else V9V.M.delete(k); const c = document.getElementById('v9v-cnt'); if (c) c.textContent = V9V.M.size ? V9V.M.size + ' selected' : 'None selected yet'; };
V9V.addTyped = () => {
  const el = document.getElementById('v9v-q'); if (!el) return; const t = el.value.trim(); if (!t) return;
  const n = V9V.canon(t); V9V.M.set(v9vKey(n), n); el.value = ''; V9V.draw(); el.focus();
};
V9V.open = () => {
  V9V.M = new Map(V9V.S.map(n => [v9vKey(n), n]));
  V9H.pop(`<div class="v9h-h"><b>Subjects</b><small>Start typing to see matching subjects, tick as many as you need, or type your own</small><button type="button" class="v9h-x" aria-label="Close" onclick="V9H.popClose()">${ic('x')}</button></div>
    <input id="v9v-q" placeholder="Type a subject, e.g. English, Maths, IELTS…" autocomplete="off" spellcheck="false" oninput="V9V.draw()" onkeydown="if(event.key==='Enter'){event.preventDefault();V9V.addTyped()}">
    <div class="v9v-hint">Not in the list? Press Enter to use exactly what you typed.</div>
    <div class="v9h-list" id="v9v-l"></div>
    <div class="acts"><span class="v9v-cnt" id="v9v-cnt"></span><button class="btn" type="button" onclick="V9V.M=new Map();V9V.apply()">Clear</button><button class="btn p" type="button" onclick="V9V.apply()">Done</button></div>`);
  V9V.draw();
};
V9V.apply = () => {
  const el = document.getElementById('v9v-q'), t = el && el.value.trim();
  if (t && !V9V.names().some(n => V9V.match(n, t))) { const n = V9V.canon(t); V9V.M.set(v9vKey(n), n); }   /* typed and nothing matched: keep it as typed */
  V9V.S = [...V9V.M.values()]; V9H.popClose(); V9V.chips();
};
V9V.rm = i => { V9V.S.splice(i, 1); V9V.chips(); };
V9V.chips = () => {
  const c = document.getElementById('v9v-chips'); if (!c) return;
  c.innerHTML = V9V.S.length ? V9V.S.map((n, i) => `<span class="v9h-chip">${v9vEsc(n)}<button type="button" class="v9v-rm" aria-label="Remove ${v9vEsc(n)}" onclick="event.stopPropagation();V9V.rm(${i})">×</button></span>`).join('') : '<span class="v9h-ph">Click to choose or type subjects</span>';
  const h = document.getElementById('ns-sub'); if (h) { h.value = V9V.S.join('|'); SCH.err('ns-sub', ''); }
};
/* ---------- the form ---------- */
SCH.newStuForm = () => {
  V9P.X = []; V9H.F = { subs: {}, boards: [], phones: [] }; V9V.S = []; SCH._editPend = null;
  const cls = (SCH.CLS_ORDER || []).map(c => `<option value="${v9vEsc(c)}"></option>`).join('');
  sheet('NEW STUDENT', 'Add a new student', `${note('The office receives this and approves it before the student appears in fees and invoices. Fees and payments are set by the office only.', 'info')}
    <div class="grid g2" style="margin-top:12px">${fld('Student name', '<input id="ns-n" maxlength="60" autocomplete="off">')}${fld('Guardian name', '<input id="ns-g" maxlength="60">')}
    ${fld('Contact (guardian WhatsApp)', '<input id="ns-p" inputmode="tel" placeholder="01XXXXXXXXX or +44 7700 900123"><div id="ns-ph"></div><button type="button" class="v9h-add" onclick="V9P.addX()">' + ic('plus') + 'Add another number</button>')}
    ${fld('Student Gmail', '<input id="ns-e" type="email" maxlength="80" placeholder="name@gmail.com" autocomplete="off">', 'Optional. Used for the student’s portal sign-in.')}
    ${fld('Class / level', `<input id="ns-c" list="v9v-cl" maxlength="40" placeholder="Grade 9" autocomplete="off"><datalist id="v9v-cl">${cls}</datalist>`)}
    ${fld('Start date', `<input id="ns-st" type="date" value="${TODAY}">`)}
    <div class="fld v9h-wide"><label>Board</label><div class="v9h-cb" id="v9h-bd"><div class="v9h-in" tabindex="0" role="button" aria-haspopup="listbox" onclick="V9H.bdOpen()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();V9H.bdOpen()}"><span class="v9h-chips" id="v9h-bdc"><span class="v9h-ph">Choose or type a board (optional)</span></span><svg class="v8-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></div></div></div>
    <div class="fld v9h-wide"><label>Subjects (tick one or more, or type your own)</label><div class="v9h-cb" id="v9v-sb"><div class="v9h-in" tabindex="0" role="button" aria-haspopup="listbox" onclick="V9V.open()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();V9V.open()}"><span class="v9h-chips" id="v9v-chips"></span><svg class="v8-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></div><input type="hidden" id="ns-sub"></div></div>
    <div class="fld v9h-wide"><label>Note for the office (optional)</label><textarea id="ns-x" rows="2" maxlength="300" placeholder="Anything the office should know"></textarea></div></div>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn" type="button" onclick="closeSheet()">Cancel</button><button class="btn p" type="button" id="ns-go" onclick="SCH.newStuSave()">Send to the office</button></div>`);
  V9V.chips(); V9H.bdDraw();
};
SCH.newStuSave = () => {
  const n = SCH.val('ns-n'), e = SCH.val('ns-e').toLowerCase(), pr = V9P.clean(SCH.val('ns-p'));
  let bad = SCH.err('ns-n', n.length < 3 ? 'Enter the student’s full name.' : '');
  bad = SCH.err('ns-p', !pr.ok ? pr.err : !pr.num ? 'Enter the guardian’s WhatsApp number.' : '') || bad;
  bad = SCH.err('ns-e', e && !/^[^\s@]+@gmail\.com$/.test(e) ? 'Use a Gmail address, or leave it empty.' : '') || bad;
  bad = SCH.err('ns-sub', V9V.S.length ? '' : 'Choose at least one subject, or type one.') || bad;
  const ex = V9P.many(V9P.X); if (ex.bad.length) { bad = true; toast('Extra number ' + (ex.bad[0].i + 1) + ': ' + ex.bad[0].err); const el = document.querySelectorAll('#ns-ph input')[ex.bad[0].i]; if (el) el.focus(); }
  if (bad) { const f = document.querySelector('#sheet .sc-err:not(:empty)'); if (f) { try { f.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) { } toast('Please fix the highlighted field'); } return; }
  const id0 = SCH._editPend, old = id0 && SCH.PEND.find(x => x.id === id0);
  const d = SCH.dupStu(n, pr.num, e); if (d && !(old && d === old)) { SCH.err('ns-n', 'This student is already on record' + (d.id ? ' (' + d.id + ')' : ' and waiting for approval') + '. Ask the office to add them to your class.'); return; }
  const go = document.getElementById('ns-go'); if (go) { if (go.disabled) return; go.disabled = true; }   /* no double sending */
  const rid = old ? old.id : 'NEW-' + Date.now(), subs = V9V.S.slice();
  const rec = { id: rid, name: n, guardian: SCH.val('ns-g'), phone: pr.num, phones: ex.out.filter(x => x !== pr.num), gmail: e, cls: SCH.val('ns-c') || '—', board: (V9H.F.boards || []).join(', ') || '—', subjects: subs, start: SCH.val('ns-st') || TODAY, gid: 'REQ:' + rid, by: SCH.mentor() || 'office', at: old ? old.at : TODAY, note: SCH.val('ns-x'), status: 'Pending' };
  if (old) Object.assign(old, rec); else SCH.PEND.unshift(rec);
  SCH.log(old ? 'Student request changed' : 'New student sent for approval', n + ' · ' + subs.join(', '), 'info'); SCH._editPend = null; closeSheet(); V9P.X = []; PAGES[ST.page](); toast(old ? 'Request updated' : 'Sent to the office for approval');
};
SCH.pendEdit = id => {
  const p = SCH.PEND.find(x => x.id === id); if (!p || p.status !== 'Pending' || p.by !== SCH.mentor()) return;
  SCH.newStuForm();
  const set = (i, v) => { const el = document.getElementById(i); if (el && v != null) el.value = v; };
  set('ns-n', p.name); set('ns-g', p.guardian); set('ns-p', String(p.phone || '').replace(/\D/g, '')); set('ns-e', p.gmail); set('ns-c', p.cls === '—' ? '' : p.cls); set('ns-x', p.note); set('ns-st', p.start || p.at || TODAY);
  V9H.F.boards = String(p.board || '').split(/,\s*/).filter(x => x && x !== '—'); V9H.bdDraw();
  V9V.S = (p.subjects || []).slice(); V9V.chips();
  const h = document.querySelector('#sheet h3, #sheet .sh-t'); if (h) h.textContent = 'Edit student request';
  V9P.setX(p.phones || []); SCH._editPend = id;
};
/* a request that names subjects has no class yet: it shows the subject names wherever a class name was shown */
(() => {
  const g0 = SCH.grp;
  SCH.grp = id => {
    const g = g0(id); if (g || typeof id !== 'string' || id.indexOf('REQ:') !== 0) return g;
    const p = SCH.PEND.find(x => x.id === id.slice(4)); return { id, name: p && p.subjects && p.subjects.length ? p.subjects.join(', ') : 'New class', mentor: p && p.by, stu: [], prog: '', status: 'Pending', virtual: true };
  };
})();
/* ---------- the office approves: one class per subject (an existing class of that teacher is reused) ---------- */
SCH.pendDo = (id, ok) => {
  const p = SCH.PEND.find(x => x.id === id); if (!p) return;
  if (!ok) return SCH.confirm({ kind: 'submit', title: 'Return ' + p.name + ' to the teacher?', reason: true, ok: 'Return', onOk: r => { p.status = 'Returned'; p.reply = r; SCH.log('New student returned', p.name + ' · ' + r, 'warn'); PAGES[ST.page](); } });
  const dg10 = x => String(x || '').replace(/\D/g, '').slice(-10);
  const d = STUDENTS.find(s => s.gmail && s.gmail === p.gmail) || STUDENTS.find(s => s.name.toLowerCase() === p.name.toLowerCase() && dg10(s.phone) === dg10(p.phone));
  const subs = (p.subjects || []).filter(Boolean), legacy = !subs.length && SCH.GROUPS.find(g => g.id === p.gid);
  const mine = () => SCH.GROUPS.filter(g => g.mentor === p.by && g.status !== 'Closed');
  const find = n => mine().find(g => v9vKey(g.name) === v9vKey(n) || v9vKey(progName(g.prog)) === v9vKey(n));
  const prFor = n => PROGS.find(x => v9vKey(x.name) === v9vKey(n) || v9vKey(progName(x.id)) === v9vKey(n) || v9vKey(x.subject || '') === v9vKey(n));
  const plan = subs.map(n => { const g = find(n); return { n, g, pr: prFor(n) || null }; });
  const impact = [d ? 'Uses ' + d.id + ' (a matching record exists)' : 'New Student ID, class ' + p.cls].concat(subs.length ? ['Classes: ' + plan.map(x => x.n + (x.g ? ' (existing class)' : ' (new class)')).join(', ')] : legacy ? ['Added to ' + legacy.name] : [], ['Enrolled from ' + fdate(p.start || TODAY) + ': ' + plan.map(x => x.n + ' (' + (x.pr ? money(x.pr.fee) : 'new subject, fee BDT 0 until you set it') + ')').join(', ')].concat(plan.some(x => !x.pr) ? ['New subject added to Programmes: ' + plan.filter(x => !x.pr).map(x => x.n).join(', ') + ' · set its fee in Programmes & Enrolments'] : [], p.gmail ? ['Student Portal opens for ' + p.gmail] : []));
  SCH.confirm({ kind: 'submit', title: 'Approve ' + p.name + '?', body: d ? 'A matching record exists (' + d.id + '). Approving links to it instead of making a second student.' : 'A new student record is made.', impact, ok: 'Approve', onOk: () => {
    let s = d;
    if (!s) { s = { id: 'STU-' + (1001 + FTA.n(STUDENTS, 'STU-', 1001)), name: p.name, guardian: p.guardian, phone: p.phone, cls: p.cls, board: p.board, beh: 'good', joined: p.start || TODAY, status: 'Active', notes: [{ d: TODAY, t: 'Added by ' + SCH.mName(p.by) + ' and approved by ' + (ME() || {}).name + '.' + (subs.length ? ' Subjects: ' + subs.join(', ') + '.' : '') + ' ' + (p.note || ''), by: (ME() || {}).name }], gmail: p.gmail }; STUDENTS.push(s); }
    if (p.phones && p.phones.length) s.phones = Array.from(new Set((s.phones || []).concat(p.phones)));
    const nextId = () => 'G' + (1 + Math.max(0, ...SCH.GROUPS.map(x => +(/^G(\d+)$/.exec(x.id || '') || [0, 0])[1])));
    const keep = [];
    plan.forEach(x => {
      let g = x.g; x.pr = x.pr || V9V.progFor(x.n);
      if (!g) { g = { key: x.pr ? x.pr.id + '|' + p.by + '|' : 'req|' + p.by + '|' + v9vKey(x.n), id: nextId(), prog: x.pr ? x.pr.id : '', mentor: p.by, batch: '', name: x.n, stu: [], per: 2, status: 'Active', custom: { subject: x.n, board: p.board || '', level: p.cls || '', type: 'Group', when: '' } }; SCH.GROUPS.push(g); }
      if (g.status === 'Pending') g.status = 'Active';
      if (!g.prog && x.pr) { g.prog = x.pr.id; g.key = x.pr.id + '|' + p.by + '|'; }
      if (!g.stu.includes(s.id)) g.stu.push(s.id); keep.push(g);
      if (x.pr && !ENROL.some(e => e.stu === s.id && e.prog === x.pr.id && e.mentor === p.by && !e.end)) { const st0 = p.start || TODAY; ENROL.push({ id: V8.newEnrId(), stu: s.id, prog: x.pr.id, mentor: p.by, type: x.pr.type || 'One-to-One', batch: '', start: st0, end: '', disc: 0, discEnd: '', discBy: '', classes: x.pr.classes || 8, freq: 'Monthly', status: 'Active', fees: [{ from: st0.slice(0, 7), fee: x.pr.fee, by: (ME() || {}).name, note: 'Standard fee · approved from ' + SCH.mName(p.by) + '’s request' }] }); }
    });
    try { V8.sync(s.id); } catch (e) { }
    keep.forEach(g => { if (!g.stu.includes(s.id)) g.stu.push(s.id); });   /* a subject with no programme yet keeps the student in the class */
    if (legacy) { if (legacy.status === 'Pending') legacy.status = 'Active'; if (!legacy.stu.includes(s.id)) legacy.stu.push(s.id); }
    if (p.gmail) { if (!s.gmail) s.gmail = p.gmail; V9V.portalSync(s); }
    p.status = 'Approved'; p.stuId = s.id;
    SCH.log('New student approved', s.name + ' · ' + s.id + (subs.length ? ' · ' + subs.join(', ') : ''), 'ok'); PAGES[ST.page](); toast(s.name + ' approved as ' + s.id);
  } });
};

/* ===== the mentor's "My share" card: only what is owed to the mentor, never the percentage or the pay rule ===== */
V8.myShare = function () {
  const mid = SCH.mentor(), m = MENTORS.find(x => x.id === mid); if (!m) return '';
  const R = V8.share(mid, [CUR]), tot = sum(R, r => r.t);
  const card = SCH.card('My share · ' + mlab(CUR), 'What you earn from your students this month', R.length ? `<div class="sc-list">${R.map(r => `<div class="sc-li"><div class="grow"><b>${esc(stuOf(r.stu).name)}</b><small>${esc(progName(r.prog))}${r.batch ? ' · batch' : ''}</small></div><div class="v8-myp">${r.fixed ? '<small>—</small>' : `<b>${money(r.t)}</b><small>this month</small>`}</div></div>`).join('')}</div><div class="v8-mytot"><span>Your earning this month so far</span><b>${money(tot)}</b></div>` : SCH.empty('No approved invoices for your students this month yet.'));
  const MZx = window.MZ; return card + (MZx && MZx.on && MZx.on() && ST.role === 'Mentor' && mid ? MZx.myPayCard(mid) : '');
};

/* ===== the office's own student form: same typeahead, English-academy suggestions, and any typed subject is accepted ===== */
V9H.sbOpen = () => {
  const F = V9H.F, custom = F.custom || [], progKeys = new Set(PROGS.map(p => v9vKey(p.name)));
  const extra = V9V.names().filter(n => !progKeys.has(v9vKey(n)) && !custom.some(c => v9vKey(c) === v9vKey(n)));
  const row = (v, label, sub, on, n) => `<label class="v9f-pick" data-n="${v9vEsc(n.toLowerCase())}"><input type="checkbox" value="${v9vEsc(v)}" ${on ? 'checked' : ''}><span>${v9vEsc(label)}${sub ? `<small>${v9vEsc(sub)}</small>` : ''}</span></label>`;
  V9H.pop(`<div class="v9h-h"><b>Subjects</b><small>Start typing to see matches, tick every subject this student will take, or type your own</small><button type="button" class="v9h-x" aria-label="Close" onclick="V9H.popClose()">${ic('x')}</button></div>
    <input id="v9h-sq" placeholder="Type a subject, e.g. IGCSE Physics, A Level, IELTS…" autocomplete="off" spellcheck="false" oninput="V9H.sbFilter(this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();V9H.sbAddTyped()}">
    <div class="v9v-hint">Not in the list? Press Enter to use exactly what you typed. A subject with no programme is saved on the student; add its fee later in Programmes &amp; Enrolments.</div>
    <div id="v9h-sadd"></div>
    <div class="v9h-list" id="v9h-sbl">${custom.map(c => row('c:' + c, c, 'New subject · no fee yet', true, c)).join('')}${PROGS.filter(p => p.status !== 'Archived').map(p => row(p.id, p.name, (p.type || '') + ' · ' + money(p.fee) + ' a month', V9H.F.subs[p.id], p.name)).join('')}${extra.map(n => row('c:' + n, n, 'No fee yet', false, n)).join('')}</div>
    <div class="acts"><button class="btn" type="button" onclick="V9H.popClose()">Cancel</button><button class="btn p" type="button" onclick="V9H.sbApply()">Done</button></div>`);
};
V9H.sbFilter = q => {
  const k = v9vKey(q);
  document.querySelectorAll('#v9h-sbl .v9f-pick').forEach(l => { l.hidden = !!k && !V9V.match(l.dataset.n, k); });
  const exact = [...document.querySelectorAll('#v9h-sbl .v9f-pick')].some(l => v9vKey(l.dataset.n) === k), a = document.getElementById('v9h-sadd');
  if (a) a.innerHTML = k && !exact ? `<button type="button" class="v9v-addrow" onclick="V9H.sbAddTyped()">${ic('plus')}<span>Use “${v9vEsc(q.trim())}” as a new subject</span></button>` : '';
};
V9H.sbAddTyped = () => {
  const el = document.getElementById('v9h-sq'); if (!el) return; const t = el.value.trim().replace(/\s+/g, ' ').slice(0, 60); if (!t) return;
  const hit = [...document.querySelectorAll('#v9h-sbl .v9f-pick')].find(l => v9vKey(l.dataset.n) === v9vKey(t));
  if (hit) { hit.querySelector('input').checked = true; hit.hidden = false; } else document.getElementById('v9h-sbl').insertAdjacentHTML('afterbegin', `<label class="v9f-pick" data-n="${v9vEsc(t.toLowerCase())}"><input type="checkbox" value="c:${v9vEsc(t)}" checked><span>${v9vEsc(t)}<small>New subject · no fee yet</small></span></label>`);
  el.value = ''; V9H.sbFilter(''); el.focus();
};
V9H.sbApply = () => {
  const el = document.getElementById('v9h-sq'), t = el && el.value.trim();
  if (t && ![...document.querySelectorAll('#v9h-sbl .v9f-pick')].some(l => V9V.match(l.dataset.n, t))) V9H.sbAddTyped();
  const on = [...document.querySelectorAll('#v9h-sbl input:checked')].map(i => i.value), S = {}, C = [];
  on.forEach(v => { if (v.indexOf('c:') === 0) C.push(v.slice(2)); else S[v] = V9H.F.subs[v] || ''; });
  V9H.F.subs = S; V9H.F.custom = C; V9H.popClose(); V9H.sbDraw();
};
V9V._sbDraw = V9H.sbDraw;
V9H.sbDraw = () => {
  V9V._sbDraw();
  const F = V9H.F, C = (F && F.custom) || [], chips = document.querySelector('#v9h-sb .v9h-chips'), el = document.getElementById('v9h-sl'); if (!chips || !C.length) return;
  if (chips.querySelector('.v9h-ph')) chips.innerHTML = '';
  chips.insertAdjacentHTML('beforeend', C.map(c => `<span class="v9h-chip">${v9vEsc(c)}</span>`).join(''));
  if (el) el.insertAdjacentHTML('beforeend', C.map((c, i) => `<div class="v9h-sr"><div class="grow"><b>${v9vEsc(c)}</b><small>New subject · no fee yet. Add a programme later to start billing.</small></div><button type="button" class="v9h-x" aria-label="Remove ${v9vEsc(c)}" onclick="V9H.F.custom.splice(${i},1);V9H.sbDraw()">${ic('x')}</button></div>`).join(''));
};
V9V._save2 = saveStudent;
saveStudent = function () {
  const custom = V9H.F && V9H.F.custom ? V9H.F.custom.slice() : [], n0 = STUDENTS.length, isNew = SCH.NEW() && V9H.F && document.getElementById('v9h-sb');
  V9V._save2.apply(this, arguments);
  if (!isNew || !custom.length || STUDENTS.length === n0) return;
  const s = STUDENTS[STUDENTS.length - 1]; s.subjects = custom;
  (s.notes = s.notes || []).push({ d: TODAY, t: 'Subjects without a programme yet: ' + custom.join(', ') + '. Add a programme and fee in Programmes & Enrolments to start billing.', by: (ME() || {}).name });
  log('Custom subjects noted', s.name + ' · ' + s.id, custom.join(', ')); render(); toast('Saved. ' + custom.join(', ') + ' has no fee yet.');
};

/* sample build only: two private mentor <-> student chats so the office can try reading, writing, editing and removing */
if (window.FTA_MODE === 'demo') {
  window.addEventListener('load', () => setTimeout(() => {
    try {
      FTA.MSG = FTA.MSG || []; if (FTA.MSG.some(x => /^dm:/.test(x.room || ''))) return;
      const mk = (mid, n) => { const g = SCH.GROUPS.find(x => x.mentor === mid && (x.stu || []).length > n); return g && [mid, g.stu[n]]; };
      [[mk('MEN-01', 0), ['Hello! Did you finish today’s grammar worksheet?', 'Yes sir, I have done it. Can I send a photo?', 'Please do, I will check it tonight.']], [mk('MEN-02', 0), ['Reminder: algebra test on Saturday.', 'Thank you sir, I will revise tonight.']]].forEach(([pair, lines]) => {
        if (!pair) return; const room = 'dm:' + pair.slice().sort().join('|'); const t0 = Date.now() - 3600e3;
        lines.forEach((text, i) => FTA.MSG.push({ id: 'DEMO-' + room + i, room, gid: '', by: pair[i % 2], name: '', role: i % 2 ? 'Student' : 'Mentor', text, at: new Date(t0 + i * 240e3).toISOString() }));
      });
      if (typeof PAGES !== 'undefined' && ST && /chat/.test(ST.page || '')) PAGES[ST.page]();
    } catch (e) { }
  }, 600));
}

/* ---- Enrol form: Student and Programme become type-ahead boxes (same feel as the subject boxes) ---- */
V9V.combo = (sel, custom) => {
  if (!sel || sel.dataset.v9c) return; sel.dataset.v9c = '1'; sel.style.display = 'none';
  const wrap = document.createElement('div'); wrap.className = 'v9v-cb';
  const inp = document.createElement('input'); inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.placeholder = custom ? 'Type or choose, e.g. IGCSE Physics' : 'Type a name or ID';
  const dd = document.createElement('div'); dd.className = 'v9v-dd'; dd.hidden = true;
  wrap.append(inp, dd); sel.parentNode.insertBefore(wrap, sel.nextSibling);
  const items = () => [...sel.options].filter(o => o.value !== '__new').map(o => ({ v: o.value, t: o.textContent }));
  const cur = () => { const o = sel.options[sel.selectedIndex]; return o ? o.textContent : ''; };
  inp.value = cur();
  const pick = (v, t) => { sel.value = v; inp.value = t; dd.hidden = true; sel.dispatchEvent(new Event('change', { bubbles: true })); };
  const draw = () => {
    const q = inp.value.trim(), l = items().filter(x => !q || V9V.match(x.t, q)).slice(0, 40), exact = items().some(x => v9vKey(x.t) === v9vKey(q));
    dd.innerHTML = (custom && q && !exact ? '<button type="button" class="v9v-add" data-new="1">+ Use “' + v9vEsc(q) + '” as a new ' + (sel.dataset.noun || 'programme') + '</button>' : '') + l.map((x, i) => '<button type="button" data-i="' + i + '">' + v9vEsc(x.t) + '</button>').join('') || '<p class="v9h-ph">No match</p>';
    dd.hidden = false; dd._l = l;
  };
  const useNew = () => {
    const q = inp.value.trim(); if (!q) return; let o = sel.querySelector('option[value="__new"]');
    if (!o) { o = document.createElement('option'); o.value = '__new'; sel.appendChild(o); } o.textContent = V9V.canon ? V9V.canon(q) : q; sel.value = '__new'; inp.value = o.textContent; dd.hidden = true;
  };
  inp.addEventListener('focus', () => { inp.select(); draw(); }); inp.addEventListener('input', draw);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const f = dd._l && dd._l[0]; if (f && v9vKey(f.t).startsWith(v9vKey(inp.value.trim()))) pick(f.v, f.t); else if (custom) useNew(); else if (f) pick(f.v, f.t); } if (e.key === 'Escape') dd.hidden = true; });
  dd.addEventListener('mousedown', e => { e.preventDefault(); const b = e.target.closest('button'); if (!b) return; if (b.dataset.new) useNew(); else { const x = dd._l[+b.dataset.i]; if (x) pick(x.v, x.t); } });
  inp.addEventListener('blur', () => setTimeout(() => { dd.hidden = true; const q = inp.value.trim(), x = items().find(i => v9vKey(i.t) === v9vKey(q)); if (x) { if (sel.value !== x.v) pick(x.v, x.t); } else if (custom && q) useNew(); else inp.value = cur(); }, 120));
};
(() => {
  const ef = V8.enrForm; V8.enrForm = function (id) { const r = ef.apply(this, arguments); if (!id) { V9V.combo(document.getElementById('ef-s'), false); V9V.combo(document.getElementById('ef-p'), true); } return r; };
  const es = V8.enrSave; V8.enrSave = function (id) {
    const s = document.getElementById('ef-p');
    if (!id && s && s.value === '__new') {   /* a programme typed in by hand: create it, then enrol as usual */
      const name = s.options[s.selectedIndex].textContent.trim(); let p = PROGS.find(x => v9vKey(x.name) === v9vKey(name));
      if (!p) { p = { id: 'PRG-' + String(FTA.n(PROGS, 'PRG-') + 1).padStart(2, '0'), name, fee: 0, cycle: 'Monthly', subject: name, board: '', level: '', type: 'One-to-One', classes: 8, minutes: 60, desc: '', status: 'Active', custom: [] }; PROGS.push(p); log('Programme added', p.name, p.id + ' · from the enrol form'); }
      const o = document.createElement('option'); o.value = p.id; o.textContent = p.name; s.appendChild(o); s.value = p.id;
    }
    return es.apply(this, arguments);
  };
})();


/* A Gmail on a student must also open the Student Portal (that is what lets the student sign in).
   Called when the office approves a teacher's new student and when the office edits a student. */
V9V.portalSync = s => {
  try {
    const e = String(s.gmail || '').trim().toLowerCase(); if (!/^[^\s@]+@gmail\.com$/.test(e) || !SCH.SPORT) return;
    const p = SCH.portal(s.id);
    if (p) { if (p.gmail !== e && !SCH.SPORT.some(x => x.gmail === e && x !== p)) { p.gmail = e; SCH.log('Student portal Gmail updated', s.name + ' · ' + e, 'ok'); } return; }
    if (SCH.SPORT.some(x => x.gmail === e)) return;   /* already used by another student: nothing to open */
    SCH.SPORT.push({ stu: s.id, gmail: e, status: 'Active', by: (ME() || {}).name, role: ST.role, at: TODAY, last: '' });
    SCH.log('Student portal opened', s.name + ' · ' + e, 'ok');
  } catch (x) { }
};


/* ---- delete a subject from a student (Owner / Admin) ---- */
V9V.subjChain = id => { let c = ENROL.find(x => x.id === id); while (c && c.prev && ENROL.find(x => x.id === c.prev)) c = ENROL.find(x => x.id === c.prev); const out = []; while (c) { out.push(c); c = c.next ? ENROL.find(x => x.id === c.next) : null; } return out; };
V9V.subjDelCore = id => {   /* the removal itself; used by the office button and by an approved teacher request */
  const e = ENROL.find(x => x.id === id); if (!e) return { ok: false, msg: 'This subject is already gone' };
  const ch = V9V.subjChain(id), ids = ch.map(x => x.id), sid = e.stu, name = progName(e.prog), s = stuOf(sid);
  const invs = INVOICES.filter(i => i.stu === sid && (i.items || []).some(it => ids.includes(it.enr)));
  const paid = invs.filter(i => invPaid(i) > 0);
  if (paid.length) return { ok: false, msg: 'Money was already received for ' + name + ' (' + paid.map(i => mlab(i.month)).join(', ') + '). Use Change status → Withdrawn instead, so the accounts stay correct.' };
  invs.forEach(i => { if (i.items.every(it => ids.includes(it.enr))) INVOICES.splice(INVOICES.indexOf(i), 1); else i.items = i.items.filter(it => !ids.includes(it.enr)); });
  ids.forEach(x => ENROL.splice(ENROL.findIndex(y => y.id === x), 1));
  SCH.GROUPS.forEach(g => { if (g.prog === e.prog && g.mentor === e.mentor && !ENROL.some(y => y.stu === sid && y.prog === e.prog && y.mentor === e.mentor)) { const i = g.stu.indexOf(sid); if (i > -1) g.stu.splice(i, 1); } });
  try { V8.sync(sid); } catch (x) { }
  try { if (typeof movements === 'function') MOVES = movements(); } catch (x) { }
  log('Subject deleted', s.name + ' · ' + name, ch.length + ' period(s)');
  return { ok: true, name, sid, sname: s.name };
};
V9V.subjDel = id => {
  const e = ENROL.find(x => x.id === id); if (!e) return;
  if (typeof V9J === 'undefined' || !V9J.boss()) { toast('Only the Owner or an Admin can delete a subject'); return; }
  const ch = V9V.subjChain(id), ids = ch.map(x => x.id), sid = e.stu, name = progName(e.prog), s = stuOf(sid);
  const invs = INVOICES.filter(i => i.stu === sid && (i.items || []).some(it => ids.includes(it.enr)));
  const paid = invs.filter(i => invPaid(i) > 0);
  if (paid.length) { toast('Money was already received for ' + name + ' (' + paid.map(i => mlab(i.month)).join(', ') + '). Use Change status → Withdrawn instead, so the accounts stay correct.'); return; }
  const gone = invs.filter(i => i.items.every(it => ids.includes(it.enr)));
  SCH.confirm({ kind: 'delete', title: 'Delete ' + esc(name) + ' for ' + esc(s.name) + '?', body: 'The subject is removed from this student completely. This cannot be undone.', impact: [ch.length + ' enrolment period' + (ch.length > 1 ? 's' : '') + ' removed', gone.length ? gone.length + ' unpaid invoice' + (gone.length > 1 ? 's' : '') + ' removed (' + gone.map(i => mlab(i.month)).join(', ') + ')' : 'No invoice is affected', invs.length - gone.length ? 'This subject’s line is taken off ' + (invs.length - gone.length) + ' other invoice(s)' : 'Removed from the teacher’s class list', 'Nothing was paid for this subject'].filter(Boolean), ok: 'Delete subject', onOk: () => {
    const r = V9V.subjDelCore(id); if (!r.ok) { toast(r.msg); return; }
    closeSheet(); render(); stuView(sid, 'sub'); toast(name + ' deleted for ' + s.name);
  } });
};


/* ---- a programme for a subject typed by hand (fee BDT 0 until the office sets it) ---- */
V9V.progFor = name => {
  const nm = V9V.canon ? V9V.canon(String(name).trim()) : String(name).trim();
  let p = PROGS.find(x => v9vKey(x.name) === v9vKey(nm));
  if (!p) { p = { id: 'PRG-' + String(FTA.n(PROGS, 'PRG-') + 1).padStart(2, '0'), name: nm, fee: 0, cycle: 'Monthly', subject: nm, board: '', level: '', type: 'One-to-One', classes: 8, minutes: 60, desc: '', status: 'Active', custom: [] }; PROGS.push(p); log('Programme added', p.name, p.id + ' · typed in by a teacher request · fee to be set'); }
  return p;
};

/* ---- teachers: every subject change is a request the office approves (add, change status, remove) ---- */
V8.direct = () => ST.role !== 'Mentor';
try { SCH.MODS = SCH.MODS.filter(m => m[0] !== 'subjdirect'); } catch (e) { }
(() => {
  const _add = V8.subjAdd;
  V8.subjAdd = sid => {
    if (ST.role !== 'Mentor') return _add(sid);
    const have = ENROL.filter(e => e.stu === sid && V8.enLive(e)).map(e => e.prog), list = PROGS.filter(p => p.status !== 'Archived' && !have.includes(p.id));
    sheet('ADD A SUBJECT', esc(stuOf(sid).name), `${note('This goes to the office. They approve it and set the fee. Type to search, or write a subject that is not in the list.', 'info', 'info')}${fld('Subject', `<select id="sa-p">${opts(list.map(p => [p.id, p.name]))}</select>`)}${fld('Start month', `<select id="sa-m">${opts([CUR, nextM(CUR)].map(m => [m, mlab(m)]), nextM(CUR))}</select>`)}${fld('Note for the office', '<input id="sa-n" placeholder="e.g. Guardian asked for extra Maths support">')}
      <div class="row" style="justify-content:flex-end;gap:8px;margin-top:14px">${SCH.btn('Cancel', `V8.tpSubj('${sid}')`)}${SCH.btn('Send to the office', `V8.subjAddSave('${sid}')`, { cls: 'p', icon: 'send' })}</div>`);
    const sel = document.getElementById('sa-p'); if (sel) { sel.dataset.noun = 'subject'; V9V.combo(sel, true); const i = sel.parentNode.querySelector('.v9v-cb input'); if (i) { i.value = ''; sel.selectedIndex = -1; i.placeholder = 'Type or choose a subject'; } }
  };
  const _sas = V8.subjAddSave;
  V8.subjAddSave = sid => {
    const sel = document.getElementById('sa-p');
    if (ST.role === 'Mentor' && sel && sel.value === '__new') {
      const nm = (sel.options[sel.selectedIndex] || {}).textContent || '';
      if (nm.trim().length < 2) { toast('Write the subject name'); return; }
      V8.SREQ.push({ id: V9V.srId(), by: SCH.mentor(), sid, kind: 'add', prog: '', custom: nm.trim(), M: SCH.val('sa-m'), note: SCH.val('sa-n'), status: 'Pending', at: SCH.nowStamp() });
      log('Subject requested', stuOf(sid).name, nm.trim()); V8.tpSubj(sid); render(); toast('Sent to the office'); return;
    }
    if (ST.role === 'Mentor' && sel && !sel.value) { toast('Choose or write a subject'); return; }
    return _sas(sid);
  };
  const _rt = V8.reqText;
  V8.reqText = r => r.kind === 'add' && !r.prog && r.custom ? 'add ' + r.custom + ' (new subject) from ' + mlab(r.M) : r.kind === 'del' ? 'remove ' + (r.pname || progName((ENROL.find(e => e.id === r.en) || {}).prog)) : _rt(r);
  const _sd = V8.sreqDo;
  V8.sreqDo = function (id, ok) {
    const r = V8.SREQ.find(x => x.id === id);
    if (r && r.status === 'Pending' && ST.role !== 'Mentor' && SCH.can('stusubj', 'p')) {
      if (r.kind === 'add' && !r.prog && r.custom && ok) r.prog = V9V.progFor(r.custom).id;
      if (r.kind === 'del') {
        const done = st => { r.status = st; r.done = SCH.nowStamp(); r.doneBy = V8.me().name; };
        if (!ok) { done('Declined'); log('Subject request declined', stuOf(r.sid).name, V8.reqText(r)); render(); toast('Declined'); return; }
        const res = V9V.subjDelCore(r.en); if (!res.ok) { toast(res.msg); return; }
        done('Approved'); render(); toast(res.name + ' removed for ' + res.sname); return;
      }
    }
    return _sd.apply(this, arguments);
  };
})();
V9V.subjAskDel = en => {
  const e = ENROL.find(x => x.id === en); if (!e || ST.role !== 'Mentor') return; const name = progName(e.prog);
  if (V8.SREQ.some(r => r.kind === 'del' && r.en === en && r.status === 'Pending')) { toast('Already sent to the office'); return; }
  sheet('REMOVE A SUBJECT', esc(stuOf(e.stu).name) + ' · ' + esc(name), `${note('The office checks this first. If money was already received for the subject, they will withdraw it instead of deleting it.', 'info')}${fld('Reason', '<input id="sd-r" placeholder="e.g. Added by mistake, student left this subject">')}
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:14px">${SCH.btn('Cancel', `V8.tpSubj('${e.stu}')`)}${SCH.btn('Send to the office', `V9V.subjAskDelSave('${en}')`, { cls: 'p bad', icon: 'send' })}</div>`);
};
V9V.subjAskDelSave = en => {
  const e = ENROL.find(x => x.id === en), r = SCH.val('sd-r'); if (!e) return; if (SCH.err('sd-r', r.length < 3 ? 'Write a short reason.' : '')) return;
  V8.SREQ.push({ id: V9V.srId(), by: SCH.mentor(), sid: e.stu, kind: 'del', en, pname: progName(e.prog), note: r, status: 'Pending', at: SCH.nowStamp() });
  log('Subject removal requested', stuOf(e.stu).name, progName(e.prog)); V8.tpSubj(e.stu); render(); toast('Sent to the office');
};

V9V.srId = () => 'SR-' + (1 + Math.max(0, ...V8.SREQ.map(r => +((/^SR-(\d+)/.exec(r.id || '') || [0, 0])[1])))) + '-' + (((ME() || {}).mentor || 'X').replace(/\D/g, '') || 'X') + Math.random().toString(36).slice(2, 6);

/* =====================================================================
   V9W · data integrity: one subject per student and teacher, every class list in step with the enrolments
   - guards: a student can never get the same subject twice from the same teacher (whatever the programme id)
   - repair: duplicates with no money are removed, a missing class membership is added; nothing with money is ever touched
   - runs for the Owner / Admin whenever the data changes (after a change is confirmed, and when the data loads)
   ===================================================================== */
const V9W = window.V9W = { last: { removed: [], added: [], blocked: [] }, sig: '' };
V9W.live = e => !e.next && (!e.end || e.end.slice(0, 7) >= CUR);
V9W.pk = e => v9vKey(progName(e.prog)) + '|' + (e.mentor || '') + '|' + (e.batch || '');
V9W.has = (sid, prog, mentor, batch) => ENROL.some(e => e.stu === sid && V9W.live(e) && V9W.pk(e) === V9W.pk({ prog, mentor, batch }));
V9W.dupes = () => {
  const m = new Map();
  ENROL.filter(V9W.live).forEach(e => { const k = e.stu + '#' + V9W.pk(e); (m.get(k) || m.set(k, []).get(k)).push(e); });
  return [...m.values()].filter(a => a.length > 1);
};
V9W.money = e => { const ids = V9V.subjChain(e.id).map(x => x.id); return INVOICES.filter(i => i.stu === e.stu && (i.items || []).some(it => ids.includes(it.enr))); };
V9W.fix = () => {
  const out = { removed: [], added: [], blocked: [] };
  V9W.dupes().forEach(set => {
    const rank = e => { const inv = V9W.money(e); return [inv.some(i => invPaid(i) > 0) ? 0 : 1, inv.some(i => i.status === 'Approved') ? 0 : 1, e.start || '', e.id]; };
    set.sort((a, b) => { const x = rank(a), y = rank(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1; return 0; });
    set.slice(1).forEach(e => {
      const name = progName(e.prog), who = (stuOf(e.stu) || {}).name || e.stu, r = V9V.subjDelCore(e.id);
      if (r.ok) out.removed.push(who + ' · ' + name); else out.blocked.push(who + ' · ' + name + ' (money already received on both copies)');
    });
  });
  ENROL.filter(e => V9W.live(e) && V8.billed(V8.enStatus(e))).forEach(e => {
    let g = SCH.GROUPS.find(x => x.prog === e.prog && x.mentor === e.mentor && (x.batch || '') === (e.batch || '') && x.status !== 'Closed');
    if (!g) { g = { key: e.prog + '|' + e.mentor + '|' + (e.batch || ''), id: 'G' + (1 + FTA.n(SCH.GROUPS, 'G')), prog: e.prog, mentor: e.mentor, batch: e.batch || '', name: progName(e.prog).replace(/ · .*$/, ''), stu: [], per: e.batch ? 2 : 4, status: 'Active' }; SCH.GROUPS.push(g); }
    if (!g.stu.includes(e.stu)) { g.stu.push(e.stu); out.added.push((stuOf(e.stu) || {}).name + ' → ' + g.name); }
  });
  /* a student a teacher added (older approval) who ended up in none of the teacher's classes: put him back in the class the teacher chose, once */
  SCH.PEND.filter(p => p.status === 'Approved' && p.stuId && p.gid && !p.healed).forEach(p => {
    const g = SCH.GROUPS.find(x => x.id === p.gid && x.mentor === p.by && x.status !== 'Closed'); p.healed = true;
    if (!g || SCH.GROUPS.some(x => x.mentor === p.by && x.stu.includes(p.stuId)) || ENROL.some(e => e.stu === p.stuId && e.mentor === p.by)) return;
    g.stu.push(p.stuId); out.added.push(((stuOf(p.stuId) || {}).name || p.stuId) + ' → ' + g.name);
  });
  V9W.last = out; return out;
};
V9W.run = () => {
  if (ST.role !== 'Owner' && !(typeof V9J !== 'undefined' && V9J.boss && V9J.boss())) return;
  const sig = [ENROL.length, SCH.GROUPS.length, INVOICES.length, STUDENTS.length, SCH.GROUPS.reduce((n, g) => n + g.stu.length, 0)].join('|');
  if (sig === V9W.sig) return;
  const r = V9W.fix(); V9W.sig = [ENROL.length, SCH.GROUPS.length, INVOICES.length, STUDENTS.length, SCH.GROUPS.reduce((n, g) => n + g.stu.length, 0)].join('|');
  if (r.removed.length || r.added.length) { log('Data check', (r.removed.length ? r.removed.length + ' duplicate subject(s) removed' : '') + (r.added.length ? (r.removed.length ? ', ' : '') + r.added.length + ' class list(s) completed' : ''), r.removed.concat(r.added).join('; ')); setTimeout(() => toast('Data check: ' + (r.removed.length ? r.removed.length + ' duplicate subject removed' : '') + (r.added.length ? (r.removed.length ? ', ' : '') + r.added.length + ' class list completed' : '')), 300); }
};
(() => {
  const r0 = render; render = function () { try { V9W.run(); } catch (e) { } return r0.apply(this, arguments); };
  const a0 = V8.addEnrol;
  V8.addEnrol = function (sid, pid, mid, M, why) {
    if (V9W.has(sid, pid, mid, '')) { toast(stuOf(sid).name + ' already has ' + progName(pid) + ' with ' + menName(mid)); return; }
    return a0.apply(this, arguments);
  };
  const sd = V8.sreqDo;
  V8.sreqDo = function (id, ok) {
    const r = V8.SREQ.find(x => x.id === id);
    if (r && ok && r.status === 'Pending' && r.kind === 'add') {
      const pr = r.prog ? PROGS.find(p => p.id === r.prog) : r.custom ? PROGS.find(p => v9vKey(p.name) === v9vKey(V9V.canon ? V9V.canon(r.custom) : r.custom)) : null;
      if (pr && V9W.has(r.sid, pr.id, r.by, '')) { r.status = 'Declined'; r.done = SCH.nowStamp(); r.doneBy = V8.me().name; r.reply = 'Student already has this subject'; log('Subject request closed', stuOf(r.sid).name, 'already has ' + pr.name); render(); toast(stuOf(r.sid).name + ' already has ' + pr.name + ' · request closed'); return; }
    }
    return sd.apply(this, arguments);
  };
  const g0 = PAGES['ac-portals'];
  if (g0) PAGES['ac-portals'] = function () { const o = g0.apply(this, arguments), b = V9W.last.blocked; if (b && b.length) { const pg = document.querySelector('#view .page'); if (pg) pg.insertAdjacentHTML('afterbegin', note('<b>Needs a look:</b> ' + b.map(esc).join(' · ') + '. Withdraw the extra one from the student profile.', 'warn')); } return o; };
})();
