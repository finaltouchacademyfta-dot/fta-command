const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT='/home/claude/fta-command/site-demo'; let ok=0,bad=0; const T=(n,c)=>{console.log((c?'  ✓ ':'  ✗ ')+n);c?ok++:bad++};
const srv=http.createServer((q,s)=>{let f=path.join(ROOT,new URL(q.url,'http://x').pathname);if(f.endsWith('/'))f+='index.html';if(!fs.existsSync(f)){s.writeHead(404);s.end();return}const t={'.js':'text/javascript','.css':'text/css','.html':'text/html'}[path.extname(f)]||'application/octet-stream';s.writeHead(200,{'Content-Type':t});fs.createReadStream(f).pipe(s)}).listen(8802,async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1200,height:800}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8802/');await p.waitForTimeout(1200);await p.click('button:text-is("Owner")');await p.waitForTimeout(2200);
 /* a teacher's request with a Gmail, approved by the office, must give the student a working portal */
 const r=await p.evaluate(()=>{const rid='NEW-T1';SCH.PEND.unshift({id:rid,name:'Ramisa Test',guardian:'G Test',phone:'01711-204599',phones:[],gmail:'ramisa.test@gmail.com',cls:'Grade 8',board:'Cambridge',subjects:['IGCSE Mathematics'],start:TODAY,by:'MEN-02',at:TODAY,status:'Pending',gid:'REQ:'+rid});SCH.pendDo(rid,true);return 1});
 await p.waitForTimeout(300); await p.evaluate(()=>{const b=[...document.querySelectorAll('#ov button,.cf button,button')].reverse().find(x=>/^Approve$/.test(x.textContent.trim()));b&&b.click()}); await p.waitForTimeout(500);
 const st=await p.evaluate(()=>{const s=STUDENTS.find(x=>x.name==='Ramisa Test');const pt=s&&SCH.portal(s.id);return {s:!!s,portal:pt&&pt.status,gmail:pt&&pt.gmail}});
 T('approved student exists',st.s); T('portal opened and Active',st.portal==='Active'&&st.gmail==='ramisa.test@gmail.com');
 /* a student with a Gmail but no portal is repaired when the office saves the edit form */
 const e=await p.evaluate(()=>{const s=STUDENTS.find(x=>x.name==='Ramisa Test');SCH.SPORT.splice(SCH.SPORT.findIndex(x=>x.stu===s.id),1);s.gmail='ramisa.fix@gmail.com';V9V.portalSync(s);const pt=SCH.portal(s.id);return pt&&pt.status+'|'+pt.gmail});
 T('office edit gives a missing portal',e==='Active|ramisa.fix@gmail.com');
 const d=await p.evaluate(()=>{const s=STUDENTS[0],n=SCH.SPORT.length;const g=s.gmail;const o=STUDENTS[1];o.gmail=g;V9V.portalSync(o);return SCH.SPORT.length===n});
 T('a Gmail already used by another student is not duplicated',d);
 T('no page errors',errs.length===0); console.log(ok+' passed, '+bad+' failed'); await b.close();srv.close();});
