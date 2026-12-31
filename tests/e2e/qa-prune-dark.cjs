// QA: dark mode. The build's dead-rule pruning (tools/cssdead.txt, since 6b8c92d) dropped many [data-theme="dark"]
// overrides that the coverage run never reached (it ran mostly in light), so these fall back to their light-mode look on
// the dark page: an origin on the Map (regions and facts on pale grey, text washed out), the profile editor (pale grey
// cards, white text in light grey fields), Your gear's "Your grinders" cards, the Make-a-recipe dock (a cream bar), the
// Ratio calculator's chosen preset (no longer stands out), the recipe's Iced tile when on (no longer honey), and the Top 5
// sheet's open places (their "5th" label dark on dark), and the finished timer's "Next time" tiles (pale grey, labels
// washed out).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme','dark')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
// Colour helpers in the page: a colour as [r,g,b,a] (rgb() or color(srgb ...)), what shows behind an element (its own and
// its parents' backgrounds laid over each other), luminance and contrast.
await p.evaluate(()=>{const P=s=>{let m=/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/.exec(s);if(m)return [m[1]*255,m[2]*255,m[3]*255,m[4]==null?1:+m[4]];m=/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(s);return m?[+m[1],+m[2],+m[3],m[4]==null?1:+m[4]]:[0,0,0,0]};
  const over=(t,u)=>[0,1,2].map(i=>t[i]*t[3]+u[i]*(1-t[3])).concat(1);
  window.QBG=e=>{const l=[];for(let x=e;x;x=x.parentElement)l.push(P(getComputedStyle(x).backgroundColor));let c=[22,17,14,1];for(let i=l.length-1;i>=0;i--)c=over(l[i],c);return c};
  window.QLUM=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
  window.QCON=(a,b)=>{const x=QLUM(a),y=QLUM(b);return +((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(2)};
  window.QTXT=e=>{const bg=QBG(e),fg=P(getComputedStyle(e).color);return QCON([0,1,2].map(i=>fg[i]*fg[3]+bg[i]*(1-fg[3])),bg)}});
const shot=async(sel,f)=>{await p.evaluate(s=>{const e=document.querySelector(s);if(!e)return;const d=e.closest('dialog');const y=e.getBoundingClientRect().top;if(d)d.scrollTop+=y-140;else scrollBy(0,y-140)},sel);await p.waitForTimeout(400);await p.screenshot({path:f})};
const close=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
// 1. An origin on the Map
await p.evaluate(()=>{showTab('explore');showTab('map')});await p.waitForTimeout(1200);await p.evaluate(()=>selectOrigin('kenya'));await p.waitForTimeout(1200);
const mp=await p.evaluate(()=>({chips:[...document.querySelectorAll('#info .chips .chip')].slice(0,3).map(QTXT),facts:[...document.querySelectorAll('#info .oi-gl b')].map(QTXT)}));
ok('dark, Map, Kenya: the regions read clearly (contrast at least 4.5)',mp.chips.length&&mp.chips.every(x=>x>=4.5),mp.chips);
ok('dark, Map, Kenya: altitude, harvest and processing read clearly (contrast at least 4.5)',mp.facts.length&&mp.facts.every(x=>x>=4.5),mp.facts);
await shot('#info .chips','qa-dark-map.png');
// 2. The profile editor
await p.evaluate(()=>openProfileEditor());await p.waitForTimeout(1200);
const pe=await p.evaluate(()=>({nick:QTXT(document.getElementById('pf-nick')),card:+QLUM(QBG(document.querySelector('#vd .ed-card'))).toFixed(3)}));
ok('dark, profile editor: your nickname reads clearly in its field (contrast at least 4.5)',pe.nick>=4.5,pe);
ok('dark, profile editor: its cards are dark like the page (luminance under 0.1)',pe.card<0.1,pe);
await shot('#vd .ed-card','qa-dark-profed.png');await close();await p.waitForTimeout(400);
// 3. Your gear: the grinders you have
await p.evaluate(()=>{showTab('settings');showTab('gear')});await p.waitForTimeout(1200);await p.evaluate(()=>document.querySelector('#gear-kit [data-gpick]').click());await p.waitForTimeout(1200);
const gp=await p.evaluate(()=>[...document.querySelectorAll('#vd .gp-kr>button')].slice(0,2).map(e=>+QLUM(QBG(e)).toFixed(3)));
ok('dark, Your gear picker: the "Your grinders" cards are dark like the page (luminance under 0.1)',gp.length&&gp.every(x=>x<0.1),gp);
await shot('#vd .gp-kr','qa-dark-gear.png');await close();await p.waitForTimeout(400);
// 4. Make a recipe: the dock
await p.evaluate(()=>openMakeRecipe());await p.waitForTimeout(1500);
const mk=await p.evaluate(()=>{const e=document.querySelector('#vd .mk-acts');return e?+QLUM(QBG(e)).toFixed(3):null});
ok('dark, Make a recipe: the dock under the recipe is dark, not a cream bar (luminance under 0.1)',mk!=null&&mk<0.1,mk);
await p.screenshot({path:'qa-dark-make.png'});await close();await p.waitForTimeout(400);
// 5. The ratio calculator's presets
await p.evaluate(()=>{showTab('explore');showTab('guide')});await p.waitForTimeout(1200);await p.evaluate(()=>document.querySelector('#c-pre button').click());await p.waitForTimeout(600);
const pr=await p.evaluate(()=>{const on=document.querySelector('#c-pre button[aria-pressed="true"]'),off=document.querySelector('#c-pre button[aria-pressed="false"]');return on&&off?QCON(QBG(on),QBG(off)):null});
ok('dark, Ratio calculator: the chosen preset stands out from the others (contrast at least 3)',pr!=null&&pr>=3,pr);
await shot('#c-pre','qa-dark-preset.png');
// 6. A recipe, iced
await p.evaluate(()=>openRecipe(3));await p.waitForTimeout(1200);await p.evaluate(()=>document.querySelector('#vd .rs-ice').click());await p.waitForTimeout(800);
const ic=await p.evaluate(()=>{const on=document.querySelector('#vd .rs-ice[aria-pressed="true"]'),row=on&&on.parentElement&&[...on.parentElement.children].find(x=>x!==on);return on&&row?{pressed:true,con:QCON(QBG(on),QBG(row))}:{pressed:!!on}});
ok('dark, recipe: the Iced tile, switched on, is lit apart from the tile beside it (contrast at least 2)',ic.pressed&&ic.con>=2,ic);
await shot('#vd .rscale','qa-dark-iced.png');await close();await p.waitForTimeout(400);
// 7. Top 5: the places' labels
await p.evaluate(()=>openTop3(new Date().getFullYear()));await p.waitForTimeout(1500);
const t5=await p.evaluate(()=>[...document.querySelectorAll('#vd .t3slot .t3s-tx small,#vd .t3slot .t3s-tx b')].filter(e=>e.textContent.trim()).map(e=>[e.textContent.trim(),QTXT(e)]));
ok('dark, Top 5: every place\'s label and name reads clearly (contrast at least 4.5)',t5.length&&t5.every(x=>x[1]>=4.5),t5.filter(x=>x[1]<4.5));
await shot('#vd .t3slots','qa-dark-top5.png');
await close();await p.waitForTimeout(400);
// 8. The timer, finished: the "Next time" tiles (grind, heat, ratio)
await p.evaluate(()=>{showTab('recipes');openTimer(2)});await p.waitForTimeout(1200);await p.evaluate(()=>finishBrew());await p.waitForTimeout(1500);
const nt=await p.evaluate(()=>[...document.querySelectorAll('#timer .tm-why .tm-nbc')].map(c=>({lum:+QLUM(QBG(c)).toFixed(3),label:QTXT(c.querySelector('small')||c)})));
ok('dark, timer finished, Next time: the tiles are dark like the sheet (luminance under 0.1)',nt.length&&nt.every(x=>x.lum<0.1),nt);
ok('dark, timer finished, Next time: each tile\'s label (Grind, Heat, Ratio) reads clearly (contrast at least 4.5)',nt.length&&nt.every(x=>x.label>=4.5),nt);
await shot('#timer .tm-why','qa-dark-nexttime.png');
ok('no page errors',!errs.length,errs);await b.close()})();
