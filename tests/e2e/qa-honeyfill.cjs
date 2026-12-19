// QA: light Pure and Black looks: dark espresso text on the look's honey fill (Pure #8A6A2C, Black #9A6B1F) is below 4.5:1.
//  - Top 5 sheet, "Save my favourites": 3.6:1 Pure, 3.9:1 Black.
//  - What did you taste? (tasting-note picker), "Done": 3.6:1 Pure, 3.9:1 Black.
//  - Profile, Milestones, "All trophies" tile ("20 of 65"): 3.3:1 Pure, 3.6:1 Black (4.2:1 Nordic).
// The same pairing #372 item 3 fixed for the chosen Filter/Sort chip; these still use it.
// Cause: src/template.html:3922 `.btn:not(.ghost):not(.danger){background:var(--accent);color:#1E140C}` and the .mx-mn tile
// on --honey, with Pure/Black's dark honey (src/template.html:1631, 1634).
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
for(const v of ['pure','black','nordic']){const [p,c]=await page('light',v,'auto');
 await p.evaluate(()=>openTop3(new Date().getFullYear()));await p.waitForTimeout(1300);const t=await p.evaluate(()=>QALL('#t3-save'));
 if(v!=='nordic')ok('light '+v+', Top 5: "Save my favourites" reads clearly (contrast at least 4.5)',pass(t),t);
 if(v==='pure')await shot(p,'#t3-save','qa-honey-top5-pure.png');await close(p);await p.waitForTimeout(300);
 await p.evaluate(()=>openNotesPicker(()=>{}));await p.waitForTimeout(1300);const d=await p.evaluate(()=>QALL('#fl-done'));
 if(v!=='nordic')ok('light '+v+', What did you taste?: "Done" reads clearly (contrast at least 4.5)',pass(d),d);
 if(v==='pure')await p.screenshot({path:'qa-honey-notes-pure.png'});await close(p);await p.waitForTimeout(300);
 await p.evaluate(()=>openMe());await p.waitForTimeout(1500);const m=await p.evaluate(()=>QALL('#vd .mx-mall .mx-mn b, #vd .mx-mall .mx-mn small'));
 ok('light '+v+', Profile: the "All trophies" count ("20 of 65") reads clearly (contrast at least 4.5)',pass(m),m);
 if(v==='pure')await shot(p,'#vd .mx-mall','qa-honey-trophies-pure.png');await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
