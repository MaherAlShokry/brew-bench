// QA: leaving a shared log leaves your shelf behind: friends still see "On their shelves" with your coffees, and every
// later change of what you drink is simply no longer theirs to see (turning the shelf switch off does take it down).
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// The stand-in database: one tree; the live stream gets the group as one put event.
const DB={};const at=(path,mk)=>{let o=DB;for(const k of path){if(o[k]==null){if(!mk)return undefined;o[k]={}}o=o[k]}return o};
const setPath=(path,v)=>{const last=path.pop();const o=at(path,true);if(v===null)delete o[last];else o[last]=v};
const route=async r=>{const q=r.request(),u=new URL(q.url()),parts=u.pathname.replace(/\.json$/,'').split('/').filter(Boolean).map(decodeURIComponent),m=q.method();
  if(m==='GET'){const v=at(parts,false);if(/event-stream/.test(q.headers()['accept']||''))return r.fulfill({status:200,headers:{'content-type':'text/event-stream'},body:'event: put\ndata: '+JSON.stringify({path:'/',data:v===undefined?null:v})+'\n\n'});
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(v===undefined?null:v)})}
  if(m==='PUT'){setPath(parts.slice(),JSON.parse(q.postData()));return r.fulfill({status:200,contentType:'application/json',body:'{}'})}
  if(m==='DELETE'){setPath(parts.slice(),null);return r.fulfill({status:200,contentType:'application/json',body:'null'})}
  return r.fulfill({status:400,body:''})};
const phone=async seed=>{const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>u.href.startsWith('https://fake-db.test'),route);await p.route(u=>!u.href.startsWith('http://localhost')&&!u.href.startsWith('https://fake-db.test'),r=>r.abort());
  await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-syncdb','https://fake-db.test')});
  await p.goto('http://localhost:8099/index.html');if(seed)await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1200);
  await p.evaluate(()=>{goTab('log');logTab('fr')});await p.waitForTimeout(600);await p.locator('#l-sharebtn').click();await p.waitForTimeout(400);
  if(!(await p.locator('#sh-form').isVisible()))await p.locator('#sh-open').click();await p.waitForTimeout(300);return{p,errs}};
const fillName=async(p,n)=>{if(await p.locator('#sh-name').count())await p.locator('#sh-name').fill(n)};
// Alex starts a log; Sam (three coffees on the shelf) joins it with the code, then leaves.
const A=await phone(false);await fillName(A.p,'Alex');await A.p.locator('#sh-new').click();await A.p.waitForTimeout(1000);const code=await A.p.evaluate(()=>GROUP.code);
const S=await phone(true);await fillName(S.p,'Sam');await S.p.locator('#sh-code').fill(code);await S.p.locator('#sh-join').click();
const cab=()=>Object.values(at(['groups',code,'cabinet'])||{}).filter(c=>c&&c.by==='Sam'&&c.beans&&c.beans.length).length;
for(let i=0;i<40&&!(cab()===1&&Object.keys(at(['groups',code,'log'])||{}).length===9);i++)await S.p.waitForTimeout(250);
ok('joining shares Sam’s brews and shelf',Object.keys(at(['groups',code,'log'])||{}).length===9&&cab()===1,{log:Object.keys(at(['groups',code,'log'])||{}).length,cab:cab()});
await S.p.locator('#sh-leave').click();await S.p.locator('dialog[open] button',{hasText:'Leave'}).last().click();await S.p.waitForTimeout(1500);
ok('Sam is out of the shared log',await S.p.evaluate(()=>!GROUP));
ok('leaving takes Sam’s shelf down from the shared log',cab()===0,at(['groups',code,'cabinet']));
await A.p.reload();await A.p.waitForTimeout(1500);await A.p.evaluate(()=>{goTab('log');logTab('fr')});await A.p.waitForTimeout(600);await A.p.locator('#l-sharebtn').click();await A.p.waitForTimeout(1500);
const sees=await A.p.evaluate(()=>{const e=document.querySelector('#sh-cab');return e?e.innerText:''});
await A.p.locator('#l-share').screenshot({path:'leaveshelf.png'});
ok('Alex no longer sees Sam’s shelf',!/Sam/.test(sees),sees.replace(/\n/g,' | '));
ok('no errors',!A.errs.length&&!S.errs.length,A.errs.concat(S.errs));await b.close()})();
