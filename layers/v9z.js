/* =====================================================================
   FTA · v9z — Mentor salary certificate
   Salary List → "Salary certificate" (top) or "Certificate" on a mentor's row.
   · Pick the mentor and the months; the certificate lists what the academy
     really paid (from the salary payments already recorded), month by month,
     with the total and the monthly average.
   · Same Ivory & Gold paper as every other FTA document (Settings → Documents
     decides the look), so it prints, saves as PDF and as a picture the same way.
   · Documents only: nothing in Accounts, Payroll or the Salary List changes.
   · Only people who may record salary payments can make one.
   ===================================================================== */
const V9Z = window.V9Z = { D: null };

V9Z.ok = () => ST.role === 'Owner' || (typeof SCH !== 'undefined' && SCH.can && (SCH.can('salary', 'e') || SCH.can('mn-salary', 'e')));
V9Z.months = () => Object.keys(PAYROLL).sort();
V9Z.num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
V9Z.itemNet = it => it ? (it.net != null ? V9Z.num(it.net) : V9Z.num(it.gross) + V9Z.num(it.bonus) - V9Z.num(it.deduct)) : 0;
V9Z.fdate = iso => { try { return fdate(iso); } catch (e) { return iso || ''; } };

/* month-by-month figures for one mentor between two months (inclusive) */
V9Z.calc = (men, from, to) => {
  const ms = V9Z.months().filter(m => m >= from && m <= to);
  const live = (typeof PRPAY !== 'undefined' ? PRPAY : []).filter(p => p.mentor === men && !p.void);
  const rows = ms.map(m => {
    const run = PAYROLL[m], it = run && run.items.find(i => i.mentor === men);
    const pays = live.filter(p => p.month === m);
    return { m, payable: V9Z.itemNet(it), paid: pays.reduce((a, p) => a + V9Z.num(p.amt), 0), accts: pays.map(p => p.acct), status: run ? run.status : '' };
  }).filter(r => r.payable > 0 || r.paid > 0);
  const paidRows = rows.filter(r => r.paid > 0);
  const total = rows.reduce((a, r) => a + r.paid, 0), payable = rows.reduce((a, r) => a + r.payable, 0);
  const accts = [...new Set(rows.flatMap(r => r.accts).filter(Boolean))].map(a => { try { return accName(a); } catch (e) { return a; } });
  return { rows, total, payable, avg: paidRows.length ? Math.round(total / paidRows.length) : 0, n: paidRows.length, accts };
};

/* first form state for a mentor */
V9Z.start = men => {
  const ms = V9Z.months(), m = MENTORS.find(x => x.id === men) || MENTORS[0] || {}, S = DS();
  const paidMonths = ms.filter(k => (typeof PRPAY !== 'undefined' ? PRPAY : []).some(p => p.mentor === m.id && p.month === k && !p.void));
  const to = paidMonths.length ? paidMonths[paidMonths.length - 1] : (ms[ms.length - 1] || '');
  const at = Math.max(0, ms.indexOf(to) - 5), from = ms[at] || to;
  return { men: m.id, from, to, desig: S.desig || 'Mentor', join: m.join || '', purpose: '', date: TODAY };
};

V9Z.paper = () => {
  const D = V9Z.D, S = DS(), A = ACCENTS[S.style.accent] || ACCENTS.gold, m = MENTORS.find(x => x.id === D.men) || { id: D.men, name: menName(D.men) };
  const vars = `--fa:${A[1]};--fad:${A[2]};--fal:${A[3]};--fs:${A[4]};--fl:${A[5]};--fk:${A[6]}`;
  const C = V9Z.calc(D.men, D.from, D.to), per = D.from === D.to ? mlab(D.from) : mlab(D.from) + ' to ' + mlab(D.to);
  const no = 'FTA-SC-' + String(D.date || TODAY).slice(0, 4) + '-' + String(m.id).replace(/[^A-Za-z0-9]/g, '') + '-' + String(D.date || TODAY).slice(5).replace('-', '');
  const head = fdHead({ title: 'SALARY CERTIFICATE', noL: 'Ref No', no, date: D.date || TODAY }, S);
  const active = m.status !== 'Inactive';
  const since = D.join ? ` since <b>${esc(V9Z.fdate(D.join))}</b>` : '';
  const subj = m.subjects ? `, teaching <b>${esc(m.subjects)}</b>` : '';
  const how = C.accts.length ? ` through ${esc(C.accts.join(', '))}` : '';
  const rowsHtml = C.rows.map((r, i) => `<tr><td class="sl">${i + 1}</td><td>${esc(mlab(r.m))}</td><td class="r">${DM(r.payable)}</td><td class="r"><b>${DM(r.paid)}</b></td></tr>`).join('')
    || '<tr><td colspan="4" style="color:#9A9286;text-align:center">No salary recorded for these months</td></tr>';
  const img = S.sign.img === 'default' ? SIG_DEFAULT : S.sign.img;
  const sign = `<div class="fd-sign"><div class="si">${img && /^data:image\/(png|webp|jpeg);base64,/.test(img) ? `<img src="${esc(img)}" alt="signature">` : ''}</div><div class="sl2"></div><b class="fd-serif">${esc(S.sign.title)}</b><small>${esc(S.sign.name || S.head.name)}</small></div>`;
  const foot = `<div class="fd-foot"><span>${DL('gen')}</span><span>${esc(S.head.name)} · ${esc(S.head.web || S.head.email || '')}</span></div>`;
  const why = D.purpose.trim() ? ` for <b>${esc(D.purpose.trim())}</b>` : '';
  return `<div class="fd" data-kind="cert" data-head="${S.style.head}" data-logo="${S.style.logo}" style="${vars}"><style>
.v9w-b{margin-top:4px;font-size:13.5px;line-height:1.8;color:var(--fi)}.v9w-b p{margin:0 0 12px}.v9w-b b{font-weight:700}
.v9w-to{font:700 12px Cinzel,Georgia,serif;letter-spacing:.22em;color:var(--fad);margin:6px 0 12px!important}
.v9w-key{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:14px 0 6px}.v9w-key div{border:1px solid var(--fl);border-top:3px solid var(--fa);border-radius:8px;padding:9px 12px;background:var(--fs)}
.v9w-key small{display:block;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--fm)}.v9w-key b{display:block;font-size:16px;margin-top:3px;font-variant-numeric:tabular-nums}
.v9w-end{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;margin-top:22px}.v9w-end .iss{font-size:12px;color:var(--fm);line-height:1.7}.v9w-end .iss b{color:var(--fi)}
</style>${head}<div class="v9w-b">
<p class="v9w-to">TO WHOM IT MAY CONCERN</p>
<p>This is to certify that <b>${esc(m.name)}</b> (Mentor ID ${esc(m.id)}) ${active ? 'has been working' : 'worked'} with <b>${esc(S.head.name)}</b> as <b>${esc(D.desig.trim() || 'Mentor')}</b>${since}${subj}.</p>
<p>For <b>${esc(per)}</b>, the academy paid ${esc(m.name)} a total salary of <b>${DM(C.total)}</b> (${esc(docWords(C.total))})${how}${C.n > 1 ? `, an average of <b>${DM(C.avg)}</b> per month over ${C.n} months` : ''}. The month-by-month record is below.</p>
<div class="v9w-key"><div><small>Months paid</small><b>${C.n}</b></div><div><small>Total paid</small><b>${DM(C.total)}</b></div><div><small>Average per month</small><b>${DM(C.avg)}</b></div></div>
<table><thead><tr><th style="width:38px">SL</th><th>Month</th><th class="r">Salary payable</th><th class="r">Paid</th></tr></thead><tbody>${rowsHtml}</tbody><tfoot><tr><td></td><td>Total</td><td class="r">${DM(C.payable)}</td><td class="r">${DM(C.total)}</td></tr></tfoot></table>
<p style="margin-top:16px">This certificate is issued at the request of the mentor${why} and is based on the academy’s payroll and payment records on <b>${esc(V9Z.fdate(D.date || TODAY))}</b>.</p>
<div class="v9w-end"><div class="iss">Issued by <b>${esc(S.head.name)}</b><br>${esc((S.head.address || '').split('\n').join(', '))}${S.head.phones ? '<br>' + esc(String(S.head.phones).split(',').map(x => x.trim()).filter(Boolean).join(', ')) : ''}</div>${sign}</div>
</div><div class="fd-sp"></div>${foot}</div>`;
};

V9Z.draw = () => {
  const host = $('#fd-live'); if (!host || !V9Z.D) return;
  mountPaper(host, V9Z.paper()); docFit();
  const C = V9Z.calc(V9Z.D.men, V9Z.D.from, V9Z.D.to), b = $('#v9w-pr'), n = $('#v9w-no');
  if (n) n.textContent = C.n ? C.n + ' month' + (C.n === 1 ? '' : 's') + ' paid · ' + money(C.total) + ' in total' : 'No salary was paid in these months. Pick other months.';
  ['v9w-pr', 'v9w-png'].forEach(id => { const x = $('#' + id); if (x) x.disabled = !C.n; });
};

V9Z.set = (k, v) => {
  const D = V9Z.D; if (!D) return;
  if (k === 'men') { const keep = { from: D.from, to: D.to, date: D.date, purpose: D.purpose }; V9Z.D = Object.assign(V9Z.start(v), keep); const j = $('#v9w-j'), d = $('#v9w-d'); if (j) j.value = V9Z.D.join || ''; if (d) d.value = V9Z.D.desig; }
  else D[k] = v;
  if ((k === 'from' && D.from > D.to) || (k === 'to' && D.to < D.from)) { if (k === 'from') D.to = v; else D.from = v; const f = $('#v9w-f'), t = $('#v9w-t'); if (f) f.value = D.from; if (t) t.value = D.to; }
  V9Z.draw();
};

V9Z.open = men => {
  if (!V9Z.ok()) { toast('You do not have permission to make a salary certificate.'); return; }
  if (!MENTORS.length || !V9Z.months().length) { toast('Add a mentor and run payroll first.'); return; }
  const first = men && MENTORS.find(m => m.id === men) ? men : (typeof SCH !== 'undefined' && SCH.SL && SCH.SL.men !== 'All' && MENTORS.find(m => m.id === SCH.SL.men) ? SCH.SL.men : MENTORS.map(m => m.id)[0]);
  V9Z.D = V9Z.start(first);
  const ms = V9Z.months(), D = V9Z.D, mo = v => opts(ms.map(m => [m, mlab(m)]), v);
  const form = `<div class="card"><h3 style="margin:0 0 10px;font-size:16px">Certificate details</h3><div class="grid g2">
    ${fld('Mentor', `<select id="v9w-m" onchange="V9Z.set('men',this.value)">${opts(MENTORS.map(m => [m.id, m.name]), D.men)}</select>`)}
    ${fld('Designation', `<input id="v9w-d" maxlength="60" value="${esc(D.desig)}" oninput="V9Z.set('desig',this.value)">`)}
    ${fld('From month', `<select id="v9w-f" onchange="V9Z.set('from',this.value)">${mo(D.from)}</select>`)}
    ${fld('To month', `<select id="v9w-t" onchange="V9Z.set('to',this.value)">${mo(D.to)}</select>`)}
    ${fld('Working since', `<input id="v9w-j" type="date" value="${esc(D.join || '')}" onchange="V9Z.set('join',this.value)">`)}
    ${fld('Issue date', `<input id="v9w-i" type="date" value="${esc(D.date)}" onchange="V9Z.set('date',this.value||TODAY)">`)}</div>
    <div style="margin-top:10px">${fld('Purpose (optional)', `<input id="v9w-p" maxlength="90" placeholder="e.g. bank loan, visa, rent agreement" oninput="V9Z.set('purpose',this.value)">`, 'Shown in the last line of the certificate.')}</div>
    <p class="sub" id="v9w-no" style="margin:10px 0 0"></p></div>
    <div class="card dtools"><div class="dt-row"><button class="btn p" id="v9w-pr" type="button" onclick="V9Z.print()">${ic('download')}Print / PDF</button><button class="btn" id="v9w-png" type="button" onclick="V9Z.png()">${ic('download')}Picture (PNG)</button></div>
    ${canDocDesign() ? `<div class="dt-row dt-opts"><span class="sub">Look</span><button class="btn s" type="button" onclick="ST.setTab='docs';ST.docKind='sal';closeSheet();go('settings')">${ic('settings')}Design</button></div>` : ''}</div>`;
  sheet('SALARY CERTIFICATE', 'Mentor salary certificate', `<div class="dsplit"><div class="optc">${form}</div><div class="fd-wrap"><div id="fd-live" class="fd-scale"></div></div></div>`, true);
  V9Z.draw();
};

V9Z.logIt = what => { const D = V9Z.D; try { log('Salary certificate ' + what, menName(D.men) + ' · ' + mlab(D.from) + (D.from === D.to ? '' : ' to ' + mlab(D.to)), 'Documents only · no accounts changed'); } catch (e) { } };
V9Z.print = () => {
  if (!V9Z.ok() || !V9Z.D) return; if (!V9Z.calc(V9Z.D.men, V9Z.D.from, V9Z.D.to).n) { toast('No salary was paid in these months.'); return; }
  V9Z.logIt('printed'); docPrint(V9Z.paper(), 'Salary certificate · ' + menName(V9Z.D.men));
};
V9Z.png = () => {
  if (!V9Z.ok() || !V9Z.D) return; if (!V9Z.calc(V9Z.D.men, V9Z.D.from, V9Z.D.to).n) { toast('No salary was paid in these months.'); return; }
  const el = paperOf($('#fd-live')); if (!el) return;
  toast('Making the picture…');
  docCanvas(el, 2).then(c => new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('blob')), 'image/png')))
    .then(b => { V9Z.logIt('saved as picture'); const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'Salary-certificate-' + V9Z.D.men + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); })
    .catch(() => toast('This browser cannot make the picture. Use Print / PDF.'));
};
