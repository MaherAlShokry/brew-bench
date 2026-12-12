// Varieties > a variety's page > tap a country under "Grown in": the Origins map opens. Back (Android's, via bbBack)
// must retrace that one step: the variety's page again, where you were on it. It landed on Varieties with no page
// open, scrolled to the top, and the next back did nothing visible (a dead history step).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1200);
const st=()=>p.evaluate(()=>({sec:curSec().id,y:Math.round(scrollY),sheet:$('vd').open?$('vd-title').textContent.trim():''}));
await p.tap('nav [data-bn="explore"]');await p.waitForTimeout(900);await p.tap('#explore .hubcard[data-go="variety"]');await p.waitForTimeout(1200);
await p.evaluate(()=>scrollTo(0,1500));await p.waitForTimeout(500);
await p.evaluate(()=>{const e=document.querySelector('#variety [data-v="mundonovo"]');e.scrollIntoView({block:'center'})});await p.waitForTimeout(400);
const y0=await p.evaluate(()=>Math.round(scrollY));
await p.tap('#variety [data-v="mundonovo"]');await p.waitForTimeout(1200);
const s1=await st();ok('Mundo Novo opens',s1.sheet==='Mundo Novo',s1);
await p.evaluate(()=>document.querySelector('#vd [data-o="brazil"]').scrollIntoView({block:'center'}));await p.waitForTimeout(400);
await p.tap('#vd [data-o="brazil"]');await p.waitForTimeout(1300);
{const s=await st();ok('the country opens (on the Origins map or as its own page)',s.sec==='map'||s.sheet==='Brazil',s)}
await p.evaluate(()=>window.bbBack());await p.waitForTimeout(1100);const s2=await st();
ok('back returns to the Mundo Novo page',s2.sheet==='Mundo Novo',s2);
await p.evaluate(()=>window.bbBack());await p.waitForTimeout(1100);const s3=await st();
ok('back again closes it, Varieties where it was',s3.sec==='variety'&&!s3.sheet&&Math.abs(s3.y-y0)<40,{s3,y0});
ok('no errors',!errs.length,errs);await b.close()})();
