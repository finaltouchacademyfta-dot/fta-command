/* =====================================================================
   FTA · v9at — Attendance → "Students" view
   Every student of every class on the routine, for the chosen month (or one day):
     · what the mentor marked: Present, Late, Absent or Leave
     · or, when the mentor has not sent anything, a plain "No update" so the office sees it at once
     · a class the mentor reported as not held, or a mentor on approved leave, is named as such
   Two lists: "By class" (one card per class, newest day first) and "By student" (totals per student).
   The office can open the class from here to fill it in, and remind the mentor on WhatsApp.
   Also: the Attendance page never goes blank. If the edit screen points at a class that no longer
   exists (merged or removed) it returns to this list instead of showing "Nothing here yet".
   Nothing is written to any record by this view; it only reads.
   ===================================================================== */
const V9AT = window.V9AT = { F: { m: '', d: '', men: '', st: '', q: '', tab: 'cls', n: 40 }, seen: false };

V9AT.ST = { P: ['Present', 'ok'], L: ['Late', 'warn'], A: ['Absent', 'bad'], E: ['Leave', 'info'] };
V9AT.can = () => ST.role !== 'Mentor' && ST.role !== 'Student';
V9AT.canEdit = () => V9AT.can() && SCH.can('att', 'e');
V9AT.arr = v => Array.isArray(v) ? v : [];
V9AT.mins = t => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : null; };
V9AT.nowM = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
V9AT.menName = id => { try { return SCH.mName(id); } catch (e) { return id || '—'; } };

V9AT.days = m => {
  const first = m + '-01', last = mEnd(m), end = last > TODAY ? TODAY : last, out = [];
  if (first > TODAY) return out;
  for (let d = first, n = 0; d <= end && n < 40; d = addDays(d, 1), n++) out.push(d);
  return out;
};

/* one record per class on one day: scheduled on the routine, or marked without being scheduled */
V9AT.item = (gid, day, e) => {
  const g = SCH.grp(gid), key = gid + '|' + day, rec = SCH.ATT[key] || null, x = (SCH.ATTX && SCH.ATTX[key]) || {};
  if (!g && !rec) return null;
  const men = (e && e.mentor) || (g && g.mentor) || '';
  const leave = V9AT.arr(SCH.LEAVE).find(l => l.mentor === men && l.date === day && !['Returned', 'Rejected', 'Declined'].includes(l.status) && (!l.gid || l.gid === gid));
  const start = e ? V9AT.mins(e.start) : null, end = e ? V9AT.mins(e.end) : null;
  let state;
  if (x.held === 'Not held') state = 'notheld';
  else if (rec) state = 'updated';
  else if (leave) state = 'leave';
  else if (day === TODAY && (end != null ? V9AT.nowM() < end : start != null && V9AT.nowM() < start)) state = 'upcoming';
  else state = 'none';
  const marks = (rec && rec.marks) || {}, ids = [];
  V9AT.arr(e && e.stu).concat(V9AT.arr(g && g.stu), Object.keys(marks)).forEach(id => { if (id && !ids.includes(id) && stuOf(id)) ids.push(id); });
  const why = x.why || {}, notes = (rec && rec.notes) || {};
  const students = ids.map(id => ({ id, s: stuOf(id), v: marks[id] || '', note: notes[id] || why[id] || '' }));
  return { key, gid, day, g: g || { name: gid, mentor: men, stu: [] }, men, start: e ? e.start : '', end: e ? e.end : '', extra: !e, rec, x, state, leave, students };
};

V9AT.build = () => {
  const F = V9AT.F, days = F.d ? (F.d <= TODAY ? [F.d] : []) : V9AT.days(F.m), out = [];
  days.forEach(day => {
    const seen = {};
    let sched = []; try { sched = V9AT.arr(SCH.rtDay(day)).filter(e => e && e.gid); } catch (e) { sched = []; }
    sched.forEach(e => {
      const key = e.gid + '|' + day;
      if (seen[key]) { const it = seen[key]; V9AT.arr(e.stu).forEach(id => { if (stuOf(id) && !it.students.some(z => z.id === id)) it.students.push({ id, s: stuOf(id), v: (it.rec && it.rec.marks[id]) || '', note: '' }); }); return; }
      const it = V9AT.item(e.gid, day, e); if (it) { seen[key] = it; out.push(it); }
    });
    Object.keys(SCH.ATT).forEach(key => {
      const p = key.split('|'); if (p[1] !== day || seen[key]) return;
      const it = V9AT.item(p[0], day, null); if (it) { seen[key] = it; out.push(it); }
    });
  });
  return out.sort((a, b) => b.day.localeCompare(a.day) || (a.start || '99').localeCompare(b.start || '99') || a.g.name.localeCompare(b.g.name));
};

/* what to say about one student in one class */
V9AT.label = (it, z) => {
  if (z.v && V9AT.ST[z.v]) return { t: V9AT.ST[z.v][0], k: z.v };
  if (it.state === 'notheld') return { t: 'Session not held', k: 'nh' };
  if (it.state === 'leave') return { t: 'Mentor on leave', k: 'nh' };
  if (it.state === 'upcoming') return { t: 'Class not over yet', k: 'nh' };
  if (it.state === 'none') return { t: 'Mentor did not update', k: 'none' };
  return { t: 'Not marked', k: 'none' };
};
V9AT.match = (it, z) => {
  const F = V9AT.F, q = F.q.trim().toLowerCase();
  if (F.men && it.men !== F.men) return false;
  if (q && !((z.s.name || '') + ' ' + z.id + ' ' + it.g.name + ' ' + V9AT.menName(it.men)).toLowerCase().includes(q)) return false;
  if (F.st) { const l = V9AT.label(it, z); if (F.st === 'none' ? l.k !== 'none' : l.k !== F.st) return false; }
  return true;
};

V9AT.stats = items => {
  const S = { cls: 0, upd: 0, none: 0, P: 0, L: 0, A: 0, E: 0, nm: 0 };
  items.forEach(it => {
    if (it.state === 'upcoming') return;
    S.cls++; if (it.state === 'updated' || it.state === 'notheld') S.upd++; if (it.state === 'none') S.none++;
    it.students.forEach(z => { if (z.v && S[z.v] != null) S[z.v]++; else if (it.state === 'updated') S.nm++; });
  });
  return S;
};

V9AT.set = (k, v) => { V9AT.F[k] = v; V9AT.F.n = 40; if (k === 'm') V9AT.F.d = ''; PAGES['ac-att'](); };
V9AT.more = () => { V9AT.F.n += 40; PAGES['ac-att'](); };
V9AT.open = (gid, d) => { SCH.OS.attView = 'edit'; SCH.TS.gid = gid; SCH.TS.date = d; SCH.TS.draft = null; PAGES['ac-att'](); };

V9AT.remind = (men, gid, d) => {
  const m = MENTORS.find(x => x.id === men), g = SCH.grp(gid); if (!m || !m.phone) { toast('This mentor has no phone number saved'); return; }
  const t = 'Assalamu Alaikum ' + m.name + '. Please update the attendance for ' + (g ? g.name : 'your class') + ' on ' + SCH.fmtD(d) + ' in your Mentor Portal. Final Touch Academy';
  window.open(waLink(m.phone, t), '_blank', 'noopener');
};

V9AT.stateMeta = it => {
  const x = it.x || {};
  if (it.state === 'updated') return { k: 'ok', t: 'Updated', s: (it.rec && it.rec.at ? esc(it.rec.at) : '') + (it.rec && it.rec.by ? ' · ' + esc(it.rec.by) : '') };
  if (it.state === 'notheld') return { k: 'warn', t: 'Session not held', s: esc(x.heldWhy || 'No reason given') };
  if (it.state === 'leave') return { k: 'info', t: 'Mentor on leave', s: esc((it.leave && it.leave.reason) || 'Approved leave') };
  if (it.state === 'upcoming') return { k: 'n', t: 'Class not over yet', s: 'The mentor can still update' };
  return { k: 'bad', t: 'Mentor did not update', s: 'Class time is over and nothing was sent' };
};

V9AT.chip = (it, z) => {
  const l = V9AT.label(it, z);
  return `<span class="v9at-p k-${l.k}" title="${esc((z.s.name || '') + ' · ' + l.t + (z.note ? ' · ' + z.note : ''))}"><b>${esc(z.s.name || z.id)}</b><i>${esc(l.t)}${z.note ? ' · ' + esc(z.note) : ''}</i></span>`;
};

V9AT.classCard = it => {
  const M = V9AT.stateMeta(it), zs = it.students.filter(z => V9AT.match(it, z)), can = V9AT.canEdit();
  const time = it.start ? `${esc(it.start)}${it.end ? '–' + esc(it.end) : ''}` : 'Not on the routine';
  const act = can && it.state !== 'upcoming' ? `<button class="btn s" type="button" onclick="V9AT.open('${it.gid}','${it.day}')">${it.rec ? 'Edit' : 'Fill in'}</button>` : '';
  const rem = V9AT.can() && it.state === 'none' ? `<button class="btn s" type="button" onclick="V9AT.remind('${it.men}','${it.gid}','${it.day}')">${ic('wa')}Remind</button>` : '';
  return `<div class="v9at-c st-${it.state}"><div class="v9at-h"><div class="v9at-t"><b>${esc(it.g.name)}</b><small>${esc(V9AT.menName(it.men))} · ${time}</small></div><div class="v9at-s"><span class="v9at-st k-${M.k}">${esc(M.t)}</span>${M.s ? `<small>${M.s}</small>` : ''}</div><div class="v9at-a">${rem}${act}</div></div>
  <div class="v9at-ps">${zs.length ? zs.map(z => V9AT.chip(it, z)).join('') : `<span class="v9at-e">${it.students.length ? 'No student matches the filter' : 'No student is assigned to this session'}</span>`}</div></div>`;
};

V9AT.byStudent = items => {
  const by = {};
  items.forEach(it => {
    if (it.state === 'upcoming') return;
    it.students.forEach(z => {
      const o = by[z.id] || (by[z.id] = { id: z.id, s: z.s, P: 0, L: 0, A: 0, E: 0, none: 0, nh: 0, rows: [] });
      const l = V9AT.label(it, z);
      if (V9AT.ST[z.v]) o[z.v]++; else if (l.k === 'none') o.none++; else o.nh++;
      o.rows.push({ it, z, l });
    });
  });
  const q = V9AT.F.q.trim().toLowerCase();
  return Object.values(by).filter(o => (!q || (o.s.name + ' ' + o.id).toLowerCase().includes(q)) && (!V9AT.F.men || o.rows.some(r => r.it.men === V9AT.F.men)) && (!V9AT.F.st || o.rows.some(r => (V9AT.F.st === 'none' ? r.l.k === 'none' : r.l.k === V9AT.F.st))))
    .map(o => { const t = o.P + o.L + o.A; return Object.assign(o, { t, pc: t ? Math.round((o.P + o.L) / t * 100) : null }); })
    .sort((a, b) => b.none - a.none || (a.pc == null) - (b.pc == null) || (a.pc || 0) - (b.pc || 0) || (a.s.name || '').localeCompare(b.s.name || ''));
};

V9AT.stuSheet = sid => {
  const items = V9AT.build(), o = V9AT.byStudent(items).find(x => x.id === sid) || { s: stuOf(sid) || { name: sid }, rows: [], P: 0, L: 0, A: 0, E: 0, none: 0 };
  const per = V9AT.F.d ? SCH.fmtD(V9AT.F.d) : mlab(V9AT.F.m);
  sheet('ATTENDANCE · ' + per.toUpperCase(), esc(o.s.name || sid), `<div class="v9at-ks sm"><div><small>Present</small><b>${dg(o.P)}</b></div><div><small>Late</small><b>${dg(o.L)}</b></div><div><small>Absent</small><b class="bad">${dg(o.A)}</b></div><div><small>Leave</small><b>${dg(o.E)}</b></div><div><small>No update</small><b class="${o.none ? 'bad' : ''}">${dg(o.none)}</b></div></div>
  ${o.rows.length ? `<div class="v9at-sl">${o.rows.map(r => `<div class="v9at-r"><span>${esc(SCH.fmtD(r.it.day))}</span><span><b>${esc(r.it.g.name)}</b><small>${esc(V9AT.menName(r.it.men))}</small></span><span class="v9at-p k-${r.l.k}"><i>${esc(r.l.t)}</i></span></div>`).join('')}</div>` : '<p class="sub">No sessions were found for this student in this period.</p>'}`, true);
};

V9AT.page = () => {
  const F = V9AT.F; if (!F.m) F.m = (SCH.OS && SCH.OS.attM) || CUR;
  const items = V9AT.build(), S = V9AT.stats(items), men = MENTORS.filter(m => m.status !== 'Inactive').map(m => [m.id, m.name]);
  const tabs = [['stu', 'Students'], ['day', 'Day view'], ['month', 'Month view'], ['men', 'Teacher view'], ['fs', 'Free slots']].concat(typeof V9A !== 'undefined' && V9A.can && V9A.can() ? [['log', 'Log']] : []);
  const chips = `<div class="chips" role="tablist" style="margin-bottom:14px">${tabs.map(t => `<button type="button" role="tab" class="${t[0] === 'stu' ? 'on' : ''}" onclick="${t[0] === 'fs' ? "go('ac-slots')" : `SCH.OS.attView='${t[0]}';PAGES['ac-att']()`}">${t[1]}</button>`).join('')}</div>`;
  const k = (cls, label, big, sub) => `<div class="v9at-k ${cls}"><small>${label}</small><b>${big}</b><em>${sub}</em></div>`;
  const filt = `<div class="card flat v9at-f"><div class="fbar">${fld('Month', SCH.ym('v9at-m', F.m, "V9AT.set('m',v)"))}${fld('Day (optional)', `<input type="date" value="${esc(F.d)}" max="${TODAY}" onchange="V9AT.set('d',this.value)">`)}${fld('Mentor', `<select onchange="V9AT.set('men',this.value)">${opts([['', 'All mentors']].concat(men), F.men)}</select>`)}${fld('Show', `<select onchange="V9AT.set('st',this.value)">${opts([['', 'Everything'], ['P', 'Present'], ['L', 'Late'], ['A', 'Absent'], ['E', 'Leave'], ['none', 'No update']], F.st)}</select>`)}${fld('Search', `<input type="search" placeholder="Student, subject or mentor" value="${esc(F.q)}" oninput="V9AT.F.q=this.value;clearTimeout(V9AT.t);V9AT.t=setTimeout(()=>{V9AT.F.n=40;PAGES['ac-att']();var i=document.getElementById('v9at-q');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},350)" id="v9at-q">`)}</div></div>`;
  const ks = `<div class="v9at-ks">${k('', 'Sessions', dg(S.cls), 'on the routine or marked')}${k(S.none ? 'warn' : 'ok', 'Mentor updated', dg(S.upd) + ' / ' + dg(S.cls), S.none ? dg(S.none) + ' still waiting' : 'all sessions reported')}${k(S.none ? 'bad' : 'ok', 'Mentor did not update', dg(S.none), 'sessions with nothing sent')}${k('ok', 'Present', dg(S.P + S.L), S.L ? dg(S.L) + ' late' : 'students')}${k(S.A ? 'bad' : '', 'Absent', dg(S.A), 'marks of absent')}${k('', 'Leave', dg(S.E), 'marks of leave')}</div>`;
  const sub = `<div class="va-tabs" role="tablist"><button type="button" role="tab" class="${F.tab === 'cls' ? 'on' : ''}" onclick="V9AT.set('tab','cls')">By session</button><button type="button" role="tab" class="${F.tab === 'stu' ? 'on' : ''}" onclick="V9AT.set('tab','stu')">By student</button></div>`;
  let body;
  if (F.tab === 'stu') {
    const R = V9AT.byStudent(items);
    body = R.length ? table([{ h: 'Student', c: 'ttl', f: o => person(o.s.name || o.id, o.id) }, { h: 'Present', r: 1, f: o => dg(o.P + o.L) }, { h: 'Absent', r: 1, f: o => o.A ? `<b style="color:var(--bad)">${dg(o.A)}</b>` : dg(0) }, { h: 'Leave', r: 1, f: o => dg(o.E) }, { h: 'No update', r: 1, f: o => o.none ? `<b style="color:var(--bad)">${dg(o.none)}</b>` : dg(0) }, { h: 'Rate', f: o => o.pc == null ? '—' : `<div style="min-width:110px"><b class="num" style="color:var(--${SCH.tone(o.pc)})">${o.pc}%</b>${SCH.bar(o.pc, SCH.tone(o.pc))}</div>` }], R, { cards: false, click: o => `V9AT.stuSheet('${o.id}')`, empty: 'No student matches.' })
      : SCH.empty('No attendance or classes found for these filters.');
  } else {
    const shown = items.filter(it => {
      if (F.men && it.men !== F.men) return false;
      if (!F.st && !F.q) return true;
      if (F.st === 'none' && it.state === 'none' && !F.q) return true;
      return it.students.some(z => V9AT.match(it, z));
    });
    const vis = shown.slice(0, F.n), days = [];
    vis.forEach(it => { let d = days[days.length - 1]; if (!d || d.day !== it.day) days.push(d = { day: it.day, a: [] }); d.a.push(it); });
    body = vis.length ? `<div class="v9at-list">${days.map(d => { const none = d.a.filter(x => x.state === 'none').length; return `<div class="v9at-d"><div class="v9at-dh"><span>${ic('cal')}${esc(SCH.longDay(d.day).slice(0, 3))}, ${esc(SCH.fmtD(d.day))}</span><em>${dg(d.a.length)} ${d.a.length === 1 ? 'session' : 'sessions'}${none ? ' · <b>' + dg(none) + ' no update</b>' : ''}</em></div>${d.a.map(V9AT.classCard).join('')}</div>`; }).join('')}</div>${shown.length > vis.length ? `<div style="text-align:center;margin-top:12px">${SCH.btn('Show more (' + dg(shown.length - vis.length) + ' left)', 'V9AT.more()', { cls: 's' })}</div>` : ''}`
      : SCH.empty(F.d && F.d > TODAY ? 'That day has not come yet.' : 'No sessions or attendance found for these filters. Sessions appear here from the routine; each mentor’s entry shows as soon as it is sent.');
  }
  SCH.page('', '', `${chips}${ks}${filt}${sub}${body}`);
  const cy = document.querySelector('#view .v9at-f .sc-ym'); if (cy) cy.setAttribute('data-v9at', '1');
};

/* join the Attendance page: the new tab, a safe edit screen, and "Students" first */
(() => {
  const p0 = PAGES['ac-att'];
  PAGES['ac-att'] = function () {
    if (!V9AT.can()) return p0.apply(this, arguments);
    if (!V9AT.seen) { V9AT.seen = true; if (!SCH.OS.attView || SCH.OS.attView === 'day') SCH.OS.attView = 'stu'; }
    if (SCH.OS.attView === 'edit' && !(SCH.TS.gid && SCH.grp(SCH.TS.gid))) { SCH.OS.attView = 'stu'; SCH.TS.draft = null; }
    if (SCH.OS.attView === 'stu') return V9AT.page();
    const r = p0.apply(this, arguments);
    const t = document.querySelector('#view .chips');
    if (t && !t.querySelector('[data-stu]')) t.insertAdjacentHTML('afterbegin', `<button type="button" role="tab" data-stu onclick="SCH.OS.attView='stu';PAGES['ac-att']()">Students</button>`);
    return r;
  };
})();
