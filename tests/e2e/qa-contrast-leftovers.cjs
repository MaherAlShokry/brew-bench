// QA: text below 4.5:1 not covered by #338-#342/#372 (measured, then checked by eye):
//  1. Coffee origin sheet (e.g. Kenya), "Varieties grown here": "Bourbon line" / "Typica line" under each variety, mixed
//     from the variety colour (color-mix(--vc 70%, --ink)), 3.5-4.0:1 in every light look (also the Map's origin panel).
//     src/template.html:13852.
//  2. Trophies, light Summer: "of 65" under the count on the hero ring (cream 72% on the season's card), 3.9:1.
//  3. Add an advent calendar, dark Spring: the "g" unit in "50 g Each", 4.0:1.
//  4. Log a brew: the value in the stepper before you change it ("15 g Coffee") is espresso at 45%, 2.6-2.95:1 (bold
//     21.6 px, needs 3); in dark its "g" is 1.8:1. src/template.html:16935 and 7649.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const page=async(theme,vibe,season)=>{const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(a=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',a[0]);localStorage.setItem('bb-ui',JSON.stringify({vibe:a[1],season:a[2]}))},[theme,vibe,season]);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
  // Colour helpers (as in qa-prune-dark): what shows behind an element, luminance, contrast of an element's text.
  await p.evaluate(()=>{const P=s=>{let m=/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/.exec(s);if(m)return [m[1]*255,m[2]*255,m[3]*255,m[4]==null?1:+m[4]];m=/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(s);return m?[+m[1],+m[2],+m[3],m[4]==null?1:+m[4]]:[0,0,0,0]};
    const over=(t,u)=>[0,1,2].map(i=>t[i]*t[3]+u[i]*(1-t[3])).concat(1);const dk=document.documentElement.dataset.theme==='dark';
    window.QBG=e=>{const l=[];for(let x=e;x;x=x.parentElement)l.push(P(getComputedStyle(x).backgroundColor));let c=dk?[22,17,14,1]:[245,237,226,1];for(let i=l.length-1;i>=0;i--)c=over(l[i],c);return c};
    window.QLUM=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
    window.QCON=(a,b)=>{const x=QLUM(a),y=QLUM(b);return +((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(2)};
    window.QTXT=e=>{const bg=QBG(e),fg=P(getComputedStyle(e).color);return QCON([0,1,2].map(i=>fg[i]*fg[3]+bg[i]*(1-fg[3])),bg)};
    window.QALL=s=>[...document.querySelectorAll(s)].filter(e=>e.checkVisibility()&&e.textContent.trim()).map(e=>[e.textContent.trim().slice(0,24),QTXT(e)]);
    const t=document.getElementById('toast');if(t)t.classList.remove('show')});
  return [p,c]};
const shot=async(p,sel,f)=>{await p.evaluate(s=>{const e=document.querySelector(s);if(!e)return;const d=e.closest('dialog');const y=e.getBoundingClientRect().top;if(d)d.scrollTop+=y-160;else scrollBy(0,y-160)},sel);await p.waitForTimeout(400);await p.screenshot({path:f})};
const close=p=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
const pass=(l,need=4.5)=>l.length&&l.every(x=>x[1]>=need);
for(const v of [['roastery','auto'],['seasons','summer'],['seasons','winter']]){const [p,c]=await page('light',v[0],v[1]);await p.evaluate(()=>openOrigin('kenya'));await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>QALL('#vd .vt2 small'));ok('light '+(v[1]==='auto'?v[0]:v[1])+', Kenya: the varieties\' lines ("Bourbon line") read clearly (contrast at least 4.5)',pass(r),r.filter(x=>x[1]<4.5));
 if(v[0]==='roastery'){await p.evaluate(()=>document.querySelector('#vd .vt2').scrollIntoView({block:'center'}));await p.waitForTimeout(400);await p.screenshot({path:'qa-left-varieties.png'})}await c.close()}
{const [p,c]=await page('light','seasons','summer');await p.evaluate(()=>openTrophies());await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>[...document.querySelectorAll('#vd .tr-big small')].filter(e=>e.checkVisibility()).map(e=>[e.textContent.trim(),QTXT(e)]));
 ok('light Summer, Trophies: "of 65" reads clearly (contrast at least 4.5)',pass(r),r);await p.screenshot({path:'qa-left-trophies-summer.png'});await c.close()}
{const [p,c]=await page('dark','seasons','spring');await p.evaluate(()=>openCalEditor(null));await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>QALL('#vd .acf-dv small'));ok('dark Spring, Add an advent calendar: the "g" unit reads clearly (contrast at least 4.5)',pass(r),r);await shot(p,'#vd .acf-ds','qa-left-advent-spring.png');await c.close()}
for(const th of ['light','dark']){const [p,c]=await page(th,'roastery','auto');await p.evaluate(()=>openLogForm());await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>{const e=document.querySelector('#lset .tk-st.empty .ls-v');return e?[['value',QTXT(e)],['unit',QTXT(e.querySelector('small'))]]:[]});
 ok(th+', Log a brew: the stepper value "15 g" reads clearly before it is changed (contrast at least 3 bold large; the unit at least 4.5)',r.length&&r[0][1]>=3&&r[1][1]>=4.5,r);
 if(th==='dark')await shot(p,'#lset','qa-left-logvalue-dark.png');await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
