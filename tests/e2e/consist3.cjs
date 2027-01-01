// Design consistency, part 3: the heading tiers (#383), one tappable chip and one static tag (#384), and Explore's
// "Today in coffee" card in summer light (#382), as handed over in design/heading-scale-2, design/chips and
// design/summer-hero.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// (Always the same day: what Explore's card shows and which Advent doors are left change with the date.)
const page=async(theme,w=360,ui)=>{const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});await c.clock.setFixedTime(new Date('2026-12-22T10:00'));const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(a=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',a[0]);if(a[1])localStorage.setItem('bb-ui',JSON.stringify(a[1]))},[theme,ui]);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(1000);return [p,c]};
const go=async(p,js)=>{await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(200);await p.evaluate(js);await p.waitForTimeout(1300)};
const look=(p,s)=>p.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length).map(e=>{const cs=getComputedStyle(e);return [e.textContent.trim().slice(0,16),cs.fontSize,cs.fontWeight,Math.round(e.getBoundingClientRect().height)]}),s);
const tier=(l,fs,fw)=>l.length&&l.every(x=>x[1]===fs&&x[2]===fw);
// What each screen should show: [setup, selector, font size, weight, height or null, name]
const H=[["openBean(BEANS[0].id)",'#vd .vd-body>h3','17.6px','800',null,'Coffee sheet: its section headings are group headings'],
 ["showTab('history')",'#history>h3','17.6px','800',null,'History: group headings'],
 ["showTab('process')",'.pmapcard>h3','17.6px','800',null,'Processes: "The process map" is a group heading'],
 ["showTab('log')",'li.lg-day>h3','17.6px','800',null,'Brew log: day headings are group headings'],
 ["showTab('beans')",'.yic-h>h3','17.6px','800',null,'Beans: "Your year in coffee" is a group heading'],
 ["showTab('guide')",'#guide .panel>h2','20.8px','800',null,'Guide: panel headings are section headings'],
 ["showTab('process')",'.p2-h h3','16px','800',null,'Process cards: card titles'],
 ["showTab('guide')",'#guide .card>h3','16px','800',null,'Guide cards: card titles'],
 ["showTab('wheel')",'.fw-info .fw-ht','16px','800',null,'Flavour wheel info: card title'],
 ["showTab('variety')",'.card.vcard>h3','16px','800',null,'Variety cards: card titles'],
 // Tappable chips: at least 40 px (a long name may wrap, as two of History's legend do), .82rem/700.
 ["openLogForm();setTimeout(()=>{const f=document.querySelector('#lsheet #tn-fams .tn-pet');f&&f.dispatchEvent(new MouseEvent('click',{bubbles:true}))},600)",'#lsheet .tn-c','13.12px','700',40,'Log a brew: taste notes are 40 px chips'],
 ["openWord(GLOSSARY[0][0])",'.wlinks .chip','13.12px','700',40,'A word: related links are 40 px chips'],
 ["openRecipeEditor(null)",'.se-chip','13.12px','700',40,'Create a recipe: step chips are 40 px chips'],
 ["showTab('history')",'.tleg','13.12px','700',40,'History: tree legend is 40 px chips'],
 ["showTab('process')",'#pm-leg button','13.12px','700',40,'Process map: legend is 40 px chips'],
 ["showTab('guide')",'#ts-chips .chip','13.12px','700',40,'Guide: taste chips are 40 px chips'],
 // Static tags: 24 px, .75rem/800.
 ["showTab('recipes')",'.rsh-chip','12px','800',24,'Recipes: Champion tag'],
 ["showTab('beans')",'.bnc-chip','12px','800',24,'Beans: "Day 68 · Fading" tag'],
 ["showTab('beans')",'.st-tag','12px','800',24,'Beans: "In the app" tag'],
 ["showTab('explore')",'.xc-tag','12px','800',24,'Explore: card tags'],
 ["showTab('explore')",'.xh-pill','12px','800',24,'Explore: date pill'],
 ["showTab('words')",'.wd-cat','12px','800',24,'Words: category tag']];
{const [p,c]=await page('light');
 for(const [js,s,fs,fw,h,n] of H){await go(p,js);const l=await look(p,s);ok(n+' ('+fs+'/'+fw+(h?', '+h+' px':'')+')',tier(l,fs,fw)&&(!h||l.every(x=>h===24?x[3]===24:x[3]>=h)),l.slice(0,4))}
 await go(p,"openBean(BEANS[0].id)");const col=await p.evaluate(()=>[...new Set([...document.querySelectorAll('#vd .vd-body>h3')].map(e=>getComputedStyle(e).color))]);
 ok('Coffee sheet: its section headings share one colour',col.length===1,col);
 await go(p,"showTab('champs')");const u=await p.evaluate(()=>[...document.querySelectorAll('#ch-next .cdclock small')].filter(e=>e.getClientRects().length).map(e=>parseFloat(getComputedStyle(e).fontSize)));
 ok('Championships: the countdown units are at least .7rem (11.2 px)',u.length&&u.every(f=>f>=11.19),u);
 const dg=await p.evaluate(()=>getComputedStyle(document.querySelector('#ch-next .cdclock>div:first-child small')).fontSize);ok('Championships: "days to go" keeps its 1rem label',dg==='16px',dg);await c.close()}
// #382: summer light, the "Today in coffee" card's text reads at 4.5:1.
{const [p,c]=await page('light',360,{vibe:'seasons',season:'summer'});await go(p,"showTab('explore')");
 const r=await p.evaluate(()=>{const P=s=>{let m=/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/.exec(s);if(m)return [m[1]*255,m[2]*255,m[3]*255,m[4]==null?1:+m[4]];m=/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(s);return m?[+m[1],+m[2],+m[3],m[4]==null?1:+m[4]]:[0,0,0,0]};
   const over=(t,u)=>[0,1,2].map(i=>t[i]*t[3]+u[i]*(1-t[3])).concat(1);const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
   const bg=e=>{const l=[];for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x);const m=/color-mix|gradient/.test(s.backgroundImage)?null:P(s.backgroundColor);l.push(m)}let c=[245,237,226,1];for(let i=l.length-1;i>=0;i--)if(l[i])c=over(l[i],c);return c};
   return [...document.querySelectorAll('#explore .today.xhero .xh-fact .td-t>*')].filter(e=>e.checkVisibility()).map(e=>{const b=bg(e),f=P(getComputedStyle(e).color),fg=[0,1,2].map(i=>f[i]*f[3]+b[i]*(1-f[3]));const x=L(fg),y=L(b);return [e.textContent.trim().slice(0,16),+((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(2)]})});
 ok('summer light, Explore "Today in coffee": "Did you know" and the fact read at 4.5:1',r.length>=2&&r.every(x=>x[1]>=4.5),r);await c.close()}
// Bigger chips and tags still fit at 320 px, light and dark.
for(const th of ['light','dark']){const [p,c]=await page(th,320);const wide=[];
 for(const js of ["showTab('explore')","showTab('guide')","showTab('words')","showTab('history')","showTab('process')","showTab('recipes')","showTab('beans')","openRecipeEditor(null)"]){await go(p,js);
  const w=await p.evaluate(()=>{const d=document.querySelector('dialog[open]');const sc=d||document.scrollingElement;return sc.scrollWidth-sc.clientWidth});if(w>1)wide.push([js,w])}
 ok(th+', 320 px: no page or sheet scrolls sideways',!wide.length,wide);await c.close()}
ok('no page errors',!errs.length,errs);// One text scale (#514): every visible size is one of its steps (or display, 1.5rem and up), nothing under .78rem, and
// text under 1rem is at least 600. Tappable chips (.82rem) and static tags (.75rem) keep their own, checked above.
// Left out: drawings (svg), star ratings and flags, Settings' "Aa" samples, the passport's coded line, and the profile's
// favourite names, which shrink to fit their tile.
{const S=["showTab('dial')","showTab('recipes')","showTab('explore')","showTab('map')","showTab('settings')","showTab('scan')","showTab('history')","showTab('variety')","showTab('process')","showTab('tech')","showTab('champs')","showTab('words')","showTab('flow')","showTab('gear')","showTab('guide')",
  ...['coffees','roasteries','passport','top3'].map(v=>`goTab('beans');BVIEW='${v}';renderBeans()`),...['hi','ov','fr'].map(k=>`goTab('beans');BVIEW='log';renderBeans();logTab('${k}')`),
  "openBean(BEANS[0].id)","openBeanEditor(BEANS[0])","openRecipe(3)","openRoasterNow(BEANS[0].roaster,true)","openVariety(V[0].id)","openOrigin(BEANS[0].origin)","openShare(beanDoc(BEANS[0]))","openMe()","openTrophies()","openBeanFilter()","openRecipeEditor(null)","openMakeRecipe(BEANS[0].id)","openLogForm()","openTips()","openSearch()"];
 const bad={};let n=0;const run=async part=>{const [p,c]=await page('light');for(const js of part){await go(p,js);const r=await p.evaluate(()=>{const R=[...document.querySelectorAll('dialog[open]')].pop()||document.querySelector('main section.pgon'),out=[];let n=0;
   for(const e of R.querySelectorAll('*')){if(![...e.childNodes].some(x=>x.nodeType===3&&x.data.trim())||!e.checkVisibility({contentVisibilityAuto:false})||e.closest('svg,.vh,.brate,.rb,.beans-r,.bfl,.bf-flag,.st-aa,.pp-mrz,.tb-sh>b'))continue;const b=e.getBoundingClientRect();if(b.width<3||b.height<3)continue;
    const cs=getComputedStyle(e),f=parseFloat(cs.fontSize)/16;if(!f)continue;n++;const chip=e.closest('.chip,.tleg,#pm-leg button,.se-chip,.tn-c')&&Math.abs(f-.82)<.005,tag=e.closest('.rsh-chip,.bnc-chip,.bgh-ss,.xc-tag,.xh-pill,.st-tag,.wd-cat,.cdn-d,.npill')&&Math.abs(f-.75)<.005;
    if(!chip&&!tag&&((f<1.49&&![.78,.86,1,1.1,1.18,1.3].some(s=>Math.abs(s-f)<.006))||(f<.99&&+cs.fontWeight<600)))out.push(e.parentElement.className+'>'+(e.className||e.tagName)+' "'+e.textContent.trim().slice(0,20)+'" '+f.toFixed(3)+'/'+cs.fontWeight)}return{n,out}});n+=r.n;if(r.out.length)bad[js]=r.out.slice(0,6)}await c.close()};
 await Promise.all([0,1,2].map(i=>run(S.filter((_,k)=>k%3===i))));ok('every text size is on the scale, none under .78rem, small text at least 600 ('+S.length+' screens)',n>2000&&!Object.keys(bad).length,{n,bad})}
await b.close()})();
