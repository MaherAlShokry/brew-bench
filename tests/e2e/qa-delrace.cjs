// QA: deleting the account while a sync is still talking to the database. The sync started before the delete must not
// write your coffees and brews back into the account after it was deleted (the data would be left on the server with
// no account to reach it).
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const DB={};const at=(path,mk)=>{let o=DB;for(const k of path){if(o[k]==null){if(!mk)return undefined;o[k]={}}o=o[k]}return o};
const setPath=(path,v)=>{const last=path.pop();const o=at(path,true);if(v===null)delete o[last];else o[last]=v};
// The first read of the account's data is held until the test lets it go, so the delete happens mid-sync.
let hold=true,release,held=new Promise(r=>release=r),reads=0;
const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>u.href.startsWith('https://fake-db.test'),async r=>{const u=new URL(r.request().url()),parts=u.pathname.replace(/\.json$/,'').split('/').filter(Boolean).map(decodeURIComponent),m=r.request().method();
  if(m==='GET'){if(parts[0]==='users'&&hold){reads++;await held}const v=at(parts,false);return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(v===undefined?null:v)})}
  if(m==='PATCH'){const body=JSON.parse(r.request().postData()||'{}');for(const k in body)setPath(parts.concat(k.split('/')),body[k]);return r.fulfill({status:200,contentType:'application/json',body:'{}'})}
  if(m==='PUT'){setPath(parts.slice(),JSON.parse(r.request().postData()));return r.fulfill({status:200,contentType:'application/json',body:'{}'})}
  if(m==='DELETE'){setPath(parts.slice(),null);return r.fulfill({status:200,contentType:'application/json',body:'null'})}
  return r.fulfill({status:400,body:''})});
await p.route(u=>u.href.startsWith('https://identitytoolkit.googleapis.com'),r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
await p.route(u=>!u.href.startsWith('http://localhost')&&!/fake-db\.test|identitytoolkit/.test(u.href),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');if(localStorage.getItem('bb-qa'))return;localStorage.setItem('bb-qa','1');localStorage.setItem('bb-syncdb','https://fake-db.test');
  localStorage.setItem('bb-log',JSON.stringify([{id:'qadel1',ts:Date.now(),date:'2026-12-10',coffee:'Ethiopia Guji',stars:5}]));
  localStorage.setItem('bb-account',JSON.stringify({uid:'u1',email:'a@b.c',provider:'password',idToken:'tok',refresh:'r',exp:Date.now()+864e5}))});
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof deleteAccount==='function'&&typeof sync==='function');
// A sync is under way (held at its first read) when the account is deleted.
await p.evaluate(()=>{window.__s=SYNC_BUSY?null:sync(false)});
for(let i=0;i<50&&!reads;i++)await p.waitForTimeout(100);
const del=await p.evaluate(()=>deleteAccount().then(()=>'done',e=>e.message));
hold=false;release();
await p.waitForTimeout(1500);await p.evaluate(()=>window.__s);await p.waitForTimeout(500);
ok('the account was deleted',del==='done',del);
ok('the sync that was under way writes nothing back after the delete',!at(['users','u1'])&&!at(['userimg','u1']),at(['users','u1']));
ok('no errors',!errs.length,errs);await b.close()})();
