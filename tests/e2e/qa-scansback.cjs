// Beans, scrolled down the Coffees view > + > Your scans > back (Android's, via bbBack): back to Coffees where you were.
// The menu's "Your scans" first goes to the Beans tab (goTab → showTab, which scrolls to the top) and only then saves
// the Coffees scroll for back, so back always lands at the top. (Passport, Diary etc. from the strip keep it.)
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
await p.reload();await p.waitForTimeout(1200);
// One saved scan, made the way you make one: Type the label, Read this text.
await p.evaluate(()=>{showTab('scan');newScan()});await p.waitForTimeout(600);await p.tap('#sx-type');await p.fill('#scan-text','SEY\nKenya Karimikui AA\nWashed\nSL28');await p.tap('#scan-text-go');await p.waitForTimeout(1200);
const tapAt=async s=>{const r=await p.evaluate(s=>{const e=document.querySelector(s).getBoundingClientRect();return [e.x+e.width/2,e.y+e.height/2]},s);await p.touchscreen.tap(r[0],r[1]);await p.waitForTimeout(900)};
await p.tap('nav [data-bn="beans"]');await p.waitForTimeout(1000);
await p.evaluate(()=>scrollTo(0,1200));await p.waitForTimeout(500);const y0=await p.evaluate(()=>Math.round(scrollY));
await tapAt('#b-fab-add');ok('Your scans is in the + menu',await p.evaluate(()=>!!document.querySelector('[data-fab=scans]')));
await tapAt('[data-fab=scans]');await p.waitForTimeout(400);
ok('Your scans opens',await p.evaluate(()=>BVIEW==='scans'),await p.evaluate(()=>BVIEW));
await p.evaluate(()=>window.bbBack());await p.waitForTimeout(1000);
const s=await p.evaluate(()=>({bv:BVIEW,y:Math.round(scrollY)}));
ok('back returns to Coffees where you were',s.bv==='coffees'&&Math.abs(s.y-y0)<40,{s,y0});
ok('no errors',!errs.length,errs);await b.close()})();
