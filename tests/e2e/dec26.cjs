// The Dec 26 redesigns (#452-#455, #471, #480), in numbers: what each promised, light and dark, on the narrowest phone
// and a usual one. Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const [theme,w] of [['light',360],['dark',320]]){const T=theme+' '+w+': ';
  const c=await b.newContext({viewport:{width:w,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t)},theme);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
  // #453 Tune it: the tiles' − and + are 44px targets with names, and they change the value.
  await p.evaluate(()=>goTab('dial'));await p.waitForTimeout(700);
  const k=await p.evaluate(()=>{const B=[...document.querySelectorAll('#dknobs .kpm button')];
    return{n:B.length,small:B.filter(x=>{const r=x.getBoundingClientRect();return r.height<43.5||r.width<43.5}).length,unnamed:B.filter(x=>!x.getAttribute('aria-label')).length}});
  const knob=p.locator('#dknobs .knob[data-k=temp]');k.was=await knob.locator('b').textContent();await knob.locator('[data-kstep="1"]').tap();
  k.changed=await p.waitForFunction(a=>document.querySelector('#dknobs .knob[data-k=temp] b').textContent!==a,k.was,{timeout:4000}).then(()=>true,()=>false);
  ok(T+'Tune it: every − and + is a 44px target with a name, and + changes the value',k.n>=6&&!k.small&&!k.unnamed&&k.changed,k);
  // #454 What did you taste?: Clear all is there only with notes picked, empties them, and Undo brings them back.
  await p.evaluate(()=>openNotesPicker(null,{pre:FW.all.filter(n=>n.leaf).slice(0,3).map(n=>[n.id,2]),done:()=>{}}));await p.waitForSelector('#fl-sel .fl-selrow');await p.waitForTimeout(500);
  const rows=()=>p.evaluate(()=>({n:document.querySelectorAll('#fl-sel .fl-selrow').length,clear:!!$('fl-clear').offsetParent,count:$('fl-n').textContent}));
  const n0=await rows();await p.evaluate(()=>$('fl-clear').click());const n1=await rows();
  await p.evaluate(()=>[...document.querySelectorAll('#toast button')].find(x=>/undo/i.test(x.textContent)).click());const n2=await rows();
  ok(T+'What did you taste?: Clear all empties the notes, hides itself, and Undo brings them back',n0.n===3&&n0.clear&&n0.count==='3'&&n1.n===0&&!n1.clear&&n2.n===3&&n2.clear,[n0,n1,n2]);
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(400);
  // #455 The foot of a coffee's page: one card, everything in it on two even columns, every - and + one height and every button one height.
  await p.evaluate(()=>openBean(BEANS.find(b=>b.shelf).id));await p.waitForSelector('#vd .bm3');await p.waitForTimeout(700);
  const m=await p.evaluate(()=>{const C=[...document.querySelectorAll('#vd .bm3')],d=C[0],box=d.getBoundingClientRect(),R=[...d.querySelectorAll('.bm3-r')].filter(x=>x.offsetParent),q=e=>e.getBoundingClientRect(),
    k=R.flatMap(r=>[...r.children].filter(e=>e.offsetParent&&!e.matches('.bm3-w'))),u=f=>[...new Set(k.map(e=>Math.round(f(q(e)))))];
    return{cards:C.length,rows:R.length,left:u(r=>r.left),right:u(r=>r.right),tall:['.bm3-s button','.bm3-b'].map(s=>[...new Set([...d.querySelectorAll(s)].filter(e=>e.offsetParent).map(e=>Math.round(q(e).height)))]),
      small:[...d.querySelectorAll('.bm3-s button')].filter(e=>q(e).width<44||q(e).height<44).length,out:[...d.querySelectorAll('button')].filter(e=>e.offsetParent&&q(e).right>box.right+1).length}});
  ok(T+'coffee page foot: one card on two even columns, its - and + all 44px high and its buttons all 48px, nothing past its edge',m.cards===1&&m.rows>=3&&m.left.length===2&&m.right.length===2&&JSON.stringify(m.tall)==='[[44],[48]]'&&!m.small&&!m.out,m);
  await p.evaluate(()=>$('vd').close());await p.waitForTimeout(400);
  // #452 Advent, scrolled: the bar shows the box's photo whole beside its name (the heading box used to cut its foot off).
  await p.evaluate(async()=>{const cv=document.createElement('canvas');cv.width=600;cv.height=500;cv.getContext('2d').fillRect(0,0,600,500);await BIMG.put('dcal',cv.toDataURL('image/jpeg'));
    CALS.push({id:'dcal',name:'The Long Winter Coffee Advent Calendar Company',roaster:'R',year:2026,n:24,g:50,img:true});BEANS.slice(0,4).forEach((b,i)=>{b.cal={id:'dcal',d:i+1};b.rating=4});openCal('dcal')});
  await p.waitForTimeout(900);await p.evaluate(()=>{$('vd').scrollTop=700});await p.waitForSelector('#vd .ab-head.ab-past',{timeout:4000}).catch(()=>{});await p.waitForTimeout(400);
  const h=await p.evaluate(()=>{const H=document.querySelector('#vd .ab-head'),t=H.querySelector('h2'),i=t.querySelector('.ab-hpic'),b=i&&i.getBoundingClientRect(),c=t.getBoundingClientRect(),x=H.querySelector('.vd-close')||$('vd-x');return i?{past:H.classList.contains('ab-past'),w:b.width,h:b.height,cut:Math.max(0,b.bottom-c.bottom,c.top-b.top),gap:Math.round(x.getBoundingClientRect().left-c.right),bar:Math.round(H.getBoundingClientRect().height)}:null});
  ok(T+'Advent, scrolled: the photo is a whole circle in a 68px bar, the name clear of ×',h&&h.past&&h.w===36&&h.h===36&&h.cut<.5&&h.gap>=0&&h.bar===68,h);
  await p.evaluate(()=>$('vd').close());await p.waitForTimeout(400);
  // #471 Origins: two whole cards and a peek of the third; the tree in a window that pans, its headings staying on top.
  await p.evaluate(()=>goTab('map'));await p.waitForTimeout(900);
  const o=await p.evaluate(()=>{const r=[...document.querySelectorAll('#map .orow')].find(x=>x.children.length>2),R=r.getBoundingClientRect(),V=innerWidth;const q=[...r.children].slice(0,3).map(x=>x.getBoundingClientRect());return{whole:q.filter(x=>x.left>=-1&&x.right<=V+1).length,peek:Math.round(V-q[2].left),side:document.documentElement.scrollWidth-V}});
  ok(T+'Origins: two whole cards and a peek of the next, the page no wider than the phone',o.whole===2&&o.peek>=8&&o.peek<=60&&o.side<=1,o);
  await p.evaluate(()=>goTab('history'));await p.waitForSelector('#history .treebox .tgen');await p.waitForTimeout(700);
  const t=await p.evaluate(async()=>{const x=document.querySelector('#history .treebox'),g=x.querySelector('.tgen'),h=x.clientHeight,top=()=>Math.round(g.getBoundingClientRect().top-x.getBoundingClientRect().top),a=top();x.scrollTop=300;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return{h,all:x.scrollHeight,a,b:top(),moved:x.scrollTop}});
  ok(T+'family tree: a window of at most 460px that pans, its headings staying at the top',t.h<=461&&t.all>t.h+200&&t.moved===300&&Math.abs(t.a-t.b)<=1,t);
  // #480 One colour for a rating, everywhere it's shown.
  const g=await p.evaluate(async()=>{const S=new Set(),see=r=>r.querySelectorAll('.bcl-rt,.yb-rt,.bcc-rate').forEach(e=>{if(e.offsetParent)S.add(getComputedStyle(e).backgroundColor)});goTab('beans');for(const v of ['coffees','roasteries']){bvStep(BVIEW,v);BVIEW=v;BDIRTY.add(v);renderBeanViews();await new Promise(r=>setTimeout(r,500));see(document.querySelector('#bv-'+v))}return [...S]});
  ok(T+'rating badges share one honey',g.length===1&&g[0]==='rgb(226, 184, 102)',g);
  ok(T+'no page errors',!errs.length,errs);await c.close()}
await b.close()})();
