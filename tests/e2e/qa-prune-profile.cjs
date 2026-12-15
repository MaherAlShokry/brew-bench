// QA: the build's dead-rule pruning (tools/cssdead.txt, applied by tools/build.py since 6b8c92d) drops rules that are in
// use. Your profile: the "Over time" charts (.mt-key, .mt-stk, .mt-sb) and the Journey's flavour bars (.jr-gs, .jr-g,
// .jr-bars) lose their layout (legends run together as one word, the share charts vanish, the bars become a bulleted
// list), and the profile editor's Colour swatches (.pf-cols) and Banner tiles (.pf-banners) become bare grey buttons.
// The coverage run that made the list never opened those tabs (they sit behind the profile's and the editor's tab strips).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
// The demo's brews, given flavours, so the Journey and Over time parts have something to chart.
await p.evaluate(()=>{const FL=['fruity.berry.blueberry','floral.floral.jasmine','nutty-cocoa.cocoa.cacao','sweet.brown-sugar.caramel'];
  const L=JSON.parse(localStorage.getItem('bb-log'));L.forEach((l,i)=>{l.fl=[[FL[i%4],3],[FL[(i+1)%4],2]];l.ts-=i*5*864e5;l.date=new Date(l.ts).toISOString()});localStorage.setItem('bb-log',JSON.stringify(L))});
await p.reload();await p.waitForFunction(()=>typeof openMe==='function');await p.waitForTimeout(1200);
const st=(s,k)=>p.evaluate(([s,k])=>{const e=document.querySelector(s);return e?getComputedStyle(e)[k]:'missing'},[s,k]);
await p.evaluate(()=>openMe());await p.waitForTimeout(1200);
// Over time
await p.evaluate(()=>document.querySelector('#vd [data-mxt="time"]').click());await p.waitForTimeout(500);
ok('profile, Over time: a chart legend is a row of keys (.mt-key is flex)',await st('#vd .mt-key','display')==='flex',await st('#vd .mt-key','display'));
ok('profile, Over time: the flavour share chart is a grid of bars (.mt-stk is grid)',await st('#vd .mt-stk','display')==='grid',await st('#vd .mt-stk','display'));
ok('profile, Over time: each share bar is drawn (.mt-sb has height)',await p.evaluate(()=>{const e=document.querySelector('#vd .mt-sb');return !!e&&e.getBoundingClientRect().height>40}),await p.evaluate(()=>{const e=document.querySelector('#vd .mt-sb');return e&&e.getBoundingClientRect().height}));
await p.evaluate(()=>{const e=document.querySelector('#vd [data-mxp="time"]');e.scrollIntoView({block:'start'})});await p.waitForTimeout(300);await p.screenshot({path:'qa-prune-overtime.png'});
// Journey
await p.evaluate(()=>document.querySelector('#vd [data-mxt="jr"]').click());await p.waitForTimeout(500);
ok('profile, Journey: the flavour bars are not a bulleted list (.jr-bars list-style none)',await st('#vd .jr-bars','listStyleType')==='none',await st('#vd .jr-bars','listStyleType'));
ok('profile, Journey: each bar has a track (.jr-bars i is a block with height)',await p.evaluate(()=>{const e=document.querySelector('#vd .jr-bars i');return !!e&&e.getBoundingClientRect().height>=3&&e.getBoundingClientRect().width>60}),await p.evaluate(()=>{const e=document.querySelector('#vd .jr-bars i');if(!e)return null;const r=e.getBoundingClientRect();return [r.width,r.height]}));
await p.evaluate(()=>document.querySelector('#vd .jr-gs').scrollIntoView({block:'start'}));await p.waitForTimeout(300);await p.screenshot({path:'qa-prune-journey.png'});
// The editor: Colour and Banner
await p.evaluate(()=>{document.getElementById('vd').close();openProfileEditor()});await p.waitForTimeout(1200);
await p.evaluate(()=>document.querySelector('#vd [data-edt="col"]').click());await p.waitForTimeout(400);
const sw=await p.evaluate(()=>{const e=document.querySelector('#vd .pf-cols button');if(!e)return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return {w:Math.round(r.width),h:Math.round(r.height),rad:c.borderTopLeftRadius}});
ok('profile editor, Colour: each swatch is a 36 px round button',!!sw&&sw.w===36&&sw.h===36&&sw.rad==='50%',sw);
await p.evaluate(()=>document.querySelector('#vd .ed-look').scrollIntoView({block:'center'}));await p.waitForTimeout(300);await p.screenshot({path:'qa-prune-colour.png'});
await p.evaluate(()=>document.querySelector('#vd [data-edt="ban"]').click());await p.waitForTimeout(400);
ok('profile editor, Banner: the banners are a grid of tiles (.pf-banners is grid)',await st('#vd .pf-banners','display')==='grid',await st('#vd .pf-banners','display'));
ok('profile editor, Banner: a banner is a 46 px tile, not a text button',await p.evaluate(()=>{const e=document.querySelector('#vd .pf-banners i');return !!e&&Math.round(e.getBoundingClientRect().height)===46}),await p.evaluate(()=>{const e=document.querySelector('#vd .pf-banners i');return e&&e.getBoundingClientRect().height}));
await p.screenshot({path:'qa-prune-banner.png'});
ok('no page errors',!errs.length,errs);await b.close()})();
