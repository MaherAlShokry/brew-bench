// QA (#503): low contrast found by axe-core (color-contrast) in the four seasons (qa-axe-seasons.cjs runs every page):
//  - A championship winner's sheet: the small "Ratio" and "Time" labels over the winner's numbers are 3.7-4.4:1 in all
//    eight looks (each season, light and dark); summer light's "The coffee" label is 4.45. template.html:9489 and 9486
//    colour them color-mix(var(--crm) 60%, transparent) on the season's deep card.
//  - Your roasteries (summer, light): each roastery's rating number is 4.41:1 (#b4550a on #fcf0e7; .ro-rate,
//    template.html:2296, --cherry-ink on a 10% cherry pill).
// Output (screenshots) goes to out/, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const AXE=require('fs').readFileSync(require.resolve('axe-core/axe.min.js',{paths:[__dirname,...(process.env.NODE_PATH||'').split(':')]}),'utf8');
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const season of ['winter','spring','summer','autumn'])for(const mode of ['light','dark']){
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,colorScheme:mode,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(a=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',a[0]);localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season:a[1]}))},[mode,season]);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1500);
  // axe reads what is behind text at scale 1 (as in axe.cjs).
  await p.evaluate(()=>{document.querySelector('meta[name=viewport]').content='width=device-width, initial-scale=1, minimum-scale=1, viewport-fit=cover'});await p.waitForTimeout(300);await p.addScriptTag({content:AXE});
  const run=()=>p.evaluate(async()=>{const r=await axe.run('dialog[open]',{runOnly:{type:'rule',values:['color-contrast']},resultTypes:['violations']});
    return r.violations.flatMap(v=>v.nodes.map(n=>'"'+(document.querySelector(n.target[0])||{textContent:''}).textContent.trim().slice(0,20)+'" '+((n.any[0]||{}).data||{}).contrastRatio))});
  await p.evaluate(()=>openChamp(CHAMPS[0]));await p.waitForTimeout(1500);
  const ch=await run();if(season==='summer'&&mode==='light'){await p.evaluate(()=>{const e=document.querySelector('#vd .ch-nums');e&&e.scrollIntoView({block:'center'})});await p.waitForTimeout(400);await p.screenshot({path:'qa-contrast-champ.png'})}
  ok(season+' '+mode+': a winner\'s sheet, every label reads clearly (4.5:1)',!ch.length,ch);
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(400);
  if(season==='summer'&&mode==='light'){await p.evaluate(()=>openRoasters());await p.waitForTimeout(1500);const ro=await run();await p.screenshot({path:'qa-contrast-roasteries.png'});
    ok('summer light: Your roasteries, every rating reads clearly (4.5:1)',!ro.length,ro)}
  await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
