// QA: main buttons left out of the one-button system (#343: 56 px, 1rem/800 label, 44 px icon disc on the left, full dock
// width; reference "Save to my log" / "Start timer"). Measured at 360 px, light:
//  - Edit your profile, "Save": 52 px, 15.2 px label, no icon, and a cream pill in an always-dark dock in light mode (the
//    reversed dock #343 removed from Log a brew and Brew it).
//  - Top 5, "Save my favourites" and What did you taste?, "Done": 44 px, 14.7 px label, honey fill, no icon.
//  - Add an advent calendar, "Add the calendar" and Add a roastery, "Add the roastery": 58 px, 14.4 px/700, a 230 px centred
//    pill (what #343 changed for "Add to the gallery").
//  - Filter coffees, "Show 8 coffees": 58 px, 16.8 px.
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
{const [p,c]=await page('light','roastery','auto');
 const m=async(js,id)=>{await close(p);await p.waitForTimeout(300);await p.evaluate(js);await p.waitForTimeout(1300);return p.evaluate(id=>{const b=document.getElementById(id);if(!b)return null;const r=b.getBoundingClientRect(),s=getComputedStyle(b);
  const disc=[...b.querySelectorAll('svg,i')].some(x=>{const q=x.getBoundingClientRect();return q.width>=40&&q.height>=40});return {h:Math.round(r.height),w:Math.round(r.width),fs:s.fontSize,fw:s.fontWeight,disc,bg:s.backgroundColor}},id)};
 const ref=await m(()=>openLogForm(),'l-save');ok('reference "Save to my log" is 56 px, 16px/800, with an icon disc',ref&&ref.h===56&&ref.fs==='16px'&&ref.disc,ref);
 for(const [n,js,id,f] of [['Edit your profile, "Save"',()=>openProfileEditor(),'pf-save','qa-btn-profile.png'],['Top 5, "Save my favourites"',()=>openTop3(new Date().getFullYear()),'t3-save','qa-btn-top5.png'],
   ['What did you taste?, "Done"',()=>openNotesPicker(()=>{}),'fl-done',0],['Add an advent calendar, "Add the calendar"',()=>openCalEditor(null),'ac-save','qa-btn-advent.png'],
   ['Add a roastery, "Add the roastery"',()=>openAddRoastery(),'ra-save',0],['Filter coffees, "Show 8 coffees"',()=>{showTab('beans');openBeanFilter()},'rs-done',0]]){
  const r=await m(js,id);ok(n+' matches the main button (56 px tall, 16 px/800 label, 44 px icon disc)',r&&r.h===56&&r.fs==='16px'&&+r.fw>=800&&r.disc,r);
  if(f)await shot(p,'#'+id,f)}
 // In light mode the profile editor's dock is the dark ring around a pale pill.
 await close(p);await p.waitForTimeout(300);await p.evaluate(()=>openProfileEditor());await p.waitForTimeout(1300);
 const lum=await p.evaluate(()=>{const b=document.getElementById('pf-save');return [+QLUM(QBG(b)).toFixed(2),+QLUM(QBG(b.parentElement)).toFixed(2)]});
 ok('light, Edit your profile: "Save" is a dark pill like the other main buttons, not a pale pill in a dark dock',lum[0]<0.2,lum);await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
