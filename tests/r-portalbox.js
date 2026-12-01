const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT='/home/claude/fta-command/site-demo'; let ok=0,bad=0; const T=(n,c)=>{console.log((c?'  ✓ ':'  ✗ ')+n);c?ok++:bad++};
const srv=http.createServer((q,s)=>{let f=path.join(ROOT,new URL(q.url,'http://x').pathname);if(f.endsWith('/'))f+='index.html';if(!fs.existsSync(f)){s.writeHead(404);s.end();return}const t={'.js':'text/javascript','.css':'text/css','.html':'text/html'}[path.extname(f)]||'application/octet-stream';s.writeHead(200,{'Content-Type':t});fs.createReadStream(f).pipe(s)}).listen(8803,async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1200,height:800}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8803/');await p.waitForTimeout(1200);await p.click('button:text-is("Owner")');await p.waitForTimeout(2200);
 const sid=await p.evaluate(()=>{const s=STUDENTS.find(x=>!SCH.portal(x.id));return s&&s.id}); T('found a student without portal',!!sid);
 await p.evaluate(id=>stuView(id),sid);await p.waitForTimeout(600);
 T('profile shows "No portal yet"',/No portal yet/.test(await p.locator('#sheet .kv-portal').innerText()));
 await p.click('#sheet .kv-portal button');await p.waitForTimeout(500);
 T('Create portal form opens',/Create a portal/.test(await p.locator('#sheet').innerText()));
 await p.fill('#sp-e','portal.box.test@gmail.com'); await p.evaluate(id=>SCH.portalSave(id),sid);await p.waitForTimeout(600);
 T('portal created Active',await p.evaluate(id=>{const q=SCH.portal(id);return q&&q.status==='Active'&&q.gmail==='portal.box.test@gmail.com'},sid));
 await p.evaluate(id=>stuView(id),sid);await p.waitForTimeout(600);
 T('profile now shows Active + Gmail',/Active/.test(await p.locator('#sheet .kv-portal').innerText())&&/portal\.box\.test@gmail\.com/.test(await p.locator('#sheet .kv-portal').innerText()));
 await p.locator('#sheet .kv-portal').scrollIntoViewIfNeeded(); await p.screenshot({path:'/tmp/pb.png'});
 T('no page errors',errs.length===0); console.log(ok+' passed, '+bad+' failed'); await b.close();srv.close();});
