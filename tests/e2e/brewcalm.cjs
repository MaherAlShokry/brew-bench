// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// The Brew page stays calm (Dec 30): a step of a dial changes only the parts that changed (the whole recipe was thrown away
// and built again, ~320 parts, and its season's scene blinked), a coffee or recipe picked from its sheet is drawn on the
// page before the sheet slides away, and every − and + in the app ticks once under the finger (the dose and water ones
// didn't; a dial's sent two, which cancel each other on Android). The foot of the recipe is in one piece at every width.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));const errs=[];
const open=async w=>{const c=await b.newContext({viewport:{width:w,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season:'winter'}));window.__t=[];
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{Cues:{vibrate:o=>{__t.push(o.pattern);return Promise.resolve()}}}};Object.defineProperty(navigator,'vibrate',{configurable:true,value:x=>{__t.push(['web',x]);return true}})});
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(400);await p.touchscreen.tap(w/2,300);await p.waitForFunction(()=>!document.getElementById('splash'));
  await p.evaluate(()=>{showTab('dial');useBean(BEANS.filter(x=>x.shelf)[0]);S.rec=techList(S.brewer)[0][1];tune()});await p.waitForTimeout(1600);return p};
let p=await open(412);
const show=async s=>{await p.locator(s).first().evaluate(e=>{const d=e.closest('details');if(d)d.open=true;e.scrollIntoView({block:'center'})});await p.waitForTimeout(500)};
// 1. One step of the grind.
await show('#dknobs [data-k="grind"] [data-kstep="1"]');
await p.evaluate(()=>{window.__n=0;window.__band=document.querySelector('#d-recipe .dr-band');window.__scene=__band.querySelector(':scope>.sfx');window.__go=document.querySelector('#d-recipe [data-dtimer]');window.__set=S.setting;
  new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>{__n+=1+(n.querySelectorAll?n.querySelectorAll('*').length:0)}))).observe($('dial'),{childList:true,subtree:true})});
await p.locator('#dknobs [data-k="grind"] [data-kstep="1"]').tap();await p.waitForTimeout(500);
const r=await p.evaluate(()=>{const q=document.querySelector('#d-recipe .dr-band');return {step:S.setting!==__set,n:__n,band:q===__band,scene:!!__scene&&q.querySelector(':scope>.sfx')===__scene,go:document.querySelector('#d-recipe [data-dtimer]')===__go,says:document.querySelector('#d-recipe .dr-stats').textContent.includes(String(dial(S.grinder,S.setting)))}});
ok('a step of the grind builds only a few parts again (under 60)',r.step&&r.n<60,r);
ok('the recipe card, its season scene and Start brewing stay the same parts',r.band&&r.scene&&r.go,r);
ok('and the recipe shows the new grind',r.says,r);
// The page drawn in steps is the page drawn whole.
const same=await p.evaluate(()=>{const t=()=>['d-recipe','cup','g-fit','o-bars','o-tips'].map(i=>$(i)?$(i).innerText:'').join('|');S.bloom+=5;S.dose+=2;S.ratio+=.5;S.agit='high';render();const a=t();for(const i of ['d-recipe','cup','g-fit','o-bars','o-tips'])if($(i)){$(i).innerHTML='';$(i)._p=null;$(i)._h=null}render();return [a===t(),a.length]});
ok('changed bit by bit or drawn from nothing, it reads the same',same[0]&&same[1]>200,same);
// 2. Picked from a sheet: the page is drawn first, then the sheet leaves.
const order=async(what,openIt,pick)=>{await openIt();await p.waitForTimeout(700);await p.evaluate(()=>{window.__o=[];const h=()=>$('d-recipe').innerText+(S.bean?S.bean.name:'');window.__h0=h();const f=()=>{const d=document.querySelector('dialog[open]:not(.closing)');__o.push([h()!==__h0,!!d]);if(__o.length<40)requestAnimationFrame(f)};requestAnimationFrame(f)});
  await pick();await p.waitForTimeout(900);const o=await p.evaluate(()=>__o);const d=o.findIndex(x=>x[0]),c=o.findIndex(x=>!x[1]);ok(what+': drawn on the page before its sheet slides away',d>=0&&c>d,{drawn:d,leaves:c})};
await order('a coffee picked',()=>p.evaluate(()=>openBeanPick()),()=>p.locator('#bp-body [data-usebean]:not(.lit)').first().tap());
await show('#i-rec');await order('a recipe picked',()=>p.evaluate(()=>openSelectNow($('i-rec'))),()=>p.locator('#selsheet .selopt[aria-selected="false"]').nth(2).tap());
// 3. Every − and + ticks, once.
const tick=async(what,s)=>{await show(s);await p.waitForTimeout(150);await p.evaluate(()=>{__t.length=0});await p.locator(s).first().tap();await p.waitForTimeout(350);const t=await p.evaluate(()=>__t.slice());ok('ticks once: '+what,t.length===1&&t[0][0]===12,t)};
const shut=async()=>{await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(500)};
for(const [n,s] of [['a dial','#dknobs [data-k="temp"] [data-kstep="1"]'],['coffee','#d-dplus'],['water','#d-wminus'],['the recipe’s cups','#d-recipe [data-dcups="1"]']])await tick(n,s);
await p.evaluate(()=>openBean(BEANS.find(b=>b.shelf&&b.bag).id));await p.waitForTimeout(900);for(const [n,s] of [['a coffee’s times bought','#bd-buys'],['a cup you didn’t log','#bd-cup']]){await show(s);await p.locator(s).tap();await p.waitForSelector('#ask-v');await p.waitForTimeout(500);await tick(n,'.ask-b[data-d="1"]');await p.locator('#ask-no').tap();await p.waitForTimeout(500)}await shut();
await p.evaluate(()=>openRecipeEditor());await p.waitForTimeout(900);await tick('the recipe editor’s coffee','.re-pm[data-pm="re-dose"]');await tick('its grind','.re-grow .rng-b');await shut();
await p.evaluate(()=>{showTab('log');openLogForm()});await p.waitForTimeout(900);await tick('Log a brew','#lset .tk-st [data-ls][data-d="1"]');await shut();
await p.evaluate(()=>openCalEditor());await p.waitForTimeout(900);await tick('an advent calendar’s doors','[data-acs="1"]');await shut();
await p.evaluate(()=>goGear('set'));await p.waitForTimeout(900);await tick('Grind settings, all recipes','#st-grind [data-gall="1"]');await p.locator('#st-grind .gs-each button,#st-grind .gs-each summary').first().tap();await p.waitForTimeout(600);await tick('and one brewer','#st-grind .stepper [data-gb="1"]');
await p.evaluate(()=>goGear('dials'));await p.waitForTimeout(900);await tick('Match a grind','#gmatch [data-gmstep="1"]');
await p.context().close();
// 4. The recipe at each width, 180 being a phone at 200% text: its cups on the columns of the numbers they scale, and Start
// as its whole base, on the edges of the title and the numbers; a long coffee name whole, nothing cut or on top of another.
for(const w of [180,320,360,412]){p=await open(w);await show('#d-recipe .dr-go');const f=await p.evaluate(()=>{BEANS.filter(x=>x.shelf)[0].name='El Diviso Ombligones Anaerobic Natural';useBean(BEANS.filter(x=>x.shelf)[0]);tune();
    const D=document.querySelector('#d-recipe'),g=s=>D.querySelector(s),q=s=>{const r=(typeof s==='string'?g(s):s).getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom,h:r.height}},eq=(a,b)=>Math.abs(a-b)<=1,
      c=q(D),go=q('.dr-go'),tx=q('.dr-go>span'),disc=q('.dr-go>i'),h2=q('h2'),n=[...D.querySelectorAll('.drs')].map(q),m=q('[data-dcups="-1"]'),p=q('[data-dcups="1"]'),o=q('.dr-cups output');
    return {base:eq(go.l,c.l)&&eq(go.r,c.r)&&eq(go.b,c.b),edges:eq(tx.l,h2.l)&&eq(disc.r,Math.max(...n.map(x=>x.r))),clear:tx.r<=disc.l-6,says:g('.dr-go').textContent,
      cols:innerWidth>280?eq(m.l,n[1].l)&&eq(m.r,n[1].r)&&eq(p.l,n[2].l)&&eq(p.r,n[2].r)&&o.r<m.l:m.t>=o.b,pm:Math.min(m.h,p.h),cut:[...D.querySelectorAll('.dr-go *,.dr-cups *')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).length}});
  ok(w+'px: the recipe’s cups sit on the numbers’ columns, and Start is its whole base (long name whole)',f.base&&f.edges&&f.clear&&f.cols&&f.pm>=44&&!f.cut&&/Start brewing.*Ombligones/.test(f.says),f);
  await p.locator('#d-recipe .dr-go').screenshot({path:'brewcalm-start-'+w+'.png'});await p.context().close()}
ok('no page errors',!errs.length,errs);await b.close()})();
