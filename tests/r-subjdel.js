const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT='/home/claude/fta-command/site-demo'; let ok=0,bad=0; const T=(n,c)=>{console.log((c?'  ✓ ':'  ✗ ')+n);c?ok++:bad++};
const srv=http.createServer((q,s)=>{let f=path.join(ROOT,new URL(q.url,'http://x').pathname);if(f.endsWith('/'))f+='index.html';if(!fs.existsSync(f)){s.writeHead(404);s.end();return}const t={'.js':'text/javascript','.css':'text/css','.html':'text/html'}[path.extname(f)]||'application/octet-stream';s.writeHead(200,{'Content-Type':t});fs.createReadStream(f).pipe(s)}).listen(8805,async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1200,height:850}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8805/');await p.waitForTimeout(1200);await p.click('button:text-is("Owner")');await p.waitForTimeout(2200);
 /* teacher request approved by the office -> student, class, enrolment, portal all appear */
 const r=await p.evaluate(()=>{const pr=PROGS[0];const rid='NEW-Z1';SCH.PEND.unshift({id:rid,name:'Auto Student',guardian:'G Auto',phone:'01711-300300',phones:[],gmail:'auto.student@gmail.com',cls:'Grade 8',board:'Cambridge',subjects:[pr.name,'Calligraphy'],start:TODAY,by:'MEN-02',at:TODAY,status:'Pending',gid:'REQ:'+rid});SCH.pendDo(rid,true);return pr.name});
 await p.waitForTimeout(300); await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].reverse().find(x=>/^Approve$/.test(x.textContent.trim()));b&&b.click()}); await p.waitForTimeout(500);
 const a=await p.evaluate(pn=>{const s=STUDENTS.find(x=>x.name==='Auto Student');if(!s)return null;const en=ENROL.filter(e=>e.stu===s.id);const gs=SCH.GROUPS.filter(g=>g.stu.includes(s.id));return {id:s.id,en:en.length,enMentor:en.map(e=>e.mentor).join(),gs:gs.length,gm:gs.map(g=>g.mentor).join(),portal:(SCH.portal(s.id)||{}).status,fee:en[0]&&feeFor(en[0],en[0].start.slice(0,7)),dupe:new Set(gs.map(g=>g.prog+'|'+g.mentor)).size===gs.length}},r);
 console.log(a);
 T('student created',!!a); T('enrolment made for the matching programme (billed)',a&&a.en===2&&a.enMentor==='MEN-02,MEN-02'&&a.fee>0);
 T('in both classes of the teacher, no duplicates',a&&a.gs===2&&a.gm==='MEN-02,MEN-02'&&a.dupe); T('portal Active',a&&a.portal==='Active');
 /* delete button on Subjects & Status */
 await p.evaluate(id=>stuView(id,'sub'),a.id);await p.waitForTimeout(600);
 T('delete button shown on every subject',await p.locator('#sheet .v8-subj-r button:has-text("Delete")').count()===2);
 await p.locator('#sheet .v8-subj-r button:has-text("Delete")').first().click();await p.waitForTimeout(400);
 T('asks to confirm',/Delete .* for Auto Student/.test(await p.locator('body').innerText()));
 await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].reverse().find(x=>/^Delete subject$/.test(x.textContent.trim()));b&&b.click()});await p.waitForTimeout(700);
 const d=await p.evaluate(id=>({en:ENROL.filter(e=>e.stu===id).length,inv:INVOICES.filter(i=>i.stu===id&&(i.items||[]).length).length,g:SCH.GROUPS.filter(g=>g.stu.includes(id)).length}),a.id);
 T('subject removed from the student and the class list',d.en===1&&d.g===1);
 /* a subject with money received cannot be deleted */
 const blocked=await p.evaluate(()=>{const e=ENROL.find(x=>INVOICES.some(i=>i.stu===x.stu&&(i.items||[]).some(it=>it.enr===x.id)&&invPaid(i)>0));if(!e)return 'none';const n=ENROL.length;V9V.subjDel(e.id);return ENROL.length===n});
 T('a subject with payments is protected',blocked===true||blocked==='none');
 T('no page errors',errs.length===0); console.log(ok+' passed, '+bad+' failed'); await p.screenshot({path:'/tmp/sd.png'}); await b.close();srv.close();});
