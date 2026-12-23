// Pages open at once. Moving, fading or dimming a whole page (or a sheet that fills the screen) cost Android's own web
// view more lost frames than building it (SpeedLabTest, on the emulator: 599 ms a tab change with it, 87 without), so a
// tab, a page inside a section, a coffee, a recipe, the timer and Log a brew are simply there: solid, in place, with no
// layer of their own, in the frame they first show. Smaller sheets still rise; the bottom bar's highlight still glides.
// What a coffee page did after it opened is checked too: no zoom or fade on its photo, its lower sections drawn in quiet
// moments (or at once if you scroll first), and the card you tapped left alone behind it.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);
// A real photo on the first coffee (900x1200, so its list copy and the full one differ).
await p.evaluate(async()=>{const v=document.createElement('canvas');v.width=900;v.height=1200;const x=v.getContext('2d');for(let i=0;i<60;i++){x.fillStyle='hsl('+i*37%360+',50%,45%)';x.fillRect(i*83%900,i*131%1200,260,300)}
  const n=BEANS.find(z=>z.shelf)||BEANS[0];await BIMG.put(n.id,v.toDataURL('image/jpeg',.9));n.img=true;await BIMG.thumb(n.id);saveBeans();localStorage.setItem('t-b',n.id)});
await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(2500);
// Every frame for `ms` after a real tap: what's animated or offset on the thing that opens, once it's the one showing.
const watch=(sel,ms=700)=>p.evaluate(([sel,ms])=>{window.WR=[];const t0=performance.now();const f=()=>{const e=document.querySelector(sel);if(e){const s=getComputedStyle(e),r=e.getBoundingClientRect();
  WR.push({an:e.getAnimations().filter(a=>!(window.ScrollTimeline&&a.timeline instanceof ScrollTimeline)).map(a=>a.animationName||a.transitionProperty||'script'),op:+s.opacity,tr:s.transform+'/'+s.translate+'/'+s.scale,top:Math.round(r.top+(e.closest('dialog')?0:scrollY)),wc:s.willChange})}
  if(performance.now()-t0<ms)requestAnimationFrame(f)};requestAnimationFrame(f)},[sel,ms]);
const still=async(name,layer)=>{await p.waitForTimeout(850);const r=await p.evaluate(()=>WR);const bad=r.find(x=>x.an.length||x.op!==1||x.tr!=='none/none/none'||x.top!==r[r.length-1].top||(layer&&x.wc!=='auto'));ok(name+' is there at once: solid, in place, nothing moving it',r.length>3&&!bad,bad||r.length)};
for(const t of ['recipes','beans','explore','settings','dial']){await watch('#'+t+'.pgon');await p.tap('.bottomnav [data-bn="'+t+'"]');await still('the '+t+' tab',true)}
const hero=await p.evaluate(()=>{const h=document.querySelector('.herowrap');return h?h.getAnimations().length+getComputedStyle(h).opacity:'01'});ok("the Brew page's hero comes with it",hero==='01',hero);
// The page being left isn't dimmed while the next one is built.
await p.evaluate(()=>{window.DM=[];const s=document.querySelector('main section.pgon');const f=()=>{if(s.classList.contains('pgon')){DM.push(+getComputedStyle(s).opacity);requestAnimationFrame(f)}};requestAnimationFrame(f)});
await p.tap('.bottomnav [data-bn="explore"]');await p.waitForTimeout(500);ok('the page you leave stays as it is until the new one shows',await p.evaluate(()=>DM.length>0&&DM.every(x=>x===1)),await p.evaluate(()=>DM));
for(const g of ['variety','map']){await p.tap('.bottomnav [data-bn="explore"]');await p.waitForTimeout(700);await watch('#'+g+'.pgon');await p.tap('#explore [data-go="'+g+'"]');await still('a page inside Explore ('+g+')',true)}
// Still one stacking group, so a page's own pinned strips and buttons can't come over the bars.
ok('the page on show is one stacking group',await p.evaluate(()=>getComputedStyle(document.querySelector('main section.pgon')).isolation==='isolate'));
// A coffee.
await p.tap('.bottomnav [data-bn="beans"]');await p.waitForTimeout(1500);const id=await p.evaluate(()=>localStorage.getItem('t-b'));
await p.evaluate(()=>{window.PH=[];window.CARD=[];const t0=performance.now();const f=()=>{const d=$('vd');if(d.open)for(const i of d.querySelectorAll('.bpic.hero>img'))PH.push(i.getAnimations().length+'/'+getComputedStyle(i).opacity+'/'+d.querySelectorAll('.bpic.hero>img').length);
  const k=document.querySelector('#beans .tapped,#beans [data-bean]');if(performance.now()-t0>450&&d.open)CARD.push([...document.querySelectorAll('#beans [data-bean]')].reduce((n,x)=>n+x.getAnimations().filter(a=>!a.animationName&&!a.transitionProperty&&a.playState==='running').length,0));if(performance.now()-t0<1500)requestAnimationFrame(f)};requestAnimationFrame(f)});
await watch('#vd[open]');await p.tap('#beans [data-bean="'+id+'"]');await p.waitForTimeout(60);await still('a coffee');
const held=await p.evaluate(()=>[$('vd').classList.contains('vd-lite'),document.querySelectorAll('#vd .vdh').length]);ok('its lower sections are all in shortly after, in quiet moments',!held[0]&&held[1]===0,held);
await p.waitForTimeout(900);const ph=await p.evaluate(()=>PH);const n0=ph.length&&+ph[0].split('/')[2];ok('its photo is swapped for the full one in place: no zoom, no fade, never two at once',ph.length>5&&ph.every(x=>x==='0/1/'+n0),[...new Set(ph)]);
const full=await p.evaluate(()=>{const i=document.querySelector('#vd .bpic.hero>img');return i&&i.naturalHeight});ok('and it ends as the full photo',full===1200,full);
ok('the card you tapped is left alone behind it',await p.evaluate(()=>CARD.length>5&&CARD.slice(3).every(x=>x===0)),await p.evaluate(()=>CARD.slice(0,20)));
await p.evaluate(()=>history.back());await p.waitForTimeout(900);ok('and is itself again when you come back',await p.evaluate(()=>!document.querySelector('.tapped')&&[...document.querySelectorAll('#beans [data-bean]')].every(x=>['none','1'].includes(getComputedStyle(x).scale))));
// Scrolled before the quiet moments came: everything below is drawn at once.
const sc=await p.evaluate(async id=>{const r=window.requestIdleCallback;window.requestIdleCallback=()=>0;openBean(id);const d=$('vd');const h0=document.querySelectorAll('#vd .vdh').length;d.scrollTop=80;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,60))));window.requestIdleCallback=r;return [h0,document.querySelectorAll('#vd .vdh').length,d.classList.contains('vd-lite')]},id);
ok('scrolling first draws everything below at once',sc[0]>0&&sc[1]===0&&!sc[2],sc);
await p.evaluate(()=>history.back());await p.waitForTimeout(900);
for(const [n,js,sel] of [['a recipe','openRecipe(0)','#vd[open]'],['the timer','openTimerNow(0)','#timer[open]'],['Log a brew','openLogForm()','#lsheet[open]']]){await watch(sel);await p.evaluate(s=>(0,eval)(s),js);await still(n);await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close())});await p.waitForTimeout(700)}
// A smaller sheet still rises, and a page still slides away as it closes.
await p.evaluate(()=>showTab('dial'));await p.waitForTimeout(700);
const rise=await p.evaluate(()=>new Promise(res=>{const L=[];const t0=performance.now();const f=()=>{const d=$('selsheet');L.push(d.open?d.getAnimations().map(a=>a.animationName).join():'');if(performance.now()-t0<600)requestAnimationFrame(f);else res([...new Set(L)])};$('selsheet').classList;showDlg($('selsheet'));requestAnimationFrame(f)}));
ok('a smaller sheet still rises',rise.includes('bb-sheet'),rise);await p.evaluate(()=>$('selsheet').close());await p.waitForTimeout(500);
await p.evaluate(id=>openBean(id),id);await p.waitForTimeout(600);const out=await p.evaluate(()=>new Promise(res=>{const L=[];const d=$('vd'),t0=performance.now();const f=()=>{L.push(d.getAnimations().map(a=>a.animationName).filter(Boolean).join());if(performance.now()-t0<500)requestAnimationFrame(f);else res([...new Set(L)])};history.back();requestAnimationFrame(f)}));
ok('a coffee still slides away as it closes',out.some(x=>/bb-sheet-out/.test(x)),out);
// On a wide screen a coffee is a window over the page, not a page: it still rises.
const w=await b.newPage({viewport:{width:1100,height:800}});await w.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await w.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await w.goto('http://localhost:8099/index.html');await w.evaluate(require('./seed2.cjs'));await w.reload();await w.waitForFunction(()=>window.BEANS_OK);await w.waitForTimeout(1500);
const wr=await w.evaluate(()=>new Promise(res=>{const L=[];const t0=performance.now();const f=()=>{L.push($('vd').getAnimations().map(a=>a.animationName).filter(Boolean).join());if(performance.now()-t0<600)requestAnimationFrame(f);else res([...new Set(L)])};openBean(BEANS[0].id);requestAnimationFrame(f)}));
ok('on a wide screen a coffee still rises',wr.includes('bb-sheet'),wr);
ok('no errors',!errs.length,errs);await b.close()})();
