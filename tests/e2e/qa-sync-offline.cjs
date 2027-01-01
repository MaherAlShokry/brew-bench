// QA (#503): offline then online again, and signing out and back in, against a stand-in database (same as syncro.cjs).
// Offline edits and brews must go up once when the connection is back, with nothing lost or doubled on a second phone.
// Signing out says "Your profile stays on this phone": the data must stay, and an edit made while signed out must not
// be thrown away when you sign back in to the same account.
// Output (screenshots) goes to out/, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const DB={};const at=(path,mk)=>{let o=DB;for(const k of path){if(o[k]==null){if(!mk)return undefined;o[k]={}}o=o[k]}return o};
const setPath=(path,v)=>{const last=path.pop();const o=at(path,true);if(v===null)delete o[last];else o[last]=v};
let OFFLINE=false;// Playwright still answers routed requests offline, so the stand-in database refuses them itself.
const route=async r=>{if(OFFLINE)return r.abort('internetdisconnected');const u=new URL(r.request().url()),parts=u.pathname.replace(/\.json$/,'').split('/').filter(Boolean).map(decodeURIComponent),m=r.request().method();
  if(m==='GET'){const v=at(parts,false);return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(v===undefined?null:v)})}
  if(m==='PATCH'){const body=JSON.parse(r.request().postData()||'{}');for(const k in body)setPath(parts.concat(k.split('/')),body[k]);return r.fulfill({status:200,contentType:'application/json',body:'{}'})}
  if(m==='PUT'){setPath(parts.slice(),JSON.parse(r.request().postData()));return r.fulfill({status:200,contentType:'application/json',body:'{}'})}
  if(m==='DELETE'){setPath(parts.slice(),null);return r.fulfill({status:200,contentType:'application/json',body:'null'})}
  return r.fulfill({status:400,body:''})};
const ACC={uid:'u1',email:'a@b.c',provider:'password',idToken:'tok',refresh:'r',exp:Date.now()+864e5};
const phone=async()=>{const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  // The app reloads itself after a sync that brought something in: a step caught by one is tried again.
  const ev0=p.evaluate.bind(p);p.evaluate=async(f,arg)=>{for(let i=0;;i++){try{return await ev0(f,arg)}catch(e){
    if(i>=4||!/context was destroyed|navigat|Target closed|not defined/i.test(String(e&&e.message)))throw e;
    for(let k=0;k<20;k++){await p.waitForTimeout(400);try{if(await ev0(()=>typeof goTab==='function'&&typeof SYNC_BUSY!=='undefined'&&!SYNC_BUSY&&document.readyState==='complete'))break}catch(_){}}}}};
  await p.route(u=>u.href.startsWith('https://fake-db.test'),route);await p.route(u=>!u.href.startsWith('http://localhost')&&!u.href.startsWith('https://fake-db.test'),r=>r.abort());
  await p.addInitScript(a=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-syncdb','https://fake-db.test');
    window.__syncDone=async()=>{for(let i=0;i<100&&(SYNC_BUSY||SYNC_MORE);i++)await new Promise(r=>setTimeout(r,100));return sync(true)};
    if(!localStorage.getItem('qa-seeded')){localStorage.setItem('qa-seeded','1');localStorage.setItem('bb-account',JSON.stringify(a))}},ACC);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();
  const settled=async()=>{for(let i=0;i<40;i++){try{await p.waitForTimeout(500);if(await p.evaluate(()=>typeof goTab==='function'&&!SYNC_BUSY&&document.readyState==='complete'))return}catch(e){}}};
  await settled();await p.waitForTimeout(1500);await settled();await p.evaluate(()=>__syncDone());await settled();
  return{p,c,errs,settled}};
const dbLog=()=>Object.entries(at(['users','u1','data','col','bb-log'])||{}).filter(([,v])=>!v.del).map(([k])=>k);
const dbBean=id=>{const r=at(['users','u1','data','col','bb-beans',id]);return r&&r.d?JSON.parse(r.d):null};
const poll=async(f,ms=15000)=>{for(let t=0;t<ms;t+=300){if(await f())return true;await new Promise(r=>setTimeout(r,300))}return false};

// 1. Phone A, signed in, goes offline, edits a coffee and logs a brew.
const A=await phone();
const n0=await A.p.evaluate(()=>LOG.length);
ok('signed in: every brew went up to the account',dbLog().length===n0,{db:dbLog().length,here:n0});
await A.c.setOffline(true);OFFLINE=true;
await A.p.evaluate(()=>{BEANS[0].flavours='blueberry, jasmine, cacao, offline note';saveBeans();
  const x=Object.assign({},LOG[0],{id:'offb1',t:Date.now()});LOG.unshift(x);localStorage.setItem('bb-log',JSON.stringify(LOG))});
await A.p.waitForTimeout(6000);
const off=await A.p.evaluate(()=>({err:SYNC_ERR,online:navigator.onLine}));
ok('offline: the edit waits, and the app knows it is offline',off.err==='offline'&&!dbLog().includes('offb1'),off);
await A.p.evaluate(()=>{showTab('settings')});await A.p.waitForTimeout(800);await A.p.screenshot({path:'qa-sync-offline-profile.png'});
// 2. Back online: both go up, once.
OFFLINE=false;await A.c.setOffline(false);
const up=await poll(()=>dbLog().includes('offb1')&&/offline note/.test((dbBean('guj1x2345')||{}).flavours||''));
ok('back online: the offline brew and edit go up by themselves',up,{log:dbLog().includes('offb1'),bean:(dbBean('guj1x2345')||{}).flavours});
ok('back online: no brew doubled in the account',dbLog().length===n0+1,{db:dbLog().length,want:n0+1});
// 3. A second phone joins: it gets them once.
const B=await phone();
const bs=await B.p.evaluate(()=>({n:LOG.length,dup:LOG.filter(x=>x.id==='offb1').length,fl:BEANS.find(x=>x.id==='guj1x2345').flavours}));
ok('second phone: the offline brew arrives exactly once, and the edit with it',bs.dup===1&&bs.n===n0+1&&/offline note/.test(bs.fl),bs);
await B.c.close();

// 4. Sign out on A: the data stays (the app says "Your profile stays on this phone").
const before=await A.p.evaluate(()=>({b:BEANS.length,l:LOG.length}));
await A.p.evaluate(()=>signOut());await A.p.waitForTimeout(600);
const after=await A.p.evaluate(()=>({b:BEANS.length,l:LOG.length,acct:!!localStorage.getItem('bb-account'),shadow:!!localStorage.getItem('bb-syncshadow')}));
ok('signed out: coffees and brews stay on the phone',after.b===before.b&&after.l===before.l&&!after.acct,{before,after});
// 5. Signed out, rename a coffee and log a brew; then sign back in to the same account.
await A.p.evaluate(()=>{const x=BEANS.find(x=>x.id==='kar1x2345');x.name='Karimukui AA Renamed';x.rating=3;saveBeans();
  const y=Object.assign({},LOG[0],{id:'outb1',t:Date.now()});LOG.unshift(y);localStorage.setItem('bb-log',JSON.stringify(LOG))});
await A.p.evaluate(async a=>{setAcct({localId:a.uid,email:a.email,idToken:a.idToken,refreshToken:a.refresh,expiresIn:86400},'password');await afterSignIn()},ACC).catch(()=>{});
await A.settled();await A.p.waitForTimeout(2000);await A.settled();
const back=await A.p.evaluate(()=>{const x=BEANS.find(x=>x.id==='kar1x2345');return{name:x.name,rating:x.rating,brew:LOG.filter(y=>y.id==='outb1').length}});
ok('signed back in: the brew logged while signed out is kept',back.brew===1,back);
ok('signed back in: the coffee renamed while signed out keeps its new name and rating (here and in the account)',back.name==='Karimukui AA Renamed'&&back.rating===3&&(dbBean('kar1x2345')||{}).name==='Karimukui AA Renamed',{here:back,account:(dbBean('kar1x2345')||{}).name});
await A.p.evaluate(()=>{showTab('beans');openBean('kar1x2345')});await A.p.waitForTimeout(1500);await A.p.screenshot({path:'qa-sync-signback.png'});
<<<<<<< HEAD
=======
// 6. A backup put back while signed in (dev, #529/#530): what it holds wins over the account's newer copy, here and there, and a
// coffee added since the backup comes back from the account instead of being taken off it.
const bk=await A.p.evaluate(()=>{const data={};for(const k of dataKeys())data[k]=localStorage.getItem(k);return{app:'brew-bench',data}});
await A.p.evaluate(()=>{BEANS.find(x=>x.id==='kar1x2345').name='Newer name';BEANS.unshift(Object.assign({},BEANS[0],{id:'late1x234',name:'Added later'}));saveBeans()});
await poll(()=>(dbBean('kar1x2345')||{}).name==='Newer name'&&dbBean('late1x234'));
await A.p.evaluate(async j=>{await applyBackup(backupParts(j))},bk).catch(()=>{});
await A.p.reload();await A.settled();await A.p.evaluate(()=>__syncDone()).catch(()=>{});await A.p.reload();await A.settled();
const rs=await A.p.evaluate(()=>({name:BEANS.find(x=>x.id==='kar1x2345').name,late:BEANS.some(x=>x.id==='late1x234')}));
ok('a backup put back while signed in: its version stays, here and in the account',rs.name==='Karimukui AA Renamed'&&(dbBean('kar1x2345')||{}).name==='Karimukui AA Renamed',{here:rs.name,account:(dbBean('kar1x2345')||{}).name});
ok('and a coffee added since the backup is not lost',rs.late&&!!dbBean('late1x234'),{here:rs.late,account:!!dbBean('late1x234')});
>>>>>>> b81a1e921e612fde6f64a984903f27357ca035d6
ok('no page errors',!A.errs.length&&!B.errs.length,A.errs.concat(B.errs));
await b.close()})();
