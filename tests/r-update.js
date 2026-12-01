const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT='/home/claude/fta-command/site-mock'; let ok=0,bad=0; const T=(n,c)=>{console.log((c?'  ✓ ':'  ✗ ')+n);c?ok++:bad++};
const srv=http.createServer((q,s)=>{let f=path.join(ROOT,new URL(q.url,'http://x').pathname);if(f.endsWith('/'))f+='index.html';if(!fs.existsSync(f)){s.writeHead(404);s.end();return}const t={'.js':'text/javascript','.css':'text/css','.html':'text/html'}[path.extname(f)]||'application/octet-stream';s.writeHead(200,{'Content-Type':t});fs.createReadStream(f).pipe(s)}).listen(8801,async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:800},deviceScaleFactor:2}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8801/');await p.waitForTimeout(2500);
 await p.evaluate(()=>navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{type:'fta-updated'}})));await p.waitForTimeout(500);
 T('update card appears',await p.locator('#fta-upd').count()===1);
 T('says Update available',/Update available/.test(await p.locator('#fta-upd').innerText()));
 await p.screenshot({path:'/tmp/u.png'});
 await p.evaluate(()=>navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{type:'fta-updated'}})));
 T('only one card',await p.locator('#fta-upd').count()===1);
 const nav=p.waitForNavigation({timeout:8000}).then(()=>true).catch(()=>false);
 await p.click('#fta-upd .fu-go'); T('one tap reloads the app',await nav);
 T('no page errors',errs.length===0); console.log(ok+' passed, '+bad+' failed'); await b.close();srv.close();});
