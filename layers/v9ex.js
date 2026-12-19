/* =====================================================================
   FTA · v9ex — Edit an expense that is already entered
   The expense window had Voucher, Record payment and Delete, but no Edit, so a wrong payee,
   amount, date, account or month could not be corrected.
   Edit changes the same record, so account balances, the voucher and every report follow at once.
   Rules that keep the books right:
     · a locked month can be edited by the Owner only
     · the total cannot be set below what is already paid
     · a payment made later (Record payment) keeps its own date and account
     · changing the amount, the paid amount or the account needs a reason
     · moving an expense to or from the QIT fund moves the QIT payable with it
     · every edit is written to the activity log and to the expense's own history
   ===================================================================== */
const V9EX = window.V9EX = { busy: false };

V9EX.can = e => !!(R_().edit && can('expenses')) && !(e && locked(e.month) && ST.role !== 'Owner');
V9EX.later = e => (e.v9pays || []).reduce((s, x) => s + (+x.amt || 0), 0);
V9EX.n = v => { const n = Math.round(+v); return Number.isFinite(n) ? n : 0; };

V9EX.open = id => {
  const e = EXPENSES.find(x => x.id === id); if (!e) return;
  if (!(R_().edit && can('expenses'))) { toast('You do not have permission to edit expenses'); return; }
  if (locked(e.month) && ST.role !== 'Owner') { toast(mlab(e.month) + ' is locked. Only the Owner can edit it.'); return; }
  const later = V9EX.later(e), first = Math.max(0, (+e.paid || 0) - later);
  const months = MONTHS.slice(); if (!months.includes(e.month)) months.push(e.month);
  const cats = EXP_CATS.slice(); if (!cats.includes(e.cat)) cats.push(e.cat);
  const accts = ACCOUNTS.map(a => [a.id, a.name]).concat([['FUND-QIT', 'QIT fund (borrowed)']]);
  if (e.acct && !accts.some(a => a[0] === e.acct)) accts.push([e.acct, accName(e.acct)]);
  sheet('EDIT EXPENSE · ' + e.id, esc(e.payee || e.cat),
    `<div class="grid g2">
      ${fld('Expense date', `<input id="v9ex-d" type="date" value="${esc(e.date || TODAY)}">`)}
      ${fld('Applicable month', `<select id="v9ex-m">${opts(months.slice().sort().reverse().map(x => [x, mlab(x) + (locked(x) ? ' (locked)' : '')]), e.month)}</select>`)}
      ${fld('Category', `<select id="v9ex-c">${opts(cats, e.cat)}</select>`)}
      ${fld('Classification', `<select id="v9ex-k">${opts(Object.keys(CLS_TXT).map(k => [k, CLS_TXT[k]]), e.cls)}</select>`)}
      ${fld('Payee / vendor', `<input id="v9ex-p" value="${esc(e.payee || '')}" maxlength="120">`)}
      ${fld('Total amount (BDT)', `<input id="v9ex-a" type="number" min="1" step="1" value="${+e.amt || ''}">`)}
      ${fld(later ? 'Paid at entry (BDT)' : 'Paid (BDT)', `<input id="v9ex-pd" type="number" min="0" step="1" value="${first}">`, later ? 'Payments added later (' + money(later) + ') are kept as they are' : '')}
      ${fld('Payment account', `<select id="v9ex-ac">${opts(accts, e.acct || '')}</select>`, later ? 'Applies to the amount paid at entry' : '')}
    </div>
    <div style="margin-top:10px">${fld('Description', `<input id="v9ex-ds" value="${esc(e.desc || '')}" maxlength="240">`)}</div>
    <div id="v9ex-sum"></div>
    <div style="margin-top:10px">${fld('Reason for the change', `<input id="v9ex-r" maxlength="160" placeholder="Needed when the amount, paid amount or account changes">`)}</div>
    <div class="acts"><button class="btn" type="button" onclick="expView('${e.id}')">Cancel</button><button class="btn p" type="button" id="v9ex-save" onclick="V9EX.save('${e.id}')">${ic('check')}Save changes</button></div>`);
  const a = $('#v9ex-a'), pd = $('#v9ex-pd'), box = $('#v9ex-sum');
  const draw = () => {
    const t = Math.max(0, V9EX.n(a.value)), p = Math.max(0, V9EX.n(pd.value)) + later, rem = t - p;
    box.innerHTML = `<div class="v9-pp" style="margin-top:12px"><div><small>Total</small><b class="num">${money(t)}</b></div><div class="now"><small>Paid</small><b class="num">${money(p)}</b></div><div class="${rem > 0 ? 'pend' : rem < 0 ? 'bad' : 'ok'}"><small>${rem < 0 ? 'Paid is more than the total' : rem > 0 ? 'Remaining · Pending' : 'Remaining'}</small><b class="num">${money(Math.max(0, rem))}</b></div></div>`;
  };
  a.addEventListener('input', draw); pd.addEventListener('input', draw); draw();
};

V9EX.save = id => {
  if (V9EX.busy) return;
  const e = EXPENSES.find(x => x.id === id); if (!e) return;
  if (locked(e.month) && ST.role !== 'Owner') { toast(mlab(e.month) + ' is locked. Only the Owner can edit it.'); return; }
  const later = V9EX.later(e), old = { date: e.date, month: e.month, cat: e.cat, cls: e.cls, payee: e.payee, desc: e.desc, amt: +e.amt || 0, paid: +e.paid || 0, acct: e.acct || '' };
  const n = { date: $('#v9ex-d').value || old.date, month: $('#v9ex-m').value, cat: $('#v9ex-c').value, cls: $('#v9ex-k').value, payee: $('#v9ex-p').value.trim(), desc: $('#v9ex-ds').value.trim(), amt: V9EX.n($('#v9ex-a').value), acct: $('#v9ex-ac').value };
  const first = Math.max(0, V9EX.n($('#v9ex-pd').value)); n.paid = first + later;
  const why = $('#v9ex-r').value.trim();
  if (!n.payee) { toast('Enter the payee'); return; }
  if (n.amt <= 0) { toast('Enter the total amount'); return; }
  if (n.paid > n.amt) { toast('Paid (' + money(n.paid) + ') cannot be more than the total (' + money(n.amt) + ')'); return; }
  if (locked(n.month) && ST.role !== 'Owner') { toast(mlab(n.month) + ' is locked. Choose another month.'); return; }
  const money_ch = n.amt !== old.amt || n.paid !== old.paid || n.acct !== old.acct;
  if (money_ch && why.length < 3) { toast('Write a short reason for changing the amount, paid amount or account'); $('#v9ex-r').focus(); return; }
  const L = { date: 'date', month: 'month', cat: 'category', cls: 'classification', payee: 'payee', desc: 'description', amt: 'total', paid: 'paid', acct: 'account' };
  const ch = Object.keys(L).filter(k => String(n[k]) !== String(old[k])).map(k => ({ f: L[k], from: old[k], to: n[k] }));
  if (!ch.length) { toast('Nothing was changed'); expView(id); return; }
  V9EX.busy = true; const btn = $('#v9ex-save'); if (btn) btn.disabled = true;
  try {
    Object.assign(e, n);
    if (e.acct === 'FUND-QIT' || old.acct === 'FUND-QIT') {
      const q = OTHERS && OTHERS[0]; if (q) q.orig = Math.max(0, (+q.orig || 0) - (old.acct === 'FUND-QIT' ? old.amt : 0) + (n.acct === 'FUND-QIT' ? n.amt : 0));
    }
    (e.v9hist = e.v9hist || []).push({ at: new Date().toISOString(), by: ME().name, why, ch: ch.map(c => ({ f: c.f, from: String(c.from), to: String(c.to) })) });
    MOVES = movements();
    log('Expense edited', e.id + ' · ' + e.cat + ' · ' + e.payee, ch.map(c => c.f).join(', ') + (why ? ' · ' + why : ''));
    render(); expView(id); toast('Expense updated');
  } catch (err) { console.error('[FTA] expense edit', err); toast('Could not save. Nothing was changed on screen, please try again'); }
  finally { V9EX.busy = false; }
};

V9EX.hist = e => (e.v9hist || []).length ? `<div class="v9-hist"><b>Changes</b>${e.v9hist.slice().reverse().map(h => `<span>${esc(fdate(String(h.at).slice(0, 10)))} · ${esc(h.by || '')}: ${h.ch.map(c => esc(c.f)).join(', ')}${h.why ? ' · “' + esc(h.why) + '”' : ''}</span>`).join('')}</div>` : '';

(() => {
  const ev = expView;
  expView = function (id) {
    ev.apply(this, arguments);
    try {
      const e = EXPENSES.find(x => x.id === id), acts = document.querySelector('#sheet .acts'); if (!e || !acts) return;
      if (V9EX.can(e)) acts.insertAdjacentHTML('afterbegin', `<button class="btn" type="button" onclick="V9EX.open('${id}')">${ic('edit')}Edit</button>`);
      const h = V9EX.hist(e); if (h) acts.insertAdjacentHTML('beforebegin', h);
    } catch (x) { console.warn('[FTA] expense edit button', x); }
  };
})();
