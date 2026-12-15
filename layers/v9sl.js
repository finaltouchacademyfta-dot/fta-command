/* =====================================================================
   FTA · v9sl — Salary List, mentor by mentor, month by month
   Same idea as QIT's salary desk:
     · pick a MONTH from one drop-down and a MENTOR from another
     · All mentors: one clean table for that month (payable, paid, due, status)
     · One mentor: pay rule, fees billed, salary, what was paid, what is due, the students behind the
       number (fee, mentor share, academy net), bonus / deduction, every payment with Edit / Reverse,
       and a month-by-month history. Salary certificate and statement are one tap away.
   It reads Mentor Payroll and the salary payments that already exist and changes nothing by itself:
   paying, editing and reversing use the same forms as before, so Accounts stay correct.
   The old table used a sticky header that repainted late while scrolling (the "glitch"); this page has none.
   ===================================================================== */
const V9SL = window.V9SL = { F: { men: 'All', m: '' } };

V9SL.num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
V9SL.run = m => PAYROLL[m] || { items: [], status: '' };
V9SL.item = (m, men) => V9SL.run(m).items.find(i => i.mentor === men) || null;
V9SL.net = it => it ? (it.net != null ? V9SL.num(it.net) : V9SL.num(it.gross) + V9SL.num(it.bonus) - V9SL.num(it.deduct)) : 0;
V9SL.paid = (m, men) => { try { return V9SL.num(prPaid(m, men)); } catch (e) { return PRPAY.filter(p => p.month === m && p.mentor === men && !p.void).reduce((a, p) => a + V9SL.num(p.amt), 0); } };
V9SL.ed = () => ST.role === 'Owner' || SCH.can('salary', 'e');
V9SL.months = () => { const s = new Set(Object.keys(PAYROLL)); s.add(CUR); return [...s].sort().reverse(); };
V9SL.prev = m => { const y = +m.slice(0, 4), k = +m.slice(5, 7); return k === 1 ? (y - 1) + '-12' : y + '-' + String(k - 1).padStart(2, '0'); };
V9SL.next = m => { try { return nextM(m); } catch (e) { const y = +m.slice(0, 4), k = +m.slice(5, 7); return k === 12 ? (y + 1) + '-01' : y + '-' + String(k + 1).padStart(2, '0'); } };
V9SL.unset = m => !!m && ['fixed', 'per_student', 'per_class', 'pct_fee', 'pct_collection'].includes(m.model) && !(V9SL.num(m.rate) > 0);
V9SL.rule = m => { try { return V8.rule(m); } catch (e) { return (typeof MODELS !== 'undefined' && MODELS[m.model]) || m.model || '—'; } };
V9SL.start = () => { const ms = V9SL.months(); if (!V9SL.F.m || !ms.includes(V9SL.F.m)) { const p = V9SL.prev(CUR); V9SL.F.m = ms.includes(p) ? p : CUR; } return V9SL.F.m; };
V9SL.mlabel = m => mlab(m) + ' · paid in ' + mlab(V9SL.next(m));

V9SL.status = (m, men) => {
  const it = V9SL.item(m, men), net = V9SL.net(it), paid = V9SL.paid(m, men), st = V9SL.run(m).status;
  if (!it || net <= 0) return paid > 0 ? { t: 'Paid', k: 'p-ok' } : { t: it ? 'No salary' : 'Not in payroll', k: '' };
  if (paid >= net) return { t: 'Paid', k: 'p-ok' };
  if (paid > 0) return { t: 'Part paid', k: 'p-warn' };
  if (['Approved', 'Partially Paid', 'Paid'].includes(st)) return { t: 'To pay', k: 'p-warn' };
  return { t: 'Payroll ' + (st || 'draft').toLowerCase(), k: 'p-info' };
};

V9SL.set = (k, v) => { V9SL.F[k] = v; PAGES['mn-salary'](); };
V9SL.pick = id => { V9SL.F.men = id; try { SCH.SL.men = id; } catch (e) { } PAGES['mn-salary'](); window.scrollTo({ top: 0 }); };
V9SL.pay = (m, men) => {
  if (!V9SL.ed()) { toast('You do not have permission to record salary payments'); return; }
  if (typeof MZ !== 'undefined' && MZ.on && MZ.on() && MZ.prOk && MZ.prOk(m) && MZ.prDlg) { MZ.prDlg(m, men); return; }
  try { SCH.SL.men = men; } catch (e) { } SCH.salForm();
};
V9SL.openPayroll = (m, men) => { if (V9SL.item(m, men) && typeof prItem === 'function') prItem(m, men); else toast('This month has no payroll line for this mentor yet'); };

/* the controls: month and mentor */
V9SL.ctl = (men) => {
  const ms = V9SL.months(), m = V9SL.F.m;
  return `<div class="card flat v9sl-f"><div class="fbar">${fld('Salary month', `<select onchange="V9SL.set('m',this.value)">${opts(ms.map(x => [x, mlab(x) + (x === CUR ? ' (this month)' : '')]), m)}</select>`, 'Paid in ' + esc(mlab(V9SL.next(m))))}${fld('Mentor', `<select onchange="V9SL.pick(this.value)">${opts([['All', 'All mentors']].concat(MENTORS.filter(x => x.status !== 'Inactive' || V9SL.item(m, x.id) || V9SL.paid(m, x.id)).map(x => [x.id, x.name])), men)}</select>`)}</div></div>`;
};

V9SL.all = () => {
  const m = V9SL.F.m, cert = typeof V9Z !== 'undefined' && V9Z.ok();
  const rows = MENTORS.filter(x => x.status !== 'Inactive' || V9SL.item(m, x.id) || V9SL.paid(m, x.id)).map(x => {
    const it = V9SL.item(m, x.id), net = V9SL.net(it), paid = V9SL.paid(m, x.id);
    return { m: x, it, n: it ? V9AT.arr(it.lines).filter(l => V9SL.num(l.amt) !== 0 || l.who).length : 0, net, paid, due: Math.max(0, net - paid), st: V9SL.status(m, x.id) };
  }).sort((a, b) => b.due - a.due || b.net - a.net || a.m.name.localeCompare(b.m.name));
  const T = { net: rows.reduce((a, r) => a + r.net, 0), paid: rows.reduce((a, r) => a + Math.min(r.paid, r.net || r.paid), 0), due: rows.reduce((a, r) => a + r.due, 0) };
  const unset = rows.filter(r => V9SL.unset(r.m)), run = V9SL.run(m);
  const acts = (cert ? SCH.btn('Salary certificate', 'V9Z.open()', { icon: 'award' }) : '') + (V9SL.ed() ? SCH.btn('Record a salary payment', 'SCH.salForm()', { cls: 'p', icon: 'plus' }) : '');
  const kp = `<div class="kpis">${SCH.kpi({ basis: 'Month', label: 'Salary for ' + mlab(m), icon: 'payroll', value: money(T.net), sub: 'Payroll: ' + (run.status || 'not started'), lead: true })}${SCH.kpi({ basis: 'Month', label: 'Paid', icon: 'check', value: money(T.paid), tone: 'ok' })}${SCH.kpi({ basis: 'Month', label: 'Still due', icon: 'alert', value: money(T.due), tone: T.due ? 'bad' : 'ok' })}${SCH.kpi({ basis: 'Now', label: 'Pay rule not set', icon: 'alert', value: dg(unset.length), sub: unset.length ? 'Shown as 0 until the Owner sets it' : 'Every mentor has a rule', tone: unset.length ? 'warn' : 'ok' })}</div>`;
  const warn = unset.length ? `<div class="v9sl-warn">${ic('info')}<div><b>${dg(unset.length)} ${unset.length === 1 ? 'mentor has' : 'mentors have'} no pay rule yet.</b> Their salary stays at BDT 0 until the Owner sets it: ${unset.slice(0, 6).map(r => `<button type="button" class="v9sl-lk" onclick="menView('${r.m.id}')">${esc(r.m.name)}</button>`).join(', ')}${unset.length > 6 ? ' and ' + dg(unset.length - 6) + ' more' : ''}.</div></div>` : '';
  const tbl = table([
    { h: 'Mentor', c: 'ttl', f: r => person(r.m.name, V9SL.rule(r.m)) },
    { h: 'Students', r: 1, f: r => dg(r.n) },
    { h: 'Salary', r: 1, f: r => money(r.net) },
    { h: 'Paid', r: 1, f: r => money(r.paid) },
    { h: 'Due', r: 1, f: r => r.due ? `<b style="color:var(--bad)">${money(r.due)}</b>` : money(0) },
    { h: 'Status', f: r => pill(r.st.t, r.st.k) + (V9SL.unset(r.m) ? '<br><small class="sub">Pay rule not set</small>' : '') },
    { h: '', c: 'act', f: r => `<span class="v9sl-acts"><button class="btn s" type="button" onclick="event.stopPropagation();V9SL.pick('${r.m.id}')">Open</button>${cert ? `<button class="btn s" type="button" onclick="event.stopPropagation();V9Z.open('${r.m.id}')">${ic('award')}Certificate</button>` : ''}</span>` }
  ], rows, { cards: false, click: r => `V9SL.pick('${r.m.id}')`, empty: 'No mentors yet.' });
  SCH.page(acts, '', `${V9SL.ctl('All')}${kp}${warn}${tbl}`);
};

V9SL.one = id => {
  const m = V9SL.F.m, men = MENTORS.find(x => x.id === id);
  if (!men) { V9SL.F.men = 'All'; return V9SL.all(); }
  const it = V9SL.item(m, id), run = V9SL.run(m), net = V9SL.net(it), paid = V9SL.paid(m, id), due = Math.max(0, net - paid), st = V9SL.status(m, id);
  const cert = typeof V9Z !== 'undefined' && V9Z.ok(), ed = V9SL.ed(), approved = ['Approved', 'Partially Paid', 'Paid'].includes(run.status);
  let share = []; try { share = V8.share(id, [m]); } catch (e) { share = []; }
  const feeOf = who => { const r = share.find(x => { try { return stuOf(x.stu).name + ' · ' + progName(x.prog) === who; } catch (e) { return false; } }); return r || null; };
  const lines = V9AT.arr(it && it.lines);
  const billed = lines.reduce((a, l) => a + V9SL.num((feeOf(l.who) || {}).fee), 0);
  const rows = lines.map(l => { const r = feeOf(l.who); return { l, fee: r ? r.fee : null, tp: r && r.fee ? Math.round(V9SL.num(l.amt) / r.fee * 1000) / 10 : null }; });
  const names = lines.map(l => String(l.who || '').split(' · ')[0]);
  const assigned = []; SCH.GROUPS.filter(g => g.mentor === id && g.status !== 'Archived').forEach(g => V9AT.arr(g.stu).forEach(s => { const o = stuOf(s); if (o && !names.includes(o.name) && !assigned.some(x => x.id === s)) assigned.push({ id: s, name: o.name, g: g.name }); }));
  const acts = (cert ? SCH.btn('Salary certificate', `V9Z.open('${id}')`, { icon: 'award' }) : '') + SCH.btn('Statement', `openReport('mstate','${id}')`, { icon: 'download' }) + SCH.btn('Mentor profile', `menView('${id}')`, { icon: 'users' });
  const head = `<div class="card v9sl-h"><div class="v9sl-hr"><div>${SCH.btn('‹ All mentors', "V9SL.pick('All')", { cls: 's' })}</div><div class="v9sl-tt">${person(men.name, id + (men.subjects ? ' · ' + men.subjects : ''))}</div><div class="v9sl-pr"><span class="v9sl-tag">${esc(V9SL.rule(men))}</span>${men.join ? `<span class="v9sl-tag">Joined ${esc(fdate(men.join))}</span>` : ''}${men.phone ? `<span class="v9sl-tag">${esc(men.phone)}</span>` : ''}${men.pay ? `<span class="v9sl-tag">Pays to ${esc(men.pay)}</span>` : ''}</div></div></div>`;
  const unsetNote = V9SL.unset(men) ? `<div class="v9sl-warn">${ic('info')}<div><b>No pay rule is set for ${esc(men.name)}.</b> The salary stays BDT 0 until the Owner sets it in the mentor profile (${esc(V9SL.rule(men))}). <button type="button" class="v9sl-lk" onclick="menView('${id}')">Open the profile</button></div></div>` : '';
  const kp = `<div class="kpis">${SCH.kpi({ basis: 'Month', label: 'Fees billed to their students', icon: 'students', value: money(billed), sub: dg(rows.length) + ' ' + (rows.length === 1 ? 'student line' : 'student lines'), lead: true })}${SCH.kpi({ basis: 'Month', label: 'Salary for ' + mlab(m), icon: 'payroll', value: money(net), sub: it ? (V9SL.num(it.bonus) || V9SL.num(it.deduct) ? 'Bonus ' + money(it.bonus) + ' · Deduction ' + money(it.deduct) : 'No bonus or deduction') : 'Not in payroll yet' })}${SCH.kpi({ basis: 'Month', label: 'Paid', icon: 'check', value: money(paid), tone: 'ok' })}${SCH.kpi({ basis: 'Month', label: 'Still due', icon: 'alert', value: money(due), tone: due ? 'bad' : 'ok' })}</div>`;
  let banner;
  if (!it || net <= 0) banner = `<div class="v9sl-st k-n"><div><b>Salary for ${esc(mlab(m))}</b><small>${it ? 'Nothing to pay this month.' : 'This mentor has no payroll line for this month.'}</small></div></div>`;
  else if (due <= 0) banner = `<div class="v9sl-st k-ok"><div><b>Salary for ${esc(mlab(m))} (paid in ${esc(mlab(V9SL.next(m)))}) · fully paid</b><small>${money(paid)} paid. To change it, edit or reverse the payment below.</small></div><span class="pill p-ok">Paid</span></div>`;
  else if (!approved) banner = `<div class="v9sl-st k-warn"><div><b>Salary for ${esc(mlab(m))} · ${money(net)}</b><small>Payroll for this month is ${esc((run.status || 'draft').toLowerCase())}. It must be approved in Mentor Payroll before it can be paid.</small></div>${SCH.btn('Open Mentor Payroll', "go('payroll')", { cls: 's' })}</div>`;
  else banner = `<div class="v9sl-st k-bad"><div><b>Salary for ${esc(mlab(m))} (paid in ${esc(mlab(V9SL.next(m)))}) · ${money(due)} due</b><small>${paid ? money(paid) + ' paid so far.' : 'Nothing paid yet.'}</small></div><span class="v9sl-acts">${ed && !['Approved', 'Partially Paid', 'Paid'].includes('') ? '' : ''}${ed ? `<button class="btn p" type="button" onclick="V9SL.pay('${m}','${id}')">${ic('edit')}Record payment</button>` : ''}</span></div>`;
  const roster = rows.length ? table([
    { h: 'Student · subject', c: 'ttl', f: r => `<b>${esc(r.l.who || '—')}</b>${r.l.calc ? `<br><small class="sub">${esc(r.l.method || '')} · ${esc(r.l.calc)}</small>` : ''}` },
    { h: 'Fee', r: 1, f: r => r.fee == null ? '—' : money(r.fee) },
    { h: 'Mentor share', r: 1, f: r => `<b>${money(r.l.amt)}</b>` },
    { h: '%', r: 1, f: r => r.tp == null ? '—' : r.tp + '%' },
    { h: 'Academy net', r: 1, f: r => r.fee == null ? '—' : money(r.fee - V9SL.num(r.l.amt)) }
  ], rows, { cards: false, empty: 'No students for this month.', foot: ['<b>Total</b>', money(billed), `<b class="num">${money(lines.reduce((a, l) => a + V9SL.num(l.amt), 0))}</b>`, '', money(billed - lines.reduce((a, l) => a + (feeOf(l.who) ? V9SL.num(l.amt) : 0), 0))] })
    : SCH.empty('No student fee lines for ' + esc(mlab(m)) + '. Lines appear when the month’s invoices are approved.');
  const adjBtn = it && ed && ['Draft', 'Reviewed'].includes(run.status) ? `<p class="v9sl-as">${ic('info')}<span>To give more or less than the amount above, use <button type="button" class="v9sl-lk" onclick="V9SL.openPayroll('${m}','${id}')">Payroll details → Add adjustment</button>. A reason is required and is shown on the salary slip.</span></p>` : '';
  const adj = it && (V9SL.num(it.bonus) || V9SL.num(it.deduct)) ? `<div class="v9sl-adj"><div><small>Bonus</small><b>${money(it.bonus)}</b>${it.bonusNote ? `<em>${esc(it.bonusNote)}</em>` : ''}</div><div><small>Deduction</small><b>${money(it.deduct)}</b>${it.deductNote ? `<em>${esc(it.deductNote)}</em>` : ''}</div></div>` : '';
  const rosterCard = SCH.card('Students behind this salary', esc(mlab(m)) + ' · the same numbers Mentor Payroll uses', roster + adj + adjBtn + (assigned.length ? `<p class="v9sl-as">${ic('info')}<span><b>Assigned but without a fee line this month:</b> ${assigned.slice(0, 8).map(a => esc(a.name)).join(', ')}${assigned.length > 8 ? ' and ' + dg(assigned.length - 8) + ' more' : ''}. They appear once their invoice for ${esc(mlab(m))} is approved.</span></p>` : ''), it ? SCH.btn('Payroll details', `V9SL.openPayroll('${m}','${id}')`, { cls: 's' }) : '');
  const L = PRPAY.filter(p => p.mentor === id).sort((a, b) => a.date < b.date ? 1 : -1);
  const histPay = SCH.card('Salary payments', dg(L.length) + (L.length === 1 ? ' payment' : ' payments') + ' to ' + esc(men.name), table([
    { h: 'Paid on', f: p => fdate(p.date) },
    { h: 'For', c: 'ttl', f: p => `<b>${esc(mlab(p.month))}</b>${p.note ? `<br><small class="sub">${esc(p.note)}</small>` : ''}` },
    { h: 'Account', f: p => esc(accName(p.acct)) },
    { h: 'Amount', r: 1, f: p => p.void ? `<s style="opacity:.6">${money(p.orig || 0)}</s><br><small class="sub">Reversed</small>` : `<b>${money(p.amt)}</b>` },
    { h: '', c: 'act', f: p => ed && !p.void ? `<span class="v9sl-acts"><button class="btn s" type="button" onclick="SCH.salForm('${p.id}')">${ic('edit')}Edit</button><button class="btn s" type="button" onclick="SCH.salRev('${p.id}')">Reverse</button></span>` : '' }
  ], L, { cards: false, empty: 'No salary has been paid to this mentor yet.' }));
  const ms = V9SL.months().filter(x => V9SL.item(x, id) || V9SL.paid(x, id));
  const histMon = SCH.card('Month by month', 'Click a month to open it', table([
    { h: 'Month', c: 'ttl', f: x => `<b>${esc(mlab(x))}</b>` },
    { h: 'Payroll', f: x => esc(V9SL.run(x).status || '—') },
    { h: 'Salary', r: 1, f: x => money(V9SL.net(V9SL.item(x, id))) },
    { h: 'Paid', r: 1, f: x => money(V9SL.paid(x, id)) },
    { h: 'Due', r: 1, f: x => { const d = Math.max(0, V9SL.net(V9SL.item(x, id)) - V9SL.paid(x, id)); return d ? `<b style="color:var(--bad)">${money(d)}</b>` : money(0); } }
  ], ms, { cards: false, click: x => `V9SL.set('m','${x}')`, empty: 'No payroll for this mentor yet.' }));
  SCH.page(acts, '', `${V9SL.ctl(id)}${head}${kp}${unsetNote}${banner}${rosterCard}${histPay}${histMon}`);
};

(() => {
  const p0 = PAGES['mn-salary'];
  PAGES['mn-salary'] = function () {
    try {
      V9SL.start();
      const want = (typeof SCH.SL === 'object' && SCH.SL.men && SCH.SL.men !== 'All' && V9SL.F.men === 'All' && !V9SL._pickedAll) ? SCH.SL.men : V9SL.F.men;
      V9SL.F.men = want || 'All';
      return V9SL.F.men === 'All' ? V9SL.all() : V9SL.one(V9SL.F.men);
    } catch (e) {
      console.warn('[FTA] salary list', e); if (window.FTA && FTA.errors) FTA.errors.push('mn-salary: ' + e.message);
      return p0.apply(this, arguments);
    }
  };
})();
