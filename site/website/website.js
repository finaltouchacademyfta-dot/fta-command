/* =====================================================================
   FTA Command Centre · Website page (finaltouch.academy)
   Edit the public website's wording, look, homepage sections, fees, contact details,
   photos and pages, save drafts, publish, look back through versions.
   Uses the same Gmail sign-in as the Command Centre; the server (server/website.mjs)
   decides who may look, edit and publish (Owner, and Admins unless switched off).
   Language: follows the Command Centre's own setting (localStorage "fta-lang"):
   English unless Bangla is chosen. The switch in the top bar changes both.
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
  const SITE = 'https://finaltouchacademyfta.netlify.app';
  let SB = null, S = null, CUR = null;

  /* ---------------------------------------------------------------- language */
  const LANG = (() => { try { return localStorage.getItem('fta-lang') === 'bn' ? 'bn' : 'en'; } catch (e) { return 'en'; } })();
  const BN = LANG === 'bn';
  const tr = (en, bn) => (BN ? bn : en);
  const pick = (map, k) => (map[k] ? map[k][BN ? 1 : 0] : undefined);
  document.documentElement.lang = LANG;

  /* ---------------------------------------------------------------- words */
  const DOC = {
    copy: 'All wording', theme: 'Colours, text size and motion', home: 'Homepage sections', pricing: 'Fees and currencies', site: 'Contact and general details',
    leadership: 'Founder', 'founder-message': "Founder's message", programmes: 'Programmes', subjects: 'Subjects', qualifications: 'English Medium levels',
    national: 'Bangla Medium and English Version', faqs: 'FAQs', approach: 'Approach, steps and benefits', mentors: 'Mentor profiles',
    testimonials: "Parents' testimonials", policies: 'Class and payment policies', 'privacy-policy': 'Privacy policy', terms: 'Terms',
  };
  const GROUP = {
    'pages/index': ['Homepage', 'হোমপেজ'], 'pages/about': ['About page', 'About পেজ'], 'pages/approach': ['Our Approach page', 'Our Approach পেজ'],
    'pages/mentors': ['Mentors page', 'Mentors পেজ'], 'pages/contact': ['Contact page', 'Contact পেজ'], 'pages/programmes/index': ['Programmes page', 'Programmes পেজ'],
    'pages/programmes/[family]': ['Each programme page', 'প্রতিটি প্রোগ্রামের পেজ'], 'pages/subjects/[subject]': ['Each subject page', 'প্রতিটি বিষয়ের পেজ'],
    'pages/404': ['Page not found (404)', 'পেজ না পাওয়া গেলে (404)'],
    'components/HeroSlider': ['Hero slider (top of the homepage)', 'হিরো স্লাইডার (সবার উপরে)'], 'components/HeroArt': ['Hero illustration', 'হিরোর ছবি-অংশ'],
    'components/Header': ['Top menu', 'উপরের মেনু'], 'components/Footer': ['Footer', 'নিচের অংশ (ফুটার)'], 'components/MobileBar': ['Phone bottom bar', 'মোবাইলের নিচের বোতাম'],
    'components/EnquiryForm': ['Demo and consultation form', 'ডেমো ও কনসালটেশন ফর্ম'], 'components/EnquiryPage': ['Booking pages', 'বুকিং পেজ'],
    'components/FactsStrip': ['Facts strip', 'সংখ্যার সারি'], 'components/StageCarousel': ['Programme carousel', 'প্রোগ্রাম ক্যারোসেল'],
    'components/CtaBand': ['Closing call to action', 'শেষের আহ্বান (CTA)'], 'components/PortalPreview': ['Portal preview', 'পোর্টালের ঝলক'],
    'components/Pricing': ['Fees section', 'দামের অংশ'], 'components/WhatsAppComposer': ['WhatsApp message composer', 'WhatsApp বার্তা লেখার অংশ'],
    'components/AmanahManifesto': ['Amanah manifesto', 'আমানাহ ম্যানিফেস্টো'], 'components/FounderSpotlight': ['Founder section', 'প্রতিষ্ঠাতার অংশ'],
    'components/FounderMessage': ["Founder's message", 'প্রতিষ্ঠাতার বার্তা'], 'components/Testimonials': ["Parents' testimonials", 'অভিভাবকদের মতামত'],
    'components/LegalPage': ['Policy pages', 'নীতির পেজ'], 'components/Comparison': ['Comparison panel', 'তুলনার প্যানেল'],
    'components/BenefitsShowcase': ['Benefit cards', 'সুবিধার কার্ড'], 'components/Journey': ['Student journey', 'যাত্রার ধাপ'], 'components/Portrait': ['Photo placeholder', 'ছবির জায়গা'],
  };
  const NOTE = {
    copy: ['Every piece of wording on the site. Leave a box empty to keep the original wording. Keep parts like {name} or {headline}: the real name or fee fills them in.',
      'সাইটের প্রতিটি লেখা এখানে। ঘর খালি রাখলে আগের লেখাই থাকে। {name} বা {headline}-এর মতো অংশ রেখে দিন: ওখানে আসল নাম বা দাম নিজে বসে।'],
    theme: ['Colours, text sizes, corners, page width and each motion effect. A change here applies across the whole site.',
      'রং, লেখার আকার, কোণ, পেজের প্রস্থ আর প্রতিটি মোশন। বদলালে পুরো সাইটে একসাথে বদলায়।'],
    home: ['The homepage shows these sections from top to bottom in this order. Move them with the arrows; untick a section to hide it.',
      'হোমপেজের সেকশনগুলো উপর থেকে নিচে এই ক্রমে দেখায়। তীর দিয়ে সরান, টিক তুলে দিলে সেকশনটা লুকায়।'],
    pricing: ['Write fees in taka. You can set an exact price in any currency; otherwise an approximate price is shown using the exchange rates. The fees section shows on the site only when "published" is ticked.',
      'দাম টাকায় লিখুন। চাইলে কোনো মুদ্রায় নির্দিষ্ট দাম দিন; না দিলে বিনিময় হার দিয়ে আনুমানিক দেখায়। "published" চালু না করলে দামের অংশ সাইটে দেখায় না।'],
    site: ['Contact details. Write numbers in international form, for example +8801712345678. Add numbers from other countries under "phones".',
      'যোগাযোগের তথ্য। নম্বর আন্তর্জাতিক রূপে লিখুন, যেমন +8801712345678। অন্য দেশের নম্বর "phones"-এ যোগ করুন।'],
    leadership: ["Upload the founder's photo and write a short description of it (photoAlt). Save the draft, then publish.",
      'প্রতিষ্ঠাতার ছবি আপলোড করুন আর ছবির বর্ণনা (photoAlt) লিখুন। খসড়া সেভ করে প্রকাশ করুন।'],
    page: ['This is the full text of the page. Leave the part between the two --- lines (title, status) as it is; change the text below it.',
      'এটা পুরো পেজের লেখা। উপরের দুই --- লাইনের মাঝের অংশ (title, status) বদলাবেন না; তার নিচে লেখা বদলান।'],
  };
  const L = {
    name: ['Name', 'নাম'], shortName: ['Short name', 'ছোট নাম'], title: ['Title', 'শিরোনাম'], label: ['Label', 'লেবেল'], menuLabel: ['Menu name', 'মেনুর নাম'],
    text: ['Text', 'লেখা'], summary: ['Summary', 'সংক্ষেপ'], lead: ['Opening paragraph', 'প্রথম অনুচ্ছেদ'], description: ['Description', 'বিবরণ'],
    q: ['Question', 'প্রশ্ন'], a: ['Answer', 'উত্তর'], id: ['ID (English, no spaces)', 'আইডি (ইংরেজি, ফাঁকা ছাড়া)'], order: ['Order', 'ক্রম'], status: ['Status', 'অবস্থা'],
    note: ['Note', 'নোট'], group: ['Group', 'গ্রুপ'], page: ['Page', 'পেজ'], home: ['Show on the homepage', 'হোমপেজে দেখান'], kind: ['Type', 'ধরন'],
    photo: ['Photo', 'ছবি'], photoAlt: ['Photo description', 'ছবির বর্ণনা'], role: ['Role', 'পদ'], quote: ['Quote', 'উক্তি'], profile: ['Profile', 'পরিচিতি'],
    messageLink: ['Message link', 'বার্তার লিংক'], contact: ['Contact', 'যোগাযোগ'], whatsapp: ['WhatsApp', 'WhatsApp'], e164: ['Number (with + and country code)', 'নম্বর (+দেশের কোডসহ)'],
    display: ['Shown as', 'যেভাবে দেখাবে'], verified: ['Verified', 'যাচাই করা'], email: ['Email', 'ইমেইল'], address: ['Address', 'ঠিকানা'], office: ['Office', 'অফিস'],
    lines: ['Lines', 'লাইন'], phones: ['Other numbers (any country)', 'অন্য নম্বর (যেকোনো দেশ)'], hours: ['Office hours', 'অফিসের সময়'], social: ['Social pages', 'সোশ্যাল পেজ'],
    url: ['Link', 'লিংক'], mapUrl: ['Map link', 'ম্যাপের লিংক'], confirmed: ['Confirmed', 'নিশ্চিত'], motto: ['Motto', 'মূলমন্ত্র'], belief: ['Belief', 'বিশ্বাস'],
    founder: ['Founder', 'প্রতিষ্ঠাতা'], portalUrl: ['Portal address', 'পোর্টালের ঠিকানা'], published: ['Show on the site (published)', 'সাইটে দেখান (published)'],
    sampleInPreview: ['Show samples in the preview', 'প্রিভিউতে নমুনা দেখান'], headline: ['Headline', 'মূল লাইন'], intro: ['Introduction', 'ভূমিকা'],
    baseCurrency: ['Base currency', 'মূল মুদ্রা'], fallbackCurrency: ['Fallback currency', 'বিকল্প মুদ্রা'], autoRates: ['Automatic rates', 'স্বয়ংক্রিয় হার'],
    currencies: ['Currencies', 'মুদ্রার তালিকা'], rates: ['Exchange rates', 'বিনিময় হার'], updated: ['Date updated', 'হালনাগাদের তারিখ'], source: ['Source', 'উৎস'],
    values: ['Rates (1 taka = ?)', 'হার (১ টাকা = ?)'], rounding: ['Rounding', 'রাউন্ডিং'], plans: ['Plans', 'প্ল্যান'], prices: ['Prices', 'দাম'], period: ['Period', 'সময়কাল'],
    includes: ['Includes', 'যা থাকছে'], highlight: ['Highlight', 'বিশেষভাবে দেখান'], subjects: ['Subjects', 'বিষয়'], levels: ['Levels', 'লেভেল'], formats: ['Formats', 'পদ্ধতি'],
    oneToOne: ['One to one', 'এক-এক'], smallGroup: ['Small group', 'ছোট গ্রুপ'], audience: ['Who it is for', 'কাদের জন্য'], goals: ['Goals', 'লক্ষ্য'], faqs: ['FAQs', 'প্রশ্নোত্তর'],
    keywords: ['Search words', 'খোঁজার শব্দ'], whoFor: ['Who it is for', 'কাদের জন্য'], challenges: ['Challenges', 'চ্যালেঞ্জ'], covers: ['What is taught', 'যা পড়ানো হয়'],
    foundation: ['Foundation', 'ভিত্তি'], examPractice: ['Exam practice', 'পরীক্ষার প্রস্তুতি'], homework: ['Homework', 'বাড়ির কাজ'], icon: ['Icon', 'আইকন'], plate: ['Picture style', 'ছবি-নকশা'],
    board: ['Board', 'বোর্ড'], stage: ['Stage', 'স্তর'], examSeries: ['Exam series', 'পরীক্ষার সেশন'], seriesNote: ['Series note', 'সেশন নোট'], action: ['Button', 'বোতাম'], href: ['Link', 'লিংক'],
    covering: ['What is covered', 'যা পড়ানো হয়'], understanding: ['Understanding', 'বোঝাপড়া'], classes: ['Classes', 'ক্লাস'], groups: ['Groups', 'গ্রুপ'], focus: ['Focus', 'মনোযোগ'],
    instruction: ['Instruction', 'নির্দেশনা'], languageNote: ['Language note', 'ভাষা নোট'], modules: ['Modules', 'মডিউল'], examination: ['Examination', 'পরীক্ষা'], subject: ['Subject', 'বিষয়'],
    comparison: ['Comparison', 'তুলনা'], benefits: ['Benefits', 'সুবিধা'], journey: ['Student journey', 'যাত্রার ধাপ'], mentorCriteria: ['Mentor selection criteria', 'মেন্টর বাছাইয়ের মানদণ্ড'],
    portal: ['Portal', 'পোর্টাল'], approved: ['Approved', 'অনুমোদিত'],
  };
  const COLORS = { background: ['Background', 'পেছনের রং'], card: ['Cards', 'কার্ডের রং'], gold: ['Gold', 'সোনালি'], goldLight: ['Light gold', 'হালকা সোনালি'], glow: ['Glow', 'আলোর আভা'],
    heading: ['Headings', 'শিরোনামের রং'], text: ['Text', 'লেখার রং'], muted: ['Muted text', 'হালকা লেখা'] };
  const SIZES = { all: ['All text together', 'সব লেখা একসাথে'], hero: ['Hero headline', 'হিরোর বড় শিরোনাম'], headings: ['Headings', 'শিরোনাম'], body: ['Body text', 'সাধারণ লেখা'], small: ['Small text', 'ছোট লেখা'] };
  const MOTION = { enabled: ['All motion', 'সব মোশন'], openingSequence: ['Logo animation on the first visit', 'প্রথমবার খুললে লোগোর অ্যানিমেশন'], smoothScroll: ['Smooth scrolling (computers)', 'মসৃণ স্ক্রল (কম্পিউটারে)'],
    lightRing: ['Golden light ring in the hero', 'হিরোর সোনালি আলোর রিং'], pointerRing: ['Ring that follows the mouse', 'মাউসের সাথে ঘোরা রিং'], pinnedSections: ['Sections that pause while scrolling', 'স্ক্রলে থেমে থাকা সেকশন'],
    magneticButtons: ['Buttons that pull towards the mouse', 'মাউসের দিকে টানা বোতাম'], heroAutoplay: ['Hero slides change by themselves', 'হিরো স্লাইড নিজে বদলানো'] };
  const SECTIONS = { hero: ['Hero slider', 'হিরো স্লাইডার'], facts: ['Facts strip', 'সংখ্যার সারি'], understanding: ['Understanding comes before teaching', 'Understanding comes before teaching'],
    manifesto: ['Amanah manifesto', 'আমানাহ ম্যানিফেস্টো'], marquee: ['Moving line of programme names', 'প্রোগ্রামের নামের চলমান সারি'], programmes: ['Programme carousel', 'প্রোগ্রাম ক্যারোসেল'],
    journey: ['Student journey', 'শিক্ষার্থীর যাত্রা'], founder: ['Founder', 'প্রতিষ্ঠাতা'], mentors: ['Mentors', 'মেন্টর'], portal: ['Portal preview', 'পোর্টালের ঝলক'], fees: ['Fees', 'দাম'],
    testimonials: ["Parents' testimonials", 'অভিভাবকদের মতামত'], faq: ['FAQs', 'প্রশ্নোত্তর'], cta: ['Closing call to action', 'শেষের আহ্বান (CTA)'] };
  const human = (k) => pick(L, k) || String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());
  const docLabel = (d) => (BN ? d.label : DOC[d.id] || human(d.id));
  const when = (iso) => { if (!iso) return ''; try { return new Date(iso).toLocaleString(BN ? 'bn-BD' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; } };
  const say = (msg) => { live.textContent = msg; const t = el(`<div class="w-toast" role="status">${esc(msg)}</div>`); document.body.append(t); setTimeout(() => t.remove(), 5200); };

  /* the top bar, in the chosen language, with the language switch */
  function topBar() {
    const site = $('#w-live-site'); if (site) { site.textContent = tr('View live site', 'লাইভ সাইট দেখুন'); site.href = SITE + '/'; }
    pubBtn.textContent = tr('Publish', 'প্রকাশ করুন');
    const loading = $('#w-app .w-center'); if (loading) loading.textContent = tr('Loading…', 'লোড হচ্ছে…');
    const sw = $('#w-lang'); if (!sw) return;
    sw.setAttribute('aria-label', tr('Language', 'ভাষা'));
    sw.querySelectorAll('button').forEach((b) => {
      const on = b.dataset.lang === LANG;
      b.setAttribute('aria-pressed', String(on));
      if (b.dataset.lang === 'bn') b.textContent = BN ? 'বাংলা' : 'Bangla';
      b.onclick = () => {
        if (on) return;
        if (S && S.dirty.size) { say(tr('Save or discard your changes first, then switch the language.', 'আগে বদলগুলো সেভ বা বাতিল করুন, তারপর ভাষা বদলান।')); return; }
        try { localStorage.setItem('fta-lang', b.dataset.lang); } catch (e) { /* the page keeps its language */ }
        location.reload();
      };
    });
  }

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
    center(`<h2>${tr('Sign in', 'সাইন ইন করুন')}</h2><p>${tr('Sign in with the same Gmail as the Command Centre.', 'Command Centre-এর একই Gmail দিয়ে সাইন ইন করুন।')}</p><button class="w-btn w-gold" id="w-signin">${tr('Sign in with Google', 'Google দিয়ে সাইন ইন')}</button>`);
    $('#w-signin').onclick = () => SB.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } });
  }

  /* ---------------------------------------------------------------- state */
  const docOf = (id) => S.seed.docs.find((d) => d.id === id);
  const rec = (id) => S.docs[id] || null;
  function status(id) {
    if (S.dirty.has(id)) return ['dirty', tr('Not saved', 'সেভ হয়নি')];
    const r = rec(id);
    if (r && r.data.draft != null) return ['draft', tr('Draft', 'খসড়া')];
    if (r && r.data.version) return ['live', tr('Published v', 'প্রকাশিত v') + r.data.version];
    return ['', tr('Unchanged', 'আগের মতো')];
  }
  const pending = () => S.seed.docs.filter((d) => S.dirty.has(d.id) || (rec(d.id) && rec(d.id).data.draft != null)).map((d) => d.id);
  function refreshChrome() {
    S.seed.docs.forEach((d) => { const b = $(`.w-nav [data-doc="${d.id}"] .w-badge`); if (b) { const [cls, txt] = status(d.id); b.className = 'w-badge ' + cls; b.textContent = txt; } });
    const n = pending().length;
    pubBtn.disabled = !S.can.publish || !n;
    pubBtn.textContent = n ? `${tr('Publish', 'প্রকাশ করুন')} (${n})` : tr('Publish', 'প্রকাশ করুন');
    const save = $('#w-save'); if (save) save.disabled = !S.can.edit || !S.dirty.has(CUR);
    const disc = $('#w-discard'); if (disc) disc.disabled = !S.can.edit || !(S.dirty.has(CUR) || (rec(CUR) && rec(CUR).data.draft != null));
  }
  const touch = () => { if (!S.dirty.has(CUR)) { S.dirty.add(CUR); refreshChrome(); } };
  window.addEventListener('beforeunload', (e) => { if (S && S.dirty.size) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------------------------------------------------------------- checks (the website's own rules, so a published change never breaks the site) */
  function problems(id, content) {
    const out = [], doc = docOf(id);
    const walk = (x, path) => {
      if (Array.isArray(x)) { const ids = x.filter((i) => i && typeof i === 'object' && typeof i.id === 'string').map((i) => i.id); const dup = ids.find((v, i) => ids.indexOf(v) !== i); if (dup) out.push(tr(`The ID "${dup}" is used twice`, `"${dup}" আইডি দুবার আছে`)); x.forEach((v, i) => walk(v, path + '[' + (i + 1) + ']')); return; }
      if (!x || typeof x !== 'object') return;
      Object.entries(x).forEach(([k, v]) => {
        if (k === 'e164' && v != null && !/^\+[1-9]\d{6,14}$/.test(String(v))) out.push(tr(`Write the number in international form, for example +8801712345678 (${v})`, `নম্বরটা আন্তর্জাতিক রূপে লিখুন, যেমন +8801712345678 (${v})`));
        if (k === 'id' && typeof v === 'string' && !/^[a-z0-9][a-z0-9-]*$/.test(v)) out.push(tr(`An ID may use only small English letters, numbers and - (${v})`, `আইডি শুধু ছোট ইংরেজি অক্ষর, সংখ্যা আর - দিয়ে হবে (${v})`));
        if (k === 'photo' && v && !x.photoAlt) out.push(tr('Write a description of the photo (photoAlt)', 'ছবির বর্ণনা (photoAlt) লিখুন'));
        walk(v, path + '.' + k);
      });
    };
    if (doc.kind === 'theme') {
      const t = content[0] || {};
      Object.entries(t.colors || {}).forEach(([k, v]) => { if (!/^#[0-9a-f]{6}$/i.test(v)) out.push(`${pick(COLORS, k) || k}: ${tr('give the colour as #RRGGBB', 'রং #RRGGBB রূপে দিন')}`); });
      Object.entries(t.text || {}).forEach(([k, v]) => { if (!(v >= 70 && v <= 140)) out.push(`${pick(SIZES, k) || k}: ${tr('use a value from 70 to 140', '৭০ থেকে ১৪০-এর মধ্যে দিন')}`); });
    } else if (doc.kind === 'copy') {
      const defs = new Map(S.seed.copyGroups.flatMap((g) => g.keys));
      Object.entries(content).forEach(([k, v]) => { const d = defs.get(k) || ''; (d.match(/\{\w+\}/g) || []).forEach((p) => { if (!v.includes(p)) out.push(`"${d.slice(0, 50)}…": ${tr(`keep the ${p} part`, `${p} অংশটা রেখে দিন`)}`); }); });
    } else if (doc.kind !== 'page') walk(content, '');
    return out;
  }

  /* ---------------------------------------------------------------- load and layout */
  async function load() {
    const r = await api('webLoad');
    if (r.status === 403) return center(`<h2>${tr('No access', 'অনুমতি নেই')}</h2><p>${esc(r.error || '')}</p><a class="w-btn" href="/">${tr('Back to the Command Centre', 'Command Centre-এ ফিরুন')}</a>`);
    if (r.status !== 200 || !r.seed) return center(`<h2>${tr('Could not load', 'লোড করা যায়নি')}</h2><p>${esc(r.error || 'Please try again.')}</p><button class="w-btn" onclick="location.reload()">${tr('Try again', 'আবার চেষ্টা করুন')}</button>`);
    S = { seed: r.seed, docs: r.docs || {}, files: r.files || {}, can: r.can || {}, build: r.build, W: {}, M: {}, base: {}, dirty: new Set(), blobs: {} };
    S.seed.docs.forEach((d) => {
      const x = rec(d.id);
      S.W[d.id] = clone(x ? (x.data.draft != null ? x.data.draft : x.data.published != null ? x.data.published : d.content) : d.content);
      S.M[d.id] = clone((x && x.data.media) || {});
      S.base[d.id] = x ? x.at : undefined;
    });
    app.innerHTML = '';
    const nav = el(`<nav class="w-nav" aria-label="${tr('Website files', 'ওয়েবসাইটের ফাইল')}"></nav>`);
    S.seed.docs.forEach((d) => { const b = el(`<button type="button" data-doc="${esc(d.id)}"><span>${esc(docLabel(d))}</span><span class="w-badge"></span></button>`); b.onclick = () => open(d.id); nav.append(b); });
    app.append(el('<div class="w-layout"></div>'));
    $('.w-layout').append(nav, el('<section class="w-main" id="w-main" tabindex="-1"></section>'));
    const want = decodeURIComponent(location.hash.slice(1));
    open(docOf(want) ? want : S.seed.docs[0].id);
    if (S.build !== 'configured' && S.can.publish) say(tr('You can publish, but the Netlify build hook is not set yet, so the live site will not update by itself.', 'প্রকাশ করা যাবে, কিন্তু Netlify-এর build hook এখনো সেট করা নেই, তাই লাইভ সাইট নিজে আপডেট হবে না।'));
  }

  function open(id) {
    CUR = id; history.replaceState(null, '', '#' + id);
    document.querySelectorAll('.w-nav button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.doc === id)));
    const doc = docOf(id), r = rec(id), main = $('#w-main');
    const meta = [r && r.data.version ? `${tr('Published', 'প্রকাশিত')} v${r.data.version}, ${when(r.data.publishedAt)}${r.data.publishedBy ? ', ' + esc(r.data.publishedBy) : ''}` : tr('Not published from here yet', 'এখনো এখান থেকে প্রকাশ হয়নি'),
      r && r.data.draft != null ? `${tr('Draft', 'খসড়া')}: ${when(r.data.draftAt)}` : ''].filter(Boolean).join(' · ');
    main.innerHTML = '';
    main.append(el(`<div class="w-head"><h2>${esc(docLabel(doc))}</h2><span class="w-meta">${meta}</span><div class="w-tools">
      <button type="button" class="w-btn w-gold" id="w-save">${tr('Save draft', 'খসড়া সেভ')}</button>
      <button type="button" class="w-btn" id="w-discard">${tr('Discard draft', 'খসড়া বাতিল')}</button>
      <button type="button" class="w-btn" id="w-history">${tr('History', 'ইতিহাস')}${r && r.versions ? ' (' + r.versions + ')' : ''}</button></div></div>`));
    const note = pick(NOTE, doc.id) || pick(NOTE, doc.kind);
    if (note) main.append(el(`<p class="w-note">${esc(note)}</p>`));
    if (!S.can.edit) main.append(el(`<p class="w-note warn">${tr('You can look, but you do not have permission to make changes.', 'আপনি দেখতে পারেন, কিন্তু বদলানোর অনুমতি নেই।')}</p>`));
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
    const search = el(`<input class="w-search" type="search" placeholder="${tr('Search the wording (any word)', 'লেখা খুঁজুন (যেকোনো শব্দ)')}" aria-label="${tr('Search the wording', 'লেখা খুঁজুন')}">`);
    body.append(search, el('<div style="height:12px"></div>'));
    const cards = [];
    S.seed.copyGroups.forEach((g) => {
      const n = g.keys.filter(([k]) => C[k] != null).length, total = g.keys.length;
      const count = tr(`${total} ${total === 1 ? 'item' : 'items'}${n ? ', ' + n + ' changed' : ''}`, `${total} টি লেখা${n ? ', ' + n + ' টি বদলানো' : ''}`);
      const name = pick(GROUP, g.id) || g.id.replace(/^components\//, '').replace(/^pages\//, tr('Page: ', 'পেজ: '));
      const card = el(`<details class="w-card"><summary><span>${esc(name)}</span><span class="w-default">${count}</span></summary></details>`);
      g.keys.forEach(([k, def]) => {
        const f = el(`<div class="w-field" data-k="${esc(k)}"><label><span class="w-default">${tr('Original:', 'আগের লেখা:')}</span> ${esc(def)}</label><textarea rows="${Math.min(6, Math.max(1, Math.ceil(def.length / 70)))}" placeholder="${esc(def)}"></textarea><span class="w-key">${esc(k)}</span></div>`);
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
    const colors = el(`<div class="w-card"><h3 style="margin:0 0 6px">${tr('Colours', 'রং')}</h3></div>`);
    Object.keys(T.colors).forEach((k) => {
      const f = el(`<div class="w-field"><label>${esc(pick(COLORS, k) || k)}</label><div class="w-color"><input type="color"><input type="text" maxlength="7" style="max-width:120px"></div></div>`);
      const [pickr, txt] = f.querySelectorAll('input'); pickr.value = T.colors[k]; txt.value = T.colors[k];
      pickr.oninput = () => { T.colors[k] = pickr.value; txt.value = pickr.value; touch(); };
      txt.oninput = () => { T.colors[k] = txt.value.trim(); if (/^#[0-9a-f]{6}$/i.test(txt.value)) pickr.value = txt.value; touch(); };
      colors.append(f);
    });
    const sizes = el(`<div class="w-card"><h3 style="margin:0 0 6px">${tr('Text size', 'লেখার আকার')}</h3><p class="w-default" style="margin:0">${tr('100% = the current size', '১০০% = এখনকার আকার')}</p></div>`);
    const range = (label, get, set, min, max, step, unit) => {
      const f = el(`<div class="w-field"><label>${esc(label)}</label><div class="w-range"><input type="range" min="${min}" max="${max}" step="${step}"><output></output></div></div>`);
      const r = $('input', f), o = $('output', f); r.value = get(); o.textContent = r.value + unit;
      r.oninput = () => { set(+r.value); o.textContent = r.value + unit; touch(); };
      return f;
    };
    Object.keys(T.text).forEach((k) => sizes.append(range(pick(SIZES, k) || k, () => T.text[k], (v) => { T.text[k] = v; }, 70, 140, 5, '%')));
    const shape = el(`<div class="w-card"><h3 style="margin:0 0 6px">${tr('Shape', 'আকার')}</h3></div>`);
    shape.append(range(tr('Corner roundness', 'কোণের গোলাকার ভাব'), () => T.corners, (v) => { T.corners = v; }, 0, 40, 1, ' px'), range(tr('Maximum page width', 'পেজের সর্বোচ্চ প্রস্থ'), () => T.width, (v) => { T.width = v; }, 960, 1600, 20, ' px'));
    const motion = el(`<div class="w-card"><h3 style="margin:0 0 6px">${tr('Motion', 'মোশন')}</h3></div>`);
    Object.keys(T.motion).forEach((k) => {
      const f = el(`<label class="w-toggle"><input type="checkbox"><span>${esc(pick(MOTION, k) || k)}</span></label>`);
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
        const row = el(`<div class="w-section${s.show ? '' : ' off'}"><input type="checkbox" aria-label="${tr('Show', 'দেখান')}"><span class="w-name">${esc(pick(SECTIONS, s.id) || s.id)}</span>
          <button type="button" class="w-btn w-small" aria-label="${tr('Move up', 'উপরে')}">↑</button><button type="button" class="w-btn w-small" aria-label="${tr('Move down', 'নিচে')}">↓</button></div>`);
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
    const f = el(`<div class="w-field"><label>${tr('Whole page', 'পুরো পেজ')}</label><textarea class="w-page" spellcheck="true"></textarea></div>`);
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
          const row = el(`<div class="w-row" style="margin:6px 0"><input type="text" style="flex:1"><button type="button" class="w-btn w-small w-danger" aria-label="${tr('Remove', 'সরান')}">✕</button></div>`);
          const [inp, del] = row.querySelectorAll('input, button'); inp.value = x ?? '';
          inp.oninput = () => { v[i] = typeof x === 'number' ? +inp.value : inp.value; touch(); };
          del.onclick = () => { v.splice(i, 1); touch(); reopen(); };
          box.append(row);
        });
        const add = el(`<button type="button" class="w-btn w-small">${tr('+ Add', '+ যোগ করুন')}</button>`); add.onclick = () => { v.push(''); touch(); reopen(); }; box.append(add);
        return box;
      }
      v.forEach((item, i) => {
        const card = el(`<details class="w-item"><summary><span>${esc(titleOf(item, i))}</span><span class="w-default">${i + 1}/${v.length}</span></summary></details>`);
        card.append(item && typeof item === 'object' ? objectForm(item, id) : field(item, (nv) => { v[i] = nv; }, key, id));
        const tools = el(`<div class="w-item-tools"><button type="button" class="w-btn w-small">${tr('↑ Up', '↑ উপরে')}</button><button type="button" class="w-btn w-small">${tr('↓ Down', '↓ নিচে')}</button><button type="button" class="w-btn w-small w-danger">${tr('Delete', 'মুছুন')}</button></div>`);
        const [up, down, del] = tools.querySelectorAll('button');
        up.disabled = i === 0; down.disabled = i === v.length - 1;
        up.onclick = () => { v.splice(i - 1, 0, v.splice(i, 1)[0]); touch(); reopen(); };
        down.onclick = () => { v.splice(i + 1, 0, v.splice(i, 1)[0]); touch(); reopen(); };
        del.onclick = () => { if (confirm(tr(`Delete "${titleOf(item, i)}"?`, `"${titleOf(item, i)}" মুছে ফেলবেন?`))) { v.splice(i, 1); touch(); reopen(); } };
        card.append(tools); box.append(card);
      });
      const add = el(`<button type="button" class="w-btn w-small">${tr('+ Add new', '+ নতুন যোগ করুন')}</button>`);
      add.onclick = () => { v.push(blank(v[0] ?? '')); touch(); reopen(); };
      box.append(add);
      return box;
    }
    if (isMap(v)) {
      const box = el('<div class="w-sub"></div>');
      Object.keys(v).forEach((code) => {
        const row = el(`<div class="w-row" style="margin:6px 0"><span class="w-key" style="min-width:44px">${esc(code)}</span><input type="number" step="any" style="flex:1;max-width:220px"><button type="button" class="w-btn w-small w-danger" aria-label="${tr('Remove', 'সরান')}">✕</button></div>`);
        const [inp, del] = row.querySelectorAll('input, button'); inp.value = v[code];
        inp.oninput = () => { v[code] = inp.value === '' ? 0 : +inp.value; touch(); };
        del.onclick = () => { delete v[code]; touch(); reopen(); };
        box.append(row);
      });
      const add = el(`<div class="w-row"><input type="text" maxlength="3" placeholder="USD" style="max-width:90px" aria-label="${tr('Currency code', 'মুদ্রার কোড')}"><button type="button" class="w-btn w-small">${tr('+ Add currency', '+ মুদ্রা যোগ')}</button></div>`);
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
    if (key === 'id' && typeof v === 'string' && v && !v.startsWith('new-')) { i.readOnly = true; i.title = tr('Changing an ID can break links on the site, so it cannot be changed', 'আইডি বদলালে সাইটের লিংক ভেঙে যেতে পারে, তাই এটা বদলানো যায় না'); }
    i.oninput = () => { set(v === null && i.value === '' ? null : i.value); touch(); };
    return f;
  }

  function photoField(obj, id) {
    const cur = obj.photo;
    const name = typeof cur === 'string' && cur.startsWith('/images/uploads/') ? cur.slice(16) : '';
    const ref = name ? String(S.M[id][name] || '').slice(9) : '';
    const src = name ? (S.blobs[name] || S.files[ref] || '') : cur ? SITE + cur : '';
    const f = el(`<div class="w-field"><label>${esc(human('photo'))}</label><div class="w-photo">${src ? `<img alt="" src="${esc(src)}">` : `<div class="w-empty">${tr('No photo yet', 'এখনো ছবি নেই')}</div>`}
      <div class="w-row"><label class="w-btn w-small" style="cursor:pointer">${tr('Upload photo', 'ছবি আপলোড')}<input type="file" accept="image/jpeg,image/png,image/webp" hidden></label>
      ${cur ? `<button type="button" class="w-btn w-small w-danger">${tr('Remove photo', 'ছবি সরান')}</button>` : ''}</div></div><span class="w-default">${tr('JPG, PNG or WebP, up to 8 MB. An upright (portrait) photo looks best.', 'JPG, PNG বা WebP, ৮ MB পর্যন্ত। খাড়া (portrait) ছবি সবচেয়ে ভালো দেখায়।')}</span></div>`);
    const input = $('input[type=file]', f), remove = $('button.w-danger', f);
    if (remove) remove.onclick = () => { obj.photo = null; touch(); reopen(); };
    input.onchange = async () => {
      const file = input.files && input.files[0]; if (!file) return;
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return say(tr('Only JPG, PNG or WebP photos can be used.', 'শুধু JPG, PNG বা WebP ছবি দেওয়া যায়।'));
      if (file.size > 8 * 1024 * 1024) return say(tr('The photo is larger than 8 MB. Please use a smaller one.', 'ছবিটা ৮ MB-এর বেশি। একটু ছোট করে দিন।'));
      say(tr('Uploading the photo…', 'ছবি আপলোড হচ্ছে…'));
      try {
        const r = await api('upload', { file: { size: file.size, type: file.type, name: file.name } });
        if (!r.ok) return say(r.reason || r.error || tr('The photo could not be uploaded.', 'ছবি আপলোড করা যায়নি।'));
        const up = await SB.storage.from('files').uploadToSignedUrl(r.path, r.token, file, { contentType: file.type });
        if (up && up.error) return say(tr('The photo could not be uploaded: ', 'ছবি আপলোড করা যায়নি: ') + (up.error.message || ''));
        const nm = ('photo-' + r.path.split('/').pop()).toLowerCase();
        S.M[id][nm] = 'fta-file:' + r.path; S.blobs[nm] = URL.createObjectURL(file);
        obj.photo = '/images/uploads/' + nm; touch(); reopen();
        say(tr('Photo added. Write its description, save the draft, then publish.', 'ছবি যোগ হয়েছে। বর্ণনা লিখে খসড়া সেভ করুন, তারপর প্রকাশ করুন।'));
      } catch (e) { if (e.message !== 'signed out') say(tr('The photo could not be uploaded.', 'ছবি আপলোড করা যায়নি।')); }
    };
    return f;
  }

  /* ---------------------------------------------------------------- save, discard, history, publish */
  function showProblems(list) {
    const box = $('#w-problems'); if (!box) return;
    box.innerHTML = list.length ? `<div class="w-note bad" role="alert"><b>${tr('Fix these before saving:', 'সেভ করার আগে ঠিক করুন:')}</b><ul>${list.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>` : '';
  }
  async function save(id, quiet) {
    const bad = problems(id, S.W[id]); showProblems(id === CUR ? bad : []);
    if (bad.length) { if (id !== CUR) { open(id); showProblems(bad); } return false; }
    const r = await api('webSave', { id, content: S.W[id], media: S.M[id], base: S.base[id] });
    if (r.status === 409) { say(r.error); return false; }
    if (!r.ok) { say(r.error || tr('Could not save.', 'সেভ করা যায়নি।')); return false; }
    S.docs[id] = Object.assign({}, S.docs[id] || { versions: 0 }, { data: r.data, at: r.at });
    S.base[id] = r.at; S.dirty.delete(id);
    if (!quiet) { say(tr('Draft saved. The live site will not change until you publish.', 'খসড়া সেভ হয়েছে। প্রকাশ না করা পর্যন্ত লাইভ সাইট বদলাবে না।')); if (id === CUR) reopen(); }
    refreshChrome(); return true;
  }
  async function discard(id) {
    if (!confirm(tr('Discard the draft of this file? It goes back to the last published version.', 'এই ফাইলের খসড়া বাতিল করবেন? শেষ প্রকাশিত লেখায় ফিরে যাবে।'))) return;
    const r = rec(id);
    if (r && r.data.draft != null) {
      const x = await api('webDiscard', { id }); if (!x.ok) return say(x.error || tr('Could not discard.', 'বাতিল করা যায়নি।'));
      S.docs[id] = Object.assign({}, r, { data: x.data, at: x.at }); S.base[id] = x.at;
    }
    const y = rec(id); S.W[id] = clone(y && y.data.published != null ? y.data.published : docOf(id).content); S.M[id] = clone((y && y.data.media) || {});
    S.dirty.delete(id); say(tr('Draft discarded.', 'খসড়া বাতিল হয়েছে।')); reopen();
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
    const m = modal(`<h3>${esc(docLabel(docOf(id)))}: ${tr('publishing history', 'প্রকাশের ইতিহাস')}</h3>${list.length ? list.map((v) => `<div class="w-section"><span class="w-name">v${v.version} · ${esc(when(v.at))}${v.by ? ' · ' + esc(v.by) : ''}</span>${S.can.edit ? `<button type="button" class="w-btn w-small" data-v="${v.version}">${tr('Bring this version back as a draft', 'এই ভার্সন খসড়ায় আনুন')}</button>` : ''}</div>`).join('') : `<p class="w-note">${tr('No version has been published yet.', 'এখনো কোনো ভার্সন প্রকাশ হয়নি।')}</p>`}<div class="w-row" style="margin-top:14px"><button type="button" class="w-btn">${tr('Close', 'বন্ধ করুন')}</button></div>`);
    m.querySelectorAll('[data-v]').forEach((b) => { b.onclick = async () => {
      const x = await api('webRestore', { id, version: +b.dataset.v }); if (!x.ok) return say(x.error || tr('Could not bring it back.', 'ফেরানো যায়নি।'));
      S.docs[id] = Object.assign({}, rec(id), { data: x.data, at: x.at }); S.base[id] = x.at; S.W[id] = clone(x.data.draft); S.M[id] = clone(x.data.media || {}); S.dirty.delete(id);
      m.remove(); say(tr(`v${b.dataset.v} is now the draft. Check it, then publish.`, `v${b.dataset.v} খসড়ায় এসেছে। দেখে প্রকাশ করুন।`)); if (id === CUR) reopen(); else refreshChrome();
    }; });
    m.querySelector('.w-row .w-btn').onclick = () => m.remove();
  }
  pubBtn.onclick = async () => {
    for (const id of [...S.dirty]) { if (!(await save(id, true))) return; }
    const ids = pending(); if (!ids.length) return;
    const m = modal(`<h3>${tr('Publish to the website?', 'ওয়েবসাইটে প্রকাশ করবেন?')}</h3><p>${tr('These parts will go to the live site:', 'এই অংশগুলো লাইভ সাইটে যাবে:')}</p><ul>${ids.map((x) => `<li>${esc(docLabel(docOf(x)))}</li>`).join('')}</ul><p class="w-default">${tr('After publishing, the site is rebuilt; this takes a few minutes. Every earlier version stays in the history.', 'প্রকাশের পর সাইট নতুন করে তৈরি হয়, কয়েক মিনিট লাগে। আগের প্রতিটি ভার্সন ইতিহাসে থাকে।')}</p><div class="w-row"><button type="button" class="w-btn w-gold" id="w-go">${tr('Yes, publish', 'হ্যাঁ, প্রকাশ করুন')}</button><button type="button" class="w-btn" id="w-no">${tr('Not now', 'এখন না')}</button></div>`);
    $('#w-no', m).onclick = () => m.remove();
    $('#w-go', m).onclick = async () => {
      $('#w-go', m).disabled = true;
      const r = await api('webPublish', { ids }); m.remove();
      if (!r.ok) return say(r.error || tr('Could not publish.', 'প্রকাশ করা যায়নি।'));
      (r.published || []).forEach((p) => { const x = rec(p.id); if (x) { x.data = Object.assign({}, x.data, { published: S.W[p.id], draft: null, version: p.version, publishedAt: new Date().toISOString() }); x.versions = (x.versions || 0) + 1; } });
      say(r.build === 'started' ? tr('Published. The live site will update within a few minutes.', 'প্রকাশ হয়েছে। লাইভ সাইট কয়েক মিনিটের মধ্যে আপডেট হবে।')
        : r.build === 'not_configured' ? tr('Published, but the Netlify build hook is not set, so the live site will not change yet.', 'প্রকাশ হয়েছে, কিন্তু Netlify-এর build hook সেট করা নেই, তাই লাইভ সাইট এখনই বদলাবে না।')
          : tr('Published, but the site update could not be started. Press Publish again later.', 'প্রকাশ হয়েছে, কিন্তু সাইট আপডেট শুরু করা যায়নি। পরে আবার প্রকাশ চাপুন।'));
      reopen();
    };
  };

  /* ---------------------------------------------------------------- start */
  async function start() {
    topBar();
    if (!window.supabase || !window.supabase.createClient || !CFG.supabaseUrl) return center(`<h2>${tr('Sign-in did not start', 'সাইন-ইন চালু হয়নি')}</h2><p>${tr('Reload the page.', 'পেজটা আবার লোড করুন।')}</p>`);
    SB = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'fta-auth' } });
    let session = null;
    try { session = (await SB.auth.getSession()).data.session; } catch (e) { /* treated as signed out */ }
    if (!session) return signIn();
    try { await load(); } catch (e) { if (e.message !== 'signed out') center(`<h2>${tr('Could not load', 'লোড করা যায়নি')}</h2><p>${esc(e.message)}</p>`); }
  }
  start();
})();
