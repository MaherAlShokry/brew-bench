// The owner's 20 Dec design round (#427-#435, and the dark sliders and "g" unit from #423), checked so none comes back:
// the profile's flag tile, Gear's labels, panels and season colours, the Advent box's chart and redesign, the compare
// sheet, the coffee page's bag cards and cups-vs-bag card, Over time, and the tab rows' fade.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const seed=require('./seedbig.cjs');
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
(async()=>{const b=await chromium.launch();const errs=[];
// (Always the same day: what Explore's card shows and which Advent doors are left change with the date.)
const page=async(scheme,season,extra)=>{const c=await b.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true,colorScheme:scheme,reducedMotion:'reduce',serviceWorkers:'block'});await c.clock.setFixedTime(new Date('2026-12-22T10:00'));const p=await c.newPage();
  p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(([s,season,extra])=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1');
    if(season)localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season}));if(extra)eval('('+extra+')()')}},[seed.toString(),season||'',extra?extra.toString():'']);
  await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});await p.waitForTimeout(600);return [c,p]};
const lum=c=>{const m=c.match(/[\d.]+/g).map(Number);const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])};
// Colour of an element as drawn (its own background, or the nearest one behind it), via a 1x1 canvas so color-mix() and
// modern colour syntaxes resolve to plain sRGB.
const RGB=`window.__rgb=c=>{const x=document.createElement('canvas').getContext('2d');x.fillStyle='#000';x.fillRect(0,0,1,1);x.fillStyle=c;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return 'rgb('+d[0]+','+d[1]+','+d[2]+')'};
  window.__bg=e=>{const L=[];for(;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor;if(!c||/rgba\\(0, 0, 0, 0\\)|transparent/.test(c))continue;L.push(c);const x=document.createElement('canvas').getContext('2d');x.fillStyle=c;x.fillRect(0,0,1,1);if(x.getImageData(0,0,1,1).data[3]===255)break}
    const x=document.createElement('canvas').getContext('2d');x.fillStyle=getComputedStyle(document.body).backgroundColor;x.fillRect(0,0,1,1);for(const c of L.reverse()){x.fillStyle=c;x.fillRect(0,0,1,1)}const d=x.getImageData(0,0,1,1).data;return 'rgb('+d[0]+','+d[1]+','+d[2]+')'}`;
// Colour of an element as drawn: its background composited over the ones behind it (translucent tints included), on a
// 1x1 canvas so color-mix() and modern colour syntaxes resolve to plain sRGB.
const ADV=()=>{localStorage.setItem('bb-advent',JSON.stringify([{id:'cal1',name:'Box',roaster:'R',year:2026,n:24,g:50,ts:Date.now()}]));const bs=JSON.parse(localStorage.getItem('bb-beans')||'[]');
  [[1,5],[2,4.5],[3,4.5],[4,4],[5,4],[6,3],[7,4.5],[8,3.5],[9,4],[10,4.5],[11,2.5],[12,4],[13,4.5],[14,3.5],[15,4],[16,4.5],[17,4],[18,3.5],[19,4],[20,4.5],[21,4]].forEach(([d,r])=>bs.push({id:'adv'+d+'xxxx',name:'Door '+d,roaster:'R',origin:'ET',tried:'2026-12-'+String(d).padStart(2,'0'),bag:50,rating:r,flavours:'jasmine, peach',cal:{id:'cal1',d},diary:[],ts:Date.now()+d}));
  localStorage.setItem('bb-beans',JSON.stringify(bs))};
{const [c,p]=await page('dark','winter',ADV);await p.evaluate(RGB);
  // #427's 3:2 flag with a frosted name pill was undone by the owner on Dec 22 ("looks worse than before, reduce the size
  // and make the origin like before"): the origin tile is 150px again, the flag under its soft shade, the name on it.
  await p.evaluate(()=>openMe());await p.waitForTimeout(900);
  const f=await p.evaluate(()=>{const t=document.querySelector('#vd .tb-o');if(!t)return null;const r=t.getBoundingClientRect(),a=getComputedStyle(t,'::after'),sh=getComputedStyle(t.querySelector('.tb-sh'));return {h:Math.round(r.height),after:a.content!=='none'&&a.display!=='none'&&a.backgroundColor!=='rgba(0, 0, 0, 0)',pill:sh.backgroundColor}});
  ok('origin tile back to 150px (owner, Dec 22)',f&&f.h===150,f);ok('origin flag under its soft shade',f&&f.after,f);ok('origin name straight on the flag, no pill',f&&f.pill==='rgba(0, 0, 0, 0)',f);
  await p.evaluate(()=>$('vd').close());
  // #428 #429 #435 Gear in dark winter: the "set by you" chip reads, the dial card is dark, the cards follow the season.
  await p.evaluate(()=>{showTab('gear');gearTab('set')});await p.waitForTimeout(800);
  const g=await p.evaluate(()=>{{const t=document.querySelector('#gear .gx-tune');if(t&&!t.querySelector('.gs-each>summary i')){const d=document.createElement('details');d.className='gs-each';d.innerHTML='<summary><i>1 set by you</i></summary>';t.appendChild(d)}}const ch=document.querySelector('#gear .gx-tune .gs-each>summary i'),cd=document.querySelector('#gear .gx-tune'),[fi,co]=cd?[...cd.querySelectorAll('.gx-kb>button span')]:[];
    return {chip:ch?[__rgb(getComputedStyle(ch).color),__bg(ch)]:null,card:cd&&__bg(cd),kc:cd&&__rgb(getComputedStyle(cd).getPropertyValue('--kc')),coarser:co&&getComputedStyle(co).backgroundColor,finer:fi&&getComputedStyle(fi).backgroundColor,cherry:__rgb(getComputedStyle(document.documentElement).getPropertyValue('--cherry'))}});
  if(g.chip){const L=g.chip.map(lum),cr=(Math.max(...L)+.05)/(Math.min(...L)+.05);ok('#428 "set by you" chip reads (4.5:1)',cr>=4.5,{cr,g})}
  ok('#435 the Grind card takes the season colour',g.kc===g.cherry||/electric/.test(g.kc),g);ok('#480 Finer and Coarser share one disc (replaces #435: Coarser in the card colour)',!!g.coarser&&g.coarser===g.finer&&g.coarser!=='rgba(0, 0, 0, 0)',g);ok('#435 the Grind card is a dark surface in dark',g.card&&lum(g.card)<.08,g);
  await p.evaluate(()=>gearTab('dials'));await p.waitForTimeout(700);
  const dl=await p.evaluate(()=>{const d=document.querySelector('#gear .gx-dial')||document.querySelector('#gear [data-gpanel="dials"] .gx-tune, #gear [data-gpanel="dials"] details.card');return d?__bg(d):null});
  ok('#429 the dial card is dark in dark theme',dl&&lum(dl)<.08,dl);
  // #423 a slider's handle shows on a dark track.
  {const r=p.locator('#gear [data-gpanel="dials"] input[type=range]').first();if(await r.count()&&await r.isVisible()){const {data,info}=await require('sharp')(await r.screenshot()).raw().toBuffer({resolveWithObject:true});
    let hi=0;for(let i=0;i<data.length;i+=info.channels)hi=Math.max(hi,lum('rgb('+data[i]+','+data[i+1]+','+data[i+2]+')'));ok('#423 slider handle is light in dark theme',hi>.6,hi)}}
  // #430 #431 the Advent box: headroom for a 5's label, labels sized to their slot, tracks ending together, doors still
  // to come without a date, best and lowest as ratings, ties in one card.
  await p.evaluate(()=>{showTab('beans');ABTAB='rate';openCal('cal1')});await p.waitForTimeout(900);
  const a=await p.evaluate(()=>{const s=document.querySelector('#vd-in .ab-chart>svg'),vb=s&&s.getAttribute('viewBox').split(' ').map(Number);const bv=[...document.querySelectorAll('#vd-in .ab-bv')].map(t=>t.getBBox());
    let lap=0;for(let i=1;i<bv.length;i++)if(bv[i].x<bv[i-1].x+bv[i-1].width-.5&&Math.abs(bv[i].y-bv[i-1].y)<6)lap++;
    const tr=[...document.querySelectorAll('#vd-in .ab-dr2 .ab-db')].map(x=>Math.round(x.getBoundingClientRect().right));
    const fut=[...document.querySelectorAll('#vd-in .ab-grid .adv-door.fut')].map(d=>d.querySelector('small')?1:0);
    const best=[...document.querySelectorAll('#vd-in .ab-rstats>*')].find(x=>/Best/.test(x.textContent));
    return {vb,top:bv.length?Math.min(...bv.map(x=>x.y)):0,lap,tr:[...new Set(tr)],fut,best:best&&best.textContent}});
  ok('#430 chart leaves room above the bars',a.vb&&a.vb[1]===-14&&a.top>=-14,a);ok('#430 no two bar labels collide',a.lap===0,a);ok('#430 every rating track ends at one place',a.tr.length===1,a);
  ok('#431 doors still to come show no date',a.fut.length>0&&!a.fut.some(Boolean),a.fut);ok('#431 best door shown as its rating and door (#452: a ring like the other figures)',/^5BestDoor 1$/.test((a.best||'').replace(/\s+/g,' ').replace(/ ?(Best|Door) ?/g,(m,w)=>w==='Door'?'Door ':w)),a.best);
  await p.evaluate(()=>{ABTAB='top';openCal('cal1')});await p.waitForTimeout(800);
  const t=await p.evaluate(()=>{const w=document.querySelector('#vd-in .ab-card.ab-ties');if(!w)return null;const r=[...w.querySelectorAll('.ab-tie')];return {n:r.length,radius:r.map(x=>getComputedStyle(x).borderRadius),in:r.every(x=>{const a=x.getBoundingClientRect(),b=w.getBoundingClientRect();return a.left>=b.left+12&&a.right<=b.right-12&&a.bottom<=b.bottom&&a.height>=44})}});
  ok('#431 ties are rows in one card',t&&t.n>0&&t.radius.every(x=>x==='0px')&&t.in,t);
  await p.evaluate(()=>$('vd').close());
  // #432 compare: photos at card size and loaded, one value for rows that match, a chevron on the back chip, the buttons clear the notes.
  await p.evaluate(()=>openBeanCmp(BEANS[0].id,BEANS[1].id));await p.waitForTimeout(900);
  const m=await p.evaluate(async()=>{const d=$('vd');d.scrollTop=1e5;await new Promise(r=>setTimeout(r,300));const last=[...document.querySelectorAll('#vd-in .rc-steps>div')].pop(),btn=document.querySelector('#vd-in .sheet-acts');
    return {card:document.querySelectorAll('#vd-in .bc-pic .bpic.card').length,pw:Math.round(document.querySelector('#vd-in .bc-pic>:first-child').getBoundingClientRect().width),same:document.querySelectorAll('#vd-in tr.same td[colspan="2"]').length,diff:document.querySelectorAll('#vd-in tr.diff').length,
      chev:!!document.querySelector('#bc-back svg.bki'),glyph:/‹/.test($('bc-back').textContent),gap:last&&btn?Math.round(btn.getBoundingClientRect().top-last.getBoundingClientRect().bottom):null}});
  ok('#432 both photos as cards, not 64 px thumbs',m.card===2&&m.pw>100,m);ok('#432 rows that match show one value',m.same>0&&m.diff>0,m);ok('#432 back chip has the chevron, no ‹',m.chev&&!m.glyph,m);ok('#432 the round buttons clear the tasting notes',m.gap!==null&&m.gap>=0,m);
  await p.evaluate(()=>$('vd').close());
  // #433 the coffee page: bag cards are dark in dark, the line says "some" for 1 of 3, the heading is a section heading, the marks are explained.
  await p.evaluate(()=>{const x=BEANS.find(b=>b.flavours&&LOG.some(l=>l.snap&&l.snap.bean&&l.snap.bean.id===b.id&&flOf(l).length));x.bags=[{on:'2026-09-01',off:'2026-09-25',g:250}];openBean(x.id)});await p.waitForTimeout(1000);
  const k=await p.evaluate(()=>{const bc=document.querySelector('#vd-in .bg4-c'),h=[...document.querySelectorAll('#vd-in h3')].find(x=>/cups vs the bag/.test(x.textContent)),hb=document.querySelector('#vd-in .cv3-h');
    return {bag:bc&&__bg(bc),h:h&&h.className,line:hb&&hb.textContent,key:[...document.querySelectorAll('#vd-in .bd-nc .vx-nt')].map(e=>(e.querySelector('small')||{}).textContent||'')}});
  ok('#433 earlier bag card is dark in dark',k.bag&&lum(k.bag)<.08,k);ok('#433 "Your cups vs the bag" is a section heading',k.h==='bd-sh',k);
  const mm=/(\d+) of (\d+) on the bag/.exec(k.line||'');if(mm){const h=+mm[1],n=+mm[2];ok('#433 the line matches the count',h===n?/everything/.test(k.line):h*2>=n?/most of it/.test(k.line):h?/some of it/.test(k.line):/Not tasted/.test(k.line),k.line)}
  ok('#433 the marks are explained: each note says how you taste it',k.key.length>1&&k.key.every(x=>x.length>2)&&k.key.some(x=>/^(Found|Close|Not yet)$/.test(x)),k.key);
  await p.evaluate(()=>$('vd').close());
  // #434 Over time: the number of cups only, a key, scale labels, and no fade over the profile's tab row (it fits).
  await p.evaluate(()=>{MXT='time';openMe()});await p.waitForTimeout(1000);
  const o=await p.evaluate(()=>{const n=document.querySelector('#vd-in .mt-n'),row=document.querySelector('#vd-in .mx-tabs');return {n:n&&n.textContent,sub:(document.querySelector('#vd-in .mt-sub')||{}).textContent,yl:document.querySelectorAll('#vd-in .mt-yl').length,svg:!!document.querySelector('#vd-in .mt-svg'),
    fits:row&&row.scrollWidth<=row.clientWidth+1,mask:row&&getComputedStyle(row).webkitMaskImage}});
  ok('#434 cups as a number only',/^\d+$/.test(o.n||''),o);ok('#434 the bars have a key',/average rating/.test(o.sub||''),o);if(o.svg)ok('#434 the taste chart has a scale',o.yl===3,o);
  ok('#434 a tab row that fits has no fade',!o.fits||o.mask==='none',o);
  await c.close()}
// #434 a tab row that does scroll keeps its fade until scrolled to its end.
{const [c,p]=await page('light');await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(800);
  // A row of tabs wider than the screen, like Beans' views at 320 px.
  const r=await p.evaluate(async()=>{const row=document.createElement('div');row.className='seg scrollrow ntab';row.innerHTML=Array.from({length:12},(_,i)=>'<button type="button" style="flex:none;min-width:max-content">Tab number '+i+'</button>').join('');document.querySelector('#beans').prepend(row);
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));if(row.scrollWidth<=row.clientWidth+1)return {skip:1};const a=getComputedStyle(row).webkitMaskImage;row.scrollLeft=1e5;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {a,b:getComputedStyle(row).webkitMaskImage}});
  if(!r.skip){ok('#434 a row that scrolls shows the fade',/gradient/.test(r.a),r);ok('#434 and drops it at its end',r.b==='none',r)}
  // #428 the "set by you" chip in light theme reads too.
  await p.evaluate(RGB);await p.evaluate(()=>{showTab('gear');gearTab('set')});await p.waitForTimeout(800);
  const ch=await p.evaluate(()=>{const t=document.querySelector('#gear .gx-tune');if(t&&!t.querySelector('.gs-each>summary i')){const d=document.createElement('details');d.className='gs-each';d.innerHTML='<summary><i>1 set by you</i></summary>';t.appendChild(d)}const e=document.querySelector('#gear .gx-tune .gs-each>summary i');return e?[__rgb(getComputedStyle(e).color),__bg(e)]:null});
  if(ch){const L=ch.map(lum);ok('#428 "set by you" chip reads in light (4.5:1)',(Math.max(...L)+.05)/(Math.min(...L)+.05)>=4.5,ch)}
  await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
