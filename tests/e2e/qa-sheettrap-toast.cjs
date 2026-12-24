// QA: keyboard, Undo in a toast over a sheet (side effect of the #357 focus trap in 5269204). The trap (app.js:2570)
// keeps Tab inside the top sheet and only lets it alone once focus is already in #toast, which Tab can never reach.
// In What did you taste? (tasting notes), Clear all shows "Notes cleared · Undo" while the sheet stays open: Undo can't
// be reached with the keyboard (it was, by tabbing on, before the trap), so a keyboard user can't take the clear back.
// Also (older, since sheets became popovers in a0d9d6f): every toast is drawn under an open sheet, which sits in the top
// layer, so "Notes cleared · Undo" can't even be seen (#toast, template.html:361, is a plain z-index:50 element).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
await p.keyboard.press('Tab');
// Log a brew, then its tasting notes, with one note picked.
await p.evaluate(()=>{showTab('log');$('l-new').click()});await p.waitForTimeout(1000);
await p.evaluate(()=>openNotesPicker(null));await p.waitForTimeout(1500);
await p.fill('#fl-q','Jasmine');await p.waitForTimeout(300);await p.focus('#fl-res [data-fa]');await p.keyboard.press('Enter');await p.waitForTimeout(400);
const picked=await p.evaluate(()=>document.querySelectorAll('#fl-sel .fl-selrow').length);ok('(one note picked)',picked===1,picked);
await p.focus('#fl-clear');await p.keyboard.press('Enter');await p.waitForTimeout(500);
const t=await p.evaluate(()=>{const b=document.querySelector('#toast .tact');return b&&b.textContent});ok('(the toast offers Undo)',t==='Undo',t);
const seen=await p.evaluate(()=>{const t=document.getElementById('toast'),r=t.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return{shown:t.classList.contains('show'),onTop:!!(h&&h.closest('#toast')),hit:h&&(h.tagName.toLowerCase()+'.'+h.className)}});
await p.screenshot({path:'qa-sheettrap-toast.png'});
ok('the toast shows on top of the sheet, not under it',seen.shown&&seen.onTop,seen);
// Tab on through the sheet (more than once round) while the toast is still up.
const up=()=>p.evaluate(()=>{const b=document.querySelector('#toast .tact');return !!b&&b.checkVisibility()});
let reached=false,tabs=0;while(tabs<90&&!reached&&await up()){await p.keyboard.press('Tab');tabs++;reached=await p.evaluate(()=>!!(document.activeElement&&document.activeElement.closest('#toast')))}
const stops=await p.evaluate(()=>0);
ok('Undo in the toast can be reached with Tab while the sheet is open',reached,{tabsWhileToastUp:tabs});
ok('no page errors',!errs.length,errs);
await b.close()})();
