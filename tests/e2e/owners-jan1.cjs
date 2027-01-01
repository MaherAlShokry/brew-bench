// The owner's list of Jan 1: the valve badge readable in every look, flags shown whole, the wheel's names inside their petals, the Top 5
// picker (pick, swap, clear, mentions, save), a recipe's numbers said once, the Edit coffee page (every value shown, nothing cut, easy to
// tap, blends), All brews opening the list itself, and no cream or honey left in the winter and spring looks.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const page=async(season,theme,w=360)=>{const c=await b.newContext({viewport:{width:w,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(([s,t])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t);if(s)localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season:s}))},[season,theme]);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openBean==='function'&&window.BEANS_OK);await p.waitForTimeout(700);
  await p.evaluate(()=>{const C=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    const paint=L=>{C.clearRect(0,0,1,1);for(const c of L){C.fillStyle=c;C.fillRect(0,0,1,1)}return[...C.getImageData(0,0,1,1).data]},lum=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
    window.qPaint=paint;window.qCon=e=>{const L=[];for(let k=e;k;k=k.parentElement)L.unshift(getComputedStyle(k).backgroundColor);const a=lum(paint(L)),d=lum(paint([...L,getComputedStyle(e).color]));return +((Math.max(a,d)+.05)/(Math.min(a,d)+.05)).toFixed(1)};
    window.qShut=()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close());
    window.qCut=root=>[...root.querySelectorAll('*')].filter(e=>e.checkVisibility()&&[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflowX==='hidden'&&e.clientWidth>2&&!e.closest('.vh,.dw-t')).map(e=>(e.className||e.tagName)+': '+e.textContent.trim().slice(0,30))});
  return p};
const end=async(p,n)=>{ok(n+': no page errors',!p.errs.length,p.errs);await p.context().close()};
const JOBS=[
...[['winter','light'],['winter','dark'],['spring','dark'],['summer','light'],['autumn','dark'],['','light'],['','dark']].map(([s,t])=>async()=>{const n='Timer, '+(s||'house')+' '+t,p=await page(s,t);
  await p.evaluate(()=>openTimer(RECIPES.findIndex(r=>r.b==='sw')));await p.waitForTimeout(700);
  for(const st of ['open','closed']){const c=await p.evaluate(s=>{const e=$('tm-valve');e.className='tm-vchip '+s;e.hidden=false;e.innerHTML=VALVE_SVG(s==='open')+'Valve '+s;return new Promise(r=>setTimeout(()=>r(qCon(e)),250))},st);ok(n+': "Valve '+st+'" reads clearly (at least 4.5)',c>=4.5,c)}await end(p,n)}),
async()=>{const p=await page('winter','light'),n='Flags';
  for(const [w,js] of [['the Origins page',"showTab('map')"],['the Varieties page',"showTab('variety')"],['Champions',"showTab('champs')"],['the coffee page','openBean(BEANS[0].id)'],['Edit coffee','openBeanEditor(BEANS[0])'],['an origin’s page',"openOrigin('ethiopia')"]]){
    await p.evaluate(j=>{qShut();(0,eval)(j)},js);await p.waitForTimeout(900);
    const r=await p.evaluate(()=>{const o={n:0,bad:[]},root=openDialogs().pop()||curSec();for(const f of root.querySelectorAll('img.flg')){const R=f.getBoundingClientRect(),W=f.offsetWidth,H=f.offsetHeight,X=(R.left+R.right)/2,Y=(R.top+R.bottom)/2,r={left:X-W/2,right:X+W/2,top:Y-H/2,bottom:Y+H/2,width:W,height:H};if(r.width<4||!f.checkVisibility()||!f.naturalWidth)continue;o.n++;const nr=f.naturalWidth/f.naturalHeight,br=W/H;let share=getComputedStyle(f).objectFit==='cover'?(br>nr?nr/br:br/nr):1;
      for(let e=f.parentElement;e&&e!==root;e=e.parentElement){const s=getComputedStyle(e);if(!/hidden|clip/.test(s.overflowX+s.overflowY)||/auto|scroll/.test(s.overflowX+s.overflowY))continue;const q=e.getBoundingClientRect();share*=Math.max(0,Math.min(r.right,q.right)-Math.max(r.left,q.left))*Math.max(0,Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top))/(r.width*r.height);break}
      if(share<.66)// (a square shows two thirds of a flag: its bands all there)
        o.bad.push([f.getAttribute('src').split('/').pop(),+share.toFixed(2),f.parentElement.className])}return o});
    ok(n+' on '+w+' are shown whole, not a strip of colour',r.n>0&&!r.bad.length,{n:r.n,bad:r.bad.slice(0,5)})}await end(p,n)},
async()=>{const p=await page('winter','light'),n='Tastes wheel';await p.evaluate(()=>openBeanEditor(BEANS[0]));await p.waitForTimeout(900);
  const r=await p.evaluate(()=>[...document.querySelectorAll('#tn-fams .tn-pet')].map(g=>{const t=g.querySelector('.tn-pl'),q=t.getBBox(),P=g.querySelector('.tn-po'),s=g.ownerSVGElement;return[t.textContent,[[q.x+1,q.y+3],[q.x+q.width-1,q.y+3],[q.x+1,q.y+q.height-3],[q.x+q.width-1,q.y+q.height-3]].filter(([x,y])=>{const k=s.createSVGPoint();k.x=x;k.y=y;return !P.isPointInFill(k)}).length]}));
  ok(n+': every family’s name stands inside its petal',r.length>=8&&r.every(x=>!x[1]),r.filter(x=>x[1]));await end(p,n)},
...[['winter','light'],['','dark']].map(([s,t])=>async()=>{const n='Top 5 picker, '+(s||'house')+' '+t,p=await page(s,t,320);
  const r=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t)),y=beanYear(BEANS[0]),q=s=>document.querySelector(s),sl=i=>q('#t3-slots [data-sl="'+i+'"]').getAttribute('aria-label'),rows=()=>[...document.querySelectorAll('#t3-list [data-t3]')],o={};
    delete TOP3[y];openTop3(y);await w(500);o.start=q('#t3-slots .act').dataset.sl;const ids=rows().slice(0,5).map(e=>e.dataset.t3),tap=id=>q('#t3-list [data-t3="'+id+'"]').click(),nm=id=>beanTitle(beanById(id));
    tap(ids[0]);tap(ids[1]);o.two=sl(0).includes(nm(ids[0]))&&sl(1).includes(nm(ids[1]))&&q('#t3-slots .act').dataset.sl==='2';
    q('#t3-slots [data-sl="0"]').click();tap(ids[1]);o.swap=sl(0).includes(nm(ids[1]))&&sl(1).includes(nm(ids[0]));
    q('#t3-slots [data-sl="1"]').click();q('#t3-unset').click();o.clear=/open$/.test(sl(1));tap(ids[2]);q('#t3-slots [data-sl="5"]').click();tap(ids[3]);o.hm=sl(5).includes(nm(ids[3]));
    o.cut=qCut(q('#vd'));o.small=[...document.querySelectorAll('#vd #t3-slots button,#vd #t3-list button,#t3-save,#t3-clear')].map(e=>e.getBoundingClientRect()).filter(r=>r.width&&(r.width<43||r.height<43)).length;q('#vd').scrollLeft=50;o.side=/auto|scroll/.test(getComputedStyle(q('#vd')).overflowX)?q('#vd').scrollLeft:0;
    o.con=Math.min(...[...document.querySelectorAll('#t3-msg b,#t3-msg small,#t3-list b,#t3-list small,#t3-save span')].map(qCon));
    q('#t3-save').click();await w(400);o.saved=TOP3[y].ids[0]===ids[1]&&TOP3[y].ids[1]===ids[2]&&TOP3[y].hm[0]===ids[3]&&!$('vd').open;return o});
  ok(n+': opens on gold; a tap fills the place and moves on; a place’s coffee swaps, clears, and takes a mention',r.start==='0'&&r.two&&r.swap&&r.clear&&r.hm,r);
  ok(n+': it saves what you see',r.saved,r);ok(n+', 320 px: nothing cut, easy to tap, readable',!r.cut.length&&!r.small&&r.side<=0&&r.con>=4.5,r);await end(p,n)}),
async()=>{const p=await page('winter','light',320),n='Recipe';await p.evaluate(()=>openRecipe(RECIPES.findIndex(r=>/Kasuya 4:6/.test(r.name))));await p.waitForTimeout(900);
  const r=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t)),R=RECIPES.find(r=>/Kasuya 4:6/.test(r.name)),tx=()=>document.querySelector('#vd .rscale').innerText+' '+document.querySelector('#rs-body .rps-grid').innerText,o={};const t=tx();
    o.water=(t.match(new RegExp('\\b'+R.water+' ?g','g'))||[]).length;o.dose=(t.match(new RegExp('\\b'+R.dose+' ?g','g'))||[]).length;$('rs-ice').click();await w(300);o.iced=/Hot water/.test(tx())&&/g ice/.test(tx());o.cut=qCut(document.querySelector('#vd .vd-body'));return o});
  ok(n+': the coffee and the water are each said once at the top',r.water===1&&r.dose===1,r);ok(n+', iced: the hot water and the ice are told apart, nothing cut at 320 px',r.iced&&!r.cut.length,r);await end(p,n)},
...[['winter','light',320],['','dark',360]].map(([s,t,w])=>async()=>{const n='Edit coffee, '+(s||'house')+' '+t+' '+w,p=await page(s,t,w);
  const look=()=>p.evaluate(()=>{const v=document.querySelector('#vd .ec'),S=[...v.querySelectorAll('.ec-g select')].filter(e=>e.value&&e.parentElement.checkVisibility());
    return{sel:S.length,blank:S.filter(e=>{const b=e.parentElement.querySelector('.bf4-sv');return !b||!b.textContent.trim()||qCon(b)<4.5}).map(e=>e.id||e.getAttribute('aria-label')),cut:qCut(v),side:/auto|scroll/.test(getComputedStyle($('vd')).overflowX)?$('vd').scrollWidth-$('vd').clientWidth:0,
      small:[...v.querySelectorAll('button,input:not([type=file]):not([type=hidden])')].filter(e=>e.checkVisibility()).map(e=>[e.id||e.className||e.textContent,e.getBoundingClientRect(),e]).filter(([k,r,e])=>r.width&&Math.max(r.height,(e.closest('.rps,.field,.ec-t')||e).getBoundingClientRect().height)<40).map(x=>x[0])}});
  await p.evaluate(()=>openBeanEditor(BEANS[0]));await p.waitForTimeout(900);const a=await look();
  ok(n+': every picked value shows and reads clearly, nothing cut, nothing tiny',a.sel>=3&&!a.blank.length&&!a.cut.length&&a.side<=0&&!a.small.length,a);
  await p.evaluate(()=>{$('be-addo').click()});await p.waitForTimeout(300);await p.evaluate(()=>{const x=[...document.querySelectorAll('#be-origins select')].pop();x.value='kenya';x.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(400);
  const d=await look();ok(n+': a blend of two origins shows both',!d.blank.length&&!d.cut.length&&d.side<=0&&await p.evaluate(()=>document.querySelectorAll('#be-origins .bf4-sv').length>=2),d);await end(p,n)}),
async()=>{const p=await page('winter','light'),n='All brews';await p.evaluate(()=>{LF.sort='az';saveLF();showTab('dial')});await p.waitForTimeout(500);
  const k=await p.evaluate(()=>{const e=$('lb-all');e.scrollIntoView({block:'center',behavior:'instant'});return+(/\d+/.exec(e.textContent)||[])[0]});await p.evaluate(()=>$('lb-all').click());await p.waitForTimeout(1300);
  const r=await p.evaluate(async()=>{const li=()=>document.querySelectorAll('#l-track>li'),f=li()[0]&&li()[0].getBoundingClientRect();const o={top:f&&Math.round(f.top),H:innerHeight,tab:LG_TAB,stacks:document.querySelectorAll('#l-list [data-lstack]').length};
    for(let i=0;i<40;i++){const m=document.querySelector('#l-more,[data-lmore]');if(m&&m.checkVisibility())m.click();else scrollTo(0,document.documentElement.scrollHeight);await new Promise(r=>setTimeout(r,40))}o.n=document.querySelectorAll('#l-track [data-lopen],#l-track .lcard,#l-track .le').length;return o});
  ok(n+' ('+k+'): opens on the brews themselves, one by one, the newest in view',r.tab==='hi'&&!r.stacks&&r.top>0&&r.top<r.H*.5,r);await end(p,n)},
// A web view of a year or so ago (133) leaves a sheet among the page's own layers, so its layer has to be the highest there too.
async()=>{const p=await page('','light'),n='Sheets in an older web view';const r=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t)),z=e=>+getComputedStyle(e).zIndex||0,o={};
    o.page=Math.max(...[...document.body.querySelectorAll(':not(dialog):not(dialog *)')].filter(e=>e.id!=='splash').map(z));
    openLogForm();await w(900);o.log=z($('lsheet'));openTimer(0);await w(900);o.timer=z($('timer'));$('lsheet').close();await w(900);askSheet({title:'How many?',input:{value:2,unit:'times'}});await w(900);o.ask=z($('selsheet'));o.open=openDialogs(1).map(d=>d.id);return o});
  ok(n+': every sheet is above the page, each over the one before it',r.log>r.page&&r.timer>r.log&&r.ask>r.timer&&r.open.length===2,r);await end(p,n)},
...['winter','spring'].map(s=>async()=>{const n='No cream, '+s,p=await page(s,'light');
  for(const [w,js] of [['Brew',"showTab('dial')"],['the brewer picker',"openSelect($('i-brewer'))"],['the variety picker',"openSelect($('i-variety'))"],['Recipes',"showTab('recipes')"],['a recipe','openRecipe(0)'],['a recipe for your coffee','openMakeRecipe(BEANS[0].id)'],['the coffee page','openBean(BEANS[0].id)'],['Edit coffee','openBeanEditor(BEANS[0])'],['Beans',"showTab('beans')"],['the brew log',"showTab('log');logTab('hi')"],['Log a brew','openLogForm(false)'],['Gear',"showTab('gear')"],['the timer','openTimer(0)'],['Top 5','openTop3()']]){
    await p.evaluate(j=>{qShut();(0,eval)(j)},js);await p.waitForTimeout(600);
    // Cream: light, warm and barely coloured. A taste's own dot, a flag and a photo keep theirs.
    const r=await p.evaluate(()=>{const o={},root=openDialogs().pop()||document.body,cream=c=>{if(!c||c==='none')return'';const[r,g,b,a]=qPaint([c]);return a>=90&&r>=g&&g>=b&&r-b>=9&&r>=225&&g>=200&&b>=165?[r,g,b].join():''};
      for(const e of root.querySelectorAll('*')){if(!e.checkVisibility()||e.closest('.np-d,.tn-wsvg,[class*=flag],defs,symbol'))continue;const q=getComputedStyle(e),svg=e.namespaceURI.includes('svg')&&e.tagName!=='svg',L=svg?(e.matches('path,circle,rect,ellipse,polygon')?[q.fill]:[]):[q.backgroundColor,...['::before','::after'].map(x=>getComputedStyle(e,x)).filter(g=>g.content!=='none').map(g=>g.backgroundColor)];
        for(const c of L){const k=cream(c);if(k){const x=(svg?e.ownerSVGElement:e);o[k+' '+((x.id||(x.className.baseVal===undefined?x.className:x.className.baseVal)||x.tagName)+'').slice(0,40)]=1}}}return Object.keys(o).slice(0,6)});
    ok(n+': '+w,!r.length,r)}await end(p,n)})];
await Promise.all([0,1,2].map(async()=>{while(JOBS.length)await JOBS.shift()()}));await b.close()})();
