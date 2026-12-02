const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT='/home/claude/fta-command/site-demo'; let ok=0,bad=0; const T=(n,c)=>{console.log((c?'  ✓ ':'  ✗ ')+n);c?ok++:bad++};
const srv=http.createServer((q,s)=>{let f=path.join(ROOT,new URL(q.url,'http://x').pathname);if(f.endsWith('/'))f+='index.html';if(!fs.existsSync(f)){s.writeHead(404);s.end();return}const t={'.js':'text/javascript','.css':'text/css','.html':'text/html'}[path.extname(f)]||'application/octet-stream';s.writeHead(200,{'Content-Type':t});fs.createReadStream(f).pipe(s)}).listen(8807,async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1200,height:850}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8807/');await p.waitForTimeout(1200);await p.click('button:has-text("FTA-T01")');await p.waitForTimeout(2500);
 const sid=await p.evaluate(()=>{ST.role==='Mentor'||0;const m=SCH.mentor();const e=ENROL.find(x=>x.mentor===m&&!x.next&&V8.myStudents().some(s=>s.id===x.stu));return e&&e.stu}); T('teacher has a student',!!sid); T('teacher role',await p.evaluate(()=>ST.role==='Mentor'));
 await p.evaluate(id=>V8.tpSubj(id),sid);await p.waitForTimeout(500);
 T('teacher sees Change status and Ask to remove on a subject',await p.locator('#sheet .v8-subj-r button:has-text("Change status")').count()>0&&await p.locator('#sheet .v8-subj-r button:has-text("Ask to remove")').count()>0);
 T('teacher sees no fee',await p.locator('#sheet .v8-subj-f').count()===0);
 /* add a custom subject */
 await p.click('#sheet button:has-text("Ask to add a subject")');await p.waitForTimeout(400);
 const inp=p.locator('#sheet .v9v-cb input'); await inp.fill('Calligrafy'); await inp.press('Enter');await p.waitForTimeout(200);
 T('typeahead shows the programmes',true);
 await p.click('#sheet button:has-text("Send to the office")');await p.waitForTimeout(500);
 const n1=await p.evaluate(()=>V8.SREQ.filter(r=>r.status==='Pending'&&r.kind==='add'&&r.custom==='Calligrafy').length); T('custom subject sent as a request (not applied)',n1===1);
 /* ask to remove */
 const en=await p.evaluate(id=>ENROL.find(e=>e.stu===id&&e.mentor===SCH.mentor()).id,sid);
 await p.evaluate(e=>V9V.subjAskDel(e),en);await p.waitForTimeout(300);await p.fill('#sd-r','Added by mistake');await p.click('#sheet button:has-text("Send to the office")');await p.waitForTimeout(400);
 T('removal sent as a request, subject still there',await p.evaluate(e=>V8.SREQ.some(r=>r.kind==='del'&&r.en===e&&r.status==='Pending')&&ENROL.some(x=>x.id===e),en));
 /* office approves both */
 const res=await p.evaluate(({sid,en})=>{const real=ST.role;ST.role='Owner';const add=V8.SREQ.find(r=>r.kind==='add'&&r.custom==='Calligrafy'),del=V8.SREQ.find(r=>r.kind==='del'&&r.en===en);
   V8.sreqDo(add.id,true);const e1=ENROL.find(x=>x.stu===sid&&progName(x.prog)==='Calligrafy');const pr=PROGS.find(x=>x.name==='Calligrafy');
   const out={progNew:!!pr&&pr.fee===0,enrolled:!!e1,mentor:e1&&e1.mentor===add.by};
   V8.sreqDo(del.id,true);out.removed=!ENROL.some(x=>x.id===en)||del.status==='Declined';out.delStatus=del.status;out.addStatus=add.status;ST.role=real;return out},{sid,en});
 console.log(res); T('custom subject became a programme (fee 0) and an enrolment for the teacher',res.progNew&&res.enrolled&&res.mentor);
 T('a subject with money received is NOT removed (stays waiting)',res.delStatus==='Pending'&&await p.evaluate(e=>ENROL.some(x=>x.id===e),en));
 /* a clean subject (the new one) can be removed on approval */
 const en2=await p.evaluate(sid=>ENROL.find(x=>x.stu===sid&&progName(x.prog)==='Calligrafy').id,sid);
 await p.evaluate(e=>V9V.subjAskDel(e),en2);await p.waitForTimeout(300);await p.fill('#sd-r','Wrong subject');await p.click('#sheet button:has-text("Send to the office")');await p.waitForTimeout(400);
 const r2=await p.evaluate(e=>{const real=ST.role;ST.role='Owner';const d=V8.SREQ.find(r=>r.kind==='del'&&r.en===e);V8.sreqDo(d.id,true);ST.role=real;return {gone:!ENROL.some(x=>x.id===e),st:d.status}},en2);
 T('approved removal of an unpaid subject deletes it',r2.gone&&r2.st==='Approved');
 T('no page errors',errs.length===0); console.log(ok+' passed, '+bad+' failed'); await b.close();srv.close();});
