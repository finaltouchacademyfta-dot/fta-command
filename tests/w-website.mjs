/* Website (finaltouch.academy) · the Website actions in netlify/functions/api.mjs and the
   build endpoint netlify/functions/website-content.mjs, against a fake Supabase (PostgREST,
   Auth and Storage answered in memory). Checks who may look, edit and publish; drafts,
   conflicts, publishing with history, the Netlify build hook, restore, and what the
   website's build receives. Run: node tests/w-website.mjs */
process.env.SUPABASE_URL = 'https://fake.supabase.co'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key'; process.env.OWNER_EMAIL = 'owner@gmail.com'; process.env.URL = 'https://my.finaltouch.academy';
process.env.WEBSITE_CONTENT_TOKEN = 'content-token-0123456789-abcdef';
const T = { members: [], records: [], audit_log: [] };
const TOKENS = { 'tok-owner': 'owner@gmail.com', 'tok-admin': 'admin@gmail.com', 'tok-ja': 'ja@gmail.com', 'tok-view': 'view@gmail.com', 'tok-men': 'men@gmail.com', 'tok-stu': 'stu@gmail.com', 'tok-fm': 'fm@gmail.com' };
T.members.push({ email: 'admin@gmail.com', role: 'Admin', active: true }, { email: 'ja@gmail.com', role: 'Junior Admin', active: true }, { email: 'view@gmail.com', role: 'Viewer', active: true },
  { email: 'men@gmail.com', role: 'Mentor', active: true, mentor_id: 'MEN-1' }, { email: 'stu@gmail.com', role: 'Student', active: true, student_id: 'STU-1' }, { email: 'fm@gmail.com', role: 'Finance Manager', active: true });
let seq = 0; const stamp = () => new Date(Date.UTC(2026, 11, 13, 10, 0, 0, ++seq)).toISOString().replace('Z', '+00:00');
const hooks = [];
globalThis.fetch = async (url, o = {}) => {
  const u = new URL(url), H = o.headers || {};
  const res = (st, body, h) => new Response(body == null ? '' : JSON.stringify(body), { status: st, headers: h || {} });
  if (u.host === 'api.netlify.com') { hooks.push(u.pathname + u.search); return res(200, {}); }
  if (H.apikey !== 'service-key') return res(401, { message: 'no key' });
  if (u.pathname === '/auth/v1/user') { const e = TOKENS[(H.Authorization || '').replace('Bearer ', '')]; return e ? res(200, { email: e, email_confirmed_at: '2026-01-01' }) : res(401, {}); }
  if (u.pathname === '/storage/v1/object/sign/files') { const b = JSON.parse(o.body); return res(200, b.paths.map(p => ({ path: p, signedURL: '/object/sign/files/' + p + '?token=signed' }))); }
  if (u.pathname.startsWith('/storage/v1/object/upload/sign/files/')) return res(200, { url: '/object/upload/sign/files/' + u.pathname.slice(37) + '?token=up-tok' });
  const m = u.pathname.match(/^\/rest\/v1\/(\w+)$/); if (!m) return res(404);
  const tbl = T[m[1]]; if (!tbl) return res(404);
  const filt = []; u.searchParams.forEach((v, k) => { if (['select', 'order', 'on_conflict', 'limit'].includes(k)) return; const [op, ...rest] = v.split('.'); filt.push([k, op, rest.join('.')]); });
  const match = r => filt.every(([k, op, v]) => op === 'eq' ? String(r[k]) === v : op === 'gt' ? r[k] > v : true);
  if (!o.method || o.method === 'GET') { let rows = tbl.filter(match); const rg = H.Range; if (rg) { const [a, b] = rg.split('-').map(Number); rows = rows.slice(a, b + 1); } return res(rg ? 206 : 200, rows); }
  if (o.method === 'POST') {
    const body = JSON.parse(o.body), rows = Array.isArray(body) ? body : [body], out = [];
    const keys = (u.searchParams.get('on_conflict') || '').split(',').filter(Boolean);
    rows.forEach(r => { r = Object.assign({}, r); if (m[1] !== 'audit_log') r.updated_at = stamp(); const i = keys.length ? tbl.findIndex(x => keys.every(k => x[k] === r[k])) : -1; if (i > -1) tbl[i] = Object.assign({}, tbl[i], r); else tbl.push(r); out.push(i > -1 ? tbl[i] : r); });
    return res(201, /return=minimal/.test(H.Prefer || '') ? null : out);
  }
  return res(405);
};
const api = (await import('../netlify/functions/api.mjs')).default;
const content = (await import('../netlify/functions/website-content.mjs')).default;
let fails = 0;
const ok = (c, msg, x) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${msg}${!c && x !== undefined ? '  -> ' + JSON.stringify(x).slice(0, 260) : ''}`); if (!c) fails++; };
const setupPage = async () => (await api(new Request('https://my.finaltouch.academy/api', { method: 'GET' }))).text();
const call = async (tok, body) => { const r = await api(new Request('https://my.finaltouch.academy/api', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })); return Object.assign({ status: r.status }, await r.json()); };
const get = async (tok, mode = 'published') => { const r = await content(new Request('https://my.finaltouch.academy/api/website-content?mode=' + mode, { headers: tok ? { Authorization: 'Bearer ' + tok } : {} })); return Object.assign({ status: r.status }, await r.json()); };
const setPerm = (D) => { T.records = T.records.filter(r => r.collection !== 'perm'); Object.entries(D).forEach(([id, data]) => T.records.push({ collection: 'perm', id, data, deleted: false, updated_at: stamp() })); };

/* who may look */
const L0 = await call('tok-owner', { action: 'webLoad' });
ok(L0.status === 200 && L0.seed.docs.length === 18 && L0.seed.copyGroups.length > 20 && L0.can.edit && L0.can.publish, 'Owner opens the Website page: 18 files, every wording group', { s: L0.status, n: L0.seed && L0.seed.docs.length });
ok(L0.build === 'not_configured', 'the page says when the Netlify build hook is missing');
const LA = await call('tok-admin', { action: 'webLoad' });
ok(LA.status === 200 && LA.can.edit && LA.can.publish, 'Admins may manage the website by default');
for (const [tok, who] of [['tok-ja', 'Junior Admin'], ['tok-fm', 'Finance Manager'], ['tok-view', 'Viewer'], ['tok-men', 'Mentor'], ['tok-stu', 'Student']]) {
  const r = await call(tok, { action: 'webLoad' }); ok(r.status === 403, who + ' cannot open the website settings', r.status);
  const s = await call(tok, { action: 'webSave', id: 'copy', content: { a: 'b' } }); ok(s.status === 403, who + ' cannot save a website draft', s.status);
}
ok((await call('tok-nobody', { action: 'webLoad' })).status === 401, 'not signed in: refused');

/* drafts */
const s1 = await call('tok-owner', { action: 'webSave', id: 'copy', content: { 'hero-slider.book-a-demo-class': 'Book a free demo' } });
ok(s1.status === 200 && s1.data.draft['hero-slider.book-a-demo-class'] === 'Book a free demo' && s1.data.path === 'src/content/copy.json', 'Owner saves a wording draft', s1);
ok((await get(process.env.WEBSITE_CONTENT_TOKEN)).docs.length === 0, 'a draft is not on the website until published');
const s2 = await call('tok-admin', { action: 'webSave', id: 'copy', content: { x: 'y' }, base: 'an-old-time' });
ok(s2.status === 409 && /Someone else changed/.test(s2.error), 'a stale copy is refused instead of overwriting someone else', s2.status);
ok((await call('tok-owner', { action: 'webSave', id: 'founder-message', content: { not: 'text' } })).status === 422, 'a page must be text');
ok((await call('tok-owner', { action: 'webSave', id: 'copy', content: { k: 5 } })).status === 422, 'wording must be text');
ok((await call('tok-owner', { action: 'webSave', id: 'nope', content: {} })).status === 404, 'unknown website file refused');
const theme = L0.seed.docs.find(d => d.id === 'theme').content; theme[0].colors.gold = '#c9a45c';
await call('tok-owner', { action: 'webSave', id: 'theme', content: theme, base: undefined });
const leaders = L0.seed.docs.find(d => d.id === 'leadership').content; leaders[0].photo = '/images/uploads/photo-abc123.jpg'; leaders[0].photoAlt = 'MD Ibrahim Sami';
const s3 = await call('tok-owner', { action: 'webSave', id: 'leadership', content: leaders, media: { 'photo-abc123.jpg': 'fta-file:office/2026-12/abc123.jpg', 'Bad Name.jpg': 'fta-file:office/x.jpg', 'photo-x.jpg': 'fta-file:students/2026-12/x.jpg' } });
ok(s3.status === 200 && Object.keys(s3.data.media).join() === 'photo-abc123.jpg', 'only well-formed office photo links are kept', s3.data && s3.data.media);

/* the app's own data sync never carries website content */
const push = await call('tok-owner', { action: 'push', changes: [{ c: 'web', id: 'copy', data: { draft: { a: 'hacked' } } }] });
ok(push.results && push.results[0].status === 'rejected', 'website files cannot be changed through the app sync', push.results);
const pull = await call('tok-owner', { action: 'pull' });
ok(pull.records && !pull.records.some(r => r.c === 'web' || r.c === 'webv'), 'the app sync does not download website files');

/* publishing */
const p1 = await call('tok-owner', { action: 'webPublish', ids: ['copy', 'theme', 'leadership', 'pricing'] });
ok(p1.ok && p1.published.map(x => x.id + '@' + x.version).join() === 'copy@1,theme@1,leadership@1' && p1.build === 'not_configured', 'publishing: three files, version 1 each; untouched files skipped', p1);
process.env.WEBSITE_BUILD_HOOK = 'https://api.netlify.com/build_hooks/abc123def';
{ const t = await setupPage(); ok(/Website publishing: build hook is set/.test(t) && /Website publishing: content key is set/.test(t) && !t.includes('abc123def') && !t.includes('content-token-0123456789'), 'setup check page says both website settings are set, without showing them', t.slice(-600)); }
await call('tok-owner', { action: 'webSave', id: 'copy', content: { 'hero-slider.book-a-demo-class': 'Book your free demo' } });
const p2 = await call('tok-admin', { action: 'webPublish', ids: ['copy'] });
ok(p2.published[0].version === 2 && p2.build === 'started' && hooks.length === 1 && hooks[0].startsWith('/build_hooks/abc123def'), 'publishing asks Netlify to rebuild the website', { p2, hooks });
const W = await get(process.env.WEBSITE_CONTENT_TOKEN);
const copy = W.docs.find(d => d.path === 'src/content/copy.json');
ok(W.status === 200 && copy.content['hero-slider.book-a-demo-class'] === 'Book your free demo' && copy.version === 2, 'the website build receives the newest published wording', copy);
ok(W.docs.find(d => d.path === 'src/content/data/theme.yaml').content[0].colors.gold === '#c9a45c', 'and the published colour');
ok(W.media['photo-abc123.jpg'] === 'https://fake.supabase.co/storage/v1/object/sign/files/office/2026-12/abc123.jpg?token=signed', 'and a short-lived link to the founder photo', W.media);
ok((await get('wrong-token-wrong-token-wrong!')).status === 401 && (await get('')).status === 401, 'the build endpoint needs the shared key');
await call('tok-owner', { action: 'webSave', id: 'copy', content: { 'hero-slider.book-a-demo-class': 'A draft for staging' } });
ok((await get(process.env.WEBSITE_CONTENT_TOKEN, 'draft')).docs.find(d => d.path === 'src/content/copy.json').content['hero-slider.book-a-demo-class'] === 'A draft for staging', 'staging (draft mode) sees unpublished drafts');
ok((await get(process.env.WEBSITE_CONTENT_TOKEN)).docs.find(d => d.path === 'src/content/copy.json').content['hero-slider.book-a-demo-class'] === 'Book your free demo', 'the live site still gets the published version');

/* history and restore */
const h = await call('tok-owner', { action: 'webHistory', id: 'copy' });
ok(h.versions.map(v => v.version).join() === '2,1' && h.versions[0].by === 'admin@gmail.com', 'history lists every published version, newest first, with who published it', h.versions);
const rs = await call('tok-owner', { action: 'webRestore', id: 'copy', version: 1 });
ok(rs.ok && rs.data.draft['hero-slider.book-a-demo-class'] === 'Book a free demo' && rs.data.version === 2, 'restoring copies version 1 into the draft; the live site is unchanged until published', rs.data && rs.data.draft);
const dc = await call('tok-owner', { action: 'webDiscard', id: 'copy' });
ok(dc.ok && dc.data.draft === null && dc.data.published['hero-slider.book-a-demo-class'] === 'Book your free demo', 'discarding a draft keeps the published version');
ok(T.audit_log.filter(a => /^website-/.test(a.action)).length >= 8, 'every website change is in the audit trail');

/* the Owner's Roles & Permissions table */
setPerm({ Admin: { web: 'vae' }, _set: { 'Admin|web|p': 1 } });
ok((await call('tok-admin', { action: 'webLoad' })).can.publish === false && (await call('tok-admin', { action: 'webPublish', ids: ['copy'] })).status === 403, 'the Owner can let Admins edit but not publish');
setPerm({ Admin: { web: 'v' }, _set: { 'Admin|web|e': 1, 'Admin|web|p': 1 } });
ok((await call('tok-admin', { action: 'webSave', id: 'copy', content: {} })).status === 403, 'the Owner can make the website read-only for Admins');
setPerm({ Admin: { web: '' }, _set: { 'Admin|web|v': 1 } });
ok((await call('tok-admin', { action: 'webLoad' })).status === 403, 'the Owner can switch Admins off completely');
setPerm({ 'Junior Admin': { web: 'vaedp' }, _set: { 'Junior Admin|web|v': 1 } });
ok((await call('tok-ja', { action: 'webLoad' })).status === 403, 'no other role can be given the website, even by mistake');
ok((await call('tok-owner', { action: 'webLoad' })).status === 200, 'the Owner always keeps access');
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
process.exit(fails ? 1 : 0);
