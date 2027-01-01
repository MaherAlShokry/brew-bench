// QA: WCAG 2.5.3 Label in Name (level A). Many buttons' aria-label doesn't contain the words shown on them, so a
// voice-control user who says what they see can't press them: "Brew again" is named "Brew it again" (#lb-again),
// "Photos" is "Choose a photo" (#scan-choose), "6 roasteries" is "Your roasteries" (#bg-ros), the last-brew card
// is "Open your brew log" (#lb-open). axe-core's label-content-name-mismatch rule finds them; in 4.10.3 (what CI
// pins) it is marked experimental and so axe.cjs never runs it. Newer axe-core (4.14) runs it by default. This is
// axe.cjs with that one rule switched on, in light only.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const AXE=require('fs').readFileSync(require.resolve('axe-core/axe.min.js',{paths:[__dirname]}),'utf8');
// Light here; axedark.cjs runs the same checks in dark (each mode is a few minutes: together they ran past a test's
// time limit on a busy machine).
const MODES=['light'];
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const PAGES=['dial','scan','beans','tech','gear','map','variety','champs','flow','words','wheel','history','recipes','process','guide','log','explore','settings'];
const SHEETS={bean:'openBean(BEANS[0].id)',beanEdit:'openBeanEditor(null)',recipe:'openRecipe(0)',variety:"openVariety('geisha')",origin:"openOrigin('kenya')",trophies:'openTrophies()',
  me:'openMe()',logFilter:'openLogFilter()',tips:'openTips()',flow:'openFlowStep(FLOW[0].id)',champ:'openChamp(CHAMPS[0])',timer:'openTimerNow(0)',share:'openShareNow(beanDoc(BEANS[0]))',speed:'openSpeed()',roastery:"openRoaster('Archers')",roasteries:'openRoasters()',compare:'openCompare(0,1)',comparePick:'openComparePick(0)'};
(async()=>{const b=await chromium.launch();const errs=[];
for(const mode of MODES){const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,colorScheme:mode,reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.evaluate(m=>localStorage.setItem('bb-theme',m),mode);await p.reload();await p.waitForTimeout(1800);
  // At the app's zoomed-out scale axe looks up what is behind text at the wrong spot and reads the page's paper there
  // (the colours don't change with zoom), so the check runs at scale 1.
  await p.evaluate(()=>{document.querySelector('meta[name=viewport]').content='width=device-width, initial-scale=1, minimum-scale=1, viewport-fit=cover'});await p.waitForTimeout(300);
  await p.addScriptTag({content:AXE});const found={};
  // Colours are read once the page has settled: a page still fading in (a busy machine is slower to get there) reads as
  // low contrast that isn't there.
  const settle=()=>p.evaluate(()=>Promise.race([Promise.all(document.getAnimations().filter(a=>{const t=a.effect&&a.effect.getTiming&&a.effect.getTiming();return t&&t.iterations!==Infinity}).map(a=>a.finished.catch(()=>{}))),new Promise(r=>setTimeout(r,2000))]));
  const run=async(name,sel)=>{await p.waitForTimeout(400);await settle();const r=await p.evaluate(async sel=>{if(!document.querySelector(sel))return[{id:'nothing to check',t:sel}];
      const res=await axe.run(sel,{runOnly:{type:'rule',values:['label-content-name-mismatch']},resultTypes:['violations']});
      return res.violations.map(v=>({id:v.id,t:v.nodes.slice(0,2).map(n=>n.target.join(' ')).join(', ')}))},sel);
    for(const v of r)(found[name]=found[name]||[]).push(v.id+': '+v.t)};
  for(const t of PAGES){await p.evaluate(t=>goTab(t),t);await run('page '+t,'#'+t)}
  await p.evaluate(()=>goTab('beans'));for(const v of ['passport','top3']){await p.evaluate(v=>document.querySelector('#bg-views [data-v="'+v+'"]').click(),v);await run('beans '+v,'#beans')}
  await run('tab bar and header','body > header, nav.tabs');
  for(const [k,f] of Object.entries(SHEETS)){const e=await p.evaluate(f=>{try{(0,eval)(f);return ''}catch(e){return e.message}},f);if(e){(found['sheet '+k]=found['sheet '+k]||[]).push('could not open: '+e);continue}
    await run('sheet '+k,'dialog[open]');await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()});await p.waitForTimeout(150)}
  ok(mode+': '+PAGES.length+' pages, 3 Beans views and '+Object.keys(SHEETS).length+' sheets: every control name contains its visible text (WCAG 2.5.3)',!Object.keys(found).length,found);
  await c.close()}
ok('no errors',!errs.length,errs);await b.close()})();
