// QA: once a rating bean is chosen in Log a brew, the rating can't be cleared: tapping the chosen bean again keeps it, and there is no other way back to "Tap a bean".
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof showTab==='function'&&document.getElementById('l-stars'));await p.waitForTimeout(800);
await p.evaluate(()=>{NAV_FORCE='push';showTab('log');const n=document.getElementById('l-new');if(n)n.click()});await p.waitForTimeout(800);
if(!await p.evaluate(()=>document.getElementById('lsheet').open)){await p.evaluate(()=>{const x=[...document.querySelectorAll('button')].find(y=>/log a brew/i.test(y.textContent)&&y.offsetParent);x&&x.click()});await p.waitForTimeout(800)}
await p.click('#l-stars [data-s="3"]');await p.waitForTimeout(200);const a=await p.evaluate(()=>STAR);ok('tapping the third bean rates 3',a===3,a);
await p.click('#l-stars [data-s="3"]');await p.waitForTimeout(200);const z=await p.evaluate(()=>({star:STAR,word:(document.getElementById('l-starword')||{}).textContent}));
ok('tapping the chosen bean again clears the rating',z.star===0,z);
ok('no page errors',!errs.length,errs);await b.close()})();
