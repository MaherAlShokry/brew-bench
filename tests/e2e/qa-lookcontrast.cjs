// QA: text below 4.5:1 that only shows in some looks or themes (measured, then checked by eye):
//  1. dark, Edit your profile: the header pill "Your profile" is a pale glass pill (white 55%) with cream text, 2.5:1
//     (src/template.html, #vd #vd-in.ed-on .vd-head .pill has no dark version).
//  2. light, Top 5 sheet (measured from pixels: 3.1:1 Gold, 2.2:1 Bronze; this test's colour walk can't see the card's colour layer and reads lower): the "Gold" / "Silver" / "Bronze" / "4th" labels on the coloured place cards are the medal colour
//     mixed with white (color-mix(--m 55%, #fff)): 3.1:1 on gold's green, 2.2:1 on bronze.
//  3. light Pure, Black, Spring and Winter: a chosen chip in Filter/Sort sheets ("All recipes") is espresso text on the
//     look's accent (#sel-in .cs2 .rs-chip[aria-checked="true"]{background:var(--accent);color:var(--esp2)}): 3.7:1.
//  4. light Summer: sheet header pills ("Compare", "Your beans", "Search", "Your gear") in the season's honey ink, 4.2:1
//     (the same colour #339 reports for the recipe editor's ratio).
//  5. light Summer, Add an advent calendar: the chosen "Doors" label, #E2B866 on the summer box, 3.3:1.
//  6. light Winter, Which coffee did you brew?: "Archers · Ethiopia", "days off roast", "g left" on the coffee's label, 3.6:1.
//  7. light, the timer once a brew is finished: "3:30 early" 3.1:1, "More" 3.7:1, "Rate this cup" / "How did it taste?" 4.45:1.
//  8. light, Edit your profile: "Delete my profile" #A8432F on the cream page, 3.9:1 (#337 item 8 covers Settings' delete link in dark only).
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
// 1. dark, profile editor
{const [p,c]=await page('dark','roastery','auto');await p.evaluate(()=>openProfileEditor());await p.waitForTimeout(1200);
 const r=await p.evaluate(()=>QALL('#vd #vd-in.ed-on .vd-head .pill'));ok('dark, Edit your profile: the "Your profile" header pill reads clearly (contrast at least 4.5)',pass(r),r);
 await p.screenshot({path:'qa-look-profed-dark.png'});
 // 2. (light) Top 5 sheet labels
 await c.close()}
{const [p,c]=await page('light','roastery','auto');await p.evaluate(()=>openTop3(new Date().getFullYear()));await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>QALL('#t3-msg small,#t3-msg b,#t3-list small,#vd .tf-hm>span'));ok('light, Top 5: the place being filled, the mentions and the roasteries read clearly (contrast at least 4.5)',pass(r),r.filter(x=>x[1]<4.5));
 await shot(p,'#t3-slots','qa-look-top5-light.png');await c.close()}
// 3. a chosen filter chip in the Pure, Black, Spring and Winter looks
for(const [v,s] of [['pure','auto'],['black','auto'],['seasons','spring'],['seasons','winter']]){const [p,c]=await page('light',v,s);await p.evaluate(()=>{showTab('recipes');openRFilter()});await p.waitForTimeout(1200);
 const r=await p.evaluate(()=>QALL('#sel-in .rs-chip[aria-checked="true"] .cs-t'));ok('light '+(s==='auto'?v:s)+', Filter recipes: the chosen chip ("All recipes") reads clearly (contrast at least 4.5)',pass(r),r);
 if(v==='pure')await p.screenshot({path:'qa-look-chip-pure.png'});await c.close()}
// 4, 5. light Summer: sheet header pills, and the advent editor's chosen "Doors"
{const [p,c]=await page('light','seasons','summer');const pills=[];
 for(const js of ['openComparePickNow(3)','openBeanPick(()=>{})','openSearchNow()','openGearPickerNow("grinders")']){await close(p);await p.evaluate(js);await p.waitForTimeout(1000);pills.push(...await p.evaluate(()=>QALL('#vd .vd-head>.pill')))}
 ok('light Summer, sheet headers: the pills (Compare, Your beans, Search, Your gear) read clearly (contrast at least 4.5)',pass(pills),pills);
 await p.screenshot({path:'qa-look-pill-summer.png'});await close(p);
 await p.evaluate(()=>openCalEditor(null));await p.waitForTimeout(1200);const r=await p.evaluate(()=>QALL('#vd .acf-d.on .acf-dl'));
 ok('light Summer, Add an advent calendar: the chosen "Doors" label reads clearly (contrast at least 4.5)',pass(r),r);await shot(p,'#vd .acf-ds','qa-look-advent-summer.png');await c.close()}
// 7. light Winter, Which coffee did you brew?
{const [p,c]=await page('light','seasons','winter');await p.evaluate(()=>openBeanPick(()=>{}));await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>QALL('#vd .bp-card .bp-gl small, #vd .bp-card .pk-meta small').slice(0,6));ok('light Winter, Which coffee did you brew?: the coffee\'s roastery line and figures\' labels read clearly (contrast at least 4.5)',pass(r),r.filter(x=>x[1]<4.5));
 await p.screenshot({path:'qa-look-beanpick-winter.png'});await c.close()}
// 7. light, finished timer
{const [p,c]=await page('light','roastery','auto');await p.evaluate(()=>{showTab('recipes');openTimer(2)});await p.waitForTimeout(1200);await p.evaluate(()=>finishBrew());await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>QALL('#timer .tm-onl, #timer #tm-qadd, #timer .tm-dq').filter(x=>!/^The recipe/.test(x[0])));ok('light, timer finished: "early", "More" and the questions read clearly (contrast at least 4.5)',pass(r),r.filter(x=>x[1]<4.5));
 await p.screenshot({path:'qa-look-timerdone-light.png'});
 // 8. light, profile editor's delete link
 await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());openProfileEditor()});await p.waitForTimeout(1200);const d=await p.evaluate(()=>QALL('#pf-del'));
 ok('light, Edit your profile: "Delete my profile" reads clearly (contrast at least 4.5)',pass(d),d);await shot(p,'#pf-del','qa-look-profdel-light.png');await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
