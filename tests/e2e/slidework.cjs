// While a full page slides in, the graphics chip does the work and the app rests. Two things had the app restyle, lay out or
// paint the page on every frame of it instead (~20 of 20, twice the work of opening a coffee on main): lower sections held back
// during the slide, and two press animations on the tapped card (with two on one element the chip runs neither).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const seed=require('./seedbig.cjs');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(5000);
for(const [name,tab,sel] of [['a coffee','beans','#beans .crow'],['a recipe','recipes','#rgrid [data-open]'],['a variety','variety','#vgrid [data-v]']]){
  await p.evaluate(t=>goTab(t),tab);await p.waitForTimeout(2000);const n=[],dips=[],held=[];
  for(let i=0;i<6;i++){const watch=i<2,el=p.locator(sel).nth(i%3);await el.scrollIntoViewIfNeeded();await p.waitForTimeout(300);
    // (Watched in openings of their own: looking on every frame keeps the app awake.)
    if(watch)await p.evaluate(()=>{window.DIPS=0;const t0=performance.now(),f=()=>{const by=new Map();for(const a of document.getAnimations()){const e=a.effect;if(e&&e.target&&!e.target.closest('#vd')&&e.getKeyframes().some(k=>'scale' in k||'transform' in k)&&!e.target.closest('.bottomnav')&&!e.target.matches('main>section'))by.set(e.target,(by.get(e.target)||0)+1)}DIPS=Math.max(DIPS,0,...by.values());if(performance.now()-t0<600)requestAnimationFrame(f)};requestAnimationFrame(f)});
    if(watch){await el.tap();await p.waitForTimeout(700);dips.push(await p.evaluate(()=>DIPS))}
    else{await b.startTracing(p,{categories:['devtools.timeline','blink.animations']});await el.tap();await p.waitForTimeout(700);const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents;
    const go=ev.filter(e=>e.name==='Animation'&&e.ph==='b'&&/^bb-page$/.test(((e.args||{}).data||{}).displayName||''));if(go.length){const t0=Math.min(...go.map(e=>e.ts));n.push(ev.filter(e=>e.name==='Layerize'&&e.ts>=t0+140000&&e.ts<t0+330000).length)}}
    held.push(await p.evaluate(()=>document.querySelectorAll('#vd .vdh').length));
    await p.evaluate(()=>openDialogs(1).forEach(d=>d.close()));await p.waitForTimeout(700)}
  const s=n.slice().sort((x,y)=>x-y);
  ok(name+': the app rests while its page slides in (at most 5 of the last 12 frames)',s.length>2&&s[s.length>>1]<=5,n);
  ok(name+': one press animation on what you tapped, never two',Math.max(...dips)===1,dips);ok(name+': nothing in the page is held back',held.every(x=>x===0),held)}
// Pages opened from inside others, whose top bar changes colour as they come in.
for(const [name,js] of [['an origin',"openOrigin('ethiopia')"],['a roastery','openRoaster(BEANS[0].roaster)']]){await p.evaluate(()=>goTab('beans'));await p.waitForTimeout(1500);const n=[];
  for(let i=0;i<4;i++){await b.startTracing(p,{categories:['devtools.timeline','blink.animations']});await p.evaluate(s=>{(0,eval)(s)},js);await p.waitForTimeout(700);const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents;
    const go=ev.filter(e=>e.name==='Animation'&&e.ph==='b'&&/^bb-page$/.test(((e.args||{}).data||{}).displayName||''));if(go.length){const t0=Math.min(...go.map(e=>e.ts));n.push(ev.filter(e=>e.name==='Layerize'&&e.ts>=t0+140000&&e.ts<t0+330000).length)}
    await p.evaluate(()=>openDialogs(1).forEach(d=>d.close()));await p.waitForTimeout(700)}
  const s=n.slice().sort((x,y)=>x-y);ok(name+': the app rests while its page slides in',s.length>2&&s[s.length>>1]<=5,n)}
ok('no page errors',!errs.length,errs);await b.close()})();
