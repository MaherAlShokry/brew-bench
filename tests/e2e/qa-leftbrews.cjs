// QA: a friend's brews from a shared log are never copied into your account, including after you leave the shared log
// (leaving keeps them on the phone; the next sync must still leave them out).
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
  localStorage.setItem('bb-syncdb','https://fake-db.test');localStorage.setItem('bb-devid','phoneaaaaaaaaaa');localStorage.setItem('bb-name','Sam');
  localStorage.setItem('bb-group',JSON.stringify({code:'QAQA-2026'}));
  localStorage.setItem('bb-log',JSON.stringify([{id:'qamine1',ts:Date.now(),date:'2026-12-10',coffee:'Mine',by:'Sam',byId:'u1'},
    {id:'qafriend1',ts:Date.now()-1,date:'2026-12-10',coffee:'Alex’s Geisha',by:'Alex',byId:'alexphone12345'}]));
  localStorage.setItem('bb-account',JSON.stringify({uid:'u1',email:'a@b.c',provider:'password',idToken:'tok',refresh:'r',exp:Date.now()+864e5}))});
await p.goto('http://localhost:8099/index.html');
const settle=async()=>{for(let i=0;i<40;i++){await p.waitForTimeout(400);try{if(await p.evaluate(()=>typeof sync==='function'&&!SYNC_BUSY&&!SYNC_MORE&&document.readyState==='complete'))return}catch(e){}}};
await settle();await p.evaluate(()=>sync(false));
const log=()=>Object.keys(at(['users','u1','data','col','bb-log'])||{});
ok('in the shared log, only your own brew goes to the account',log().includes('qamine1')&&!log().includes('qafriend1'),log());
await p.evaluate(()=>leaveGroup());await settle();await p.evaluate(()=>sync(false));
ok('after leaving it, your friend’s brew still isn’t copied into your account',!log().includes('qafriend1'),log());
ok('no errors',!errs.length,errs);await b.close()})();
