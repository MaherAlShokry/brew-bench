// QA (#503): touch targets under 44x44 px with another control right next to them (found by qa-a11y-sweep.cjs, which
// measures what a finger actually hits):
//  - Recipes: each card's "Save this recipe" bookmark is 34x34 (template.html:4995 and 4114 force width/height 34px),
//    at the card's corner beside the card's own tap area.
//  - A roastery's sheet, Their coffees: the favourite star on each coffee card is about 30x30 (template.html:5644,
//    34px), on top of the card that opens the coffee.
// (The process map's dots are smaller still, but every process has a full-size card below the map: WCAG's
// "equivalent control" exception.) Output (screenshots) goes to out/, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
// Measured at scale 1 (the app's own 0.92 zoom makes every target 8% smaller still on the phone).
await p.evaluate(()=>{document.querySelector('meta[name=viewport]').content='width=device-width, initial-scale=1, minimum-scale=1, viewport-fit=cover'});await p.waitForTimeout(300);
// The size a finger hits: 44 when the hit test 21 px either side of the middle still lands on it.
const size=sel=>p.evaluate(async sel=>{const e=[...document.querySelectorAll(sel)].find(e=>e.checkVisibility());if(!e)return null;e.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,400));
  const r=e.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,h=(x,y)=>{const t=document.elementFromPoint(x,y);return !!t&&(t===e||e.contains(t))};
  return{name:e.getAttribute('aria-label'),w:h(cx-21,cy)&&h(cx+21,cy)?44:Math.round(r.width),h:h(cx,cy-21)&&h(cx,cy+21)?44:Math.round(r.height)}},sel);
await p.evaluate(()=>goTab('recipes'));await p.waitForTimeout(1000);
const fav=await size('#recipes .rcard .favbtn, #recipes .favbtn');await p.screenshot({path:'qa-tap-recipes.png'});
ok('Recipes: a card\'s "Save this recipe" bookmark is at least 44x44 px',fav&&fav.w>=44&&fav.h>=44,fav);
await p.evaluate(()=>openRoaster('Archers'));await p.waitForTimeout(1500);
const st=await size('dialog[open] .ro-bstar');await p.screenshot({path:'qa-tap-roastery.png'});
ok('A roastery\'s coffees: the favourite star is at least 44x44 px',st&&st.w>=44&&st.h>=44,st);
ok('no page errors',!errs.length,errs);await b.close()})();
