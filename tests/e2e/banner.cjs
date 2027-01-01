// The banner on an origin's and a roastery's page: the picker on the banner changes it (Automatic, the season all year, the origin's landscape, a plain colour of your
// theme or one you pick, your own picture), the choice is kept, the season and the origin fill the whole banner, and
// the bar at the top stays one with it. The coffee's page and the forms have no banner button: their top is the coffee's
// own card, and the button changed nothing there (owner, Jan 1: "remove any icons that do not do anything").
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const ok=(m,c,x)=>console.log((c?'ok  ':'FAIL')+' '+m+(x!==undefined&&!c?'  ('+JSON.stringify(x)+')':''));
(async()=>{const b=await chromium.launch();const errs=[];
for(const w of [390,320]){const c=await b.newContext({viewport:{width:w,height:844},serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:8099/index.html');await p.evaluate(require(require('path').join(__dirname,'seed2.cjs')));await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:30000});
  const id=await p.evaluate(()=>BEANS.find(b=>b.shelf&&!b.img).id);
  const open=async f=>{await p.evaluate(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());${f}`);await p.waitForTimeout(800)};
  const page=()=>open(`openOrigin('kenya')`);
  const cls=()=>p.evaluate(()=>{const x=document.querySelector('#vd .bn-band');return x?x.className:''});
  await page();
  // The banner's button sits on the banner.
  const BB='#vd .bn-band>.bn-btn';
  await p.click(BB);await p.waitForTimeout(500);
  ok(w+': Automatic stands apart, then four to keep',await p.evaluate(()=>!!document.querySelector('#sel-in .bn-auto.on')&&document.querySelectorAll('#sel-in .bn-grid .bn-opt').length===4));
  const fit=await p.evaluate(()=>[...document.querySelectorAll('#sel-in .bn-opt b,#sel-in .bn-opt small,#sel-in .bn-auto b,#sel-in .bn-auto small,#sel-in .bn-auto em')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent));
  ok(w+': no words cut in the picker',!fit.length,fit);
  // A tap anywhere on a choice (its picture too) picks it.
  for(const m of ['season','origin','plain']){await p.click('.bn-opt[data-bn='+m+'] .bn-pv');await p.waitForTimeout(400);
    ok(w+': tapping '+m+' sets the banner',await p.evaluate(m=>UI.banner===m&&!!document.querySelector('#sel-in .bn-opt.on[data-bn='+m+']'),m)&&new RegExp('bn-'+m).test(await cls()))}
  ok(w+': Plain offers your theme\'s colour and others',await p.evaluate(()=>!!document.querySelector('#sel-in .bn-sw.bn-th.on')&&document.querySelectorAll('#sel-in .bn-sw').length>=10));
  await p.click('.bn-sw[data-col="#2563B0"]');await p.waitForTimeout(300);
  ok(w+': a colour picked is kept and ringed',await p.evaluate(()=>UI.bannerColor==='#2563B0'&&!!document.querySelector('#sel-in .bn-sw.on[data-col="#2563B0"]')));
  const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('.bn-opt[data-bn=mine]')]);await fc.setFiles(require('path').join(__dirname,'banner-pic.jpg'));await p.waitForTimeout(1500);
  ok(w+': your picture becomes the banner',/bn-mine/.test(await cls())&&await p.evaluate(()=>{const i=document.querySelector('#vd .bn-band>img.bn-mine');return !!i&&i.naturalWidth>100}));
  ok(w+': the remove button is a neat pill',await p.evaluate(()=>{const r=document.getElementById('bn-rm').getBoundingClientRect();return r.height<56&&r.width<300}));
  // How each choice looks on the page (with the picker closed).
  const geo=()=>p.evaluate(()=>{const x=document.querySelector('#vd .bn-band'),r=x.getBoundingClientRect(),sc=x.querySelector('.sfx-wide,.bn-scene'),s=sc&&sc.getBoundingClientRect(),h=document.querySelector('#vd-in>.vd-head'),hr=h.getBoundingClientRect();
    return{w:Math.round(r.width),sw:s?Math.round(s.width):0,top:Math.round(r.top),head:getComputedStyle(h).backgroundColor,bg:getComputedStyle(x).backgroundColor,hb:Math.round(hr.bottom)}});
  await page();
  await p.evaluate(()=>bnSet('season'));await p.waitForTimeout(300);let g=await geo();
  ok(w+': the season fills the whole banner, up behind a clear bar',g.sw>=g.w-2&&g.w>=w-2&&g.top<=0&&g.head==='rgba(0, 0, 0, 0)',g);
  await p.evaluate(()=>bnSet('origin'));await p.waitForTimeout(300);g=await geo();ok(w+': the origin\'s landscape fills the banner',g.sw>=g.w-2&&g.w>=w-2,g);
  await p.evaluate(()=>bnSet('plain'));await p.waitForTimeout(300);g=await geo();ok(w+': a colour you picked paints the banner',g.bg==='rgb(37, 99, 176)',g);
  await p.evaluate(()=>{UI.bannerColor='theme';bnSet('plain')});await p.waitForTimeout(300);g=await geo();
  const acc=await p.evaluate(()=>{const e=document.createElement('i');e.style.color='color-mix(in srgb,var(--accent) 86%,#1A100A)';document.body.appendChild(e);const c=getComputedStyle(e).color;e.remove();return c});
  ok(w+': your theme\'s colour follows the accent',g.bg===acc,[g.bg,acc]);
  await p.evaluate(()=>bnSet('mine'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:30000});await page();
  ok(w+': the choice is kept',/bn-mine/.test(await cls()));
  // The same banner, its button and the season across it, on both pages; the bar over their band is clear.
  await p.evaluate(()=>bnSet('season'));
  for(const [n,f] of [['origin',"openOrigin('kenya')"],['roastery',"openRoasterNow(BEANS.find(b=>b.roaster).roaster)"]]){
    await open(f);g=await geo();const btn=await p.evaluate(()=>{return [...document.querySelectorAll('#vd .bn-band>.bn-btn,#vd .vd-head .bn-tool')].filter(x=>x.getBoundingClientRect().width>20).length===1});
    ok(w+': '+n+' has the banner, its button and the season across it',btn&&g.sw>=g.w-2&&g.w>=w-2,g);
    ok(w+': '+n+': the band runs up behind a clear bar',g.top<=0&&g.head==='rgba(0, 0, 0, 0)',g)}
  for(const [n,f] of [['coffee',`openBean(${JSON.stringify(id)})`],['coffee form',`openBeanEditorNow(${JSON.stringify(id)})`],['roastery form','openAddRoasteryNow()'],['your profile','openProfileEditor()']]){await open(f);
    ok(w+': '+n+': no banner button, which would do nothing there',await p.evaluate(()=>$('vd').open&&!document.querySelector('#vd .bn-btn,#vd .bn-tool')))}
  await page();await p.click(BB);await p.waitForTimeout(400);await p.click('#bn-rm');await p.waitForTimeout(400);
  ok(w+': removing your picture is offered and clears it',await p.evaluate(()=>!localStorage.getItem('bb-banner')&&!document.getElementById('bn-rm')));
  await p.screenshot({path:'shots/banner-'+w+'.png'});await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
