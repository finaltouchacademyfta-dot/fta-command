/* =====================================================================
   FTA · v9fs — Free slots
   Each teacher adds the weekly windows when they are willing to teach (day, from, to).
   The routine's classes are taken out of those windows, so the office sees at once:
     · how many hours of each teacher's offer are already filled with classes
     · how many are still free, and exactly when
   A teacher adds and removes their own windows on My Routine; the office sees every teacher
   under Attendance → Free slots, and can find a teacher who is free at a given day and time.
   Windows are saved on the teacher's own profile record (field `freeSlots`), so they sync like the rest.
   ===================================================================== */
const V9FS = window.V9FS = { F: { q: '', only: '', fd: 'Sat', ft: '', fl: 45, open: {} } };

V9FS.D7 = () => (SCH.DAYS7 && SCH.DAYS7.length ? SCH.DAYS7 : ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
V9FS.dayName = d => (SCH.DAYL && SCH.DAYL[d]) || d;
V9FS.m = t => { const x = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return x ? +x[1] * 60 + +x[2] : 0; };
V9FS.hm = n => { n = Math.max(0, Math.round(n)); const h = Math.floor(n / 60), m = n % 60; return (h ? h + 'h' : '') + (h && m ? ' ' : '') + (m || !h ? m + 'm' : ''); };
V9FS.t12 = n => { n = ((Math.round(n) % 1440) + 1440) % 1440; let h = Math.floor(n / 60); const m = n % 60, ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + ':' + String(m).padStart(2, '0') + ' ' + ap; };
V9FS.me = () => { try { return ST.role === 'Mentor' ? SCH.mentor() : ''; } catch (e) { return ''; } };
V9FS.can = mid => ST.role === 'Mentor' ? mid === V9FS.me() : (ST.role !== 'Student' && ST.role !== 'Viewer' && SCH.can('rout', 'e'));
V9FS.slots = m => Array.isArray(m && m.freeSlots) ? m.freeSlots.filter(x => x && x.d && x.s && x.e && V9FS.m(x.s) < V9FS.m(x.e)) : [];

V9FS.merge = list => { const a = list.filter(x => x[1] > x[0]).sort((p, q) => p[0] - q[0]), out = []; a.forEach(x => { const l = out[out.length - 1]; if (l && x[0] <= l[1]) l[1] = Math.max(l[1], x[1]); else out.push([x[0], x[1]]); }); return out; };
V9FS.minus = (win, busy) => { const out = []; win.forEach(w => { let s = w[0]; busy.forEach(b => { if (b[1] <= s || b[0] >= w[1]) return; if (b[0] > s) out.push([s, b[0]]); s = Math.max(s, b[1]); }); if (s < w[1]) out.push([s, w[1]]); }); return out; };

/* one teacher, one day: offered windows, classes and what is left */
V9FS.day = (m, d) => {
  const win = V9FS.merge(V9FS.slots(m).filter(x => x.d === d).map(x => [V9FS.m(x.s), V9FS.m(x.e)]));
  const cls = (SCH.RT || []).filter(e => e.mentor === m.id && e.day === d && e.start && e.end).map(e => ({ e, a: V9FS.m(e.start), b: V9FS.m(e.end) })).sort((p, q) => p.a - q.a);
  const busy = V9FS.merge(cls.map(c => [c.a, c.b]));
  const free = V9FS.minus(win, busy);
  const sum = L => L.reduce((t, x) => t + (x[1] - x[0]), 0);
  const inWin = sum(win) - sum(free);
  return { d, win, cls, free, offered: sum(win), filled: inWin, left: sum(free) };
};
V9FS.week = m => {
  const days = V9FS.D7().map(d => V9FS.day(m, d));
  const T = days.reduce((t, x) => ({ offered: t.offered + x.offered, filled: t.filled + x.filled, left: t.left + x.left, cls: t.cls + x.cls.length, gaps: t.gaps + x.free.length }), { offered: 0, filled: 0, left: 0, cls: 0, gaps: 0 });
  return { days, T, n: V9FS.slots(m).length };
};

V9FS.bar = x => {
  const pc = n => (n / 1440 * 100).toFixed(2) + '%', w = (a, b) => ((b - a) / 1440 * 100).toFixed(2) + '%';
  return `<div class="fs-bar" role="img" aria-label="${esc(V9FS.dayName(x.d))}: ${esc(V9FS.hm(x.left))} free, ${x.cls.length} sessions">${x.win.map(r => `<i class="fs-w" style="left:${pc(r[0])};width:${w(r[0], r[1])}"></i>`).join('')}${x.cls.map(c => `<i class="fs-c" title="${esc(SCH.rtTitle ? SCH.rtTitle(c.e) : 'Class')} · ${esc(V9FS.t12(c.a))}–${esc(V9FS.t12(c.b))}" style="left:${pc(c.a)};width:${w(c.a, c.b)}"></i>`).join('')}</div>`;
};
V9FS.axis = () => `<div class="fs-axis" aria-hidden="true">${[0, 3, 6, 9, 12, 15, 18, 21].map(h => `<span style="left:${(h / 24 * 100).toFixed(2)}%">${h === 0 ? '12 AM' : h === 12 ? '12 PM' : (h % 12) + (h < 12 ? ' AM' : ' PM')}</span>`).join('')}</div>`;

V9FS.chart = (m, edit) => {
  const W = V9FS.week(m);
  const rows = W.days.map(x => {
    const has = x.offered || x.cls.length;
    return `<div class="fs-row"><div class="fs-d">${esc(V9FS.dayName(x.d).slice(0, 3))}</div><div class="fs-g">${V9FS.bar(x)}${x.free.length ? `<div class="fs-fr"><span>Free</span>${x.free.map(r => `<em>${esc(V9FS.t12(r[0]))} – ${esc(V9FS.t12(r[1]))} <small>${esc(V9FS.hm(r[1] - r[0]))}</small></em>`).join('')}</div>` : (x.offered ? '<div class="fs-fr"><span>Free</span><em class="fs-none">Fully booked</em></div>' : '<div class="fs-fr"><span></span><em class="fs-none">' + (has ? 'Booked only, no free slot offered' : 'No slot offered') + '</em></div>')}</div><div class="fs-s">${x.offered ? `<b>${esc(V9FS.hm(x.left))}</b> left<small>${esc(V9FS.hm(x.filled))} booked</small>` : (x.cls.length ? `<small>${x.cls.length} ${x.cls.length === 1 ? 'session' : 'sessions'}</small>` : '')}</div>${edit ? `<div class="fs-x">${V9FS.slots(m).filter(s => s.d === x.d).map(s => `<button type="button" class="fs-chip" onclick="V9FS.del('${m.id}','${esc(s.id)}')" aria-label="Remove ${esc(V9FS.t12(V9FS.m(s.s)))} to ${esc(V9FS.t12(V9FS.m(s.e)))}">${esc(V9FS.t12(V9FS.m(s.s)))} – ${esc(V9FS.t12(V9FS.m(s.e)))} ${ic('x')}</button>`).join('')}</div>` : ''}</div>`;
  }).join('');
  return `<div class="fs-legend"><span><i class="fs-lg c"></i>Class</span><span><i class="fs-lg w"></i>Free to teach</span></div>${V9FS.axis()}${rows}`;
};

V9FS.form = mid => `<form class="fs-add" onsubmit="event.preventDefault();V9FS.add('${mid}',this)"><label>Day<select name="d">${opts([['*', 'Every day']].concat(V9FS.D7().map(d => [d, V9FS.dayName(d)])), 'Sat')}</select></label><label>From<input type="time" name="s" value="16:00" required></label><label>To<input type="time" name="e" value="22:00" required></label><button class="btn p" type="submit">${ic('plus')}Add free slot</button></form>`;

V9FS.add = (mid, f) => {
  const m = MENTORS.find(x => x.id === mid); if (!m || !V9FS.can(mid)) { toast('You cannot change this teacher’s slots'); return; }
  const d = f.d.value, s = f.s.value, e = f.e.value;
  if (!s || !e || V9FS.m(s) >= V9FS.m(e)) { toast('“To” must be later than “From”'); return; }
  const days = d === '*' ? V9FS.D7().filter(x => x !== 'Fri') : [d], cur = V9FS.slots(m).slice();
  days.forEach(x => { if (!cur.some(c => c.d === x && c.s === s && c.e === e)) cur.push({ id: 'FS' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) + x, d: x, s, e }); });
  m.freeSlots = cur;
  try { log('Free slots', m.name, 'Added ' + (d === '*' ? 'Sat–Thu' : V9FS.dayName(d)) + ' ' + V9FS.t12(V9FS.m(s)) + ' – ' + V9FS.t12(V9FS.m(e))); } catch (x) { }
  toast('Free slot added'); V9FS.redraw();
};
V9FS.del = (mid, id) => {
  const m = MENTORS.find(x => x.id === mid); if (!m || !V9FS.can(mid)) { toast('You cannot change this teacher’s slots'); return; }
  m.freeSlots = V9FS.slots(m).filter(x => x.id !== id); toast('Free slot removed'); V9FS.redraw();
};
V9FS.redraw = () => { const p = ST.page; if (PAGES[p]) PAGES[p](); };

/* the teacher's own block, on My Routine */
V9FS.mine = () => {
  const mid = V9FS.me(), m = MENTORS.find(x => x.id === mid); if (!m) return '';
  const W = V9FS.week(m), none = !W.n;
  return `<div class="card fs-mine"><div class="ch"><div><h2>My free slots</h2><p>Add the days and times you are happy to teach. Your classes are taken out of them, so the office can see what is still free.</p></div></div>
  ${V9FS.form(mid)}
  ${none ? SCH.empty('No free slots yet. Add the times you can teach, for example Saturday 4:00 PM to 10:00 PM.') : `<div class="fs-sum"><div><small>Offered</small><b>${esc(V9FS.hm(W.T.offered))}</b></div><div><small>Booked</small><b>${esc(V9FS.hm(W.T.filled))}</b></div><div><small>Still free</small><b>${esc(V9FS.hm(W.T.left))}</b></div></div>${V9FS.chart(m, true)}`}</div>`;
};

/* the office: every teacher */
V9FS.find = () => {
  const F = V9FS.F, t = F.ft ? V9FS.m(F.ft) : null, L = F.fl;
  if (t == null || !F.ft) return '';
  const hits = MENTORS.filter(m => m.status !== 'Inactive').filter(m => V9FS.day(m, F.fd).free.some(r => r[0] <= t && t + L <= r[1]));
  return `<div class="fs-hit"><b>${hits.length ? dg(hits.length) + (hits.length === 1 ? ' teacher is' : ' teachers are') + ' free' : 'No teacher is free'}</b> on ${esc(V9FS.dayName(F.fd))} at ${esc(V9FS.t12(t))} for ${L} min${hits.length ? ': ' + hits.map(m => `<button type="button" class="fs-lk" onclick="V9FS.F.open['${m.id}']=true;V9FS.F.q='${esc(m.name).replace(/'/g, '')}';PAGES['ac-slots']()">${esc(m.name)}</button>`).join(', ') : '. Try another time or duration.'}</div>`;
};

V9FS.page = () => {
  const F = V9FS.F, q = F.q.trim().toLowerCase();
  const all = MENTORS.filter(m => m.status !== 'Inactive').map(m => ({ m, W: V9FS.week(m) }));
  const list = all.filter(r => (!q || (r.m.name + ' ' + r.m.id).toLowerCase().includes(q)) && (F.only !== 'free' || r.W.T.left > 0) && (F.only !== 'none' || !r.W.n));
  list.sort((a, b) => b.W.T.left - a.W.T.left || a.m.name.localeCompare(b.m.name));
  const T = all.reduce((t, r) => ({ off: t.off + r.W.T.offered, fill: t.fill + r.W.T.filled, left: t.left + r.W.T.left, set: t.set + (r.W.n ? 1 : 0) }), { off: 0, fill: 0, left: 0, set: 0 });
  const k = (l, b, s) => `<div class="v9at-k"><small>${l}</small><b>${b}</b><em>${s}</em></div>`;
  const ks = `<div class="v9at-ks fs-ks">${k('Teachers', dg(all.length), dg(T.set) + ' added slots')}${k('Offered / week', esc(V9FS.hm(T.off)), 'all teachers together')}${k('Booked', esc(V9FS.hm(T.fill)), T.off ? Math.round(T.fill / T.off * 100) + '% of offered' : '—')}${k('Still free', esc(V9FS.hm(T.left)), 'can take new students')}</div>`;
  const find = `<div class="card flat fs-find"><div class="fbar">${fld('Find a free teacher: day', `<select onchange="V9FS.F.fd=this.value;PAGES['ac-slots']()">${opts(V9FS.D7().map(d => [d, V9FS.dayName(d)]), F.fd)}</select>`)}${fld('Time', `<input type="time" value="${esc(F.ft)}" onchange="V9FS.F.ft=this.value;PAGES['ac-slots']()">`)}${fld('Class length', `<select onchange="V9FS.F.fl=+this.value;PAGES['ac-slots']()">${opts([[30, '30 min'], [45, '45 min'], [60, '1 hour'], [90, '1.5 hours'], [120, '2 hours']], F.fl)}</select>`)}</div>${V9FS.find()}</div>`;
  const bar = `<div class="card flat v9at-f"><div class="fbar">${fld('Search', `<input type="search" id="fs-q" placeholder="Teacher name or ID" value="${esc(F.q)}" oninput="V9FS.F.q=this.value;clearTimeout(V9FS.t);V9FS.t=setTimeout(()=>{PAGES['ac-slots']();var i=document.getElementById('fs-q');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},350)">`)}${fld('Show', `<select onchange="V9FS.F.only=this.value;PAGES['ac-slots']()">${opts([['', 'All teachers'], ['free', 'With free time'], ['none', 'No slots added']], F.only)}</select>`)}</div></div>`;
  const cards = list.length ? list.map(r => {
    const open = !!F.open[r.m.id] || list.length === 1, W = r.W, can = V9FS.can(r.m.id);
    return `<div class="card fs-t ${open ? 'is-open' : ''}"><button type="button" class="fs-th" aria-expanded="${open}" onclick="V9FS.F.open['${r.m.id}']=${!open};PAGES['ac-slots']()"><span class="fs-nm"><b>${esc(r.m.name)}</b><small>${esc(r.m.id)}</small></span><span class="fs-tags">${W.n ? `<span class="pill p-ok">${dg(W.n)} ${W.n === 1 ? 'slot' : 'slots'}</span>` : '<span class="pill p-n">No slots added</span>'}<span class="pill p-n">${dg(W.T.cls)} ${W.T.cls === 1 ? 'session' : 'sessions'}</span></span><span class="fs-left">${W.n ? `<b>${esc(V9FS.hm(W.T.left))}</b> left <small>/ week</small>` : ''}</span><span class="fs-ar">${ic('chev')}</span></button>${open ? `<div class="fs-tb">${can ? V9FS.form(r.m.id) : ''}${W.n || W.T.cls ? V9FS.chart(r.m, can) : SCH.empty('This teacher has not added free slots yet.')}</div>` : ''}</div>`;
  }).join('') : SCH.empty('No teacher matches.');
  SCH.page('', 'Each teacher’s free time, booked time, and who is free when', `${ks}${V9FS.askPanel()}${find}${bar}<div class="fs-list">${cards}</div>`);
};
V9FS.chips = () => {
  const tabs = [['stu', 'Students'], ['day', 'Day view'], ['month', 'Month view'], ['men', 'Teacher view'], ['fs', 'Free slots']].concat(typeof V9A !== 'undefined' && V9A.can && V9A.can() ? [['log', 'Log']] : []);
  return `<div class="chips" role="tablist" style="margin-bottom:14px">${tabs.map(t => `<button type="button" role="tab" class="${t[0] === 'fs' ? 'on' : ''}" onclick="${t[0] === 'fs' ? "go('ac-slots')" : `SCH.OS.attView='${t[0]}';go('ac-att')`}">${t[1]}</button>`).join('')}</div>`;
};

/* the teacher's own page, and the office list, each in the menu */
V9FS.myPage = () => {
  const m = MENTORS.find(x => x.id === V9FS.me());
  SCH.page('', 'Tell the office when you can teach. Your classes are taken out, and what is left is your free time.', m ? V9FS.mine() : SCH.empty('Your teacher profile was not found. Ask the office.'));
};
V9FS.nudge = () => {
  const m = MENTORS.find(x => x.id === V9FS.me()); if (!m || V9FS.slots(m).length) return '';
  return `<div class="card fs-nudge" role="region" aria-label="Free slots"><div><b>Add your free slots</b><p>Tell the office on which days and times you can teach. It takes one minute and helps place new students with you.</p></div><button class="btn p" type="button" onclick="go('tp-slots')">${ic('plus')}Add free slots</button></div>`;
};
PAGES['ac-slots'] = () => V9FS.page();
PAGES['tp-slots'] = () => V9FS.myPage();
(() => {
  const a0 = PAGES['ac-att'];
  PAGES['ac-att'] = function () {
    if (SCH.OS.attView === 'fs') SCH.OS.attView = 'stu';
    const r = a0.apply(this, arguments);
    const c = document.querySelector('#view .chips');
    if (ST.role !== 'Mentor' && ST.role !== 'Student' && c && !c.querySelector('[data-fs]') && ![...c.children].some(x => /^Free slots$/.test(x.textContent.trim()))) {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('data-fs', ''); b.textContent = 'Free slots'; b.onclick = () => go('ac-slots');
      const log = [...c.children].find(x => /^Log$/.test(x.textContent.trim())); c.insertBefore(b, log || null);
    }
    return r;
  };
  const h0 = PAGES['tp-home'];
  PAGES['tp-home'] = function () {
    const r = h0.apply(this, arguments);
    try { const pg = document.querySelector('#view .page'); if (pg && ST.role === 'Mentor' && !pg.querySelector('.fs-nudge')) { const n = V9FS.nudge(); if (n) pg.insertAdjacentHTML('afterbegin', n); } } catch (e) { console.warn('[FTA] free slots nudge', e); }
    return r;
  };
})();

/* ---------- reminders: how a teacher is asked to fill in their slots ---------- */
V9FS.pending = () => MENTORS.filter(m => m.status !== 'Inactive' && !V9FS.slots(m).length);
V9FS.ask = m => `Assalamu alaikum ${m.name}. Please add your weekly free slots in the FTA app (menu: My free slots). Choose the days and times you can teach. It takes one minute, and the office uses it to place new students with you. Thank you.`;
V9FS.wa = id => { const m = MENTORS.find(x => x.id === id); if (!m) return; if (!m.phone) { toast('This teacher has no phone number saved'); return; } window.open(waLink(m.phone, V9FS.ask(m)), '_blank', 'noopener'); };
V9FS.copy = id => { const m = MENTORS.find(x => x.id === id); if (!m) return; try { navigator.clipboard.writeText(V9FS.ask(m)).then(() => toast('Message copied'), () => toast('Could not copy')); } catch (e) { toast('Could not copy'); } };
V9FS.askPanel = () => {
  const P = V9FS.pending(); if (!P.length) return '';
  return `<div class="card fs-ask"><div class="ch"><div><h2>${dg(P.length)} ${P.length === 1 ? 'teacher has' : 'teachers have'} not added slots</h2><p>They also see a reminder in the app each day until they do</p></div></div>${P.map(m => `<div class="fs-ar"><span><b>${esc(m.name)}</b><small>${esc(m.id)}</small></span><span class="fs-aa"><button class="btn" type="button" onclick="V9FS.wa('${m.id}')">${ic('chat')}WhatsApp</button><button class="btn" type="button" onclick="V9FS.copy('${m.id}')">Copy message</button></span></div>`).join('')}</div>`;
};
V9FS.dayKey = () => 'fta.fs.snooze.' + V9FS.me();
V9FS.snoozed = () => { try { return localStorage.getItem(V9FS.dayKey()) === String(TODAY); } catch (e) { return false; } };
V9FS.later = () => { try { localStorage.setItem(V9FS.dayKey(), String(TODAY)); } catch (e) { } closeSheet(); };
V9FS.popup = () => {
  sheet('NEW · FREE SLOTS', 'Add your free slots',
    `<p style="line-height:1.6;margin:0 0 16px">The office needs to know when you can teach, so new students are placed at times that suit you. Choose the days and times you are free. It takes one minute.</p><div class="fs-pa"><button class="btn p" type="button" onclick="go('tp-slots')">${ic('plus')}Add free slots</button><button class="btn" type="button" onclick="V9FS.later()">Remind me tomorrow</button></div>`);
};
V9FS.strip = () => {
  const m = MENTORS.find(x => x.id === V9FS.me()); if (!m || V9FS.slots(m).length) return '';
  return `<button type="button" class="fs-strip" onclick="go('tp-slots')">${ic('clock')}<span><b>Your free slots are missing.</b> Tap to add them.</span>${ic('arrow')}</button>`;
};
(() => {
  const r0 = render;
  render = function () {
    const r = r0.apply(this, arguments);
    try {
      if (ST.role === 'Mentor' && ST.page !== 'tp-slots') {
        const pg = document.querySelector('#view .page'), st = V9FS.strip();
        if (pg && st && !pg.querySelector('.fs-strip')) pg.insertAdjacentHTML('afterbegin', st);
        if (st && !V9FS.shown && !V9FS.snoozed() && $('#ov').hidden) { V9FS.shown = true; setTimeout(() => { if ($('#ov').hidden && ST.role === 'Mentor') V9FS.popup(); }, 600); }
      }
    } catch (e) { console.warn('[FTA] free slots reminder', e); }
    return r;
  };
  const n0 = notifs;
  notifs = function () {
    const N = n0.apply(this, arguments) || [];
    try {
      if (ST.role === 'Mentor' && V9FS.strip()) N.unshift({ k: 'warn', i: 'clock', t: 'Add your free slots', d: 'Tell the office when you can teach', go: "go('tp-slots')" });
      else if (['Owner', 'Admin', 'Junior Admin'].includes(ST.role)) { const P = V9FS.pending(); if (P.length && MENTORS.length) N.push({ k: 'info', i: 'clock', t: P.length + (P.length === 1 ? ' teacher has' : ' teachers have') + ' not added free slots', d: P.map(m => m.name).slice(0, 3).join(', '), go: "go('ac-slots')" }); }
    } catch (e) { console.warn('[FTA] free slots notif', e); }
    return N;
  };
})();
