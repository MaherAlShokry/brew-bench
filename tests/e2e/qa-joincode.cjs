// QA: entering a shared log's code. A code pasted with a space in front (" abcd-2345", as phones often copy it) is cut
// to 9 characters by the field and refused as malformed; a code the app can never issue (codes never use O, 0, I or 1)
// is accepted and you silently join an empty log nobody else is in.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const DB={groups:{'QAQA-2345':{log:{x1:{id:'x1',ts:Date.now(),date:'1/1/2026',coffee:'Alex’s Geisha',by:'Alex',byId:'alexphone12345'}}}}};
const at=(path,mk)=>{let o=DB;for(const k of path){if(o[k]==null){if(!mk)return undefined;o[k]={}}o=o[k]}return o};
const setPath=(path,v)=>{const last=path.pop();const o=at(path,true);if(v===null)delete o[last];else o[last]=v};
const route=async r=>{const q=r.request(),u=new URL(q.url()),parts=u.pathname.replace(/\.json$/,'').split('/').filter(Boolean).map(decodeURIComponent),m=q.method();
  if(m==='GET'){const v=at(parts,false);if(/event-stream/.test(q.headers()['accept']||''))return r.fulfill({status:200,headers:{'content-type':'text/event-stream'},body:'event: put\ndata: '+JSON.stringify({path:'/',data:v===undefined?null:v})+'\n\n'});
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(v===undefined?null:v)})}
  if(m==='PUT'){setPath(parts.slice(),JSON.parse(q.postData()));return r.fulfill({status:200,contentType:'application/json',body:'{}'})}
  if(m==='DELETE'){setPath(parts.slice(),null);return r.fulfill({status:200,contentType:'application/json',body:'null'})}
  return r.fulfill({status:400,body:''})};
const phone=async()=>{const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>u.href.startsWith('https://fake-db.test'),route);await p.route(u=>!u.href.startsWith('http://localhost')&&!u.href.startsWith('https://fake-db.test'),r=>r.abort());
  await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-syncdb','https://fake-db.test');localStorage.setItem('bb-name','Sam')});
  await p.goto('http://localhost:8099/index.html');await p.evaluate(()=>{goTab('log');logTab('fr')});await p.waitForTimeout(600);await p.locator('#l-sharebtn').click();await p.waitForTimeout(400);
  if(!(await p.locator('#sh-form').isVisible()))await p.locator('#sh-open').click();await p.waitForTimeout(300);if(await p.locator('#sh-name').count())await p.locator('#sh-name').fill('Sam');return{p,errs}};
const toastText=p=>p.evaluate(()=>[...document.querySelectorAll('.toast,#toast,[role=status]')].map(t=>t.textContent).join(' | '));
// 1. Lowercase with a space between the halves works (control).
let P=await phone();await P.p.locator('#sh-code').fill('qaqa 2345');await P.p.locator('#sh-join').click();await P.p.waitForTimeout(1200);
ok('a lowercase code with a space in the middle joins',await P.p.evaluate(()=>GROUP&&GROUP.code)==='QAQA-2345');
// 2. The same code pasted with a space in front.
P=await phone();await P.p.locator('#sh-code').fill(' qaqa-2345');await P.p.locator('#sh-join').click();await P.p.waitForTimeout(1200);
ok('a code pasted with a space in front joins too',await P.p.evaluate(()=>GROUP&&GROUP.code)==='QAQA-2345',{field:await P.p.locator('#sh-code').inputValue().catch(()=>null),group:await P.p.evaluate(()=>GROUP),toast:await toastText(P.p)});
// 3. A code with a zero in it: no shared log can have it.
P=await phone();await P.p.locator('#sh-code').fill('QAQA-2O45');await P.p.locator('#sh-join').click();await P.p.waitForTimeout(1200);
ok('a code with letters the app never uses (O, 0, I, 1) is refused',await P.p.evaluate(()=>!GROUP),{group:await P.p.evaluate(()=>GROUP),toast:await toastText(P.p)});
ok('no errors',!P.errs.length,P.errs);await b.close()})();
