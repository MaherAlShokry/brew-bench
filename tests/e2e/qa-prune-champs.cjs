// QA: Championships. Tap a winner: the card turns dark as if open, but nothing opens under it (no brewer, city, coffee,
// note or Winner's recipe button). The build's dead-rule pruning (tools/cssdead.txt) dropped
// "#champs #ch-tl .chwin.open .cw-b{display:block}" (src/template.html:11682) and the other 73 rules for an open winner
// (.chwin.cw2.open ...): the body is built on the tap (e56e139) but stays display:none.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const theme of ['light','dark']){
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:theme==='light'?2:1,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t)},theme);
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
await p.evaluate(()=>{showTab('explore');showTab('champs')});await p.waitForTimeout(1200);
for(const k of [0,3]){
  await p.evaluate(k=>{const h=document.querySelectorAll('#ch-tl .cw-h')[k];h.scrollIntoView({block:'start'});h.click()},k);await p.waitForTimeout(900);
  const r=await p.evaluate(k=>{const h=document.querySelectorAll('#ch-tl .cw-h')[k],w=h.parentElement,bd=w.querySelector('.cw-b'),go=w.querySelector('.cw-go');
    return {exp:h.getAttribute('aria-expanded'),body:bd?Math.round(bd.getBoundingClientRect().height):-1,shown:bd?getComputedStyle(bd).display:'none',recipe:go?Math.round(go.getBoundingClientRect().height):0}},k);
  ok(theme+', winner '+(k+1)+' tapped open: its details show under it (brewer, city, coffee)',r.exp==='true'&&r.shown!=='none'&&r.body>150,r);
  ok(theme+', winner '+(k+1)+' tapped open: the Winner\'s recipe button is there to tap',r.recipe>40,r);
  if(theme==='light'&&k===3)await p.screenshot({path:'qa-prune-champs.png'});
  await p.evaluate(k=>document.querySelectorAll('#ch-tl .cw-h')[k].click(),k);await p.waitForTimeout(500)}
await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
