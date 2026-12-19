// QA: a brew you logged in a shared log before signing in is still yours on your other phone. Phone A logged it while
// signed out (so it carries phone A's id), then signed in and synced it to the account. Phone B, on the same account and
// in the same shared log, must keep it in the account, not treat it as a friend's brew and send its deletion.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// The stand-in database: one tree, read with GET, written with PATCH, PUT and DELETE.
const DB={};const at=(path,mk)=>{let o=DB;for(const k of path){if(o[k]==null){if(!mk)return undefined;o[k]={}}o=o[k]}return o};
const setPath=(path,v)=>{const last=path.pop();const o=at(path,true);if(v===null)delete o[last];else o[last]=v};
const route=async r=>{const u=new URL(r.request().url()),parts=u.pathname.replace(/\.json$/,'').split('/').filter(Boolean).map(decodeURIComponent),m=r.request().method();
  if(m==='GET'){if(parts[0]==='groups')return r.fulfill({status:200,contentType:'application/json',body:'null'});const v=at(parts,false);return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(v===undefined?null:v)})}
  if(m==='PATCH'){const body=JSON.parse(r.request().postData()||'{}');for(const k in body)setPath(parts.concat(k.split('/')),body[k]);return r.fulfill({status:200,contentType:'application/json',body:'{}'})}
  if(m==='PUT'){if(parts[0]!=='groups')setPath(parts.slice(),JSON.parse(r.request().postData()));return r.fulfill({status:200,contentType:'application/json',body:'{}'})}
  if(m==='DELETE'){setPath(parts.slice(),null);return r.fulfill({status:200,contentType:'application/json',body:'null'})}
  return r.fulfill({status:400,body:''})};
const BREW={id:'qaown1',ts:Date.now()-864e5,date:'2026-12-09',coffee:'Kenya Kiambu',stars:4,by:'Sam',byId:'phoneaaaaaaaaaa'};
const phone=async(dev,log)=>{const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>u.href.startsWith('https://fake-db.test'),route);await p.route(u=>!u.href.startsWith('http://localhost')&&!u.href.startsWith('https://fake-db.test'),r=>r.abort());
  await p.addInitScript(([dev,log])=>{sessionStorage.setItem('bb-splashed','1');if(localStorage.getItem('bb-qa'))return;localStorage.setItem('bb-qa','1');
    localStorage.setItem('bb-syncdb','https://fake-db.test');localStorage.setItem('bb-devid',dev);localStorage.setItem('bb-name','Sam');
    localStorage.setItem('bb-group',JSON.stringify({code:'QAQA-2026'}));if(log)localStorage.setItem('bb-log',JSON.stringify(log));
    localStorage.setItem('bb-account',JSON.stringify({uid:'u1',email:'a@b.c',provider:'password',idToken:'tok',refresh:'r',exp:Date.now()+864e5}))},[dev,log]);
  await p.goto('http://localhost:8099/index.html');
  const settle=async()=>{for(let i=0;i<40;i++){await p.waitForTimeout(400);try{if(await p.evaluate(()=>typeof sync==='function'&&!SYNC_BUSY&&!SYNC_MORE&&document.readyState==='complete'))return}catch(e){}}};
  // A sync that brings something in reloads the page, as the app does after one.
  const syncIt=async()=>{await settle();let pulled=false;try{pulled=await p.evaluate(()=>sync(true))}catch(e){}if(pulled)await p.reload();await settle()};
  await settle();return{p,errs,syncIt}};
const A=await phone('phoneaaaaaaaaaa',[BREW]);await A.syncIt();
ok('phone A sends its brew to the account',!!at(['users','u1','data','col','bb-log','qaown1','d']),Object.keys(at(['users','u1','data','col','bb-log'])||{}));
const B=await phone('phonebbbbbbbbbb',null);await B.syncIt();
ok('phone B gets the brew',await B.p.evaluate(()=>LOG.some(l=>l.id==='qaown1')));
await B.syncIt();await B.syncIt();
const acc=at(['users','u1','data','col','bb-log','qaown1']);
ok('after phone B syncs again, the brew is still in the account',!!(acc&&acc.d&&!acc.del),acc);
ok('and phone B counts it as your own brew',await B.p.evaluate(()=>{const l=LOG.find(l=>l.id==='qaown1');return !!l&&ownLog(l)}));
ok('no errors',!A.errs.length&&!B.errs.length,A.errs.concat(B.errs));await b.close()})();
