// Pages inside a section move simply: opening one, the page you were on goes at once and the new one fades in rising a
// little; back, the page you leave goes at once and the one beneath fades in (no two pages moving across the screen). The back button shrinks away when there's nowhere to go back to, the back button shrinks away when there's nowhere to go back to, and a process path folds away. Each
// leaves nothing behind once done.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(2500);
await p.click('.bottomnav [data-bn="beans"]');await p.waitForTimeout(700);await p.click('.bottomnav [data-bn="explore"]');await p.waitForTimeout(700);
// The page being left is recorded the moment it starts to slide (looking after the tap missed it on a busy machine).
await p.evaluate(()=>{window.__navout=null;const mo=new MutationObserver(()=>{const o=document.querySelector('main section.nav-out');if(o&&!window.__navout){window.__navout={out:o.id,anim:getComputedStyle(o).animationName};mo.disconnect()}});mo.observe(document.querySelector('main'),{attributes:true,subtree:true,attributeFilter:['class']})});
await p.click('#explore .hubgrid button >> nth=0');
await p.waitForFunction(()=>!!window.__navout,null,{timeout:2000}).catch(()=>{});
const op=await p.evaluate(()=>window.__navout||{out:null,anim:null});
const opIn=await p.evaluate(()=>getComputedStyle(document.querySelector('main section.on')).animationName);
ok('opening a page: the one you were on goes at once, the new one fades in',op.out==='explore'&&op.anim==='none'&&opIn==='page-in',{op,opIn});await p.waitForTimeout(840);const sub=await p.evaluate(()=>document.querySelector('main section.on').id);
await p.click('#ab-back');await p.waitForTimeout(60);
const mid=await p.evaluate(()=>{const o=document.querySelector('main section.nav-out'),on=document.querySelector('main section.on');return {out:o&&o.id,on:on.id,anim:o&&getComputedStyle(o).animationName,hid:!!o&&getComputedStyle(o).visibility==='hidden',inAnim:getComputedStyle(on).animationName}});
ok('back from a page inside a section: it goes at once and the page beneath fades in',mid.out===sub&&mid.on==='explore'&&mid.hid&&mid.inAnim==='page-back',mid);
await p.waitForTimeout(500);
ok('and leaves nothing behind',await p.evaluate(s=>!document.querySelector('.nav-out')&&!$(s).getAttribute('style'),sub));
// The back button: shown with somewhere to go back to, and gone at once when there isn't (the greeting takes its place
// straight away).
await p.evaluate(()=>{NAVD=1;setBack(true)});ok('back button shows',await p.evaluate(()=>!$('ab-back').hidden));
await p.evaluate(()=>setBack(false));const bb=await p.evaluate(()=>({out:$('ab-back').classList.contains('out'),hidden:$('ab-back').hidden}));
ok('back button goes at once',!bb.out&&bb.hidden,bb);await p.waitForTimeout(260);
ok('then hides',await p.evaluate(()=>$('ab-back').hidden&&!$('ab-back').classList.contains('out')));
// A process path folds away when its button is tapped again.
await p.evaluate(()=>goTab('flow'));await p.waitForTimeout(700);
const has=await p.evaluate(()=>!!document.querySelector('.fbr'));
if(has){await p.click('.fbr >> nth=0');await p.waitForTimeout(300);ok('a process path opens',await p.evaluate(()=>!!document.querySelector('.fbx')));
  await p.click('.fbr >> nth=0');ok('it folds away',await p.evaluate(()=>{const x=document.querySelector('.fbx');return !!x&&x.classList.contains('out')}));
  await p.waitForTimeout(300);ok('and is gone',await p.evaluate(()=>!document.querySelector('.fbx')))}
else ok('flow page has process paths',false);
// Back returns to the same spot on the page you came from (it jumped up as the closing page slid away).
await p.click('.bottomnav [data-bn="explore"]');await p.waitForTimeout(800);await p.evaluate(()=>scrollTo(0,500));await p.waitForTimeout(300);
const y0=await p.evaluate(()=>scrollY);await p.evaluate(()=>document.querySelector('#explore .hubgrid button').click());await p.waitForTimeout(900);await p.click('#ab-back');await p.waitForTimeout(1000);
ok('back returns to the same spot',Math.abs(await p.evaluate(()=>scrollY)-y0)<3,[y0,await p.evaluate(()=>scrollY)]);
// A sheet opened afresh starts at its top, wherever the last one was left.
await p.click('.bottomnav [data-bn="beans"]');await p.waitForTimeout(800);await p.evaluate(()=>openBean(BEANS[0].id));await p.waitForTimeout(600);
await p.evaluate(()=>$('vd').scrollTop=600);await p.evaluate(()=>$('vd').close());await p.waitForTimeout(600);await p.evaluate(()=>openBean(BEANS[1].id));await p.waitForTimeout(300);
ok('the next coffee opens at its top',await p.evaluate(()=>$('vd').scrollTop)===0,await p.evaluate(()=>$('vd').scrollTop));
ok('no page errors',!errs.length,errs);await b.close()})();
