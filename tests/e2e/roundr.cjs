// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// Round R fixes, as the user reported them on the phone:
// - Coffee words: opening a word keeps the list in alphabetical order (no later word jumping up into the gap) and the
//   tapped card stays put; one word open at a time.
// - Adding a blend origin or a variety: + opens the list first; nothing is added until something is picked, and
//   closing the list leaves no empty row.
// - The daily notes' time opens the app's own picker (never the phone's clock) and Set writes the time.
// - Passport: a region tile shows only that region's stamps; Show all brings every stamp back.
// - Your gear: Add applies at once (no Done button), and the item joins Your grinders.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1500);
// Coffee words
await p.evaluate(()=>goTab('words'));await p.waitForTimeout(600);
const w=await p.evaluate(async()=>{const g=document.querySelector('#wlist .wgroup .wgrid'),names=()=>[...g.children].map(x=>x.dataset.w),before=names().join('|');
  const tops=()=>[...g.children].map(x=>Math.round(x.getBoundingClientRect().top));
  const c1=g.children[1];c1.scrollIntoView({block:'center'});const y=c1.getBoundingClientRect().top;c1.click();const dy=Math.abs(c1.getBoundingClientRect().top-y);await new Promise(r=>setTimeout(r,60));
  const t=tops();let mono=true;for(let i=1;i<t.length;i++)if(t[i]<t[i-1]-1)mono=false;
  g.children[0].click();await new Promise(r=>setTimeout(r,60));const open=g.querySelectorAll('.wcard.open').length;
  return{same:names().join('|')===before,dy,mono,open}});
ok('Coffee words: opening a word keeps the alphabetical order on screen',w.same&&w.mono,w);
ok('Coffee words: the tapped word stays where it was',w.dy<=2,w);
ok('Coffee words: one word open at a time',w.open===1,w);
// Blend and variety: + opens the list first
await p.evaluate(()=>openBeanEditor(BEANS[0]));await p.waitForTimeout(900);
const o=await p.evaluate(async()=>{const n=()=>[...document.querySelectorAll('#be-origins select')].filter(s=>s.closest('.bvar:not(.b-pending)')).length,n0=n();
  $('be-addo').click();{const e=performance.now()+3000;while(!$('selsheet').open&&performance.now()<e)await new Promise(r=>setTimeout(r,50))}await new Promise(r=>setTimeout(r,150));const opened=$('selsheet').open,visible=n();
  $('sel-x').click();{const e=performance.now()+3000;while(document.querySelectorAll('#be-origins select').length!==n0&&performance.now()<e)await new Promise(r=>setTimeout(r,50))}const afterCancel=document.querySelectorAll('#be-origins select').length;
  $('be-addo').click();{const e=performance.now()+3000;while(!$('selsheet').open&&performance.now()<e)await new Promise(r=>setTimeout(r,50))}await new Promise(r=>setTimeout(r,150));[...document.querySelectorAll('#selsheet .selopt')].find(x=>x.dataset.v==='kenya').click();{const e=performance.now()+3000;while(![...document.querySelectorAll('#be-origins select')].some(s=>s.value==='kenya')&&performance.now()<e)await new Promise(r=>setTimeout(r,50))}
  const vals=[...document.querySelectorAll('#be-origins select')].map(s=>s.value);return{n0,opened,visible,afterCancel,vals}});
ok('+ origin opens the list straight away, with no empty row showing',o.opened&&o.visible===o.n0,o);
ok('closing the list without a choice adds nothing',o.afterCancel===o.n0,o);
ok('picking adds the origin as a blend row',o.vals.length===2&&o.vals[1]==='kenya',o);
await p.evaluate(()=>$('vd').close());await p.waitForTimeout(300);
// Time picker
const t=await p.evaluate(async()=>{const d=document.createElement('div');d.innerHTML='<input type="time" id="tt-x" value="09:00" aria-label="Reminder time">';document.body.appendChild(d);await new Promise(r=>setTimeout(r,80));
  const w=d.querySelector('.timew');if(!w)return{wrapped:false};let changed='';$('tt-x').addEventListener('change',e=>changed=e.target.value);w.click();await new Promise(r=>setTimeout(r,400));
  const sheet=$('selsheet').open&&!!document.querySelector('#selsheet .tp-face');document.querySelector('[data-tp="h1"]').click();document.querySelector('[data-tp="m5"]').click();$('tp-set').click();await new Promise(r=>setTimeout(r,300));
  d.remove();return{wrapped:true,sheet,changed}});
ok('a time field opens the app\'s own time picker and Set writes the time',t.wrapped&&t.sheet&&t.changed==='10:05',t);
// Passport region filter
await p.evaluate(()=>{goTab('beans');bvStep(BVIEW,'passport');BVIEW='passport';renderBeanViews()});await p.waitForTimeout(900);
const pp=await p.evaluate(async()=>{const g=$('pp-grid');if(!g)return{grid:false};const all=g.children.length;const tile=document.querySelector('#bv-passport .pp-rt[data-ppreg="africa"]');tile.click();await new Promise(r=>setTimeout(r,100));
  const shown=[...g.children].filter(x=>!x.hidden),onlyAfrica=shown.every(x=>x.dataset.reg==='africa');document.querySelector('#bv-passport .pp-all').click();await new Promise(r=>setTimeout(r,100));
  return{all,shown:shown.length,onlyAfrica,back:[...g.children].filter(x=>!x.hidden).length,pressed:tile.getAttribute('aria-pressed')}});
ok('Passport: a region shows only its stamps, Show all brings them back',pp.onlyAfrica&&pp.shown>0&&pp.shown<=pp.all&&pp.back===pp.all&&pp.pressed==='false',pp);
// Gear picker
await p.evaluate(()=>openGearPicker('grinders'));await p.waitForTimeout(700);
const gp=await p.evaluate(async()=>{const done=!!$('gp-done'),k=[...document.querySelectorAll('#gp-list > [data-gp]')].map(x=>x.dataset.gp).find(g=>!MYG.includes(g));
  document.querySelector('#gp-list [data-gp="'+k+'"]').click();await new Promise(r=>setTimeout(r,200));const kit=!!document.querySelector('#gp-list .gp-kit [data-gp="'+k+'"]');return{done,added:MYG.includes(k),kit}});
ok('Your gear: no Done button; Add applies at once and the grinder joins Your grinders',!gp.done&&gp.added&&gp.kit,gp);
ok('no errors',!errs.length,errs);await b.close()})();
