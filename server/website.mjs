// =====================================================================
// FTA Command Centre · the public website (finaltouch.academy)
// Actions for the Website page (/website/). Only the Owner, and Admins unless the
// Owner switched them off in Roles & Permissions (fta-policy.js canWeb), may use them:
//   webLoad     every website file: published version, unsaved draft, photos, history count
//   webSave     save a draft of one file (never shown on the website until published)
//   webPublish  publish drafts, keep each published version, ask Netlify to rebuild the site
//   webHistory  the published versions of one file
//   webRestore  copy an earlier published version back into the draft
//   webDiscard  drop a draft
// Records: collection "web" (id = file, e.g. "pricing") and "webv" (id = "pricing@3").
// The website reads the published files from /api/website-content (netlify/functions/website-content.mjs).
// =====================================================================
import seedData from './website-seed.json' with { type: 'json' };

const MAX = 1500000;
const NAME = /^[a-z0-9][a-z0-9._-]{0,120}\.(?:jpe?g|png|webp)$/;
const DOCS = new Map(seedData.docs.map(d => [d.id, d]));
const ACTIONS = ['webLoad', 'webSave', 'webPublish', 'webHistory', 'webRestore', 'webDiscard'];
export const isWebsiteAction = a => ACTIONS.indexOf(a) > -1;
export const HOOK_RE = /^https:\/\/api\.netlify\.com\/build_hooks\/[A-Za-z0-9]+/;

async function permTable(store) {
  const D = {};
  try { (await store.allRecords('perm')).forEach(r => { if (!r.deleted && r.data && typeof r.data === 'object') D[r.id] = r.data; }); } catch (e) { return null; }
  return D;
}
function contentProblem(doc, content) {
  if (content === undefined) return 'Nothing to save';
  if (JSON.stringify(content).length > MAX) return 'Too large';
  if (doc.kind === 'page') return typeof content === 'string' ? null : 'A page must be text';
  if (doc.kind === 'copy') {
    if (!content || typeof content !== 'object' || Array.isArray(content)) return 'Wording must be a list of texts';
    return Object.values(content).every(v => typeof v === 'string') ? null : 'Every wording entry must be text';
  }
  return content && typeof content === 'object' ? null : 'Bad content';
}
const cleanMedia = (m) => {
  const out = {};
  Object.entries(m && typeof m === 'object' ? m : {}).forEach(([k, v]) => { if (NAME.test(k) && typeof v === 'string' && /^fta-file:office\/[a-z0-9\/._-]+$/.test(v)) out[k] = v; });
  return out;
};
const row = (id, data, email) => ({ collection: 'web', id, data, deleted: false, mentor_ids: [], student_ids: [], updated_by: email });

async function triggerBuild(env) {
  const hook = String(env.WEBSITE_BUILD_HOOK || '').trim();
  if (!HOOK_RE.test(hook)) return hook ? 'bad_hook' : 'not_configured';
  try {
    const r = await fetch(hook + (hook.includes('?') ? '&' : '?') + 'trigger_title=' + encodeURIComponent('Published from the Owner Portal'), { method: 'POST', body: '{}', signal: AbortSignal.timeout(10000) });
    return r.ok ? 'started' : 'failed';
  } catch (e) { return 'failed'; }
}

export async function handleWebsite(store, m, body, env, P) {
  const a = body.action;
  const D = await permTable(store);
  const may = act => P.canWeb(m, act, D);
  if (!may('v')) return { status: 403, body: { error: 'Only the Owner and Admins can manage the website' } };
  const audit = (action, id) => store.audit({ email: m.email, role: m.role, action, collection: 'web', record_id: id });
  const now = () => new Date().toISOString();

  if (a === 'webLoad') {
    const rows = (await store.allRecords('web')).filter(r => !r.deleted);
    const hist = (await store.allRecords('webv')).filter(r => !r.deleted);
    const docs = {}, refs = new Set();
    rows.forEach(r => { if (DOCS.has(r.id)) { docs[r.id] = { data: r.data, at: r.updated_at, by: r.updated_by, versions: hist.filter(h => h.data && h.data.doc === r.id).length }; Object.values(r.data.media || {}).forEach(v => refs.add(String(v).slice(9))); } });
    const files = refs.size && store.signDownload ? await store.signDownload([...refs], 6 * 3600) : {};
    return { status: 200, body: { seed: { copyGroups: seedData.copyGroups, docs: seedData.docs }, docs, files, site: seedData.site,
      can: { edit: may('e'), publish: may('p') }, build: String(env.WEBSITE_BUILD_HOOK || '') ? 'configured' : 'not_configured', me: { role: m.role } } };
  }

  const id = String(body.id || ''), doc = DOCS.get(id);
  if (a !== 'webPublish' && !doc) return { status: 404, body: { error: 'Unknown website file' } };

  if (a === 'webSave') {
    if (!may('e')) return { status: 403, body: { error: 'You may look at the website settings but not change them' } };
    const bad = contentProblem(doc, body.content); if (bad) return { status: 422, body: { error: bad } };
    const old = await store.getRecord('web', id);
    if (old && !old.deleted && body.base !== undefined && body.base !== old.updated_at) return { status: 409, body: { error: 'Someone else changed this file. Your copy was not saved; reload to see their changes.', data: old.data, at: old.updated_at, by: old.updated_by } };
    const prev = old && !old.deleted ? old.data : {};
    const data = Object.assign({}, prev, { path: doc.path, draft: body.content, media: Object.assign({}, cleanMedia(prev.media), cleanMedia(body.media)), draftAt: now(), draftBy: m.email });
    const saved = await store.putRecord(row(id, data, m.email));
    await audit('website-draft', id);
    return { status: 200, body: { ok: true, data: saved.data, at: saved.updated_at } };
  }

  if (a === 'webDiscard') {
    if (!may('e')) return { status: 403, body: { error: 'Not allowed' } };
    const old = await store.getRecord('web', id); if (!old || old.deleted) return { status: 200, body: { ok: true } };
    const saved = await store.putRecord(row(id, Object.assign({}, old.data, { draft: null, draftAt: null, draftBy: null }), m.email));
    await audit('website-discard', id);
    return { status: 200, body: { ok: true, data: saved.data, at: saved.updated_at } };
  }

  if (a === 'webHistory') {
    const list = (await store.allRecords('webv')).filter(r => !r.deleted && r.data && r.data.doc === id)
      .map(r => ({ version: r.data.version, at: r.data.at, by: r.data.by, content: body.full ? r.data.content : undefined }))
      .sort((x, y) => y.version - x.version);
    return { status: 200, body: { versions: list } };
  }

  if (a === 'webRestore') {
    if (!may('e')) return { status: 403, body: { error: 'Not allowed' } };
    const v = await store.getRecord('webv', id + '@' + (+body.version || 0));
    if (!v || v.deleted) return { status: 404, body: { error: 'That version does not exist' } };
    const old = await store.getRecord('web', id), prev = old && !old.deleted ? old.data : {};
    const data = Object.assign({}, prev, { path: doc.path, draft: v.data.content, media: Object.assign({}, cleanMedia(prev.media), cleanMedia(v.data.media)), draftAt: now(), draftBy: m.email });
    const saved = await store.putRecord(row(id, data, m.email));
    await audit('website-restore', id);
    return { status: 200, body: { ok: true, data: saved.data, at: saved.updated_at } };
  }

  if (a === 'webPublish') {
    if (!may('p')) return { status: 403, body: { error: 'Only people allowed to approve can publish the website' } };
    const ids = [].concat(body.ids || []).map(String).filter(x => DOCS.has(x)).slice(0, 40);
    const done = [];
    for (const one of ids) {
      const old = await store.getRecord('web', one);
      if (!old || old.deleted || old.data.draft == null) continue;
      const d = DOCS.get(one), bad = contentProblem(d, old.data.draft); if (bad) return { status: 422, body: { error: d.label + ': ' + bad } };
      const version = (+old.data.version || 0) + 1, at = now();
      await store.putRecord({ collection: 'webv', id: one + '@' + version, data: { doc: one, path: d.path, version, content: old.data.draft, media: cleanMedia(old.data.media), at, by: m.email }, deleted: false, mentor_ids: [], student_ids: [], updated_by: m.email });
      await store.putRecord(row(one, Object.assign({}, old.data, { path: d.path, published: old.data.draft, draft: null, draftAt: null, draftBy: null, version, publishedAt: at, publishedBy: m.email }), m.email));
      await audit('website-publish', one + '@' + version);
      done.push({ id: one, version });
    }
    const build = done.length ? await triggerBuild(env) : 'nothing_to_publish';
    return { status: 200, body: { ok: true, published: done, build } };
  }
  return { status: 400, body: { error: 'Unknown action' } };
}
