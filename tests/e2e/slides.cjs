// The change of page, as the old app moved it (slide() in app.js, bb-page in template.html, bvSlide() in beans.js): "I love this animation and
// transition from the old app. Can we use these instead of the ones that are here now? But with the amazing performance and no stuttering" (the
// owner, Dec 31). A tab glides the last stretch in from the side of the tab you tapped; a page inside a section, and a sheet that fills the screen,
// slides in from the right over what you were on; back, it slides away to the right.
// Held half way on every page and sheet: it goes the right way, each page moves as one piece (nothing in it shifts on its own), it's solid, and it's
// the page on top. Then: it ends where it stays, nothing is left behind, a touch on the page you're leaving presses nothing there,
// and reduced motion has none of it.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)process.exitCode=1};
const open=async rm=>{const c=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:rm?'reduce':'no-preference'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seedbig.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(2500);
  await p.evaluate(()=>{const W=innerWidth,view=()=>document.querySelector('#beans .bview:not([hidden])');
    // What you see on it: headings, cards, buttons and pictures, by element. Not the Top 5 podium, whose steps rise and coffees drop as an
    // entrance of their own, nor a number that ticked meanwhile (the countdown on Championships).
    const spots=r=>[...r.querySelectorAll('h2,h3,b,button,svg,article,input')].filter(e=>e.checkVisibility()&&!e.closest('.t5-col')).map(e=>[e,e.getBoundingClientRect(),e.textContent]).filter(([,q])=>q.height&&q.bottom>8&&q.top<innerHeight-8).slice(0,60);
    const shift=(l,x)=>l.filter(([e,,t])=>e.isConnected&&e.textContent===t).filter(([e,q])=>{const n=e.getBoundingClientRect();return Math.abs(n.top-q.top)>1.5||Math.abs(q.left-n.left-x)>1.5||Math.abs(n.width-q.width)>1.5}).map(([e,q])=>(e.id||e.className.baseVal||e.className||e.tagName)+' '+e.textContent.trim().slice(0,18)+' '+[q.left-e.getBoundingClientRect().left-x,q.top-e.getBoundingClientRect().top].map(Math.round));
    const moves=()=>document.getAnimations().filter(a=>a.effect&&a.effect.target.matches('main>section,.bview,dialog,#pg-paper')&&(!a.animationName&&!a.transitionProperty||/^bb-page/.test(a.animationName)));
    window.HALF=js=>new Promise(res=>{(0,eval)(js);let n=0;const look=()=>{const l=moves();if(!l.some(a=>a.playState==='running'))return ++n>90?res({none:1}):requestAnimationFrame(look); // (it waits a few frames until it's drawn)
      l.forEach(a=>{a.pause();a.currentTime=a.effect.getTiming().duration*.4});const d=openDialogs(1).pop(),now=d||curSec(),on=l.some(a=>a.effect.target===now)?now:view(),was=document.querySelector('.going');
      const x=e=>Math.round(new DOMMatrix(getComputedStyle(e).transform).m41+(parseFloat(getComputedStyle(e).translate)||0)*(e===d?e.offsetWidth/100:1)),op=e=>+getComputedStyle(e).opacity;
      const h={id:on.id,x:x(on),op:op(on),was:was&&x(was),wop:was&&op(was),top:null};
      // Which page is on top where the two overlap: the one coming in as you go in, the one leaving as you come back.
      if(was){const X=Math.max(h.x,h.was)+40,e=document.elementsFromPoint(Math.min(X,W-6),innerHeight*.45).find(e=>e.closest('main>section'));h.top=e&&e.closest('main>section')===on?'new':'old'}
      window.L=l;window.ON=on;window.NU=[spots(on),h.x];res(h)};requestAnimationFrame(look)});
    window.LAND=async()=>{L.forEach(a=>a.play());const t0=performance.now();const on=()=>moves().filter(a=>a.playState!=='finished').length;while(performance.now()-t0<2500&&(on()||document.querySelector('.going,.dlg-mv,.dlg-pre')))await new Promise(r=>setTimeout(r,40));
      return {m:shift(...NU),left:document.querySelectorAll('.going,.dlg-mv,.dlg-pre').length+on(),pad:[...document.querySelectorAll('main>section,.bview,main>section>*')].filter(e=>['padding','top','left','margin-top','z-index'].some(k=>e.style.getPropertyPriority(k)||k==='z-index'&&e.style.zIndex)).map(e=>e.id||e.className)}}});return p};
const p=await open(false),bad={none:[],way:[],piece:[],solid:[],top:[],left:[]};
const V=i=>"document.querySelectorAll('#bg-views button')["+i+"].click()",T=t=>"showTab('"+t+"')";
// What each should do: R/L a tab from the right or the left, r/l a view of Beans, in: over the page you were on, s: a sheet, back: away again.
const G=[['Recipes',T('recipes'),'R'],['a recipe','openRecipe(0)','s'],['Beans',T('beans'),'R'],['a coffee','openBean(BEANS[1].id)','s'],['Brew log',V(1),'r'],['Roastery',V(2),'r'],['Passport',V(3),'r'],['Top 5',V(4),'r'],['Coffees',V(0),'l'],
  ['Explore',T('explore'),'R'],['Varieties',T('variety'),'in'],['a variety','openVariety(V[0].id)','s'],['Settings',T('settings'),'R'],['Gear and dials',T('gear'),'in'],['Origins map',T('map'),'L'],['Processes',T('process'),'in'],['Championships',T('champs'),'in'],['a champion','openChamp(CHAMPS[0])','s'],['The story of coffee',T('history'),'in'],
  ['From seed to cup',T('flow'),'in'],['Flavour wheel',T('wheel'),'in'],['Coffee words',T('words'),'in'],['Techniques',T('tech'),'in'],['Brew',T('dial'),'L'],['the timer','openTimer(2)','s'],['Log a brew','openLogForm(false)','s'],['your profile','openMe()','s'],['Trophies','openTrophies()','s'],['an origin',"openOrigin('ethiopia')",'s'],['a roastery','openRoaster(BEANS[1].roaster)','s']];
const step=async(n,js,k)=>{const h=await p.evaluate(a=>HALF(a),js);if(h.none){bad.none.push(n);return}
  const way={R:h.x>0&&h.x<65&&h.was===null,L:h.x<0&&h.x>-65&&h.was===null,r:h.x>0&&h.x<15,l:h.x<0&&h.x>-15,s:h.x>0&&h.x<460,in:h.x>0&&h.x<460&&h.was<0&&h.was>-85,back:h.x<0&&h.x>-85&&h.was>0&&h.was<460}[k];
  if(!way)bad.way.push([n,k,h.x,h.was]);if(k!=='r'&&k!=='l'&&h.op!==1||h.wop&&h.wop!==1)bad.solid.push([n,h.op,h.wop]);if(h.top&&h.top!==(k==='back'?'old':'new'))bad.top.push([n,h.top]);
  const e=await p.evaluate(()=>LAND());if(e.m.length)bad.piece.push([n,e.m.length,...e.m.slice(0,2)]);if(e.left||e.pad.length)bad.left.push([n,e.left,e.pad]);
  if(k==='s'){await p.evaluate(()=>openDialogs(1).reverse().forEach(d=>d.close()));await p.waitForTimeout(400)}};
for(const g of G)await step(...g);
// Scrolled down, both ways, and a swipe back: the page goes on from where your finger left it.
await p.evaluate(()=>showTab('explore'));await p.waitForTimeout(500);await p.evaluate(()=>scrollTo(0,300));await p.waitForTimeout(200);await step('Processes, from Explore scrolled down',T('process'),'in');
await p.evaluate(()=>scrollTo(0,500));await p.waitForTimeout(200);await step('back to Explore','history.back();showTab("explore",true)','back');
await p.evaluate(()=>showTab('process'));await p.waitForTimeout(700);await p.evaluate(()=>{bbBackStart('left');bbBackMove(.5);bbBackMove(1)});await p.waitForTimeout(100);await step('swipe back to Explore','bbBack()','back');
ok('every page and sheet slides in ('+(G.length+3)+')',!bad.none.length,bad.none);ok('from the side it should, the old app\'s way',!bad.way.length,bad.way);ok('each moves as one piece and ends where it stays',!bad.piece.length,bad.piece);
ok('both pages are solid, never faded',!bad.solid.length,bad.solid);ok('in, the new page is on top; back, the one leaving is',!bad.top.length,bad.top);ok('nothing is left behind',!bad.left.length,bad.left);
// A sheet slides away to the right as it closes.
await p.evaluate(()=>openBean(BEANS[1].id));await p.waitForTimeout(900);const out=await p.evaluate(()=>new Promise(r=>{const d=$('vd'),l=[],t0=performance.now(),f=()=>{const t=getComputedStyle(d).translate;l.push(t==='none'?0:parseFloat(t));performance.now()-t0<600?requestAnimationFrame(f):r(l)};d.close();f()}));
ok('a coffee slides away to the right as it closes',Math.max(...out)>60&&out.every(x=>x>=0),out.filter(x=>x).slice(0,12));
// A touch on the page you're leaving presses nothing there, going in (it's underneath) or back (it's on top); back, it finishes the change at once.
await p.evaluate(()=>{window.PR=[];for(const s of ['settings','gear'])$(s).addEventListener('click',e=>PR.push(s+' '+e.target.className),true);showTab('settings')});await p.waitForTimeout(700);
const tap=async js=>{await p.evaluate(a=>HALF(a),js);const on=await p.evaluate(()=>{L.forEach(a=>a.currentTime=20);const e=document.elementFromPoint(40,innerHeight*.5);return !!(e&&e.closest('.going'))});await p.touchscreen.tap(40,457);await p.waitForTimeout(80);const r=await p.evaluate(()=>[PR.splice(0).join("|"),document.querySelectorAll('.going').length,curSec().id]);await p.evaluate(()=>LAND());return [on,...r]};
const tin=await tap("showTab('gear')"),tout=await tap("showTab('settings',true)");
ok('a touch on the page you are leaving presses nothing on it',!tin[1]&&tin[3]==='gear'&&!tout[1]&&tout[3]==='settings',[tin,tout]);ok('back, that touch finishes the change',tout[0]&&!tout[2],tout);
// The paper under the page on top is one sheet the size of the screen, moving with it and gone after: on the page itself (as tall as the page), the phone
// drew the whole screen again each time the page grew or shrank.
const pap=[];for(const js of ["showTab('gear')","showTab('settings',true)"]){await p.evaluate(a=>HALF(a),js);pap.push(await p.evaluate(()=>{const e=$('pg-paper'),q=e.getBoundingClientRect(),top=document.querySelector('.going')&&getComputedStyle(document.querySelector('.going')).zIndex==='14'?document.querySelector('.going'):curSec(),x=s=>Math.round(new DOMMatrix(getComputedStyle(s).transform).e);return [q.top<=0&&q.bottom>=innerHeight-1&&q.width>=innerWidth-1,x(e)===x(top)&&x(e)>0]}));await p.evaluate(()=>LAND())}
const own=await p.evaluate(()=>[getComputedStyle($('pg-paper')).display,getComputedStyle(curSec(),'::before').content]);ok('one page passes over another on a sheet of paper that covers the screen and goes after',pap.flat().every(Boolean)&&own[0]==='none'&&own[1]==='none',[pap,own]);
const q=await open(true);const rm=await q.evaluate(async()=>{const r=[];for(const t of ['recipes','explore','variety','dial']){showTab(t);await new Promise(f=>setTimeout(f,60));r.push(document.querySelectorAll('.going').length+curSec().getAnimations().length)}openBean(BEANS[0].id);await new Promise(f=>setTimeout(f,120));r.push($('vd').getAnimations().filter(a=>a.effect.getComputedTiming().duration>50).length);return r});ok('with reduced motion pages change at once',rm.every(x=>!x),rm);
ok('no errors',!errs.length,errs);await b.close()})();
