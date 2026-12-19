// QA: joining a shared log under a different name keeps your older brews yours. Brews you logged in an earlier shared
// log carry only the name you used then ("Sam"). Joining again as "Samuel" must not make the next sync treat them as a
// friend's and delete them from your account.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const DB={};const at=(path,mk)=>{let o=DB;for(const k of path){if(o[k]==null){if(!mk)return undefined;o[k]={}}o=o[k]}return o};
const setPath=(path,v)=>{const last=path.pop();const o=at(path,true);if(v===null)delete o[last];else o[last]=v};
const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>u.href.startsWith('https://fake-db.test'),async r=>{const u=new URL(r.request().url()),parts=u.pathname.replace(/\.json$/,'').split('/').filter(Boolean).map(decodeURIComponent),m=r.request().method();
  if(m==='GET'){if(parts[0]==='groups')return r.fulfill({status:200,contentType:'application/json',body:'null'});const v=at(parts,false);return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(v===undefined?null:v)})}
  if(m==='PATCH'){const body=JSON.parse(r.request().postData()||'{}');for(const k in body)setPath(parts.concat(k.split('/')),body[k]);return r.fulfill({status:200,contentType:'application/json',body:'{}'})}
  if(m==='PUT'){if(parts[0]!=='groups')setPath(parts.slice(),JSON.parse(r.request().postData()));return r.fulfill({status:200,contentType:'application/json',body:'{}'})}
  if(m==='DELETE'){if(parts[0]!=='groups')setPath(parts.slice(),null);return r.fulfill({status:200,contentType:'application/json',body:'null'})}
  return r.fulfill({status:400,body:''})});
await p.route(u=>!u.href.startsWith('http://localhost')&&!u.href.startsWith('https://fake-db.test'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');if(localStorage.getItem('bb-qa'))return;localStorage.setItem('bb-qa','1');
  localStorage.setItem('bb-syncdb','https://fake-db.test');localStorage.setItem('bb-name','Sam');
  // A brew from an earlier shared log: signed with the name used then, from before brews carried an owner id.
  localStorage.setItem('bb-log',JSON.stringify([{id:'qaold1',ts:Date.now()-30*864e5,date:'2026-11-10',coffee:'Rwanda Huye',stars:4,by:'Sam'}]));
  localStorage.setItem('bb-account',JSON.stringify({uid:'u1',email:'a@b.c',provider:'password',idToken:'tok',refresh:'r',exp:Date.now()+864e5}))});
await p.goto('http://localhost:8099/index.html');
const settle=async()=>{for(let i=0;i<40;i++){await p.waitForTimeout(400);try{if(await p.evaluate(()=>typeof sync==='function'&&!SYNC_BUSY&&!SYNC_MORE&&document.readyState==='complete'))return}catch(e){}}};
await settle();await p.evaluate(()=>sync(false));
const acc=()=>at(['users','u1','data','col','bb-log','qaold1']);
ok('the older brew is in your account',!!(acc()&&acc().d),acc());
await p.evaluate(()=>joinGroup('QAQA-2026','Samuel'));await settle();await p.evaluate(()=>sync(false));
ok('after joining a shared log as “Samuel”, the older brew is still in your account',!!(acc()&&acc().d&&!acc().del),acc());
ok('and it still counts as your own brew',await p.evaluate(()=>{const l=LOG.find(l=>l.id==='qaold1');return !!l&&ownLog(l)}));
ok('no errors',!errs.length,errs);await b.close()})();
