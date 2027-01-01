// QA: the rating beans are role="radio" but the arrow keys do nothing, and all five are separate Tab stops.
// The radio-group pattern expects Left/Right to move the choice and one Tab stop for the group.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof showTab==='function'&&document.getElementById('l-stars'));await p.waitForTimeout(800);
await p.evaluate(()=>{NAV_FORCE='push';showTab('log');const n=document.getElementById('l-new');if(n)n.click()});await p.waitForTimeout(800);
if(!await p.evaluate(()=>document.getElementById('lsheet').open)){await p.evaluate(()=>{const x=[...document.querySelectorAll('button')].find(y=>/log a brew/i.test(y.textContent)&&y.offsetParent);x&&x.click()});await p.waitForTimeout(800)}
await p.focus('#l-stars [data-s="3"]');await p.keyboard.press('Enter');await p.waitForTimeout(200);await p.focus('#l-stars [data-s="3"]');
await p.keyboard.press('ArrowRight');await p.waitForTimeout(250);const r=await p.evaluate(()=>STAR);ok('Right arrow moves the rating from 3 to 4',r===4,r);
// (Set to 4 directly: tapping the chosen bean again now clears it, #315.)
await p.evaluate(()=>{STAR=4;renderStars()});await p.waitForTimeout(200);await p.focus('#l-stars [data-s="4"]');await p.keyboard.press('ArrowLeft');await p.waitForTimeout(250);const l=await p.evaluate(()=>STAR);ok('Left arrow moves the rating from 4 to 3',l===3,l);
const stops=await p.evaluate(()=>[...document.querySelectorAll('#l-stars [data-s]')].filter(x=>x.tabIndex>=0).length);ok('the rating group is one Tab stop',stops===1,stops);
ok('no page errors',!errs.length,errs);await b.close()})();
