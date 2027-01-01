// QA: the page a sub-page opened from (Explore under Origins, Varieties…) is kept laid out underneath, clipped away to nothing
// (main section.under, template.html:106; set in showTab, app.js:2603), but not inert and not aria-hidden. So on Origins the
// keyboard focus stays on the Explore card you pressed, Tab walks on through Explore's invisible cards (Varieties, Processes…),
// and a screen reader still finds the whole Explore page behind the one on show. (The under page dates from 95ab9e3, Dec 9.)
// Expected: the hidden page is out of reach (inert), and focus lands in the page on show.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(2500);
const where=()=>p.evaluate(()=>{const e=document.activeElement,s=e&&e.closest('main>section');return {tab:document.documentElement.dataset.tab,in:s?s.id:(e.closest('nav,header,dialog')||{}).className||e.tagName,name:(e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,30)}});
await p.click('.bottomnav [data-bn="explore"]');await p.waitForTimeout(800);
await p.focus('#explore [data-go="map"]');await p.keyboard.press('Enter');await p.waitForFunction(()=>document.documentElement.dataset.tab==='map');await p.waitForTimeout(800);
const a=await where();ok('Origins opened from the keyboard: focus is not left on the hidden Explore page',a.tab==='map'&&a.in!=='explore',a);
const l=[];for(let i=0;i<4;i++){await p.keyboard.press('Tab');l.push(await where())}
ok('Origins: Tab never moves onto the hidden Explore page\'s cards',l.every(x=>x.in!=='explore'),l.filter(x=>x.in==='explore'));
await p.screenshot({path:'qa-under-focus.png'});
const sec=await p.evaluate(()=>{const s=document.getElementById('explore');return {cls:s.className,inert:s.inert,ariaHidden:s.getAttribute('aria-hidden')}});
// What a screen reader is given: the accessibility tree, through the browser's own debugging protocol.
const cdp=await c.newCDPSession(p);const {nodes}=await cdp.send('Accessibility.getFullAXTree');
const exposed=nodes.filter(n=>!n.ignored&&n.role&&n.role.value==='button'&&n.name&&/Varieties|Processes/.test(n.name.value)).map(n=>n.name.value);
ok('Origins: a screen reader is not given the hidden Explore page (its Varieties and Processes cards)',!exposed.length,{exposed:exposed.slice(0,3),explore:sec});
ok('no page errors',!errs.length,errs);
await b.close()})();
