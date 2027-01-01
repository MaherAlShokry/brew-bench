// QA (audit #502, batch c123b90+): tapping the pencil on a coffee's page, the page loses its own look for about 250 ms
// (15 frames with the 60-coffee bench, at normal speed as well as at 4x slower CPU) before Edit coffee slides in: the season banner shrinks to a
// pink square, the name card turns white with its name, place and rating in faint text on top of each other, the bag
// photo goes black and the Brew it dock loses its pill. The page-step wrapper (src/app.js:2788) deletes #vd's data-bean
// at once, but openBeanEdit (src/beans.js:2478) waits for a paint (fromTap) before drawing the editor, so every
// `#vd[data-bean]` rule stops applying to the coffee page that is still on screen.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const theme of ['light','dark']){
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-yicmoment','2026');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t)},theme);
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(1500);
await p.evaluate(()=>openBean('guj1x2345'));await p.waitForSelector('#vd[open] #bd-edit');await p.waitForTimeout(1200);
// Watch every frame from the tap until the editor is there: is the coffee page still on screen without its look?
await p.evaluate(()=>{window.__fr=[];const t0=performance.now();const loop=()=>{const card=document.querySelector('#vd-in .bd-cap'),ed=document.getElementById('be-save');
  window.__fr.push({t:Math.round(performance.now()-t0),card:!!card,bg:card&&getComputedStyle(card).backgroundColor,bean:'bean' in document.getElementById('vd').dataset,ed:!!ed});if(!ed&&performance.now()-t0<3000)requestAnimationFrame(loop)};requestAnimationFrame(loop)});
let shot=theme!=='light';await p.tap('#bd-edit');
for(let i=0;i<60&&!shot;i++){const s=await p.evaluate(()=>!!document.querySelector('#vd-in .bd-cap')&&!('bean' in document.getElementById('vd').dataset));if(s&&theme==='light'){await p.screenshot({path:'qa-editflash.png'});shot=true}await p.waitForTimeout(5)}
await p.waitForSelector('#be-save');await p.waitForTimeout(300);
const fr=await p.evaluate(()=>window.__fr),bg0=fr[0]&&fr[0].bg,bad=fr.filter(f=>f.card&&(!f.bean||f.bg!==bg0));
ok(theme+': tapping Edit, the coffee page keeps its look until Edit coffee replaces it (no frame with the name card unstyled)',!bad.length,{badFrames:bad.length,from:bad[0]&&bad[0].t,to:bad.length&&bad[bad.length-1].t,cardBackground:[bg0,bad[0]&&bad[0].bg]});
ok(theme+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
