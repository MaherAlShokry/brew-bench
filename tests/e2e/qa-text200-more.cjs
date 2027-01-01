// QA: the phone's large text (root font 200%, a 360 px phone, as qa-text200.cjs) with the new font, Albert Sans, which
// sets wider than Inter did. Words are cut or run off the screen in several places:
// - Brew page: the page becomes wider than the phone (it can be dragged sideways); the "Bright and light" comparison tiles' "3 clicks finer" runs past its tile and the screen's edge
//   (at 320 px "All 9 brews" runs off too);
// - Beans › Top 5: the "Change" buttons sit past the right edge;
// - (at 320 px also Settings' Trophies tile, "of 65 to win"; checked here at 360, where it fits);
// - Gear, Your kit: the grinder's name is cut to "ZP6 Spec…";
// - Your profile, Milestones: names are cut to two lines ("Straight from the…", "Heirloom hunter" clamped).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');window.__tipsTest=1e9;document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='html{font-size:32px!important}';document.head.appendChild(s)})});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openMe==='function');await p.waitForTimeout(1200);
// Elements whose own text matches: is the text whole (no ellipsis or clamp cutting it) and inside its box, the boxes
// around it that clip, and the screen?
<<<<<<< HEAD
const cut=(re,root)=>p.evaluate(([re,root])=>{const R=new RegExp(re),W=360,out=[];
=======
const cut=(re,root)=>p.evaluate(([re,root])=>{const R=new RegExp(re),W=392,out=[];
>>>>>>> b81a1e921e612fde6f64a984903f27357ca035d6
  const top=root?[...document.querySelectorAll('dialog[open]')].pop()||document:document.querySelector('main section.pgon');
  for(const e of top.querySelectorAll('*')){if(!e.checkVisibility()||![...e.childNodes].some(n=>n.nodeType===3&&R.test(n.textContent)))continue;
    e.scrollIntoView({block:'center',inline:'nearest'});const q=e.getBoundingClientRect(),cs=getComputedStyle(e);let lim=W,why='screen';
    for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){const o=getComputedStyle(a).overflowX;if(o==='auto'||o==='scroll')break;if(o!=='visible'){const r=a.getBoundingClientRect().right;if(r<lim){lim=r;why=a.className}}}
    const bad=q.right>lim+1?'past '+why:cs.textOverflow==='ellipsis'&&e.scrollWidth>e.clientWidth+1?'ellipsis':cs.webkitLineClamp!=='none'&&e.scrollHeight>e.clientHeight+2?'clamped':'';
    out.push([e.textContent.trim().slice(0,30),bad,Math.round(q.right),Math.round(lim)])}return out},[re.source,root]);
const shot=async(re,f,root)=>{await p.evaluate(([re,root])=>{const R=new RegExp(re),top=root?[...document.querySelectorAll('dialog[open]')].pop():document.querySelector('main section.pgon');const e=[...top.querySelectorAll('*')].find(e=>e.checkVisibility()&&[...e.childNodes].some(n=>n.nodeType===3&&R.test(n.textContent)));if(e)e.scrollIntoView({block:'center'})},[re.source,root]);await p.waitForTimeout(500);await p.screenshot({path:f})};
await p.evaluate(()=>goTab('dial'));await p.waitForTimeout(1200);
<<<<<<< HEAD
// (W is the phone's 360 px: with isMobile the page itself widens when something pokes out, which is its own bug.)
let w=await p.evaluate(()=>document.documentElement.scrollWidth);ok('200% text, Brew page: the page is no wider than the phone (no sideways scroll)',w<=361,w);
=======
// (The app lays a 360 px phone out at 391: its viewport scale is 0.92.)
let w=await p.evaluate(()=>document.documentElement.scrollWidth);ok('200% text, Brew page: the page is no wider than the phone (no sideways scroll)',w<=392,w);
>>>>>>> b81a1e921e612fde6f64a984903f27357ca035d6
let r=await cut(/clicks (finer|coarser)/);ok('200% text, Brew page: the comparison tiles\' "N clicks finer" stay inside their tiles',r.length&&r.every(x=>!x[1]),r);await shot(/clicks (finer|coarser)/,'qa-t200m-dial-tiles.png');
r=await cut(/^All \d+ brews$/);ok('200% text, Brew page: "All 9 brews" is on screen',r.length&&r.every(x=>!x[1]),r);await shot(/^All \d+ brews$/,'qa-t200m-dial-all.png');
await p.evaluate(()=>{goTab('beans');BVIEW='top3';renderBeanViews()});await p.waitForTimeout(1200);
r=await cut(/^Change$/);ok('200% text, Top 5: every "Change" button is on screen',r.length&&r.every(x=>!x[1]),r);await shot(/^Change$/,'qa-t200m-top5.png');
await p.evaluate(()=>goTab('settings'));await p.waitForTimeout(1200);
r=await cut(/to win/);ok('200% text, Settings: the Trophies tile\'s "of 65 to win" stays inside the tile',r.length&&r.every(x=>!x[1]),r);await shot(/to win/,'qa-t200m-settings.png');
await p.evaluate(()=>goTab('gear'));await p.waitForTimeout(1200);
r=await p.evaluate(()=>[...document.querySelectorAll('main section.pgon b')].filter(e=>e.checkVisibility()&&getComputedStyle(e).textOverflow==='ellipsis').map(e=>[e.textContent,e.scrollWidth,e.clientWidth]).filter(x=>x[1]>x[2]+1));
ok('200% text, Gear › Your kit: grinder names are whole (not "ZP6 Spec…")',!r.length,r);await shot(/^ZP6 Special$/,'qa-t200m-gear.png');
await p.evaluate(()=>openMe());await p.waitForTimeout(1500);
r=await p.evaluate(()=>{const d=[...document.querySelectorAll('dialog[open]')].pop();return [...d.querySelectorAll('*')].filter(e=>e.checkVisibility()&&getComputedStyle(e).webkitLineClamp!=='none'&&e.scrollHeight>e.clientHeight+2).map(e=>e.textContent.trim().slice(0,30))});
ok('200% text, profile › Milestones: every milestone name is whole',!r.length,r);
await p.evaluate(()=>{const d=[...document.querySelectorAll('dialog[open]')].pop(),e=[...d.querySelectorAll('*')].find(e=>e.checkVisibility()&&getComputedStyle(e).webkitLineClamp!=='none'&&e.scrollHeight>e.clientHeight+2);if(e)e.scrollIntoView({block:'center'})});await p.waitForTimeout(500);await p.screenshot({path:'qa-t200m-profile.png'});
ok('no page errors',!errs.length,errs);await b.close()})();
