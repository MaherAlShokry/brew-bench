// Design consistency (#343 main buttons, #349 heading scale, #354 smallest text, #355 fields, #356 corner radius
// scale, #367 Guide, #368 passport in dark mode, #375 dial tap targets), as specified in design/<name>/SPEC.md.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const page=async(theme,w=360)=>{const c=await b.newContext({viewport:{width:w,height:800},serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t)},theme);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1000);return [p,c]};
const close=p=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
// #375: 8 px above and below each dial value is still the value, at 320, 360 and 412 px.
for(const w of [320,360,412]){const [p,c]=await page('light',w);await p.evaluate(()=>showTab('dial'));await p.waitForTimeout(800);
  const r=await p.evaluate(()=>[...document.querySelectorAll('#dknobs .knob b')].filter(e=>e.checkVisibility()).map(e=>{e.scrollIntoView({block:'center'});const q=e.getBoundingClientRect(),x=q.left+q.width/2;return [e.textContent,[q.top-8,q.bottom+8].every(y=>{const h=document.elementFromPoint(x,y);return h===e})]}));
  ok(w+' px, Brew dials: 8 px above and below each value is still the value',r.length>=3&&r.every(x=>x[1]),r);await c.close()}
const [p,c]=await page('light');
// #354: no listed label below .7rem (axis letters .66rem).
await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(900);
const small=await p.evaluate(()=>[...document.querySelectorAll('.cd-pl .cd-day,.mx-mn small,.yc-s small,.fc-o small,.pp-pass-k em,.tk-dv small,.cd-gn em,.cdclock small,.cd-tx small.cd-k,.xc-foot .xc-tag,.p2-bt small,.tk-ra small')].map(e=>parseFloat(getComputedStyle(e).fontSize)).filter(f=>f<11.19));
ok('no listed label is below .7rem (11.2 px)',!small.length,small);
// #349: section headings 1.3rem/800, group headings 1.1rem/800; subpages carry their parent as an eyebrow.
await p.evaluate(()=>showTab('recipes'));await p.waitForTimeout(800);
const h1=await p.evaluate(()=>[...document.querySelectorAll('#recipes h3.rh')].filter(e=>e.checkVisibility()).map(e=>getComputedStyle(e).fontSize+'/'+getComputedStyle(e).fontWeight));
ok('Recipes: section headings are 1.3rem (20.8 px), weight 800',h1.length&&h1.every(x=>x==='20.8px/800'),h1);
await p.evaluate(()=>{showTab('explore');showTab('map')});await p.waitForTimeout(900);
const eb=await p.evaluate(()=>[getComputedStyle(document.querySelector('#map>h2'),'::before').content,getComputedStyle(document.querySelector('#gear>h2'),'::before').content]);
ok('Explore and Settings subpages name their parent above the title',eb[0]==='"Explore"'&&eb[1]==='"Settings"',eb);
// #355: one field shape.
await p.evaluate(()=>openRecipeEditor());await p.waitForTimeout(1200);
const f=await p.evaluate(()=>['re-name','re-b'].map(id=>{const e=document.getElementById(id),cs=getComputedStyle(e);return [id,Math.round(e.getBoundingClientRect().height),cs.borderTopLeftRadius]}));
ok('Create a recipe: Name and Brewer are 48 px tall with 16 px corners',f.every(x=>x[1]===48&&x[2]==='16px'),f);
// #343: main buttons 56 px, icon on the left.
const sv=await p.evaluate(()=>{const e=document.getElementById('re-save'),i=e.querySelector('.re-si');return [Math.round(e.getBoundingClientRect().height),Math.round(i.getBoundingClientRect().left-e.getBoundingClientRect().left)]});
ok('Save recipe: 56 px tall, its icon on the left',sv[0]===56&&sv[1]<12,sv);
// The same shape in the scan form (its date too) and the profile editor.
const shp=ids=>p.evaluate(ids=>ids.map(id=>{const e=document.getElementById(id),cs=getComputedStyle(e);return [id,Math.round(e.getBoundingClientRect().height),cs.borderTopLeftRadius]}),ids);
await close(p);await p.waitForTimeout(400);await p.evaluate(()=>goTab('scan'));await p.waitForTimeout(1000);
const sf=await shp(['s-name','s-roaster','s-date']);ok('Scan form: every field, the date too, is 48 px with 16 px corners',sf.every(x=>x[1]===48&&x[2]==='16px'),sf);
await p.evaluate(()=>openProfileEditor());await p.waitForTimeout(1200);
const pf=await shp(['pf-nick','pf-name','pf-city','pf-brewer','pf-origin']);ok('Edit profile: every field is 48 px with 16 px corners',pf.every(x=>x[1]===48&&x[2]==='16px'),pf);
await close(p);await p.waitForTimeout(400);await p.evaluate(()=>openTips());await p.waitForTimeout(1000);
const ti=await p.evaluate(()=>{const e=document.getElementById('tips-ok');return [Math.round(e.getBoundingClientRect().height),!!e.querySelector('.bbi svg')]});
ok('Got it: a 56 px main button with its icon disc',ti[0]===56&&ti[1],ti);
await close(p);await p.waitForTimeout(400);await p.evaluate(()=>openBean(BEANS[0].id));await p.waitForTimeout(1300);
const dk=await p.evaluate(()=>{const d=document.querySelector('#vd .bd-dock'),bb=d.querySelector('.bd-dk-b');return [getComputedStyle(bb).backgroundColor,getComputedStyle(document.documentElement).getPropertyValue('--pop').trim(),Math.round(bb.getBoundingClientRect().height)]});
ok('coffee page Brew it: the --pop pill, 56 px tall',dk[2]===56,dk);
// #367: the Guide's reference rows are cards, its taste chips filled pills.
await close(p);await p.evaluate(()=>{showTab('settings');showTab('guide')});await p.waitForTimeout(900);
const g=await p.evaluate(()=>{const tr=document.querySelector('#guide table.ref tr:not(:first-child)'),ch=document.querySelector('#ts-chips .chip');return [getComputedStyle(tr).display,getComputedStyle(tr).borderTopLeftRadius,getComputedStyle(ch).backgroundColor!=='rgba(0, 0, 0, 0)',Math.round(ch.getBoundingClientRect().height)]});
ok('Guide: reference rows are 24 px cards, taste chips 40 px filled pills',g[0]==='grid'&&g[1]==='24px'&&g[2]&&g[3]===40,g);
// #356: four radius tokens.
const t=await p.evaluate(()=>['--r-sm','--r-md','--r-lg','--r-xl'].map(k=>getComputedStyle(document.documentElement).getPropertyValue(k).trim()));
ok('corner radius scale: 16, 20, 24, 28',t.join()==='16px,20px,24px,28px',t);await c.close();
// #368: dark mode passport pages are dark paper.
{const [p,c]=await page('dark');await p.evaluate(()=>{BVIEW='passport';showTab('beans');bvStep('coffees','passport');renderBeanViews()});await p.waitForTimeout(1500);
 const L=await p.evaluate(()=>{const e=document.querySelector('.passport .pp-pages');if(!e)return null;const m=/(\d+), (\d+), (\d+)/.exec(getComputedStyle(e).getPropertyValue('--pp-p1')?getComputedStyle(document.createElement('i')).color:'');const d=document.createElement('i');d.style.color='var(--pp-p1)';e.append(d);const s=getComputedStyle(d).color;d.remove();return s});
 const lum=(()=>{const m=/([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(L||'');if(!m)return 1;const k=/color\(srgb/.test(L)?255:1;return (+m[1]*k*.2126+ +m[2]*k*.7152+ +m[3]*k*.0722)/255})();
 ok('dark mode: the passport pages are dark paper, not bright',lum<.3,L);await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
