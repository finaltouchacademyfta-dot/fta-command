/* Website page (/website/) in Chromium, against the real server function (netlify/functions/api.mjs)
   and a fake Supabase. Edits wording, colours, sizes, motion, homepage sections, contact numbers and
   the founder photo; publishes; checks what the website's build receives; history and restore;
   read-only and refused roles; phone layout. Run: python3 build.py && node tests/w-website-page.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'site'), PORT = 8791, BASE = 'http://localhost:' + PORT;
Object.assign(process.env, { SUPABASE_URL: 'https://fake.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'service-key', OWNER_EMAIL: 'owner@gmail.com', URL: BASE,
  WEBSITE_CONTENT_TOKEN: 'content-token-0123456789-abcdef', WEBSITE_BUILD_HOOK: 'https://api.netlify.com/build_hooks/hook123' });
const T = { members: [{ email: 'admin@gmail.com', role: 'Admin', active: true }, { email: 'men@gmail.com', role: 'Mentor', active: true, mentor_id: 'MEN-1' }], records: [], audit_log: [] };
const TOKENS = { 'tok-owner': 'owner@gmail.com', 'tok-admin': 'admin@gmail.com', 'tok-men': 'men@gmail.com' };
let seq = 0; const stamp = () => new Date(Date.UTC(2026, 11, 13, 11, 0, 0, ++seq)).toISOString().replace('Z', '+00:00');
const hooks = [], uploads = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, o = {}) => {
  const u = new URL(url), H = o.headers || {};
  if (u.host.startsWith('localhost')) return realFetch(url, o);
  const res = (st, body) => new Response(body == null ? '' : JSON.stringify(body), { status: st });
  if (u.host === 'api.netlify.com') { hooks.push(u.pathname); return res(200, {}); }
  if (H.apikey !== 'service-key') return res(401, {});
  if (u.pathname === '/auth/v1/user') { const e = TOKENS[(H.Authorization || '').replace('Bearer ', '')]; return e ? res(200, { email: e, email_confirmed_at: '2026-01-01' }) : res(401, {}); }
  if (u.pathname === '/storage/v1/object/sign/files') return res(200, JSON.parse(o.body).paths.map(p => ({ path: p, signedURL: '/object/sign/files/' + p + '?token=signed' })));
  if (u.pathname.startsWith('/storage/v1/object/upload/sign/files/')) return res(200, { url: '/object/upload/sign/files/' + u.pathname.slice(37) + '?token=up-tok' });
  const m = u.pathname.match(/^\/rest\/v1\/(\w+)$/); const tbl = m && T[m[1]]; if (!tbl) return res(404);
  const filt = []; u.searchParams.forEach((v, k) => { if (['select', 'order', 'on_conflict', 'limit'].includes(k)) return; const [op, ...r] = v.split('.'); filt.push([k, op, r.join('.')]); });
  const match = r => filt.every(([k, op, v]) => op === 'eq' ? String(r[k]) === v : op === 'gt' ? r[k] > v : true);
  if (!o.method || o.method === 'GET') { let rows = tbl.filter(match); const rg = H.Range; if (rg) { const [a, b] = rg.split('-').map(Number); rows = rows.slice(a, b + 1); } return res(rg ? 206 : 200, rows); }
  if (o.method === 'POST') { const body = JSON.parse(o.body), out = []; const keys = (u.searchParams.get('on_conflict') || '').split(',').filter(Boolean);
    (Array.isArray(body) ? body : [body]).forEach(r => { r = Object.assign({}, r); if (m[1] !== 'audit_log') r.updated_at = stamp(); const i = keys.length ? tbl.findIndex(x => keys.every(k => x[k] === r[k])) : -1; if (i > -1) tbl[i] = Object.assign({}, tbl[i], r); else tbl.push(r); out.push(i > -1 ? tbl[i] : r); });
    return res(201, /return=minimal/.test(H.Prefer || '') ? null : out); }
  return res(405);
};
const STUB = `window.supabase = { createClient: () => ({
  auth: { getSession: async () => ({ data: { session: localStorage.getItem('test-token') ? { access_token: localStorage.getItem('test-token') } : null } }), onAuthStateChange() {}, signInWithOAuth: async () => { window.__signin = true; } },
  storage: { from: () => ({ uploadToSignedUrl: async (p, t, f) => { await fetch('/test-upload?path=' + encodeURIComponent(p) + '&token=' + t, { method: 'POST', body: f }); return { data: { path: p }, error: null }; } }) } }) };`;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
let fails = 0; const ok = (c, msg, x) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${msg}${!c && x !== undefined ? '  -> ' + JSON.stringify(x).slice(0, 240) : ''}`); if (!c) fails++; };

(async () => {
  const api = (await import('../netlify/functions/api.mjs')).default, content = (await import('../netlify/functions/website-content.mjs')).default;
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, BASE), chunks = []; for await (const c of req) chunks.push(c); const body = Buffer.concat(chunks);
    const send = async (r) => { res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); };
    if (u.pathname === '/config.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end("window.FTA_CONFIG = { supabaseUrl: 'https://fake.supabase.co', supabaseAnonKey: 'anon', apiUrl: '/api' };"); }
    if (u.pathname === '/vendor/supabase.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(STUB); }
    if (u.pathname === '/test-upload') { uploads.push({ path: u.searchParams.get('path'), size: body.length }); res.writeHead(200); return res.end('{}'); }
    if (u.pathname === '/api' && req.method === 'POST') return send(await api(new Request(BASE + '/api', { method: 'POST', headers: { Authorization: req.headers.authorization || '', 'Content-Type': 'application/json' }, body })));
    if (u.pathname === '/api/website-content') return send(await content(new Request(BASE + u.pathname + u.search, { headers: { Authorization: req.headers.authorization || '' } })));
    let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  }).listen(PORT);
  const browser = await chromium.launch();
  const errors = [];
  const pageAs = async (tok, viewport = { width: 1280, height: 900 }, lang) => {
    const ctx = await browser.newContext({ viewport }); const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(String(e))); page.on('dialog', d => d.accept());
    await page.addInitScript(([t, l]) => { localStorage.setItem('test-token', t); if (l) localStorage.setItem('fta-lang', l); }, [tok, lang]);
    await page.goto(BASE + '/website/'); await page.waitForSelector('.w-nav button, .w-center h2', { timeout: 15000 });
    return page;
  };
  const badge = (p, id) => p.$eval(`.w-nav [data-doc="${id}"] .w-badge`, e => e.textContent);
  try {
    /* the Owner edits (in Bangla here; English is checked further down) */
    const p = await pageAs('tok-owner', undefined, 'bn');
    ok((await p.$$('.w-nav button')).length === 18, 'Owner sees the 18 website files');
    ok(await p.$eval('#w-main h2', e => e.textContent) === 'সব লেখা', 'opens on all the wording');
    await p.fill('.w-search', 'Book a Demo Class');
    const field = p.locator('.w-field[data-k="hero-slider.book-a-demo-class"] textarea');
    ok(await field.isVisible(), 'search finds the hero button text');
    await field.fill('Book a free demo');
    ok(await badge(p, 'copy') === 'সেভ হয়নি', 'unsaved change is marked');
    await p.click('#w-save'); await p.waitForFunction(() => document.querySelector('.w-nav [data-doc="copy"] .w-badge').textContent === 'খসড়া');
    ok(true, 'draft saved; marked as a draft');
    await p.click('.w-nav [data-doc="theme"]');
    const gold = p.locator('.w-color input[type=text]').nth(2); await gold.fill('#c9a45c');
    await p.locator('.w-range input').nth(2).evaluate(e => { e.value = 110; e.dispatchEvent(new Event('input', { bubbles: true })); });
    const ring = p.locator('.w-toggle', { hasText: 'মাউসের সাথে ঘোরা রিং' }).locator('input'); ok(!(await ring.isChecked()), 'the mouse ring shows as off');
    await p.click('#w-save'); await p.waitForFunction(() => document.querySelector('.w-nav [data-doc="theme"] .w-badge').textContent === 'খসড়া');
    await p.click('.w-nav [data-doc="home"]');
    if (process.env.SHOTS) { await p.click('.w-nav [data-doc="theme"]'); await p.screenshot({ path: '/tmp/w-theme.png' }); await p.click('.w-nav [data-doc="home"]'); }
    const rows = p.locator('.w-section');
    await rows.filter({ hasText: 'প্রোগ্রামের নামের চলমান সারি' }).locator('input').uncheck();
    const faq = rows.filter({ hasText: 'প্রশ্নোত্তর' }); for (let i = 0; i < 3; i++) await faq.locator('button[aria-label="উপরে"]').click();
    await p.click('#w-save'); await p.waitForFunction(() => document.querySelector('.w-nav [data-doc="home"] .w-badge').textContent === 'খসড়া');
    ok(true, 'theme and homepage drafts saved');
    await p.click('.w-nav [data-doc="site"]');
    const num = p.locator('.w-field', { hasText: 'নম্বর (+দেশের কোডসহ)' }).first().locator('input');
    await num.fill('12345'); await p.click('#w-save');
    await p.waitForSelector('#w-problems .w-note.bad');
    ok(/আন্তর্জাতিক রূপে/.test(await p.textContent('#w-problems')), 'a wrong phone number is explained and not saved');
    await num.fill('+8801712345678'); await p.click('#w-save'); await p.waitForFunction(() => document.querySelector('.w-nav [data-doc="site"] .w-badge').textContent === 'খসড়া');
    ok(await p.textContent('#w-problems') === '', 'a correct international number saves');
    await p.click('.w-nav [data-doc="leadership"]');
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await p.setInputFiles('.w-photo input[type=file]', { name: 'founder.png', mimeType: 'image/png', buffer: png });
    await p.waitForSelector('.w-photo img'); ok(uploads.length === 1 && /^office\/\d{4}-\d{2}\/[a-z0-9]+\.png$/.test(uploads[0].path), 'founder photo uploaded to the private files store', uploads);
    await p.click('#w-save'); await p.waitForFunction(() => document.querySelector('.w-nav [data-doc="leadership"] .w-badge').textContent === 'খসড়া');
    if (process.env.SHOTS) await p.screenshot({ path: '/tmp/w-leadership.png' });
    ok(await p.textContent('#w-publish') === 'প্রকাশ করুন (5)', 'publish button counts the five changed files');
    await p.click('#w-publish'); await p.click('#w-go');
    await p.waitForSelector('.w-toast:has-text("প্রকাশ হয়েছে")');
    ok(hooks.length === 1 && await badge(p, 'copy') === 'প্রকাশিত v1', 'published; Netlify asked to rebuild', hooks);
    /* what the website's build receives */
    const W = await (await realFetch(BASE + '/api/website-content', { headers: { Authorization: 'Bearer content-token-0123456789-abcdef' } })).json();
    const doc = pth => (W.docs.find(d => d.path === pth) || {}).content;
    ok(doc('src/content/copy.json')['hero-slider.book-a-demo-class'] === 'Book a free demo', 'website gets the new button text');
    const th = doc('src/content/data/theme.yaml')[0]; ok(th.colors.gold === '#c9a45c' && th.text.headings === 110 && th.motion.pointerRing === false, 'website gets the colour, heading size and motion', th.text);
    const home = doc('src/content/data/home.yaml')[0].sections, ids = home.map(s => s.id);
    ok(home.find(s => s.id === 'marquee').show === false && ids.indexOf('faq') < ids.indexOf('testimonials') - 1, 'website gets the homepage order and the hidden section', ids);
    ok(doc('src/content/data/site.yaml')[0].contact.whatsapp.e164 === '+8801712345678', 'website gets the number');
    const ph = doc('src/content/data/leadership.yaml')[0].photo, name = ph && ph.slice(16);
    ok(/^\/images\/uploads\/photo-[a-z0-9]+\.png$/.test(ph) && /token=signed/.test(W.media[name] || ''), 'website gets the founder photo with a download link', { ph, media: W.media });
    /* history and restore */
    await p.click('.w-nav [data-doc="copy"]'); await p.click('#w-history'); await p.waitForSelector('.w-modal');
    if (process.env.SHOTS) await p.screenshot({ path: '/tmp/w-history.png' });
    ok(/v1/.test(await p.textContent('.w-modal')), 'history lists the published version');
    await p.click('.w-modal [data-v="1"]'); await p.waitForFunction(() => document.querySelector('.w-nav [data-doc="copy"] .w-badge').textContent === 'খসড়া');
    ok(true, 'restoring a version puts it in the draft');
    await p.reload(); await p.waitForSelector('.w-nav button');
    ok(await badge(p, 'copy') === 'খসড়া' && await badge(p, 'theme') === 'প্রকাশিত v1', 'after reload, drafts and versions are still there');
    /* Admins and other roles */
    T.records.push({ collection: 'perm', id: 'Admin', data: { web: 'v' }, deleted: false, updated_at: stamp() }, { collection: 'perm', id: '_set', data: { 'Admin|web|e': 1, 'Admin|web|p': 1 }, deleted: false, updated_at: stamp() });
    const a = await pageAs('tok-admin', undefined, 'bn'); await a.click('.w-nav [data-doc="copy"]');
    ok(/বদলানোর অনুমতি নেই/.test(await a.textContent('#w-main')) && await a.$eval('#w-body textarea', e => e.disabled) && await a.$eval('#w-publish', e => e.disabled), 'an Admin the Owner made read-only can look but not edit or publish');
    const mn = await pageAs('tok-men', undefined, 'bn');
    ok(/অনুমতি নেই/.test(await mn.textContent('main')), 'a mentor is told they have no access');
    const sg = await pageAs('', undefined, 'bn');
    ok(/সাইন ইন করুন/.test(await sg.textContent('main')), 'signed out: asked to sign in with Google');
    const ph2 = await pageAs('tok-owner', { width: 390, height: 844 }, 'bn');
    ok(await ph2.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'fits a phone screen without sideways scrolling');
    /* English: the Command Centre's default language, with no Bangla anywhere on the page */
    const e = await pageAs('tok-owner');
    const noBangla = async (what) => { const t = await e.evaluate(() => document.body.innerText); const m = t.match(/.{0,25}[\u0980-\u09FF].{0,25}/); ok(!m, 'English: no Bangla ' + what, m && m[0]); };
    ok(await e.$eval('html', x => x.lang) === 'en' && await e.$eval('#w-main h2', x => x.textContent) === 'All wording' && await e.textContent('#w-live-site') === 'View live site', 'opens in English by default, like the Command Centre');
    await noBangla('on the wording page');
    for (const d of ['theme', 'home', 'pricing', 'site', 'leadership', 'programmes', 'privacy-policy']) { await e.click(`.w-nav [data-doc="${d}"]`); await noBangla('on ' + d); }
    ok(await badge(e, 'copy') === 'Draft' && await badge(e, 'theme') === 'Published v1' && await badge(e, 'terms') === 'Unchanged', 'English labels for drafts and versions');
    await e.click('.w-nav [data-doc="copy"]'); await e.click('#w-history'); await e.waitForSelector('.w-modal'); await noBangla('in the history'); await e.click('.w-modal .w-row .w-btn');
    await e.click('#w-publish'); await e.waitForSelector('.w-modal'); ok(/Yes, publish/.test(await e.textContent('.w-modal')), 'English publish dialog'); await noBangla('in the publish dialog'); await e.click('#w-no');
    await e.click('.w-nav [data-doc="site"]'); const box = e.locator('#w-body input[type=text]:not([readonly])').first(); await box.fill((await box.inputValue()) + ' x');
    await e.click('#w-lang [data-lang="bn"]'); await e.waitForSelector('.w-toast:has-text("Save or discard")');
    ok(await e.$eval('html', x => x.lang) === 'en', 'the language waits while a change is unsaved');
    await e.click('#w-discard'); await e.waitForSelector('.w-toast:has-text("Draft discarded")');
    await Promise.all([e.waitForNavigation(), e.click('#w-lang [data-lang="bn"]')]); await e.waitForSelector('.w-nav button');
    ok(await e.$eval('html', x => x.lang) === 'bn' && await e.textContent('#w-live-site') === 'লাইভ সাইট দেখুন' && await e.$eval('#w-lang [data-lang="bn"]', x => x.getAttribute('aria-pressed')) === 'true', 'the switch turns the page to Bangla');
    ok(await e.evaluate(() => localStorage.getItem('fta-lang')) === 'bn', 'and keeps it as the Command Centre language');
    const ph3 = await pageAs('tok-owner', { width: 390, height: 844 });
    ok(await ph3.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'English fits a phone screen too');
    ok(errors.length === 0, 'no script errors', errors);
  } catch (e) { console.log('FAIL  ' + (e && e.message || e)); fails++; }
  await browser.close(); server.close();
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED'); process.exit(fails ? 1 : 0);
})();
