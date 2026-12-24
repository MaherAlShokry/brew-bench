// QA: restoring a backup doesn't silently put you in a shared log or change your name. A backup made on someone else's
// phone (or an old one of yours) carries the shared log it was in and the name used there; restoring it must not join
// that log behind your back, where every brew you log next, and the coffees on your shelf, would be sent to it.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');if(localStorage.getItem('bb-qa'))return;localStorage.setItem('bb-qa','1');localStorage.setItem('bb-name','Sam')});
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof applyBackup==='function'&&typeof backupParts==='function');
await p.evaluate(async()=>{const parts=backupParts({app:'brew-bench',data:{'bb-beans':'[{"id":"bk1","name":"Backed up"}]','bb-group':'{"code":"FRND-2026"}','bb-name':'Alex'}});await applyBackup(parts)});
await p.reload();await p.waitForFunction(()=>typeof goTab==='function');
const st=await p.evaluate(()=>({group:GROUP&&GROUP.code,name:ME,beans:localStorage.getItem('bb-beans')}));
ok('the backup’s coffees are restored',/bk1/.test(st.beans||''),st);
ok('restoring doesn’t silently join the backup’s shared log',!st.group,st);
ok('and doesn’t change your name to the one in the backup',st.name==='Sam',st);
ok('no errors',!errs.length,errs);await b.close()})();
