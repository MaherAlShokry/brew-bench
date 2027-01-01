// QA (#501, Brew page): holding − or + keeps going on the app's sliders ("Days since roast": one step, then about nine a
// second), but a Tune it dial's − and + (and the − + pill on the cup) step once and stop, however long you hold. Taking
// the grind from 6.8 to 4.8 is 20 separate taps.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(800);
await p.evaluate(()=>{showTab('dial');useBean(BEANS.filter(x=>x.shelf)[0]);S.rec=techList(S.brewer)[0][1];tune();document.querySelector('#dial .dstep[data-step="coffee"]').open=true});await p.waitForTimeout(1200);
const cdp=await c.newCDPSession(p);
// A finger held still for 1.5 s, then lifted.
const hold=async(sel,get)=>{await p.locator(sel).first().evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(400);const r=await p.locator(sel).first().boundingBox();const x=r.x+r.width/2,y=r.y+r.height/2;
  const a=await p.evaluate(get);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await p.waitForTimeout(1500);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(500);return [a,await p.evaluate(get)]};
const [a0,a1]=await hold('.fage .rng-b:first-child',()=>S.age);
ok('Days since roast: holding − for 1.5 s keeps stepping (the sliders\' hold, for comparison)',a0-a1>3,{from:a0,to:a1});
<<<<<<< HEAD
for(const k of ['grind','temp','ratio','bloom']){const get=new Function('return (()=>{const k="'+k+'",i=$(document.querySelector(\'#dknobs [data-k="\'+k+\'"] [data-kstep]\').dataset.inp);return [+i.value,+i.step||1,document.querySelector(\'#dknobs [data-k="\'+k+\'"]>b\').textContent]})()');
  const [v0,v1]=await hold('#dknobs [data-k="'+k+'"] [data-kstep="-1"]',get),steps=Math.round((v0[0]-v1[0])/v0[1]);
  ok('Tune it, '+k+': holding − for 1.5 s keeps stepping, as the sliders do (more than 3 steps)',steps>3,{from:v0[2],to:v1[2],steps})}
=======
for(const k of ['grind','temp','ratio','bloom']){const get=new Function('return (()=>{const k="'+k+'",i=$(document.querySelector(\'#dknobs [data-k="\'+k+\'"] [data-kstep]\').dataset.inp);return [+i.value,+i.step||1,document.querySelector(\'#dknobs [data-k="\'+k+\'"]>b\').textContent,+i.min]})()');
  const [v0,v1]=await hold('#dknobs [data-k="'+k+'"] [data-kstep="-1"]',get),steps=Math.round((v0[0]-v1[0])/v0[1]);
  ok('Tune it, '+k+': holding − for 1.5 s keeps stepping, as the sliders do (more than 3 steps, or to its end)',steps>3||v1[0]===v1[3],{from:v0[2],to:v1[2],steps})}
>>>>>>> b81a1e921e612fde6f64a984903f27357ca035d6
await p.locator('#dknobs').screenshot({path:'qa-dial-hold.png'});
ok('no page errors',!errs.length,errs);await b.close()})();
