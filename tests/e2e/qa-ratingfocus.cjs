// QA: in Log a brew, choosing a rating bean with the keyboard (Tab to it, press Enter or Space) sends focus to the page body, because the bar is redrawn.
// The water + stepper does the same. A keyboard or switch user loses their place. Focus should stay on the chosen bean.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof showTab==='function'&&document.getElementById('l-stars'));await p.waitForTimeout(800);
await p.evaluate(()=>{NAV_FORCE='push';showTab('log');const n=document.getElementById('l-new');if(n)n.click()});await p.waitForTimeout(800);
if(!await p.evaluate(()=>document.getElementById('lsheet').open)){await p.evaluate(()=>{const x=[...document.querySelectorAll('button')].find(y=>/log a brew/i.test(y.textContent)&&y.offsetParent);x&&x.click()});await p.waitForTimeout(800)}
for(const key of ['Enter','Space']){await p.focus('#l-stars [data-s="3"]');await p.keyboard.press(key);await p.waitForTimeout(250);
  const a=await p.evaluate(()=>({star:STAR,tag:document.activeElement.tagName,s:document.activeElement.dataset&&document.activeElement.dataset.s||null}));
  ok(key+' on the third bean rates 3',a.star===3,a);
  ok(key+': focus stays on the chosen bean, not the page',a.tag==='BUTTON'&&a.s==='3',a);
  await p.evaluate(()=>{STAR=0;renderStars()})}
await p.locator('#lset [data-dial="water"]').click();await p.waitForTimeout(300);await p.focus('#lset [data-ls="water"][data-d="1"]');await p.keyboard.press('Enter');await p.waitForTimeout(250);
{const a=await p.evaluate(()=>({tag:document.activeElement.tagName,ls:document.activeElement.dataset&&document.activeElement.dataset.ls||null}));ok('Enter on the water + stepper: focus stays on the stepper',a.tag==='BUTTON'&&a.ls==='water',a)}
ok('no page errors',!errs.length,errs);await b.close()})();
