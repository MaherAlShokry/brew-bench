// QA: two people named "Sam" in one shared log. Brews carry an owner id (canEdit is right), but the Brew tab's
// "Your last brew" picks the newest brew with by===ME (src/app.js:4383), so Sam A's Brew tab shows Sam B's brew as
// theirs, and its share card says "Brewed by me" (src/brewcard.js:683).
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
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
const phone=async(seed,dsf)=>{const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:dsf||1});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message+' @'+(e.stack||'').split('\n').slice(1,3).join(' ')));
  await p.route(u=>u.href.startsWith('https://fake-db.test'),route);await p.route(u=>!u.href.startsWith('http://localhost')&&!u.href.startsWith('https://fake-db.test'),r=>r.abort());
  await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-syncdb','https://fake-db.test')});
  await p.goto('http://localhost:8099/index.html');if(seed)await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1200);return{p,c,errs}};
const openShare=async p=>{await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());goTab('log');logTab('fr')});await p.waitForTimeout(600);
  if(!(await p.locator('#sh-leave').isVisible())&&!(await p.locator('#sh-new').isVisible()))await p.locator('#l-sharebtn').click();await p.waitForTimeout(400);
  if(!(await p.locator('#sh-form').isVisible())&&await p.locator('#sh-open').count())await p.locator('#sh-open').click();await p.waitForTimeout(300)};
const fillName=async(p,n)=>{if(await p.locator('#sh-name').count())await p.locator('#sh-name').fill(n)};
const reconnect=async p=>{await p.evaluate(()=>startStream());await p.waitForTimeout(900)};
const until=async(p,f)=>{for(let i=0;i<40&&!f();i++)await p.waitForTimeout(250)};
// Sam A: the seeded phone (profile name Sam, 3 coffees on the shelf, 9 brews) starts the log.
const A=await phone(true);await openShare(A.p);await A.p.locator('#sh-new').click();await A.p.waitForTimeout(1200);
const code=await A.p.evaluate(()=>GROUP.code),meA=await A.p.evaluate(()=>ME);
await until(A.p,()=>Object.values(at(['groups',code,'cabinet'])||{}).length===1);
ok('Sam A is in the log as "Sam", shelf shared',meA==='Sam'&&Object.values(at(['groups',code,'cabinet'])||{}).length===1,{meA,cab:at(['groups',code,'cabinet'])});
// Sam B: another phone, another person, also "Sam". One coffee on the shelf.
const B=await phone(false);
await B.p.evaluate(()=>{BEANS.push(okBean({id:'samb1x234',name:'Sam B house blend',roaster:'Corner Roasters',origin:'brazil',process:'natural',variety:'bourbon',roast:'medium',shelf:true,bag:250,diary:[]}));saveBeans()});
await openShare(B.p);await fillName(B.p,'Sam');await B.p.locator('#sh-code').fill(code);await B.p.locator('#sh-join').click();await B.p.waitForTimeout(2500);
const meB=await B.p.evaluate(()=>ME);ok('Sam B joined as "Sam"',meB==='Sam',meB);
// Sam B logs a brew and saves a recipe.
await B.p.evaluate(()=>{goTab('log');logTab('hi')});await B.p.waitForTimeout(400);await B.p.locator('#l-new').click();await B.p.waitForTimeout(700);
await B.p.fill('#l-coffee','Sam B house blend');await B.p.fill('#l-notes','Sam B brewed this');await B.p.locator('#l-save').click();await B.p.waitForTimeout(600);
const bid=await B.p.evaluate(()=>LOG[0].id);await until(B.p,()=>!!(at(['groups',code,'log'])||{})[bid]);
await reconnect(A.p);await A.p.waitForTimeout(400);
// Sam A's Brew tab: "Your last brew" is Sam A's own newest brew, not Sam B's.
await A.p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());goTab('dial')});await A.p.waitForTimeout(900);
const lb=await A.p.evaluate(()=>{const e=document.getElementById('lastbrew');return e?e.innerText.replace(/\s+/g,' '):''});
ok('Sam A’s "Your last brew" isn’t Sam B’s brew',!/Sam B house blend/.test(lb),lb);
const canEd=await A.p.evaluate(id=>canEdit(LOG.find(l=>l.id===id)),bid);ok('Sam A can’t edit Sam B’s brew (owner id)',canEd===false);
const pills=await A.p.evaluate(id=>(logModel(LOG.find(l=>l.id===id)).pills||[]).map(x=>x[0]),bid);
ok('Sam B’s brew’s card on Sam A’s phone says "Brewed by Sam", not "Brewed by me"',pills.includes('Brewed by Sam')&&!pills.includes('Brewed by me'),pills);
ok('no errors',!A.errs.length&&!B.errs.length,A.errs.concat(B.errs));await b.close()})();
