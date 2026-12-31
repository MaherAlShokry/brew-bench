// QA: a friend's recipe from a shared log is copied into your account (and every phone signed in to it), while you are
// in the shared log. Brews from friends are kept out (localList, src/sync.js:35); recipes ('bb-myrecipes') are not.
// Same family as #209 (friends' brews copied after leaving), but for recipes, and already while in the log.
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
  localStorage.setItem('bb-myrecipes',JSON.stringify([{id:'qarmine1',custom:true,b:'v60',name:'Sam’s V60',author:'Sam',dose:15,water:250,temp:93,steps:['0:00 pour to 250g.','3:00 finished.']},
    {id:'qarfriend1',custom:true,b:'v60',name:'Alex’s V60',author:'Alex',dose:15,water:250,temp:93,steps:['0:00 pour to 250g.','3:00 finished.']}]));
  localStorage.setItem('bb-account',JSON.stringify({uid:'u1',email:'a@b.c',provider:'password',idToken:'tok',refresh:'r',exp:Date.now()+864e5}))});
await p.goto('http://localhost:8099/index.html');
const settle=async()=>{for(let i=0;i<40;i++){await p.waitForTimeout(400);try{if(await p.evaluate(()=>typeof sync==='function'&&!SYNC_BUSY&&!SYNC_MORE&&document.readyState==='complete'))return}catch(e){}}};
await settle();await p.evaluate(()=>sync(false));
const recs=()=>Object.keys(at(['users','u1','data','col','bb-myrecipes'])||{});
ok('in the shared log, your own recipe goes to the account',recs().includes('qarmine1'),recs());
ok('in the shared log, Alex’s recipe is not copied into your account',!recs().includes('qarfriend1'),recs());
// (A sync already running makes sync() return at once, so wait for it first.)
const again=async()=>{await settle();await p.evaluate(()=>sync(false));await settle()};
// An older version had put Alex's recipe in the account. Leaving it out now isn't deleting it: it stays there, while a
// recipe you do delete still goes.
await settle();const old=await p.evaluate(()=>{const l=JSON.parse(localStorage.getItem('bb-myrecipes')),o={};for(const x of l){const t=JSON.stringify(x);o[x.id]=t;SHADOW.h['c|bb-myrecipes|'+x.id]=fnv(t)}return o});
setPath(['users','u1','data','col','bb-myrecipes','qarfriend1'],{t:1,d:old.qarfriend1});
await again();
const rec=id=>at(['users','u1','data','col','bb-myrecipes',id])||{};
ok('Alex’s recipe an older version put in the account isn’t deleted from it',rec('qarfriend1').d===old.qarfriend1&&!rec('qarfriend1').del,rec('qarfriend1'));
await p.evaluate(()=>{localStorage.setItem('bb-myrecipes',JSON.stringify(JSON.parse(localStorage.getItem('bb-myrecipes')).filter(x=>x.id!=='qarmine1')))});await again();
ok('a recipe of yours you delete still goes from the account',!!rec('qarmine1').del,rec('qarmine1'));
ok('no errors',!errs.length,errs);await b.close()})();
