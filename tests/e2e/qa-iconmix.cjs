// QA (#457 kind 5, line icons beside solid ones), light and dark:
//  1. Brew page, Tune it: "Grinder scales" has a solid gauge (SXI, filled disc) but its neighbour "Grind settings" has the
//     sliders icon drawn as two stroked rails with small ringed knobs (src/template.html:12421 swapped for SXI.sliders,
//     src/app.js:7314: S('M3.5 7.5h17 M3.5 16.5h17',2) is a 2px stroke), so the pair reads as one solid and one line icon.
//  2. Beans > Passport: the cover's emblem (PP_GLOBE in .pp-em, src/beans.js:1735) is a line globe, beside the solid share
//     button in the same header and under the solid globe of the Passport tab in the view strip just above it.
// An icon counts as "line" when its biggest drawn shape is stroke only, "solid" when it is filled.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const theme of ['light','dark']){const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t)},theme);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof goTab==='function'&&window.BEANS_OK);await p.waitForTimeout(800);
  await p.evaluate(()=>{window.QSTYLE=sel=>{const s=document.querySelector(sel);if(!s)return null;let best=null,area=-1;
    for(const sh of s.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse')){const k=getComputedStyle(sh);if(k.display==='none')continue;let bb;try{bb=sh.getBBox()}catch(e){continue}
      const filled=k.fill!=='none'&&+k.fillOpacity>.3&&!/rgba\([^)]*, 0\)/.test(k.fill),stroked=k.stroke!=='none'&&parseFloat(k.strokeWidth)>0;if(!filled&&!stroked)continue;
      const a=Math.max(bb.width,1)*Math.max(bb.height,1);if(a>area){area=a;best=filled?'solid':'line'}}return best}});
  // 1. Brew page: Grinder scales | Grind settings
  await p.evaluate(()=>{goTab('dial');for(const d of document.querySelectorAll('#dial details.dstep'))d.open=true});await p.waitForTimeout(500);
  const a=await p.evaluate(()=>{const l=[...document.querySelectorAll('#dial .linkbtn')];return l.map((e,i)=>{e.setAttribute('data-qa','lk'+i);return {t:e.textContent.trim(),style:QSTYLE('[data-qa="lk'+i+'"] svg')}})});
  ok(theme+': Brew page, Grinder scales and Grind settings use the same icon style',a.length===2&&a[0].style===a[1].style,a);
  await p.locator('#dial .linkbtn').first().evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(300);
  await p.locator('#dial .linkbtn').first().evaluate(e=>e.parentElement.parentElement.setAttribute('data-qa','lkrow'));await p.locator('[data-qa="lkrow"]').screenshot({path:'qa-iconmix-tune-'+theme+'.png'});
  // 2. Passport cover
  await p.evaluate(()=>{goTab('beans');document.querySelector('#bg-views [data-v="passport"]').click()});await p.waitForSelector('#beans .pp-h .pp-em svg');await p.waitForTimeout(500);
  const pp=await p.evaluate(()=>({emblem:QSTYLE('#beans .pp-h .pp-em svg'),share:QSTYLE('#beans .pp-h .pp-share2 svg'),tab:QSTYLE('#bg-views [data-v="passport"] svg')}));
  ok(theme+': Passport cover, the globe emblem matches the solid share button and Passport tab icon',pp.emblem===pp.share&&pp.emblem===pp.tab,pp);
  await p.locator('#beans .pp-h').screenshot({path:'qa-iconmix-passport-'+theme+'.png'});
  ok(theme+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
