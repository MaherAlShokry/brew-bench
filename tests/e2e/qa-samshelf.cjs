// QA: two people named "Sam" in one shared log (two phones, both "Sam"). Each phone shares its shelf under the key
// slug(ME) (/cabinet/sam, src/app.js:4167), so the second Sam's shelf overwrites the first's in the shared log, and
// "On their shelves" skips any shelf whose name is yours (c.by!==ME, src/app.js:4170): neither Sam sees the other's.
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
const cabs=Object.entries(at(['groups',code,'cabinet'])||{}).map(([k,c])=>k+': '+(c.beans||[]).map(x=>x.n).join(', '));
ok('both Sams’ shelves are in the shared log',cabs.length===2,cabs);
await reconnect(A.p);await reconnect(B.p);
const seeA=await A.p.evaluate(()=>{renderCabinets();const e=document.querySelector('#sh-cab');return e?e.innerText:''});
ok('Sam A sees Sam B’s shelf (Sam B house blend)',/Sam B house blend/.test(seeA),seeA.replace(/\n/g,' | '));
const seeB=await B.p.evaluate(()=>{renderCabinets();const e=document.querySelector('#sh-cab');return e?e.innerText:''});
ok('Sam B sees Sam A’s shelf',/Guji|Karimukui|Aroma/.test(seeB),seeB.replace(/\n/g,' | '));
// A shelf an older version left under your name (no id on it) comes down once you've updated; a friend's stays.
const cab=()=>Object.keys(at(['groups',code,'cabinet'])||{}).sort(),idA=await A.p.evaluate(()=>cabKey()),idB=await B.p.evaluate(()=>cabKey()),beans=[{n:'Old shelf',r:'',o:'',p:'',f:''}];
setPath(['groups',code,'cabinet','sam'],{by:'Sam',ts:1,beans});setPath(['groups',code,'cabinet','lina'],{by:'Lina',ts:1,beans});
await reconnect(A.p);await until(A.p,()=>!cab().includes('sam'));
ok('the shelf an older version left under your name is taken down, your friends’ stay',cab().join()===['lina',idA,idB].sort().join(),cab());
// Signing in moves your shelf to your account's id: the one under this phone's id comes down.
await A.p.evaluate(()=>{ACCT={uid:'uidsam1',email:'a@b.c',provider:'password',idToken:'tok',refresh:'r',exp:Date.now()+864e5};pushCabinet.sig='';pushCabinet()});
await until(A.p,()=>cab().includes('uidsam1'));await reconnect(A.p);await until(A.p,()=>!cab().includes(idA));
ok('after signing in, friends see one shelf of yours',cab().join()===['lina',idB,'uidsam1'].sort().join(),cab());
ok('no errors',!A.errs.length&&!B.errs.length,A.errs.concat(B.errs));await b.close()})();
