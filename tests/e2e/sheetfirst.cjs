// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// A sheet's first frame is styled once (#223). Opening a coffee's page used to restyle all of it again a frame later:
// a line icon swapped for its solid one by the page-wide watcher after the sheet was first styled, and a :has() rule on
// the whole page body that turned any change inside it into a restyle of every element. The toast was also moved
// above each sheet as it opened (restyling it every time) though no toast was up.
// Also: a country's page (as a passport stamp opens it) is built once in a quiet moment like the coffee and recipe
// pages, without leaving a way back to it; and background jobs wait after a sheet is opened without a touch too.
// And Trophies, your profile and Log a brew answer a tap before they build (100-280 ms at 4x without anything shown).
const {chromium}=require('playwright');const seed=require('./seedbig.cjs');(async()=>{const b=await chromium.launch();const ok=(n,c,x)=>console.log((c?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
 await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(1500);
 await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(800);
 // Right after a coffee's page is opened (before any watcher has run), no icon is left for sxSwap to swap.
 const left=await p.evaluate(()=>{const b=BEANS.find(x=>x.shelf&&x.origin&&x.origin!=='blend')||BEANS[0];openBean(b.id);
   return [...$('vd').querySelectorAll('svg:not(.sxi)')].filter(s=>{const f=s.firstElementChild;return f&&f.tagName.toLowerCase()==='path'&&!s.closest('.pgraph,.tm-ring,.brew-art,.gp-art,.knob')&&SX_D.get(f.getAttribute('d'))}).length});
 ok('a coffee page is opened with its icons already solid (no swap after it is first styled)',left===0,left);
 // No rule hangs the look of something inside the coffee page on a :has() of the whole page body.
 const bad=await p.evaluate(()=>{const out=[];const walk=rs=>{for(const r of rs){if(r.cssRules&&!r.selectorText)walk(r.cssRules);if(r.selectorText&&/\.vd-body:has\([^)]*\)\s*[^\s,{]/.test(r.selectorText)&&!/\.vd-body:has\([^)]*\)\s*(,|$)/.test(r.selectorText))out.push(r.selectorText.slice(0,80))}};for(const s of document.styleSheets)try{walk(s.cssRules)}catch(e){}return out});
 ok('no rule styles inside the page body through a :has() on the body',bad.length===0,bad.slice(0,3));
 // The freshness card still takes its own look when the ring tiles are above it.
 const fr=await p.evaluate(()=>{const f=document.querySelector('#vd-in .bp-rings~.bd-fresh');return f?{d:getComputedStyle(f).display,ring:!!f.querySelector('.bd-fring')&&getComputedStyle(f.querySelector('.bd-fring')).display}:null});
 ok('the freshness card under the ring tiles keeps its look',!!fr&&fr.d==='block'&&(fr.ring===false||fr.ring==='none'),fr);
 await p.waitForTimeout(900);
 // No toast up: opening a sheet leaves the toast where it is (marked to come up on top when it next shows).
 await p.evaluate(()=>{$('vd').close()});await p.waitForTimeout(500);
 const t0=await p.evaluate(()=>{let moved=0;const t=$('toast'),h=t.hidePopover;t.hidePopover=function(){moved++;return h.call(this)};openTimer(2);t.hidePopover=h;return {moved,low:typeof toastLow!=='undefined'?toastLow:null}});
 ok('opening a sheet with no toast up leaves the toast alone',t0.moved===0&&t0.low===1,t0);
 await p.waitForTimeout(800);
 const t1=await p.evaluate(()=>{toastAct('Notes cleared','Undo',()=>{});const t=$('toast'),r=t.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {top:!!(h&&h.closest('#toast')),low:typeof toastLow!=='undefined'?toastLow:null}});
 ok('a toast shown over that sheet comes up on top of it',t1.top&&t1.low===0,t1);
 await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('toast').classList.remove('show')});await p.waitForTimeout(600);
 // The country's page is warmed like the others, leaving nothing behind (no sheet open, no country to go back to).
 const w=await p.evaluate(async()=>{BFROM=null;SHEETS_WARM=2;let built=0;const keep=window.openOrigin;window.openOrigin=function(k){const r=keep.apply(this,arguments);built=!!$('vd-in').querySelector('*');return r};
   try{await warmSheets()}finally{window.openOrigin=keep}return {built,open:$('vd').open,empty:!$('vd-in').firstElementChild,from:BFROM,step:SHEETS_WARM}});
 ok('a country page is built once in a quiet moment and cleared after',w.built===true&&!w.open&&w.empty&&w.step===3,w);
 ok('warming it leaves no country to go back to',w.from===null,w.from);
 // A sheet opened without a touch (back, a notification): background jobs still wait 2.5 s after it.
 await p.waitForTimeout(3000);
 await p.evaluate(()=>{window.__t=performance.now();window.__ran=0;showTab('recipes');openTimer(2);setTimeout(()=>$('timer').close(),300);cvIdle(()=>{__ran=performance.now()-__t})});
 await p.waitForTimeout(1800);const mid=await p.evaluate(()=>({ran:Math.round(__ran)}));
 ok('a background job waits after a sheet opened without a touch',mid.ran===0,mid);
 await p.waitForTimeout(3500);const fin=await p.evaluate(()=>({ran:Math.round(__ran)}));
 ok('and runs once things have been quiet for 2.5 s',fin.ran>=2400&&fin.ran<5300,fin);
 // Trophies, your profile and Log a brew answer a tap first: a frame is drawn (the button pressed) before the sheet is built.
 const answered=async(setup,sel,fn)=>{await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close())});await p.waitForTimeout(700);await p.evaluate(s=>(0,eval)(s),setup);await p.waitForTimeout(900);
   const box=await p.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},sel);if(!box)return 'no '+sel;await p.waitForTimeout(400);
   await p.evaluate(fn=>{window.__built=null;let framed=false;addEventListener('click',()=>{framed=false;requestAnimationFrame(()=>{framed=true})},{capture:true,once:true});
     const o=window[fn];window[fn]=function(){window[fn]=o;window.__built=framed;return o.apply(this,arguments)}},fn);
   await p.touchscreen.tap(box[0],box[1]);await p.waitForTimeout(900);return p.evaluate(()=>window.__built)};
 for(const [name,setup,sel,fn] of [['Trophies',"showTab('beans');BVIEW='coffees';renderBeanViews()",'[data-tro]','openTrophiesNow'],['your profile',"showTab('dial')",'#ab-me','openMeNow'],
   ['Log a brew',"showTab('beans');bvStep(BVIEW,'log');BVIEW='log';renderBeanViews()",'#l-new','openLogForm']]){const r=await answered(setup,sel,fn);ok('a tap on '+name+' is answered (a frame drawn) before its sheet is built',r===true,r)}
 // A held part of a page you're not on (cvRelease) waits while you're tapping, then is let go in a quiet moment: forced
 // through by its idle timeout, each step landed on the next tab opened soon after starting the app.
 await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());showTab('dial')});await p.waitForTimeout(800);
 const sid=await p.evaluate(()=>{const s=document.querySelector('main>section:not(.pgon)');const d=document.createElement('div');d.className='cvhold zz-held';s.appendChild(d);window.__cvs=s;USER_AT=performance.now();cvRelease(s);return s.id});
 await p.waitForTimeout(1000);const held=await p.evaluate(()=>!!__cvs.querySelector('.zz-held.cvhold'));
 ok('off its page, a held part waits while you are tapping',held,sid);
 await p.waitForTimeout(4500);const freed=await p.evaluate(()=>{const g=__cvs.querySelector('.zz-held');const r=!!g&&!g.classList.contains('cvhold');if(g)g.remove();return r});
 ok('and is let go once things are quiet',freed);
 // On its own page a held part waits for the page to finish sliding in (not landed in the slide's frames), then goes.
 const onp=await p.evaluate(async()=>{const s=document.querySelector('main>section.pgon');const d=document.createElement('div');d.className='cvhold zz-own';s.appendChild(d);
   NAV_AT=performance.now();cvRelease(s);const at=()=>d.classList.contains('cvhold');await new Promise(r=>setTimeout(r,250));const during=at();
   await new Promise(r=>setTimeout(r,900));const after=at();d.remove();return {during,after}});
 ok('on its own page a held part waits for the slide, then is let go',onp.during&&!onp.after,onp);
 ok('no errors',errs.length===0,errs.slice(0,3));
 await b.close()})();
