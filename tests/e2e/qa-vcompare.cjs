// Varieties > tick Compare on three varieties: in "Side by side" at 320 px, the Grind pills ("Go coarser") sit inside
// their own column. They were laid out at their full width (.dir width:max-content) in columns narrower than that, so
// each pill ran under the next one and the last ran past the card's edge.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const theme of ['light','dark']){const c=await b.newContext({viewport:{width:320,height:800},hasTouch:true,isMobile:true,serviceWorkers:'block',colorScheme:theme});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1200);
await p.tap('nav [data-bn="explore"]');await p.waitForTimeout(900);await p.tap('#explore .hubcard[data-go="variety"]');await p.waitForTimeout(1200);
for(const id of ['geisha','sl28','pinkbourbon']){await p.evaluate(id=>document.querySelector('#vgrid [data-cmp="'+id+'"]').click(),id);await p.waitForTimeout(400)}
const r=await p.evaluate(()=>{const bar=document.querySelector('#vcompare .cmpbar'),card=bar.closest('.card').getBoundingClientRect();
  const pills=[...bar.querySelectorAll('.dir')].map(e=>e.getBoundingClientRect());const cells=[...bar.querySelectorAll('.dir')].map(e=>e.parentElement.getBoundingClientRect());
  return {n:pills.length,overlap:pills.slice(1).map((q,i)=>Math.round(pills[i].right-q.left)).filter(x=>x>0),outOfCell:pills.map((q,i)=>Math.round(q.right-cells[i].right)).filter(x=>x>1),pastCard:pills.some(q=>q.right>card.right-1)}});
ok(theme+': three grind pills',r.n===3,r);
ok(theme+': grind pills do not overlap each other',!r.overlap.length,r.overlap);
ok(theme+': each grind pill stays in its column',!r.outOfCell.length,r.outOfCell);
ok(theme+': no pill runs past the card',!r.pastCard,r);await c.close()}
ok('no errors',!errs.length,errs);await b.close()})();
