/* =====================================================================
   Website (finaltouch.academy) · the way into the Website page (/website/)
   - a "Website" entry under Control, for the Owner and Admins only
   - a "Website · finaltouch.academy" row in Roles & Permissions: Admins have
     it until the Owner switches them off; nobody else can have it
   The SERVER decides who may read or change the website (fta-policy.js canWeb);
   this file only shows the way in. The editor itself is public/website/.
   ===================================================================== */
(() => {
  'use strict';
  const PAGE = 'website', G = f => { try { return f(); } catch (e) { return undefined; } };
  const ALLOWED = ['Owner', 'Admin'];
  let registered = false;
  function page() {
    const role = G(() => ST.role) || '';
    if (ALLOWED.indexOf(role) < 0) return '<div class="card"><p>Only the Owner and Admins can manage the website.</p></div>';
    return '<div class="card fta-web-card">'
      + '<h3 style="margin:0 0 8px">finaltouch.academy</h3>'
      + '<p style="margin:0 0 6px">Change any wording, the colours and text sizes, the homepage sections, fees in every currency, contact numbers, the founder\'s photo and message, programmes, subjects and FAQs.</p>'
      + '<p style="margin:0 0 16px;opacity:.75">Save a draft first, then publish: the live site changes only when you publish.</p>'
      + '<div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn p" href="/website/">Open the Website page</a>'
      + '<a class="btn" href="https://finaltouchacademyfta.netlify.app/" target="_blank" rel="noopener">View the live website</a></div></div>';
  }
  function register() {
    if (registered || typeof NAV === 'undefined' || typeof PAGES === 'undefined' || !G(() => SCH.MODS) || !window.FTA_MODS) return;
    window.FTA_MODS.add('web', 'Website · finaltouch.academy', [PAGE], 'vaed', 'o', (r) => (ALLOWED.indexOf(r) > -1 ? 'vaed' : ''));
    G(() => window.FTA_MODS.refresh());
    const IC = G(() => P.globe) ? 'globe' : G(() => P.link) ? 'link' : 'reports';
    G(() => { PAGE_ICON[PAGE] = IC; });
    G(() => { if (!FLAT.some(f => f[0] === PAGE)) FLAT.push([PAGE, 'Website', IC]); });
    G(() => { SUBS[PAGE] = 'The public website: wording, look, fees, contact details and photos'; });
    const it = [PAGE, 'Website', IC], g = NAV.find(x => x[0] === 'Control');
    if (g) { if (!g[1].some(x => x[0] === PAGE)) { const at = g[1].findIndex(x => x[0] === 'settings'); g[1].splice(at < 0 ? g[1].length : at, 0, it); } }
    else NAV.push(['Control', [it]]);
    /* a page here draws itself into the view (as every other page does); it does not return HTML */
    PAGES[PAGE] = () => {
      const html = page();
      if (G(() => typeof SCH.page === 'function')) SCH.page('', 'The public website: wording, look, fees, contact details and photos', html);
      else { const v = document.getElementById('view'); if (v) v.innerHTML = '<div class="page">' + html + '</div>'; }
    };
    registered = true;
    G(() => { if (!document.getElementById('cx-root')) window.render(); });
  }
  /* Bangla for the words above, through the Command Centre's own translator (English stays English) */
  try {
    if (window.FTA_BNX && typeof window.FTA_BNX.add === 'function') window.FTA_BNX.add({
      'Website': 'ওয়েবসাইট',
      'Website · finaltouch.academy': 'ওয়েবসাইট · finaltouch.academy',
      'The public website: wording, look, fees, contact details and photos': 'পাবলিক ওয়েবসাইট: লেখা, ডিজাইন, দাম, যোগাযোগ ও ছবি',
      'Only the Owner and Admins can manage the website.': 'শুধু Owner আর Admin ওয়েবসাইট পরিচালনা করতে পারেন।',
      "Change any wording, the colours and text sizes, the homepage sections, fees in every currency, contact numbers, the founder's photo and message, programmes, subjects and FAQs.": 'ওয়েবসাইটের সব লেখা, রং, লেখার আকার, হোমপেজের সেকশন, সব মুদ্রায় দাম, যোগাযোগের নম্বর, প্রতিষ্ঠাতার ছবি ও বার্তা, প্রোগ্রাম, বিষয় আর প্রশ্নোত্তর এখান থেকে বদলানো যায়।',
      'Save a draft first, then publish: the live site changes only when you publish.': 'আগে খসড়া সেভ করুন, তারপর প্রকাশ করুন: প্রকাশ করলে তবেই লাইভ সাইট বদলায়।',
      'Open the Website page': 'Website পেজ খুলুন',
      'View the live website': 'লাইভ ওয়েবসাইট দেখুন'
    });
  } catch (e) { /* the English words stay */ }
  window.addEventListener('fta:started', register);
  setTimeout(register, 400);
  const t = setInterval(() => { register(); if (registered) clearInterval(t); }, 1500);
})();
