/* =====================================================================
   FTA Command Centre · Website page (finaltouch.academy)
   Edit the public website's wording, look, homepage sections, fees, contact details,
   photos and pages, save drafts, publish, look back through versions.
   Uses the same Gmail sign-in as the Command Centre; the server (server/website.mjs)
   decides who may look, edit and publish (Owner, and Admins unless switched off).
   ===================================================================== */
(() => {
  'use strict';
  const CFG = window.FTA_CONFIG || {};
  const API = CFG.apiUrl || '/api';
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const app = $('#w-app'), pubBtn = $('#w-publish'), live = $('#w-live');
  const SITE = 'https://finaltouch.academy';
  let SB = null, S = null, CUR = null;

  /* ---------------------------------------------------------------- words */
  const GROUP = {
    'pages/index': 'হোমপেজ', 'pages/about': 'About পেজ', 'pages/approach': 'Our Approach পেজ', 'pages/mentors': 'Mentors পেজ', 'pages/contact': 'Contact পেজ',
    'pages/programmes/index': 'Programmes পেজ', 'pages/programmes/[family]': 'প্রতিটি প্রোগ্রামের পেজ', 'pages/subjects/[subject]': 'প্রতিটি বিষয়ের পেজ', 'pages/404': 'পেজ না পাওয়া গেলে (404)',
    'components/HeroSlider': 'হিরো স্লাইডার (সবার উপরে)', 'components/HeroArt': 'হিরোর ছবি-অংশ', 'components/Header': 'উপরের মেনু', 'components/Footer': 'নিচের অংশ (ফুটার)', 'components/MobileBar': 'মোবাইলের নিচের বোতাম',
    'components/EnquiryForm': 'ডেমো ও কনসালটেশন ফর্ম', 'components/EnquiryPage': 'বুকিং পেজ', 'components/FactsStrip': 'সংখ্যার সারি', 'components/StageCarousel': 'প্রোগ্রাম ক্যারোসেল',
    'components/CtaBand': 'শেষের আহ্বান (CTA)', 'components/PortalPreview': 'পোর্টালের ঝলক', 'components/Pricing': 'দামের অংশ', 'components/WhatsAppComposer': 'WhatsApp বার্তা লেখার অংশ',
    'components/AmanahManifesto': 'আমানাহ ম্যানিফেস্টো', 'components/FounderSpotlight': 'প্রতিষ্ঠাতার অংশ', 'components/FounderMessage': 'প্রতিষ্ঠাতার বার্তা', 'components/Testimonials': 'অভিভাবকদের মতামত',
    'components/LegalPage': 'নীতির পেজ', 'components/Comparison': 'তুলনার প্যানেল', 'components/BenefitsShowcase': 'সুবিধার কার্ড', 'components/Journey': 'যাত্রার ধাপ', 'components/Portrait': 'ছবির জায়গা',
  };
  const NOTE = {
    copy: 'সাইটের প্রতিটি লেখা এখানে। ঘর খালি রাখলে আগের লেখাই থাকে। {name} বা {headline}-এর মতো অংশ রেখে দিন: ওখানে আসল নাম বা দাম নিজে বসে।',
    theme: 'রং, লেখার আকার, কোণ, পেজের প্রস্থ আর প্রতিটি মোশন। বদলালে পুরো সাইটে একসাথে বদলায়।',
    home: 'হোমপেজের সেকশনগুলো উপর থেকে নিচে এই ক্রমে দেখায়। তীর দিয়ে সরান, টিক তুলে দিলে সেকশনটা লুকায়।',
    pricing: 'দাম টাকায় লিখুন। চাইলে কোনো মুদ্রায় নির্দিষ্ট দাম দিন; না দিলে বিনিময় হার দিয়ে আনুমানিক দেখায়। "published" চালু না করলে দামের অংশ সাইটে দেখায় না।',
    site: 'যোগাযোগের তথ্য। নম্বর আন্তর্জাতিক রূপে লিখুন, যেমন +8801712345678। অন্য দেশের নম্বর "phones"-এ যোগ করুন।',
    leadership: 'প্রতিষ্ঠাতার ছবি আপলোড করুন আর ছবির বর্ণনা (photoAlt) লিখুন।',
    page: 'এটা পুরো পেজের লেখা। উপরের দুই --- লাইনের মাঝের অংশ (title, status) বদলাবেন না; তার নিচে লেখা বদলান।',
  };
  const L = {
    name: 'নাম', shortName: 'ছোট নাম', title: 'শিরোনাম', label: 'লেবেল', menuLabel: 'মেনুর নাম', text: 'লেখা', summary: 'সংক্ষেপ', lead: 'প্রথম অনুচ্ছেদ', description: 'বিবরণ',
    q: 'প্রশ্ন', a: 'উত্তর', id: 'আইডি (ইংরেজি, ফাঁকা ছাড়া)', order: 'ক্রম', status: 'অবস্থা', note: 'নোট', group: 'গ্রুপ', page: 'পেজ', home: 'হোমপেজে দেখান', kind: 'ধরন',
    photo: 'ছবি', photoAlt: 'ছবির বর্ণনা', role: 'পদ', quote: 'উক্তি', profile: 'পরিচিতি', messageLink: 'বার্তার লিংক',
    contact: 'যোগাযোগ', whatsapp: 'WhatsApp', e164: 'নম্বর (+দেশের কোডসহ)', display: 'যেভাবে দেখাবে', verified: 'যাচাই করা', email: 'ইমেইল', address: 'ঠিকানা', office: 'অফিস', lines: 'লাইন',
    phones: 'অন্য নম্বর (যেকোনো দেশ)', hours: 'অফিসের সময়', social: 'সোশ্যাল পেজ', url: 'লিংক', mapUrl: 'ম্যাপের লিংক', confirmed: 'নিশ্চিত', motto: 'মূলমন্ত্র', belief: 'বিশ্বাস', founder: 'প্রতিষ্ঠাতা', portalUrl: 'পোর্টালের ঠিকানা',
    published: 'সাইটে দেখান (published)', sampleInPreview: 'প্রিভিউতে নমুনা দেখান', headline: 'মূল লাইন', intro: 'ভূমিকা', baseCurrency: 'মূল মুদ্রা', fallbackCurrency: 'বিকল্প মুদ্রা',
    autoRates: 'স্বয়ংক্রিয় হার', currencies: 'মুদ্রার তালিকা', rates: 'বিনিময় হার', updated: 'হালনাগাদের তারিখ', source: 'উৎস', values: 'হার (১ টাকা = ?)', rounding: 'রাউন্ডিং',
    plans: 'প্ল্যান', prices: 'দাম', period: 'সময়কাল', includes: 'যা থাকছে', highlight: 'বিশেষভাবে দেখান',
    subjects: 'বিষয়', levels: 'লেভেল', formats: 'পদ্ধতি', oneToOne: 'এক-এক', smallGroup: 'ছোট গ্রুপ', audience: 'কাদের জন্য', goals: 'লক্ষ্য', faqs: 'প্রশ্নোত্তর', keywords: 'খোঁজার শব্দ',
    whoFor: 'কাদের জন্য', challenges: 'চ্যালেঞ্জ', covers: 'যা পড়ানো হয়', foundation: 'ভিত্তি', examPractice: 'পরীক্ষার প্রস্তুতি', homework: 'বাড়ির কাজ', icon: 'আইকন', plate: 'ছবি-নকশা',
    board: 'বোর্ড', stage: 'স্তর', examSeries: 'পরীক্ষার সেশন', seriesNote: 'সেশন নোট', action: 'বোতাম', href: 'লিংক', covering: 'যা পড়ানো হয়', understanding: 'বোঝাপড়া', classes: 'ক্লাস',
    groups: 'গ্রুপ', focus: 'মনোযোগ', instruction: 'নির্দেশনা', languageNote: 'ভাষা নোট', modules: 'মডিউল', examination: 'পরীক্ষা', subject: 'বিষয়',
    comparison: 'তুলনা', benefits: 'সুবিধা', journey: 'যাত্রার ধাপ', mentorCriteria: 'মেন্টর বাছাইয়ের মানদণ্ড', portal: 'পোর্টাল', approved: 'অনুমোদিত',
  };
  const COLORS = { background: 'পেছনের রং', card: 'কার্ডের রং', gold: 'সোনালি', goldLight: 'হালকা সোনালি', glow: 'আলোর আভা', heading: 'শিরোনামের রং', text: 'লেখার রং', muted: 'হালকা লেখা' };
  const SIZES = { all: 'সব লেখা একসাথে', hero: 'হিরোর বড় শিরোনাম', headings: 'শিরোনাম', body: 'সাধারণ লেখা', small: 'ছোট লেখা' };
  const MOTION = { enabled: 'সব মোশন', openingSequence: 'প্রথমবার খুললে লোগোর অ্যানিমেশন', smoothScroll: 'মসৃণ স্ক্রল (কম্পিউটারে)', lightRing: 'হিরোর সোনালি আলোর রিং', pointerRing: 'মাউসের সাথে ঘোরা রিং', pinnedSections: 'স্ক্রলে থেমে থাকা সেকশন', magneticButtons: 'মাউসের দিকে টানা বোতাম', heroAutoplay: 'হিরো স্লাইড নিজে বদলানো' };
  const SECTIONS = { hero: 'হিরো স্লাইডার', facts: 'সংখ্যার সারি', understanding: 'Understanding comes before teaching', manifesto: 'আমানাহ ম্যানিফেস্টো', marquee: 'প্রোগ্রামের নামের চলমান সারি', programmes: 'প্রোগ্রাম ক্যারোসেল', journey: 'শিক্ষার্থীর যাত্রা', founder: 'প্রতিষ্ঠাতা', mentors: 'মেন্টর', portal: 'পোর্টালের ঝলক', fees: 'দাম', testimonials: 'অভিভাবকদের মতামত', faq: 'প্রশ্নোত্তর', cta: 'শেষের আহ্বান (CTA)' };
  const human = (k) => L[k] || String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
  const when = (iso) => { if (!iso) return ''; try { return new Date(iso).toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; } };
  const say = (msg) => { live.textContent = msg; const t = el(`<div class="w-toast" role="status">${esc(msg)}</div>`); document.body.append(t); setTimeout(() => t.remove(), 5200); };

  /* ---------------------------------------------------------------- server */
  async function api(action, payload = {}) {
    let token = '';
    try { const { data } = await SB.auth.getSession(); token = data && data.session ? data.session.access_token : ''; } catch (e) { /* sign in again below */ }
    if (!token) { signIn(); throw new Error('signed out'); }
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(Object.assign({ action }, payload)) });
    let j = {}; try { j = await r.json(); } catch (e) { /* empty answer */ }
    if (r.status === 401) { signIn(); throw new Error('signed out'); }
    return Object.assign({ status: r.status }, j);
  }
  function center(html) { pubBtn.disabled = true; app.innerHTML = `<div class="w-center"><div>${html}</div></div>`; }
  function signIn() {
    center('<h2>সাইন ইন করুন</h2><p>Command Centre-এর একই Gmail দিয়ে সাইন ইন করুন।</p><button class="w-btn w-gold" id="w-signin">Google দিয়ে সাইন ইন</button>');
    $('#w-signin').onclick = () => SB.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } });
  }

  /* ---------------------------------------------------------------- state */
  const docOf = (id) => S.seed.docs.find((d) => d.id === id);
  const rec = (id) => S.docs[id] || null;
  function status(id) {
    if (S.dirty.has(id)) return ['dirty', 'সেভ হয়নি'];
    const r = rec(id);
    if (r && r.data.draft != null) return ['draft', 'খসড়া'];
    if (r && r.data.version) return ['live', 'প্রকাশিত v' + r.data.version];
    return ['', 'আগের মতো'];
  }
  const pending = () => S.seed.docs.filter((d) => S.dirty.has(d.id) || (rec(d.id) && rec(d.id).data.draft != null)).map((d) => d.id);
  function refreshChrome() {
    S.seed.docs.forEach((d) => { const b = $(`.w-nav [data-doc="${d.id}"] .w-badge`); if (b) { const [cls, txt] = status(d.id); b.className = 'w-badge ' + cls; b.textContent = txt; } });
    const n = pending().length;
    pubBtn.disabled = !S.can.publish || !n;
    pubBtn.textContent = n ? `প্রকাশ করুন (${n})` : 'প্রকাশ করুন';
    const save = $('#w-save'); if (save) save.disabled = !S.can.edit || !S.dirty.has(CUR);
    const disc = $('#w-discard'); if (disc) disc.disabled = !S.can.edit || !(S.dirty.has(CUR) || (rec(CUR) && rec(CUR).data.draft != null));
  }
  const touch = () => { if (!S.dirty.has(CUR)) { S.dirty.add(CUR); refreshChrome(); } };
  window.addEventListener('beforeunload', (e) => { if (S && S.dirty.size) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------------------------------------------------------------- checks (the website's own rules, so a published change never breaks the site) */
  function problems(id, content) {
    const out = [], doc = docOf(id);
    const walk = (x, path) => {
      if (Array.isArray(x)) { const ids = x.filter((i) => i && typeof i === 'object' && typeof i.id === 'string').map((i) => i.id); const dup = ids.find((v, i) => ids.indexOf(v) !== i); if (dup) out.push(`"${dup}" আইডি দুবার আছে`); x.forEach((v, i) => walk(v, path + '[' + (i + 1) + ']')); return; }
      if (!x || typeof x !== 'object') return;
      Object.entries(x).forEach(([k, v]) => {
        if (k === 'e164' && v != null && !/^\+[1-9]\d{6,14}$/.test(String(v))) out.push(`নম্বরটা আন্তর্জাতিক রূপে লিখুন, যেমন +8801712345678 (${v})`);
        if (k === 'id' && typeof v === 'string' && !/^[a-z0-9][a-z0-9-]*$/.test(v)) out.push(`আইডি শুধু ছোট ইংরেজি অক্ষর, সংখ্যা আর - দিয়ে হবে (${v})`);
        if (k === 'photo' && v && !x.photoAlt) out.push('ছবির বর্ণনা (photoAlt) লিখুন');
        walk(v, path + '.' + k);
      });
    };
    if (doc.kind === 'theme') {
      const t = content[0] || {};
      Object.entries(t.colors || {}).forEach(([k, v]) => { if (!/^#[0-9a-f]{6}$/i.test(v)) out.push(`${COLORS[k] || k}: রং #RRGGBB রূপে দিন`); });
      Object.entries(t.text || {}).forEach(([k, v]) => { if (!(v >= 70 && v <= 140)) out.push(`${SIZES[k] || k}: ৭০ থেকে ১৪০-এর মধ্যে দিন`); });
    } else if (doc.kind === 'copy') {
      const defs = new Map(S.seed.copyGroups.flatMap((g) => g.keys));
      Object.entries(content).forEach(([k, v]) => { const d = defs.get(k) || ''; (d.match(/\{\w+\}/g) || []).forEach((p) => { if (!v.includes(p)) out.push(`"${d.slice(0, 50)}…": ${p} অংশটা রেখে দিন`); }); });
    } else if (doc.kind !== 'page') walk(content, '');
    return out;
  }

  /* ---------------------------------------------------------------- load and layout */
  async function load() {
    const r = await api('webLoad');
    if (r.status === 403) return center(`<h2>অনুমতি নেই</h2><p>${esc(r.error || '')}</p><a class="w-btn" href="/">Command Centre-এ ফিরুন</a>`);
    if (r.status !== 200 || !r.seed) return center(`<h2>লোড করা যায়নি</h2><p>${esc(r.error || 'Please try again.')}</p><button class="w-btn" onclick="location.reload()">আবার চেষ্টা করুন</button>`);
    S = { seed: r.seed, docs: r.docs || {}, files: r.files || {}, can: r.can || {}, build: r.build, W: {}, M: {}, base: {}, dirty: new Set(), blobs: {} };
    S.seed.docs.forEach((d) => {
      const x = rec(d.id);
      S.W[d.id] = clone(x ? (x.data.draft != null ? x.data.draft : x.data.published != null ? x.data.published : d.content) : d.content);
      S.M[d.id] = clone((x && x.data.media) || {});
      S.base[d.id] = x ? x.at : undefined;
    });
    app.innerHTML = '';
    const nav = el('<nav class="w-nav" aria-label="Website files"></nav>');
    S.seed.docs.forEach((d) => { const b = el(`<button type="button" data-doc="${esc(d.id)}"><span>${esc(d.label)}</span><span class="w-badge"></span></button>`); b.onclick = () => open(d.id); nav.append(b); });
    app.append(el('<div class="w-layout"></div>'));
    $('.w-layout').append(nav, el('<section class="w-main" id="w-main" tabindex="-1"></section>'));
    const want = decodeURIComponent(location.hash.slice(1));
    open(docOf(want) ? want : S.seed.docs[0].id);
    if (S.build !== 'configured' && S.can.publish) say('প্রকাশ করা যাবে, কিন্তু Netlify-এর build hook এখনো সেট করা নেই, তাই লাইভ সাইট নিজে আপডেট হবে না।');
  }

  function open(id) {
    CUR = id; history.replaceState(null, '', '#' + id);
    document.querySelectorAll('.w-nav button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.doc === id)));
    const doc = docOf(id), r = rec(id), main = $('#w-main');
    const meta = [r && r.data.version ? `প্রকাশিত v${r.data.version}, ${when(r.data.publishedAt)}${r.data.publishedBy ? ', ' + esc(r.data.publishedBy) : ''}` : 'এখনো এখান থেকে প্রকাশ হয়নি',
      r && r.data.draft != null ? `খসড়া: ${when(r.data.draftAt)}` : ''].filter(Boolean).join(' · ');
    main.innerHTML = '';
    main.append(el(`<div class="w-head"><h2>${esc(doc.label)}</h2><span class="w-meta">${meta}</span><div class="w-tools">
      <button type="button" class="w-btn w-gold" id="w-save">খসড়া সেভ</button>
      <button type="button" class="w-btn" id="w-discard">খসড়া বাতিল</button>
      <button type="button" class="w-btn" id="w-history">ইতিহাস${r && r.versions ? ' (' + r.versions + ')' : ''}</button></div></div>`));
    const note = NOTE[doc.id] || NOTE[doc.kind];
    if (note) main.append(el(`<p class="w-note">${esc(note)}</p>`));
    if (!S.can.edit) main.append(el('<p class="w-note warn">আপনি দেখতে পারেন, কিন্তু বদলানোর অনুমতি নেই।</p>'));
    main.append(el('<div id="w-problems"></div>'));
    const body = el('<div id="w-body"></div>'); main.append(body);
    ({ copy: copyEditor, theme: themeEditor, home: homeEditor, page: pageEditor }[doc.kind] || dataEditor)(body, id);
    if (!S.can.edit) body.querySelectorAll('input, textarea, select, button').forEach((x) => { x.disabled = true; });
    $('#w-save').onclick = () => save(id);
    $('#w-discard').onclick = () => discard(id);
    $('#w-history').onclick = () => showHistory(id);
    refreshChrome();
  }
  const reopen = () => { const y = window.scrollY; open(CUR); window.scrollTo(0, y); };

  /* ---------------------------------------------------------------- editors */
  function copyEditor(body, id) {
    const C = S.W[id];
    const search = el('<input class="w-search" type="search" placeholder="লেখা খুঁজুন (যেকোনো শব্দ)" aria-label="লেখা খুঁজুন">');
    body.append(search, el('<div style="height:12px"></div>'));
    const cards = [];
    S.seed.copyGroups.forEach((g) => {
      const n = g.keys.filter(([k]) => C[k] != null).length;
      const card = el(`<details class="w-card"><summary><span>${esc(GROUP[g.id] || g.id.replace(/^components\//, '').replace(/^pages\//, 'পেজ: '))}</span><span class="w-default">${g.keys.length} টি লেখা${n ? ', ' + n + ' টি বদলানো' : ''}</span></summary></details>`);
      g.keys.forEach(([k, def]) => {
        const f = el(`<div class="w-field" data-k="${esc(k)}"><label><span class="w-default">আগের লেখা:</span> ${esc(def)}</label><textarea rows="${Math.min(6, Math.max(1, Math.ceil(def.length / 70)))}" placeholder="${esc(def)}"></textarea><span class="w-key">${esc(k)}</span></div>`);
        const ta = $('textarea', f); ta.value = C[k] != null ? C[k] : '';
        ta.oninput = () => { if (ta.value.trim() === '') delete C[k]; else C[k] = ta.value; touch(); };
        card.append(f);
      });
      body.append(card); cards.push(card);
    });
    search.oninput = () => {
      const q = search.value.trim().toLowerCase();
      cards.forEach((card) => {
        let hit = 0;
        card.querySelectorAll('.w-field').forEach((f) => { const ok = !q || f.textContent.toLowerCase().includes(q) || $('textarea', f).value.toLowerCase().includes(q); f.hidden = !ok; if (ok) hit++; });
        card.hidden = q && !hit; card.open = !!q && hit > 0;
      });
    };
  }

  function themeEditor(body, id) {
    const T = S.W[id][0];
    const colors = el('<div class="w-card"><h3 style="margin:0 0 6px">রং</h3></div>');
    Object.keys(T.colors).forEach((k) => {
      const f = el(`<div class="w-field"><label>${esc(COLORS[k] || k)}</label><div class="w-color"><input type="color"><input type="text" maxlength="7" style="max-width:120px"></div></div>`);
      const [pick, txt] = f.querySelectorAll('input'); pick.value = T.colors[k]; txt.value = T.colors[k];
      pick.oninput = () => { T.colors[k] = pick.value; txt.value = pick.value; touch(); };
      txt.oninput = () => { T.colors[k] = txt.value.trim(); if (/^#[0-9a-f]{6}$/i.test(txt.value)) pick.value = txt.value; touch(); };
      colors.append(f);
    });
    const sizes = el('<div class="w-card"><h3 style="margin:0 0 6px">লেখার আকার</h3><p class="w-default" style="margin:0">১০০% = এখনকার আকার</p></div>');
    const range = (label, get, set, min, max, step, unit) => {
      const f = el(`<div class="w-field"><label>${esc(label)}</label><div class="w-range"><input type="range" min="${min}" max="${max}" step="${step}"><output></output></div></div>`);
      const r = $('input', f), o = $('output', f); r.value = get(); o.textContent = r.value + unit;
      r.oninput = () => { set(+r.value); o.textContent = r.value + unit; touch(); };
      return f;
    };
    Object.keys(T.text).forEach((k) => sizes.append(range(SIZES[k] || k, () => T.text[k], (v) => { T.text[k] = v; }, 70, 140, 5, '%')));
    const shape = el('<div class="w-card"><h3 style="margin:0 0 6px">আকার</h3></div>');
    shape.append(range('কোণের গোলাকার ভাব', () => T.corners, (v) => { T.corners = v; }, 0, 40, 1, ' px'), range('পেজের সর্বোচ্চ প্রস্থ', () => T.width, (v) => { T.width = v; }, 960, 1600, 20, ' px'));
    const motion = el('<div class="w-card"><h3 style="margin:0 0 6px">মোশন</h3></div>');
    Object.keys(T.motion).forEach((k) => {
      const f = el(`<label class="w-toggle"><input type="checkbox"><span>${esc(MOTION[k] || k)}</span></label>`);
      const c = $('input', f); c.checked = !!T.motion[k]; c.onchange = () => { T.motion[k] = c.checked; touch(); };
      motion.append(f);
    });
    body.append(colors, sizes, shape, motion);
  }

  function homeEditor(body, id) {
    const H = S.W[id][0];
    const draw = () => {
      body.innerHTML = '';
      H.sections.forEach((s, i) => {
        const row = el(`<div class="w-section${s.show ? '' : ' off'}"><input type="checkbox" aria-label="দেখান"><span class="w-name">${esc(SECTIONS[s.id] || s.id)}</span>
          <button type="button" class="w-btn w-small" aria-label="উপরে">↑</button><button type="button" class="w-btn w-small" aria-label="নিচে">↓</button></div>`);
        const [c, up, down] = row.querySelectorAll('input, button');
        c.checked = !!s.show; c.onchange = () => { s.show = c.checked; touch(); draw(); };
        up.disabled = i === 0; down.disabled = i === H.sections.length - 1;
        up.onclick = () => { H.sections.splice(i - 1, 0, H.sections.splice(i, 1)[0]); touch(); draw(); };
        down.onclick = () => { H.sections.splice(i + 1, 0, H.sections.splice(i, 1)[0]); touch(); draw(); };
        body.append(row);
      });
      if (!S.can.edit) body.querySelectorAll('input, button').forEach((x) => { x.disabled = true; });
    };
    draw();
  }

  function pageEditor(body, id) {
    const f = el('<div class="w-field"><label>পুরো পেজ</label><textarea class="w-page" spellcheck="true"></textarea></div>');
    const ta = $('textarea', f); ta.value = S.W[id]; ta.oninput = () => { S.W[id] = ta.value; touch(); };
    body.append(f);
  }

  /* any content file: forms built from the content itself */
  const isMap = (o) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length > 0 && Object.keys(o).every((k) => /^[A-Z]{3}$/.test(k));
  const titleOf = (x, i) => (x && typeof x === 'object' && (x.name || x.title || x.label || x.q || x.id)) || '#' + (i + 1);
  const blank = (x) => Array.isArray(x) ? [] : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === 'id' ? 'new-' + Date.now().toString(36) : blank(v)])) : typeof x === 'number' ? 0 : typeof x === 'boolean' ? false : x === null ? null : '';
  function dataEditor(body, id) {
    const content = S.W[id];
    if (Array.isArray(content) && content.length === 1 && content[0] && typeof content[0] === 'object') { body.append(objectForm(content[0], id)); return; }
    body.append(field(content, (v) => { S.W[id] = v; }, '', id, true));
  }
  function objectForm(obj, id) {
    const box = el('<div></div>');
    Object.keys(obj).forEach((k) => {
      if (k === 'photo') { box.append(photoField(obj, id)); return; }
      const v = obj[k];
      if (v && typeof v === 'object') {
        const sub = el(`<details class="w-card" ${Array.isArray(v) && v.length > 6 ? '' : 'open'}><summary><span>${esc(human(k))}</span></summary></details>`);
        sub.append(field(v, (nv) => { obj[k] = nv; }, k, id)); box.append(sub);
      } else box.append(field(v, (nv) => { obj[k] = nv; }, k, id));
    });
    return box;
  }
  function field(v, set, key, id, top) {
    if (Array.isArray(v)) {
      const box = el('<div class="w-sub"></div>');
      if (v.every((x) => x === null || typeof x !== 'object')) {
        v.forEach((x, i) => {
          const row = el('<div class="w-row" style="margin:6px 0"><input type="text" style="flex:1"><button type="button" class="w-btn w-small w-danger" aria-label="সরান">✕</button></div>');
          const [inp, del] = row.querySelectorAll('input, button'); inp.value = x ?? '';
          inp.oninput = () => { v[i] = typeof x === 'number' ? +inp.value : inp.value; touch(); };
          del.onclick = () => { v.splice(i, 1); touch(); reopen(); };
          box.append(row);
        });
        const add = el('<button type="button" class="w-btn w-small">+ যোগ করুন</button>'); add.onclick = () => { v.push(''); touch(); reopen(); }; box.append(add);
        return box;
      }
      v.forEach((item, i) => {
        const card = el(`<details class="w-item"><summary><span>${esc(titleOf(item, i))}</span><span class="w-default">${i + 1}/${v.length}</span></summary></details>`);
        card.append(item && typeof item === 'object' ? objectForm(item, id) : field(item, (nv) => { v[i] = nv; }, key, id));
        const tools = el(`<div class="w-item-tools"><button type="button" class="w-btn w-small">↑ উপরে</button><button type="button" class="w-btn w-small">↓ নিচে</button><button type="button" class="w-btn w-small w-danger">মুছুন</button></div>`);
        const [up, down, del] = tools.querySelectorAll('button');
        up.disabled = i === 0; down.disabled = i === v.length - 1;
        up.onclick = () => { v.splice(i - 1, 0, v.splice(i, 1)[0]); touch(); reopen(); };
        down.onclick = () => { v.splice(i + 1, 0, v.splice(i, 1)[0]); touch(); reopen(); };
        del.onclick = () => { if (confirm(`"${titleOf(item, i)}" মুছে ফেলবেন?`)) { v.splice(i, 1); touch(); reopen(); } };
        card.append(tools); box.append(card);
      });
      const add = el('<button type="button" class="w-btn w-small">+ নতুন যোগ করুন</button>');
      add.onclick = () => { v.push(blank(v[0] ?? '')); touch(); reopen(); };
      box.append(add);
      return box;
    }
    if (isMap(v)) {
      const box = el('<div class="w-sub"></div>');
      Object.keys(v).forEach((code) => {
        const row = el(`<div class="w-row" style="margin:6px 0"><span class="w-key" style="min-width:44px">${esc(code)}</span><input type="number" step="any" style="flex:1;max-width:220px"><button type="button" class="w-btn w-small w-danger" aria-label="সরান">✕</button></div>`);
        const [inp, del] = row.querySelectorAll('input, button'); inp.value = v[code];
        inp.oninput = () => { v[code] = inp.value === '' ? 0 : +inp.value; touch(); };
        del.onclick = () => { delete v[code]; touch(); reopen(); };
        box.append(row);
      });
      const add = el('<div class="w-row"><input type="text" maxlength="3" placeholder="USD" style="max-width:90px" aria-label="মুদ্রার কোড"><button type="button" class="w-btn w-small">+ মুদ্রা যোগ</button></div>');
      const [code, btn] = add.querySelectorAll('input, button');
      btn.onclick = () => { const c = code.value.trim().toUpperCase(); if (/^[A-Z]{3}$/.test(c) && !(c in v)) { v[c] = 0; touch(); reopen(); } };
      box.append(add);
      return box;
    }
    if (v && typeof v === 'object') return objectForm(v, id);
    const lab = key ? `<label>${esc(human(key))}</label>` : '';
    if (typeof v === 'boolean') {
      const f = el(`<label class="w-toggle"><input type="checkbox"><span>${esc(human(key))}</span></label>`);
      const c = $('input', f); c.checked = v; c.onchange = () => { set(c.checked); touch(); }; return f;
    }
    if (typeof v === 'number') {
      const f = el(`<div class="w-field">${lab}<input type="number" step="any"></div>`);
      const i = $('input', f); i.value = v; i.oninput = () => { set(i.value === '' ? 0 : +i.value); touch(); }; return f;
    }
    if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) {
      const f = el(`<div class="w-field">${lab}<div class="w-color"><input type="color"><input type="text" maxlength="7" style="max-width:120px"></div></div>`);
      const [p, t] = f.querySelectorAll('input'); p.value = v; t.value = v;
      p.oninput = () => { set(p.value); t.value = p.value; touch(); }; t.oninput = () => { set(t.value); touch(); }; return f;
    }
    const long = typeof v === 'string' && (v.length > 80 || v.includes('\n'));
    const f = el(`<div class="w-field">${lab}${long ? `<textarea rows="${Math.min(10, Math.ceil(v.length / 80) + 1)}"></textarea>` : '<input type="text">'}</div>`);
    const i = $('input, textarea', f); i.value = v ?? '';
    if (key === 'id' && typeof v === 'string' && v && !v.startsWith('new-')) { i.readOnly = true; i.title = 'আইডি বদলালে সাইটের লিংক ভেঙে যেতে পারে, তাই এটা বদলানো যায় না'; }
    i.oninput = () => { set(v === null && i.value === '' ? null : i.value); touch(); };
    return f;
  }

  function photoField(obj, id) {
    const cur = obj.photo;
    const name = typeof cur === 'string' && cur.startsWith('/images/uploads/') ? cur.slice(16) : '';
    const ref = name ? String(S.M[id][name] || '').slice(9) : '';
    const src = name ? (S.blobs[name] || S.files[ref] || '') : cur ? SITE + cur : '';
    const f = el(`<div class="w-field"><label>${esc(human('photo'))}</label><div class="w-photo">${src ? `<img alt="" src="${esc(src)}">` : '<div class="w-empty">এখনো ছবি নেই</div>'}
      <div class="w-row"><label class="w-btn w-small" style="cursor:pointer">ছবি আপলোড<input type="file" accept="image/jpeg,image/png,image/webp" hidden></label>
      ${cur ? '<button type="button" class="w-btn w-small w-danger">ছবি সরান</button>' : ''}</div></div><span class="w-default">JPG, PNG বা WebP, ৮ MB পর্যন্ত। খাড়া (portrait) ছবি সবচেয়ে ভালো দেখায়।</span></div>`);
    const input = $('input[type=file]', f), remove = $('button.w-danger', f);
    if (remove) remove.onclick = () => { obj.photo = null; touch(); reopen(); };
    input.onchange = async () => {
      const file = input.files && input.files[0]; if (!file) return;
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return say('শুধু JPG, PNG বা WebP ছবি দেওয়া যায়।');
      if (file.size > 8 * 1024 * 1024) return say('ছবিটা ৮ MB-এর বেশি। একটু ছোট করে দিন।');
      say('ছবি আপলোড হচ্ছে…');
      try {
        const r = await api('upload', { file: { size: file.size, type: file.type, name: file.name } });
        if (!r.ok) return say(r.reason || r.error || 'ছবি আপলোড করা যায়নি।');
        const up = await SB.storage.from('files').uploadToSignedUrl(r.path, r.token, file, { contentType: file.type });
        if (up && up.error) return say('ছবি আপলোড করা যায়নি: ' + (up.error.message || ''));
        const nm = ('photo-' + r.path.split('/').pop()).toLowerCase();
        S.M[id][nm] = 'fta-file:' + r.path; S.blobs[nm] = URL.createObjectURL(file);
        obj.photo = '/images/uploads/' + nm; touch(); reopen();
        say('ছবি যোগ হয়েছে। ছবির বর্ণনা লিখে খসড়া সেভ করুন।');
      } catch (e) { if (e.message !== 'signed out') say('ছবি আপলোড করা যায়নি।'); }
    };
    return f;
  }

  /* ---------------------------------------------------------------- save, discard, history, publish */
  function showProblems(list) {
    const box = $('#w-problems'); if (!box) return;
    box.innerHTML = list.length ? `<div class="w-note bad" role="alert"><b>সেভ করার আগে ঠিক করুন:</b><ul>${list.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>` : '';
  }
  async function save(id, quiet) {
    const bad = problems(id, S.W[id]); showProblems(id === CUR ? bad : []);
    if (bad.length) { if (id !== CUR) { open(id); showProblems(bad); } return false; }
    const r = await api('webSave', { id, content: S.W[id], media: S.M[id], base: S.base[id] });
    if (r.status === 409) { say(r.error); return false; }
    if (!r.ok) { say(r.error || 'সেভ করা যায়নি।'); return false; }
    S.docs[id] = Object.assign({}, S.docs[id] || { versions: 0 }, { data: r.data, at: r.at });
    S.base[id] = r.at; S.dirty.delete(id);
    if (!quiet) { say('খসড়া সেভ হয়েছে। প্রকাশ না করা পর্যন্ত লাইভ সাইট বদলাবে না।'); if (id === CUR) reopen(); }
    refreshChrome(); return true;
  }
  async function discard(id) {
    if (!confirm('এই ফাইলের খসড়া বাতিল করবেন? শেষ প্রকাশিত লেখায় ফিরে যাবে।')) return;
    const r = rec(id);
    if (r && r.data.draft != null) {
      const x = await api('webDiscard', { id }); if (!x.ok) return say(x.error || 'বাতিল করা যায়নি।');
      S.docs[id] = Object.assign({}, r, { data: x.data, at: x.at }); S.base[id] = x.at;
    }
    const y = rec(id); S.W[id] = clone(y && y.data.published != null ? y.data.published : docOf(id).content); S.M[id] = clone((y && y.data.media) || {});
    S.dirty.delete(id); say('খসড়া বাতিল হয়েছে।'); reopen();
  }
  function modal(html) {
    const m = el(`<div class="w-modal" role="dialog" aria-modal="true"><div>${html}</div></div>`);
    document.body.append(m); m.addEventListener('click', (e) => { if (e.target === m) m.remove(); });
    const first = m.querySelector('button'); if (first) first.focus();
    m.addEventListener('keydown', (e) => { if (e.key === 'Escape') m.remove(); });
    return m;
  }
  async function showHistory(id) {
    const r = await api('webHistory', { id });
    const list = r.versions || [];
    const m = modal(`<h3>${esc(docOf(id).label)}: প্রকাশের ইতিহাস</h3>${list.length ? list.map((v) => `<div class="w-section"><span class="w-name">v${v.version} · ${esc(when(v.at))}${v.by ? ' · ' + esc(v.by) : ''}</span>${S.can.edit ? `<button type="button" class="w-btn w-small" data-v="${v.version}">এই ভার্সন খসড়ায় আনুন</button>` : ''}</div>`).join('') : '<p class="w-note">এখনো কোনো ভার্সন প্রকাশ হয়নি।</p>'}<div class="w-row" style="margin-top:14px"><button type="button" class="w-btn">বন্ধ করুন</button></div>`);
    m.querySelectorAll('[data-v]').forEach((b) => { b.onclick = async () => {
      const x = await api('webRestore', { id, version: +b.dataset.v }); if (!x.ok) return say(x.error || 'ফেরানো যায়নি।');
      S.docs[id] = Object.assign({}, rec(id), { data: x.data, at: x.at }); S.base[id] = x.at; S.W[id] = clone(x.data.draft); S.M[id] = clone(x.data.media || {}); S.dirty.delete(id);
      m.remove(); say(`v${b.dataset.v} খসড়ায় এসেছে। দেখে প্রকাশ করুন।`); if (id === CUR) reopen(); else refreshChrome();
    }; });
    m.querySelector('.w-row .w-btn').onclick = () => m.remove();
  }
  pubBtn.onclick = async () => {
    for (const id of [...S.dirty]) { if (!(await save(id, true))) return; }
    const ids = pending(); if (!ids.length) return;
    const m = modal(`<h3>ওয়েবসাইটে প্রকাশ করবেন?</h3><p>এই অংশগুলো লাইভ সাইটে যাবে:</p><ul>${ids.map((x) => `<li>${esc(docOf(x).label)}</li>`).join('')}</ul><p class="w-default">প্রকাশের পর সাইট নতুন করে তৈরি হয়, কয়েক মিনিট লাগে। আগের প্রতিটি ভার্সন ইতিহাসে থাকে।</p><div class="w-row"><button type="button" class="w-btn w-gold" id="w-go">হ্যাঁ, প্রকাশ করুন</button><button type="button" class="w-btn" id="w-no">এখন না</button></div>`);
    $('#w-no', m).onclick = () => m.remove();
    $('#w-go', m).onclick = async () => {
      $('#w-go', m).disabled = true;
      const r = await api('webPublish', { ids }); m.remove();
      if (!r.ok) return say(r.error || 'প্রকাশ করা যায়নি।');
      (r.published || []).forEach((p) => { const x = rec(p.id); if (x) { x.data = Object.assign({}, x.data, { published: S.W[p.id], draft: null, version: p.version, publishedAt: new Date().toISOString() }); x.versions = (x.versions || 0) + 1; } });
      say(r.build === 'started' ? 'প্রকাশ হয়েছে। লাইভ সাইট কয়েক মিনিটের মধ্যে আপডেট হবে।'
        : r.build === 'not_configured' ? 'প্রকাশ হয়েছে, কিন্তু Netlify-এর build hook সেট করা নেই, তাই লাইভ সাইট এখনই বদলাবে না।'
          : 'প্রকাশ হয়েছে, কিন্তু সাইট আপডেট শুরু করা যায়নি। পরে আবার প্রকাশ চাপুন।');
      reopen();
    };
  };

  /* ---------------------------------------------------------------- start */
  async function start() {
    if (!window.supabase || !window.supabase.createClient || !CFG.supabaseUrl) return center('<h2>সাইন-ইন চালু হয়নি</h2><p>পেজটা আবার লোড করুন।</p>');
    SB = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'fta-auth' } });
    let session = null;
    try { session = (await SB.auth.getSession()).data.session; } catch (e) { /* treated as signed out */ }
    if (!session) return signIn();
    try { await load(); } catch (e) { if (e.message !== 'signed out') center(`<h2>লোড করা যায়নি</h2><p>${esc(e.message)}</p>`); }
  }
  start();
})();
