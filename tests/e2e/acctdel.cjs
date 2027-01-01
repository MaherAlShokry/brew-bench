// Deleting the account: when the synced data can't be deleted (no connection, a server error), the account itself is
// kept, so the data is never left behind with no account to reach it. When the deletes go through, the account goes.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
let down=true;const seen=[];
const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>u.href.startsWith('https://fake-db.test'),r=>{const m=r.request().method(),path=new URL(r.request().url()).pathname;
  if(m==='DELETE'){seen.push(path);return r.fulfill({status:down?503:200,contentType:'application/json',body:'null'})}
  return r.fulfill({status:200,contentType:'application/json',body:'null'})});
await p.route(u=>u.href.startsWith('https://identitytoolkit.googleapis.com'),r=>{seen.push('auth:'+new URL(r.request().url()).pathname);return r.fulfill({status:200,contentType:'application/json',body:'{}'})});
await p.route(u=>!u.href.startsWith('http://localhost')&&!/fake-db\.test|identitytoolkit/.test(u.href),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-syncdb','https://fake-db.test');
  localStorage.setItem('bb-account',JSON.stringify({uid:'u1',email:'a@b.c',provider:'password',idToken:'tok',refresh:'r',exp:Date.now()+864e5}))});
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof deleteAccount==='function'&&window.PROFILE_OK);
const r1=await p.evaluate(()=>deleteAccount().then(()=>'done',e=>e.message));
ok('a failed delete of the synced data stops it',/Couldn’t delete/.test(r1),r1);
ok('and the account is not deleted',!seen.some(x=>/accounts:delete/.test(x)),seen);
ok('and you stay signed in',await p.evaluate(()=>!!ACCT));
down=false;seen.length=0;
const r2=await p.evaluate(()=>deleteAccount().then(()=>'done',e=>e.message));
ok('with the deletes going through, the account is deleted',r2==='done'&&seen.some(x=>/accounts:delete/.test(x)),{r2,seen});
ok('after the profile, data and photos',['/profiles/u1.json','/users/u1.json','/userimg/u1.json'].every(x=>seen.includes(x)),seen);
ok('no errors',!errs.length,errs);await b.close()})();
