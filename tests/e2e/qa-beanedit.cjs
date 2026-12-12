// Editing the coffee you're brewing from the Brew tab (search, open it, Edit, Save) leaves the dial-in on the old details.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(n,c,x)=>console.log((c?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));
 const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
 const seed=require(require('fs').existsSync(require('path').join(__dirname,'seed2.cjs'))?require('path').join(__dirname,'seed2.cjs'):'/home/user/brew-bench/tests/e2e/seed2.cjs');
 await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);await p.reload();await p.waitForTimeout(800);
 const slide=async(id,v)=>{await p.evaluate(([id,v])=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},[id,v]);await p.waitForTimeout(300)};
 await p.evaluate(()=>{showTab('dial');scrollTo(0,0)});await p.waitForTimeout(300);
 await p.click('#dstrip [data-dsopen="coffee"]');await p.waitForTimeout(600);await p.locator('[data-usebean="kar1x2345"]').first().click();await p.waitForTimeout(700);
 ok('dial-in starts on Washed',await p.evaluate(()=>S.process==='washed'));
 await p.locator('#ab-search').click();await p.waitForTimeout(700);
 await p.locator('[data-gb="kar1x2345"]').click();await p.waitForTimeout(900);
 await p.locator('#bd-edit').click();await p.waitForTimeout(900);
 await p.selectOption('#be-process','natural');await p.click('#be-save');await p.waitForTimeout(900);
 for(let i=0;i<3&&await p.evaluate(()=>!!document.querySelector('dialog[open]'));i++){await p.keyboard.press('Escape');await p.waitForTimeout(500)}
 const r=await p.evaluate(()=>({bean:beanById('kar1x2345').process,dial:S.process,ui:$('i-process').value,sum:$('ds-coffee').textContent,tab:document.querySelector('main section.pgon').id}));
 ok('the coffee was saved as Natural',r.bean==='natural',r.bean);
 ok('still on the Brew tab',r.tab==='dial',r.tab);
 ok('the dial-in follows the edited coffee (Natural)',r.dial==='natural'&&r.ui==='natural'&&/Natural/.test(r.sum),r);
 ok('no page errors',!errs.length,errs);await b.close()})();
