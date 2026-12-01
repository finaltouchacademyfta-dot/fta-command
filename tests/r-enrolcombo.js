const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT='/home/claude/fta-command/site-demo'; let ok=0,bad=0; const T=(n,c)=>{console.log((c?'  ✓ ':'  ✗ ')+n);c?ok++:bad++};
const srv=http.createServer((q,s)=>{let f=path.join(ROOT,new URL(q.url,'http://x').pathname);if(f.endsWith('/'))f+='index.html';if(!fs.existsSync(f)){s.writeHead(404);s.end();return}const t={'.js':'text/javascript','.css':'text/css','.html':'text/html'}[path.extname(f)]||'application/octet-stream';s.writeHead(200,{'Content-Type':t});fs.createReadStream(f).pipe(s)}).listen(8797,async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1200,height:800}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8797/');await p.waitForTimeout(1200);await p.click('button:text-is("Owner")');await p.waitForTimeout(2200);
 await p.evaluate(()=>V8.enrForm());await p.waitForTimeout(300);
 T('programme is a type-ahead box',await p.locator('#sheet .v9v-cb input').count()===2);
 const pi=p.locator('#sheet .v9v-cb input').nth(1); await pi.fill('igcse phy'); await p.waitForTimeout(150);
 const l=await p.locator('#sheet .v9v-dd:visible button').allTextContents(); console.log(l); T('typing filters the list',l.length<=3&&l.every(x=>/phy|new programme/i.test(x)));
 await pi.fill('Calligrafy'); await pi.press('Enter'); await p.waitForTimeout(150);
 T('custom text accepted',await p.evaluate(()=>document.getElementById('ef-p').value==='__new'));
 const n0=await p.evaluate(()=>ENROL.length); await p.evaluate(()=>V8.enrSave('')); await p.waitForTimeout(300);
 T('enrolled with a new programme',await p.evaluate(n=>ENROL.length===n+1&&PROGS.some(x=>x.name==='Calligrafy'),n0));
 await p.evaluate(()=>V8.enrForm());await p.waitForTimeout(300);
 const pi2=p.locator('#sheet .v9v-cb input').nth(1); await pi2.fill('math'); await p.waitForTimeout(150); await p.locator('#sheet .v9v-dd:visible button:not(.v9v-add)').first().dispatchEvent('mousedown'); await p.waitForTimeout(150);
 T('picking from the list sets the programme',await p.evaluate(()=>{const s=document.getElementById('ef-p');return s.value!=='__new'&&/math/i.test(s.options[s.selectedIndex].text)}));
 T('no page errors',errs.length===0); console.log(ok+' passed, '+bad+' failed'); await b.close();srv.close();});
