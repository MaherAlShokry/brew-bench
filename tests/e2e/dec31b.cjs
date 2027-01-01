// Dec 31, second round (#506-#511). A brew's length is one number everywhere; Coffee and Water stop at their ends; a held − or +
// keeps going; a bag note the wheel names by one of its words counts; and at 200% text no word is cut, split or off the screen.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const page=async(w,big)=>{const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(big=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme','light');window.__buzz=[];navigator.vibrate=v=>(window.__buzz.push(v),true);
    if(big)document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='html{font-size:200%!important}';document.head.appendChild(s)})},big);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK&&typeof openBean==='function');await p.waitForTimeout(600);return p};
{const p=await page(412);
  // #506: the Start button's time is the timer's, and a brew made as written is on time.
  const t=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),i=RECIPES.findIndex(r=>r.name==='Tetsu Kasuya 4:6');goTab('dial');useBean(BEANS[0]);S.brewer='v60';S.rec=i;tune();render();await w(500);
    const foot=(/\d+:\d\d/.exec($('d-recipe').textContent.slice($('d-recipe').textContent.indexOf('Start brewing')))||[])[0],dp=dialPlan();
    const off=RECIPES.filter(r=>{const m=rmeta(r).time;return m!=null&&m!==clockTotal(r.steps)}).map(r=>r.name);
    return{foot,timer:mmss(clockTotal(dp.steps)),last:dp.steps[dp.steps.length-1],off}});
  ok('Tetsu Kasuya 4:6: the Start button and the timer say the same time, the last step’s',t.foot===t.timer&&t.last.startsWith(t.timer),t);ok('every recipe’s time in the list is the timer’s',!t.off.length,t.off);
  // #507: at an end the button is off, and a typed amount past it leaves nothing behind.
  const L=await p.evaluate(()=>{const o={},st=()=>['d-dminus','d-dplus','d-wminus','d-wplus'].map(i=>+$(i).disabled).join('');const set=(id,v)=>{$(id).value=v;$(id).onchange({target:$(id)})};
    S.wfix=null;S.dose=120;tune();render();o.hi=st();o.hiD=S.dose;S.dose=3;tune();render();o.lo=st();o.dim=['d-dminus','d-dplus'].map(i=>+getComputedStyle($(i)).opacity);S.dose=18;tune();render();o.mid=st();
    set('i-water',5);o.few=[S.dose,S.wfix===null||Math.abs(S.wfix/S.ratio-S.dose)<.06];set('i-water',9000);o.many=[S.dose,S.wfix===null||Math.abs(S.wfix/S.ratio-S.dose)<.06];S.wfix=null;S.dose=18;tune();render();return o});
  ok('Coffee and Water: − is off at 3 g, + at 120 g, both on between',L.hi==='0101'&&L.lo==='1010'&&L.mid==='0000',L);ok('the one that is off looks it',L.dim[0]<.5&&L.dim[1]===1,L.dim);ok('water typed past an end stops at what the coffee allows',L.few[1]&&L.many[1],L);
  // #508: held, a − or + keeps going; a tap is one step.
  const cdp=await p.context().newCDPSession(p),touch=async(sel,ms)=>{const r=await p.evaluate(s=>{const e=document.querySelector(s);e.scrollIntoView({block:'center',behavior:'instant'});const q=e.getBoundingClientRect();return{x:q.x+q.width/2,y:q.y+q.height/2}},sel);await p.waitForTimeout(250);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[r]});await p.waitForTimeout(ms);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(350)};
  await p.evaluate(()=>{$('d-dplus').closest('details').open=true});
  for(const [n,sel,val] of [['Tune it, grind','#dknobs [data-kstep="1"]','S.setting'],['Coffee','#d-dplus','S.dose']]){
    const v=()=>p.evaluate(val),a=await v();await touch(sel,60);const one=await v();await touch(sel,1500);const held=await v();await p.waitForTimeout(400);const after=await v();
    const d1=Math.abs(one-a),dh=Math.abs(held-one);ok(n+': a tap is one step, a hold of 1.5 s more than three, and it stops on lifting',d1>0&&dh>3*d1-1e-6&&after===held,{a,one,held,after})}
  // #510: "Mandarin orange" is Mandarin; a note the wheel doesn't have isn't held against you.
  const N=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),B=BEANS[0],lf=n=>FW.leaves.find(x=>x.n===n).id;LOG=LOG.filter(l=>!(l.beanId===B.id||l.snap&&l.snap.bean&&l.snap.bean.id===B.id));
    LOG.unshift({id:'q1',beanId:B.id,bean:B.name,date:Date.now(),stars:4,fl:[[lf('Mandarin'),3],[lf('Peach'),2]],snap:{bean:{id:B.id,name:B.name}}});
    const look=f=>{B.flavours=f;const d=document.createElement('div');d.innerHTML=cupsVsBag(B);return[d.querySelector('.cv3-h b').textContent,d.querySelector('.cv3-h span').textContent,[...d.querySelectorAll('.bd-nc')][0].innerText||[...d.querySelectorAll('.bd-nc')][0].textContent,!!d.querySelector('.bd-sh2')]};
    return{two:look('Mandarin orange, peaches'),half:look('Mandarin orange, Jasmine'),odd:look('Peach, Zorblax')}});
  ok('cups vs the bag: "Mandarin orange, peaches" is 2 of 2, nothing extra',N.two[0]==='2 of 2 on the bag'&&!N.two[3]&&!/Not/.test(N.two[2]),N);ok('…1 of 2 is some of it, not most',N.half[0]==='1 of 2 on the bag'&&/some of it/.test(N.half[1]),N.half);
  ok('…and a note the wheel doesn’t have says so and isn’t counted',N.odd[0]==='1 of 1 on the bag'&&/Not on the wheel/.test(N.odd[2]),N.odd);
  ok('no page errors',!p.errs.length,p.errs);await p.context().close()}
// #509, #511: 200% text.
await Promise.all([320,360].map(async w=>{const p=await page(w,true);
  await p.evaluate(()=>{const B=BEANS[0];B.flavours='Jasmine, Mandarin orange, Peach';const r=RECIPES.findIndex(x=>x.name==='Tetsu Kasuya 4:6'),L=LOG[0];LOG.unshift({...L,id:'t200a',beanId:B.id,bean:B.name,stars:5,date:Date.now(),snap:{...(L.snap||{}),bean:{id:B.id,name:B.name},b:'v60',g:'zp6',c:52,dose:18,water:300,t:93,ra:16.7,rec:r}})});
  for(const [n,js] of [['Brew',"goTab('dial');useBean(BEANS[0]);S.rec=RECIPES.findIndex(x=>x.name==='Tetsu Kasuya 4:6');tune();S.setting-=7;render()"],['coffee','openBean(BEANS[0].id)'],['Top 5',"goTab('beans');BVIEW='top3';renderBeanViews()"],['Gear',"goTab('gear')"],['Settings',"goTab('settings')"],['profile','openMe()']]){
    await p.evaluate(js=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());(0,eval)(js)},js);await p.waitForTimeout(1200);
    const bad=await p.evaluate(()=>{const W=document.documentElement.clientWidth,root=document.querySelector('dialog[open]')||document.body,out=[],pg=(document.querySelector('dialog[open]')||document.scrollingElement);if(pg.scrollWidth>pg.clientWidth+1&&!/hidden|clip/.test(getComputedStyle(pg).overflowX))out.push('page scrolls sideways '+pg.scrollWidth);
      const tw=document.createTreeWalker(root,4);for(let t;t=tw.nextNode();){const s=t.nodeValue.trim(),e=t.parentElement;if(!s||!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})||e.closest('.sr,.vh,svg,[aria-hidden=true]'))continue;let strip=false,h=false;for(let a=e;a&&a!==root;a=a.parentElement){const c=getComputedStyle(a);if(/auto|scroll/.test(c.overflowX))strip=true;if(c.position==='fixed'||a.offsetHeight<3)h=true}if(strip)continue;
        const r=document.createRange();r.selectNodeContents(t);const q=[...r.getClientRects()].filter(x=>x.width>2);if(q.some(x=>x.right>W+1&&x.left<W||x.left<-1&&x.right>0))out.push('off screen: '+s.slice(0,30));
        if(!h)for(const m of t.nodeValue.matchAll(/[\p{L}\d]{4,}/gu)){r.setStart(t,m.index);r.setEnd(t,m.index+m[0].length);if(new Set([...r.getClientRects()].filter(x=>x.width>1).map(x=>Math.round(x.top/6))).size>1)out.push('split: '+m[0])}}
      return[...new Set(out)]});
    ok(n+' at 200% text, '+w+' px: no sideways scroll, no word off the screen or split',!bad.length,bad)}
  ok('no page errors, '+w,!p.errs.length,p.errs);await p.context().close()}));
await b.close()})();
