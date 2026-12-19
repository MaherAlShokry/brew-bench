// QA: tap targets under 24 px that sit against another control (WCAG 2.5.8):
//  - Brew page, Your setup: the "About this variety" (i) button beside "Variety" is 20x20 px and sits on the Variety
//    picker tile, so a miss opens the picker instead.
// Also: the profile's "All trophies" tile reads "All trophies: 12 of 65 earned" to a screen reader while it shows 20
// (src/profile.js:256 uses got.length, which is cut to the 12 newest milestones).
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
{const [p,c]=await page('light','roastery','auto');await p.evaluate(()=>showTab('dial'));await p.waitForTimeout(1200);
 const r=await p.evaluate(()=>{const b=document.getElementById('v-about'),q=b.getBoundingClientRect();const cs=getComputedStyle(b,'::after'),bs=getComputedStyle(b,'::before');
  const cx=q.left+q.width/2,cy=q.top+q.height/2;const hit=[[-12,0],[12,0],[0,-12],[0,12]].filter(([dx,dy])=>{const e=document.elementFromPoint(cx+dx,cy+dy);return e===b||b.contains(e)}).length;return {w:Math.round(q.width),h:Math.round(q.height),hit}});
 ok('Brew page: the "About this variety" button is at least 24x24 px to tap',r.w>=24&&r.h>=24||r.hit===4,r);await shot(p,'#v-about','qa-tap-vabout.png');
 await p.evaluate(()=>openMe());await p.waitForTimeout(1500);
 const t=await p.evaluate(()=>{const e=document.querySelector('#vd .mx-mall');return {label:e.getAttribute('aria-label'),shown:e.querySelector('.mx-mn b').textContent}});
 ok('Profile: "All trophies" tells a screen reader the same count it shows',t.label.includes(': '+t.shown+' of'),t);await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
