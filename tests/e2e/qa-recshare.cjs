// QA: recipes in a shared log between Sam and Alex: a new recipe, an edit and a delete reach the other phone; after Alex
// leaves, nothing of Sam's should go anywhere else. Starting (or joining) another shared log afterwards uploads every
// brew and recipe the phone kept from the first one, Sam's included, into the new log (joinGroup, src/app.js:4196).
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// The stand-in database: one tree; the live stream gets the group as one put event, and later changes as put events.
const DB={};const streams=[];const at=(path,mk)=>{let o=DB;for(const k of path){if(o[k]==null){if(!mk)return undefined;o[k]={}}o=o[k]}return o};
const setPath=(path,v)=>{const last=path.pop();const o=at(path,true);if(v===null)delete o[last];else o[last]=v};
const route=async r=>{const q=r.request(),u=new URL(q.url()),parts=u.pathname.replace(/\.json$/,'').split('/').filter(Boolean).map(decodeURIComponent),m=q.method();
  if(m==='GET'){const v=at(parts,false);if(/event-stream/.test(q.headers()['accept']||''))return r.fulfill({status:200,headers:{'content-type':'text/event-stream'},body:'event: put\ndata: '+JSON.stringify({path:'/',data:v===undefined?null:v})+'\n\n'});
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(v===undefined?null:v)})}
  if(m==='PUT'){setPath(parts.slice(),JSON.parse(q.postData()));return r.fulfill({status:200,contentType:'application/json',body:'{}'})}
  if(m==='DELETE'){setPath(parts.slice(),null);return r.fulfill({status:200,contentType:'application/json',body:'null'})}
  return r.fulfill({status:400,body:''})};
const phone=async seed=>{const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>u.href.startsWith('https://fake-db.test'),route);await p.route(u=>!u.href.startsWith('http://localhost')&&!u.href.startsWith('https://fake-db.test'),r=>r.abort());
  await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-syncdb','https://fake-db.test')});
  await p.goto('http://localhost:8099/index.html');if(seed)await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1200);return{p,c,errs}};
const openShare=async p=>{await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());goTab('log');logTab('fr')});await p.waitForTimeout(600);
  if(!(await p.locator('#sh-leave').isVisible())&&!(await p.locator('#sh-new').isVisible()))await p.locator('#l-sharebtn').click();await p.waitForTimeout(400);
  if(!(await p.locator('#sh-form').isVisible())&&await p.locator('#sh-open').count())await p.locator('#sh-open').click();await p.waitForTimeout(300)};
const fillName=async(p,n)=>{if(await p.locator('#sh-name').count())await p.locator('#sh-name').fill(n)};
// The stream here is one snapshot per connection, so a phone sees later changes when it reconnects (as on reopening).
const reconnect=async p=>{await p.evaluate(()=>startStream());await p.waitForTimeout(900)};
const until=async(p,f)=>{for(let i=0;i<40&&!f();i++)await p.waitForTimeout(250)};
const mine=p=>p.evaluate(()=>CREC.map(r=>({id:r.id,name:r.name,dose:r.dose,author:r.author})));
// A recipe made in the app's own editor.
const newRecipe=async(p,name,dose)=>{await p.evaluate(()=>{showTab('recipes');openRecipeEditor()});await p.waitForSelector('#re-name',{state:'visible'});
  await p.fill('#re-name',name);await p.fill('#re-dose',String(dose));await p.locator('#re-save').click();
  await p.waitForFunction(n=>CREC.some(r=>r.name===n),name);await until(p,()=>Object.values(at(['groups',code,'recipes'])||{}).some(r=>r.name===name))};
// Sam (the seeded phone: profile name Sam, 9 brews) starts a log and writes a recipe; Alex joins.
let code;const S=await phone(true);await openShare(S.p);await S.p.locator('#sh-new').click();await S.p.waitForTimeout(1200);code=await S.p.evaluate(()=>GROUP.code);
await newRecipe(S.p,'Sam’s V60',15);const rid=(await mine(S.p)).find(r=>r.name==='Sam’s V60').id;await S.p.waitForTimeout(800);
const A=await phone(false);await openShare(A.p);await fillName(A.p,'Alex');await A.p.locator('#sh-code').fill(code);await A.p.locator('#sh-join').click();await A.p.waitForTimeout(1800);
let a=await mine(A.p);ok('Alex sees Sam’s recipe, from Sam',a.some(r=>r.id===rid&&r.author==='Sam'),a);
// Sam edits it (dose 15 → 18) in the editor, adds another, then deletes the first.
await S.p.evaluate(id=>{showTab('recipes');openRecipeEditor(CREC.find(r=>r.id===id))},rid);await S.p.waitForSelector('#re-dose',{state:'visible'});await S.p.fill('#re-dose','18');await S.p.locator('#re-save').click();await until(S.p,()=>((at(['groups',code,'recipes'])||{})[rid]||{}).dose===18);
await reconnect(A.p);a=await mine(A.p);ok('Sam’s edit reaches Alex (18 g)',a.some(r=>r.id===rid&&r.dose===18),a);
await newRecipe(S.p,'Sam’s AeroPress',14);const rid2=(await mine(S.p)).find(r=>r.name==='Sam’s AeroPress').id;await S.p.waitForTimeout(800);
await S.p.evaluate(id=>{showTab('recipes');openRecipeEditor(CREC.find(r=>r.id===id))},rid);await S.p.waitForSelector('#re-del',{state:'visible'});await S.p.locator('#re-del').click();await until(S.p,()=>!(at(['groups',code,'recipes'])||{})[rid]);
await reconnect(A.p);a=await mine(A.p);ok('Sam’s delete reaches Alex, and the new recipe arrives',!a.some(r=>r.id===rid)&&a.some(r=>r.id===rid2),a);
const samBrews=Object.keys(at(['groups',code,'log'])||{});ok('Sam’s 9 brews are in the shared log',samBrews.length===9,samBrews.length);
// Alex leaves, then starts a log of their own with someone else.
await openShare(A.p);await A.p.locator('#sh-leave').click();await A.p.locator('dialog[open] button',{hasText:'Leave'}).last().click();await A.p.waitForTimeout(1200);
ok('Alex is out of the shared log',await A.p.evaluate(()=>!GROUP));
await openShare(A.p);await fillName(A.p,'Alex');await A.p.locator('#sh-new').click();await A.p.waitForTimeout(1800);const code2=await A.p.evaluate(()=>GROUP.code);
const g2=at(['groups',code2])||{},recs2=Object.values(g2.recipes||{}),log2=Object.values(g2.log||{});
ok('Alex’s new log holds none of Sam’s recipes',!recs2.some(r=>r.author==='Sam'),recs2.map(r=>r.name+' by '+r.author));
ok('Alex’s new log holds none of Sam’s brews',!log2.some(l=>samBrews.includes(l.id)),log2.length+' brews, by '+[...new Set(log2.map(l=>l.by))].join(', '));
ok('no errors',!A.errs.length&&!S.errs.length,A.errs.concat(S.errs));await b.close()})();
