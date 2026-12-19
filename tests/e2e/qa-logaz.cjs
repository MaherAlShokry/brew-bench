// QA: Brew log sorted "Coffee A–Z". Each coffee's stack of brews shows as a grey native button with a border, text
// centred and not full width. Removing the Diary (0974d89) cut the end off a comment in src/template.html:2845-2847
// ("...Each keeps its last size" lost its "*/"), so the comment now runs on to the next "*/" and swallows
// .lst-list{display:flex;gap:18px...}, .l-stk.parked{content-visibility:hidden} and .lst{... background:none ...}
// (template.html:2848-2850). The build's stray-"}" check doesn't catch an unclosed comment.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const theme of ['light','dark']){
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:theme==='light'?2:1,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t)},theme);
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(800);await p.evaluate(()=>document.querySelector('#bg-views button[data-v="log"]').click());await p.waitForTimeout(1000);
await p.evaluate(()=>{LF.sort='az';renderLogList(true)});await p.waitForTimeout(1000);
const r=await p.evaluate(()=>{const L=document.querySelector('.lst-list'),s=[...document.querySelectorAll('.lst-list>.lst')];if(!L||!s.length)return null;const lw=L.getBoundingClientRect().width,cs=getComputedStyle(s[0]);
  return {list:getComputedStyle(L).display,gap:getComputedStyle(L).rowGap,n:s.length,bg:cs.backgroundColor,border:cs.borderTopStyle+' '+cs.borderTopWidth,align:cs.textAlign,widths:s.map(x=>Math.round(x.getBoundingClientRect().width)),lw:Math.round(lw)}});
ok(theme+', Brew log by coffee: the stacks are a column 18 px apart',!!r&&r.list==='flex'&&r.gap==='18px',r);
ok(theme+', Brew log by coffee: each stack is the card, not a grey bordered button (no background or border of its own)',!!r&&r.bg==='rgba(0, 0, 0, 0)'&&/^none/.test(r.border),r);
ok(theme+', Brew log by coffee: each stack spans the list\'s width, text left-aligned',!!r&&r.widths.every(w=>Math.abs(w-r.lw)<=1)&&/left|start/.test(r.align),r);
if(theme==='light'){await p.evaluate(()=>document.querySelector('.lst-list').scrollIntoView({block:'start'}));await p.evaluate(()=>scrollBy(0,-120));await p.waitForTimeout(400);await p.screenshot({path:'qa-logaz.png'})}
await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
