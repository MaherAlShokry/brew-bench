// The coffee page's banner: the picker on the page changes it (Automatic, the season all year, the origin's landscape,
// a plain colour, your own picture), the banner follows at once and keeps the choice, the season and the origin fill
// the whole banner, and the bar at the top stays one with it.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const ok=(c,m,x)=>console.log((c?'ok  ':'FAIL')+' '+m+(x!==undefined&&!c?'  ('+JSON.stringify(x)+')':''));
(async()=>{const b=await chromium.launch();const errs=[];
for(const w of [390,320]){const c=await b.newContext({viewport:{width:w,height:844},serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:8099/index.html');await p.evaluate(require(require('path').join(__dirname,'seed2.cjs')));await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:30000});
  const id=await p.evaluate(()=>BEANS.find(b=>b.shelf&&!b.img).id);await p.evaluate(id=>openBean(id),id);await p.waitForTimeout(800);
  const band=()=>p.evaluate(()=>{const x=document.querySelector('#vd .bp-hero>.bp-band'),r=x.getBoundingClientRect(),sc=x.querySelector('.sfx-wide,.bn-scene'),s=sc&&sc.getBoundingClientRect(),h=document.querySelector('#vd .vd-head');
    return{cls:x.className,w:Math.round(r.width),sw:s?Math.round(s.width):0,head:getComputedStyle(h).backgroundColor,top:Math.round(r.top)}});
  ok(w+': the banner button is on the page',await p.isVisible('#bd-bn'));
  await p.click('#bd-bn');await p.waitForTimeout(500);
  ok(w+': Automatic stands apart, then four to keep',await p.evaluate(()=>!!document.querySelector('#sel-in .bn-auto.on')&&document.querySelectorAll('#sel-in .bn-grid .bn-opt').length===4));
  const fit=await p.evaluate(()=>[...document.querySelectorAll('#sel-in .bn-opt b,#sel-in .bn-opt small,#sel-in .bn-auto b,#sel-in .bn-auto small,#sel-in .bn-auto em')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent));
  ok(w+': no words cut in the picker',!fit.length,fit);
  await p.click('.bn-opt[data-bn=season]');await p.waitForTimeout(500);let s=await band();
  ok(w+': Season shows the season across the whole banner',/bn-season/.test(s.cls)&&/bn-wide/.test(s.cls)&&s.sw>=s.w-2,s);
  ok(w+': the bar at the top is see-through onto it',s.head==='rgba(0, 0, 0, 0)'&&s.top<0,s);
  await p.click('.bn-opt[data-bn=origin]');await p.waitForTimeout(400);s=await band();
  ok(w+': Origin fills the banner with its landscape',/bn-origin/.test(s.cls)&&s.sw>=s.w-2,s);
  await p.click('.bn-opt[data-bn=plain]');await p.waitForTimeout(400);s=await band();ok(w+': Plain is just the colour',/bn-plain/.test(s.cls)&&!s.sw,s);
  const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('.bn-opt[data-bn=mine]')]);await fc.setFiles(require('path').join(__dirname,'banner-pic.jpg'));await p.waitForTimeout(1500);
  s=await band();ok(w+': your picture becomes the banner',/bn-mine/.test(s.cls)&&await p.evaluate(()=>{const i=document.querySelector('#vd .bp-band>img.bn-mine');return !!i&&i.naturalWidth>100}),s);
  ok(w+': the remove button is a neat pill',await p.evaluate(()=>{const r=document.getElementById('bn-rm').getBoundingClientRect();return r.height<56&&r.width<300}));
  await p.click('#sel-x');await p.waitForTimeout(400);
  await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:30000});await p.evaluate(id=>openBean(id),id);await p.waitForTimeout(800);
  ok(w+': the choice is kept',/bn-mine/.test((await band()).cls));
  await p.click('#bd-bn');await p.waitForTimeout(400);await p.click('#bn-rm');await p.waitForTimeout(400);
  ok(w+': removing your picture goes back to Automatic',await p.evaluate(()=>UI.banner==='auto'&&!localStorage.getItem('bb-banner')&&!!document.querySelector('#sel-in .bn-auto.on')));
  await p.screenshot({path:'shots/banner-'+w+'.png'});await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
