// QA (#503): Brew page › Your coffee › the Variety tile. Its small "i" (About this variety) has a touch area that
// reaches over the middle of the tile and the end of the variety's name, so a finger on the tile's centre or on the
// last letters of "Caturra" opens the About sheet instead of the variety picker. The "i" is 24 px, but
// `.v-about::before{inset:-10px}` (template.html:3505) and `#v-about::after{inset:-12px -4px}` (template.html:1376)
// grow it to 44 px, and the tile's own picker sits under it. Region and Process tiles, with no "i", open their pickers.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const errs=[];
for(const w of [320,390,412]){
const c=await b.newContext({viewport:{width:w,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1500);
await p.evaluate(()=>showTab('dial'));await p.waitForTimeout(1200);
const opened=async(where)=>{await p.evaluate(()=>{for(const d of openDialogs(true))d.close()});await p.waitForTimeout(500);
  const xy=await p.evaluate(where=>{const t=document.getElementById('i-variety').closest('.selw');t.scrollIntoView({block:'center',behavior:'instant'});const r=t.getBoundingClientRect();
    if(where==='centre')return [r.left+r.width/2,r.top+r.height/2];if(where==='left')return [r.left+r.width*.2,r.top+r.height/2];
    // the last letter of the variety's name as shown on the tile
    const v=[...t.parentElement.querySelectorAll('*')].find(e=>!e.children.length&&e.tagName!=='OPTION'&&e.textContent.trim()==='Caturra'&&e.getClientRects().length);const q=v.getBoundingClientRect();const rr=document.createRange();rr.selectNodeContents(v);const tr=rr.getBoundingClientRect();return [tr.right-3,tr.top+tr.height/2]},where);
  await p.waitForTimeout(200);await p.touchscreen.tap(xy[0],xy[1]);await p.waitForTimeout(1200);
  return p.evaluate(()=>openDialogs().map(d=>d.id+':'+((d.querySelector('[id$=title]')||{}).textContent||'').trim()).join('|')||'(nothing)')};
{const got=await opened('left');ok(w+'px (control): a tap on the left of the Variety tile opens the variety picker',/^selsheet/.test(got),got)}
for(const where of ['centre','name']){const got=await opened(where);
  if(w===390&&where==='name')await p.screenshot({path:'variety-about.png'});
  ok(w+'px: a tap on the Variety tile\'s '+(where==='centre'?'centre':'name ("Caturra", on its last letter)')+' opens the variety picker, not About this variety',/^selsheet/.test(got),got)}
await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
