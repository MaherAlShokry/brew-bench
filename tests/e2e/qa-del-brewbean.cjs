// QA: removing the coffee you're brewing leaves it on the Brew page until the app reloads. beanSync (app.js:981)
// returns early when S.bean's id is no longer in BEANS, so S.bean keeps it: the Log a brew sheet's "Or type its name"
// is filled with the removed coffee and the saved brew links to its id (snap.bean.id). After a reload the app drops it
// ("Pick from your bean gallery"), so the fix is to do the same when it is removed (once the undo has passed).
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(600);
const id=await p.evaluate(()=>{useBean(BEANS[0]);goTab('dial');return S.bean&&S.bean.id});
ok('a coffee is picked on Brew',!!id,id);
await p.evaluate(id=>openBean(id),id);await p.waitForSelector('#bd-del',{state:'attached'});await p.evaluate(()=>$('bd-del').click());
await p.waitForTimeout(7500);// past the undo
await p.evaluate(()=>goTab('dial'));await p.waitForTimeout(600);
const s=await p.evaluate(()=>({sbean:S.bean&&S.bean.id||null,gone:!BEANS.some(b=>S.bean&&b.id===S.bean.id)}));
ok('after removing it, the Brew page no longer holds the removed coffee',!s.sbean,s);
await p.evaluate(()=>document.querySelector('#dacts [data-dact="log"]').click());await p.waitForSelector('dialog[open] #l-coffee');
const typed=await p.inputValue('dialog[open] #l-coffee');
ok('Log a brew: the coffee name is not filled with the removed coffee',!typed,typed);
const n0=await p.evaluate(()=>LOG.length);
await p.evaluate(()=>{const b=[...document.querySelectorAll('dialog[open] button')].find(b=>/^Save to my log/.test(b.textContent.trim()));b.click()});await p.waitForTimeout(1200);
const l=await p.evaluate(n0=>LOG.length>n0?{bean:LOG[0].snap&&LOG[0].snap.bean&&LOG[0].snap.bean.id||null}:null,n0);
ok('the saved brew does not link to the removed coffee',l&&l.bean!==id,l);
ok('no errors',!errs.length,errs);await c.close();await b.close()})();
