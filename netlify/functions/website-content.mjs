// =====================================================================
// FTA Command Centre · published website content for the website's build
// GET /api/website-content?mode=published|draft   Authorization: Bearer <WEBSITE_CONTENT_TOKEN>
// The website (finaltouch.academy, its own Netlify site) calls this before every build:
// it receives the published files and short-lived links to the photos they use.
// Environment: WEBSITE_CONTENT_TOKEN (secret; the same value is SITE_CONTENT_KEY on the website's site),
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (already set for /api).
// =====================================================================
import { timingSafeEqual } from 'node:crypto';
import { makeStore } from '../../server/store.mjs';

const store = makeStore(process.env);
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex' } });

export default async (req) => {
  const want = String(process.env.WEBSITE_CONTENT_TOKEN || '');
  const got = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (want.length < 24) return json(503, { error: 'WEBSITE_CONTENT_TOKEN is not set (at least 24 characters).' });
  if (got.length !== want.length || !timingSafeEqual(Buffer.from(got), Buffer.from(want))) return json(401, { error: 'Unauthorised' });
  if (req.method !== 'GET') return json(405, { error: 'GET only' });
  const draft = new URL(req.url).searchParams.get('mode') === 'draft';
  try {
    const rows = (await store.allRecords('web')).filter(r => !r.deleted && r.data && typeof r.data.path === 'string');
    const docs = [], refs = {};
    for (const r of rows) {
      const content = draft ? (r.data.draft ?? r.data.published) : r.data.published;
      if (content == null) continue;
      docs.push({ path: r.data.path, version: r.data.version || 0, content });
      const text = JSON.stringify(content);
      Object.entries(r.data.media || {}).forEach(([name, ref]) => { if (text.includes('/images/uploads/' + name) && /^fta-file:/.test(ref)) refs[name] = ref.slice(9); });
    }
    const paths = Object.values(refs), signed = paths.length && store.signDownload ? await store.signDownload(paths, 3600) : {};
    const media = {}; Object.entries(refs).forEach(([name, path]) => { if (signed[path]) media[name] = signed[path]; });
    return json(200, { docs, media, generated: new Date().toISOString() });
  } catch (e) {
    console.error(e);
    return json(500, { error: 'Could not read the website content' });
  }
};
export const config = { path: '/api/website-content' };
