/* The Website entry inside the Command Centre (src/ui/zzN-website.js), in English and in Bangla.
   Opens Control → Website as the Owner in the mock build and checks the card is drawn into the
   page (not left on the previous page), the menu name, and that English shows no Bangla.
   Run: MODE=mock python3 build.py && node tests/w-website-entry.js */
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'site-mock'), PORT = 8895, U = 'http://localhost:' + PORT + '/';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, s) => { let f = path.join(ROOT, decodeURIComponent(new URL(q.url, U).pathname)); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
let fails = 0; const ok = (c, msg, x) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${msg}${!c && x !== undefined ? '  -> ' + JSON.stringify(x).slice(0, 240) : ''}`); if (!c) fails++; };
(async () => {
  await new Promise(r => srv.listen(PORT, r)); const b = await chromium.launch();
  try {
    for (const lang of ['en', 'bn']) {
      const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
      await p.goto(U); await p.evaluate(l => { localStorage.setItem('fta-lang', l); localStorage.setItem('fta-mock-session', 'owner@gmail.com'); }, lang); await p.goto(U);
      await p.waitForFunction(() => typeof go === 'function' && typeof PAGES !== 'undefined' && PAGES.website, null, { timeout: 30000 }); await p.waitForTimeout(800);
      const r = await p.evaluate(async () => { go('website'); await new Promise(res => setTimeout(res, 1000)); const c = document.querySelector('#view .fta-web-card'); return { title: (document.querySelector('#ttl') || {}).textContent, card: c ? c.innerText.replace(/\s+/g, ' ') : null, open: !!document.querySelector('#view a[href="/website/"]') }; });
      if (lang === 'en') {
        ok(r.title === 'Website' && r.open, 'English: Control → Website draws its card with the way into the Website page', r);
        ok(r.card && !/[ঀ-৿]/.test(r.card) && /Save a draft first/.test(r.card), 'English: the card has no Bangla', r.card);
      } else {
        ok(r.title === 'ওয়েবসাইট' && r.open, 'Bangla: the menu name and the card are there', r);
        ok(r.card && /খসড়া সেভ/.test(r.card) && /Website পেজ খুলুন/.test(r.card), 'Bangla: the card is in Bangla', r.card);
      }
      ok(errs.length === 0, lang + ': no script errors', errs);
      await p.close();
    }
  } catch (e) { console.log('FAIL  ' + (e && e.message || e)); fails++; }
  await b.close(); srv.close();
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED'); process.exit(fails ? 1 : 0);
})();
