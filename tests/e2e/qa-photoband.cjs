// QA: coffee page with a bag photo. 65bdf27 (#224) took away the fade at the foot of the photo banner
// (template.html:17631, `#vd[data-bean] :is(.bp-band,.bd-hero.full)::after{background:none!important}`), but the banner
// still reaches below the title card (height set at template.html:17878) and runs ~30 px under the "Off roast" / "Left" stat cards (.rps). The fade used
// to hide that; now the photo's hard bottom edge cuts straight across the top of both cards: their rounded top corners
// are gone under the photo and the round icons sit half on the photo. Coffees without a photo are not affected.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// A bag photo of the given shape: bold stripes, so any part of it showing is easy to see.
const photo=async(p,w,h)=>p.evaluate(async([w,h])=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');
  for(let i=0;i<20;i++){x.fillStyle=i%2?'#c33':'#33c';x.fillRect(0,i*h/20,w,h/20)}const b=BEANS[0];await BIMG.put(b.id,cv.toDataURL('image/png'));b.img=1},[w,h]);
// Each stat card: is the point just inside its top edge (left of the icon) the card itself, or the photo over it?
const cards=p=>p.evaluate(()=>[...document.querySelectorAll('#vd .rps-grid>.rps')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.left+10,r.top+6);
  return {top:Math.round(r.top),hit:h?(h.closest('.rps')===e?'card':h.closest('.bp-band')?'photo':h.tagName+'.'+h.className):'none'}}));
for(const theme of ['light','dark'])for(const w of [320,360,412]){
  const shot=theme==='light'&&w===360;
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block'});
  await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t)},theme);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(1000);
  const tag=theme+' '+w+'px';
  for(const [k,pw,ph] of [['tall',300,1000],['wide',1600,300],['square',600,600]]){
    await photo(p,pw,ph);await p.evaluate(()=>openBean(BEANS[0].id));await p.waitForTimeout(1600);
    const r=await cards(p);
    ok(tag+', '+k+' photo: the stat cards are drawn whole, not cut across by the photo',r.length&&r.every(x=>x.hit==='card'),r);
    if(shot&&k==='square')await p.screenshot({path:'photoband.png',clip:{x:0,y:230,width:w,height:230}});
    await p.evaluate(()=>document.getElementById('vd').close());await p.waitForTimeout(700)}
  // A coffee with no photo: its banner ends above the cards.
  await p.evaluate(()=>openBean(BEANS[1].id));await p.waitForTimeout(1600);
  ok(tag+', no photo: the stat cards are drawn whole',(await cards(p)).every(x=>x.hit==='card'),await cards(p));
  ok(tag+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
