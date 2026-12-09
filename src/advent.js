/* ---------- Advent calendars: a box of numbered coffees, one door a day ---------- */
// A calendar is the box: its name, roaster, year, how many doors and how much coffee is behind each, and your review of
// the whole box. Each door you open is an ordinary coffee in your gallery (with cal:{id,d}), so it has its own photo,
// rating, notes and diary, counts in the passport and can go in your top 5. The doors are read back from the gallery.
const okCal=c=>{if(!c||typeof c!=='object'||typeof c.id!=='string'||!BID.test(c.id))return null;
  const y=Math.round(+c.year)||new Date().getFullYear();
  return{id:c.id,name:str(c.name,60),roaster:str(c.roaster,50),year:clamp(y,2000,2100),n:Math.round(clamp(+c.n||24,1,31)),g:Math.round(clamp(+c.g||50,1,500)),
    img:!!c.img,notes:str(c.notes,600),ts:+c.ts||Date.now(),pick:Array.isArray(c.pick)?c.pick.filter(x=>typeof x==='string'&&BID.test(x)).slice(0,31):[]}};
let CALS=load('bb-advent',[]);CALS=Array.isArray(CALS)?CALS.map(okCal).filter(Boolean):[];
const saveCals=()=>{BREV++;save('bb-advent',CALS)};
const calById=id=>CALS.find(c=>c.id===id);
const calName=c=>c.name||(c.roaster?c.roaster+' advent calendar':'Advent calendar');
// Door number → its coffee. Two coffees on one door: the newer wins.
function calDoors(c){const m=new Map();for(const b of BEANS)if(b.cal&&b.cal.id===c.id&&b.cal.d<=c.n){const o=m.get(b.cal.d);if(!o||b.ts>o.ts)m.set(b.cal.d,b)}return m}
// Today's door, in December of the calendar's year. Doors open in any order, so there's no "next" otherwise.
const calToday=c=>calLive(c)?new Date().getDate():0;
// December of the calendar's year: the doors follow the date.
const calLive=c=>{const t=new Date();return t.getFullYear()===c.year&&t.getMonth()===11&&t.getDate()<=c.n};
// The day a door belongs to: 1 December onwards, or today if that day hasn't come yet.
const calDay=(c,d)=>{const iso=c.year+'-12-'+String(d).padStart(2,'0');return iso<=todayISO()?iso:todayISO()};
function calStats(c){const doors=calDoors(c),bs=[...doors.values()],rated=bs.filter(b=>b.rating);
  return{doors,open:bs.length,rated:rated.length,avg:rated.length?rated.reduce((s,b)=>s+b.rating,0)/rated.length:0,origins:new Set(bs.map(realO).filter(Boolean)).size,
    best:calBest(c,rated)}}
// The best of the box: the highest rated, three of them, and any more tied with the third. Coffees rated the same go in
// the order you chose (moved up on the calendar's page), else the earlier door first.
function calRank(c,rated){const pk=c.pick||[],at=b=>{const i=pk.indexOf(b.id);return i<0?99:i};
  return rated.slice().sort((a,b)=>b.rating-a.rating||at(a)-at(b)||a.cal.d-b.cal.d)}
function calBest(c,rated){const r=calRank(c,rated);let n=Math.min(3,r.length);while(n<r.length&&n>0&&r[n].rating===r[n-1].rating)n++;return r.slice(0,n)}
// Moving a coffee up past one rated the same: the order among equals is yours from then on.
function calUp(c,id){const s=calStats(c),l=calRank(c,[...s.doors.values()].filter(b=>b.rating)),i=l.findIndex(b=>b.id===id);
  if(i<1||l[i-1].rating!==l[i].rating)return;[l[i-1],l[i]]=[l[i],l[i-1]];c.pick=l.map(b=>b.id);saveCals()}
// The calendar's total rating: the average of the coffees you've rated from it.
function calScore(c,st){const s=st||calStats(c);return{v:s.avg?Math.round(s.avg*10)/10:0,n:s.rated}}
// Your calendars side by side, best first: how each box (and roastery) did against the others.
function calRanked(){return CALS.map(c=>({c,sc:calScore(c)})).filter(x=>x.sc.v).sort((a,b)=>b.sc.v-a.sc.v||b.c.year-a.c.year)}
let ADVFROM=null,ADVRET=null;$('vd').addEventListener('close',()=>{ADVFROM=null;ADVRET=null;VD_BACK=null});
// A door's coffee again (after editing it), with back still leading to its calendar.
function calBackTo(b){ADVFROM=b.cal.id;openBean(b.id);VD_BACK=()=>calBackFX(b.cal.id,b.cal.d)}
// Into a door and back out: the door presses in and glows, the page slides across, and on the way back the door you
// came from glows once so you can see where you were.
// Back (the gesture or the button) from a door's coffee or its editor returns to the calendar, not out of it.
function calSlide(dir){const v=$('vd-in');if(RM())return;v.classList.remove('adv-fwd','adv-bwd');void v.offsetWidth;v.classList.add(dir>0?'adv-fwd':'adv-bwd')}
function calEnter(c,n,go){const r=document.querySelector('.adv-door[data-door="'+n+'"]'),run=()=>{const rect=r&&r.getBoundingClientRect(),under=calSnap();go();VD_BACK=()=>calBackFX(c.id,n);calGrow(rect,under)};
  if(RM()||!r){run();return}r.classList.add('opening');setTimeout(run,120)}
// The door's page zooms out of the door you tapped, over a still picture of the calendar; back, the page zooms down into
// its door again over the calendar. Transform, clip and opacity only, so the phone's compositor runs them. These replace
// the sheet's usual sideways page turn here.
// From a box to a door's square: one scale (no stretching), moved to the door, cut to its shape.
function calZoom(r,box){const sc=r.width/box.width;return{t:'translate('+(r.left-box.left)+'px,'+(r.top-box.top)+'px) scale('+sc+')',
  c:'inset(0px 0px '+Math.max(0,box.height-r.height/sc)+'px 0px round '+(16/sc).toFixed(1)+'px)'}}
function calSnap(){if(RM())return null;const d=$('vd'),box=d.getBoundingClientRect(),o=document.createElement('div');o.className='vd-snap';o.setAttribute('aria-hidden','true');if(d.dataset.bean)o.dataset.bean=d.dataset.bean;
  // Placed in the sheet's own scrolled space and kept there: going back restores the calendar's scroll right after, and
  // a copy placed by the screen slid up with it (the page showed cut off, the calendar under its lower half).
  const put=()=>{o.style.top=d.scrollTop+'px'};o.style.cssText='position:absolute;left:0;width:'+d.clientWidth+'px;height:'+d.clientHeight+'px';put();
  d.addEventListener('scroll',put,{passive:true});setTimeout(()=>d.removeEventListener('scroll',put),900);
  // The copy keeps its ids: the page's look is written against them (#vd-in, #bd-…), and without them the copy drew as a
  // half-styled page (a grey card, a squashed Brew it bar) while it zoomed. It goes in after the real page, so lookups by
  // id still find the real one; it is gone once the zoom ends.
  const v=$('vd-in'),k=v.cloneNode(true),st=d.scrollTop;k.style.transform='translateY('+(-st)+'px)';
  // The header stays pinned at the top while the page scrolls; in the copy (which doesn't scroll) it is put back where
  // it shows, over a gap of its own height so nothing below it moves.
  const h=v.querySelector(':scope>.vd-head'),kh=k.querySelector(':scope>.vd-head');
  if(h&&kh&&getComputedStyle(h).position==='sticky'){const hr=h.getBoundingClientRect(),vr=v.getBoundingClientRect(),cs=getComputedStyle(h),gap=document.createElement('div');
    gap.style.height=(hr.height+parseFloat(cs.marginTop)+parseFloat(cs.marginBottom))+'px';kh.before(gap);
    kh.style.cssText+=';position:absolute;left:'+(hr.left-vr.left)+'px;width:'+hr.width+'px;top:'+(hr.top-vr.top)+'px;margin:0;z-index:5';k.style.position='relative'}
  o.appendChild(k);return o}
// After the next frame has been drawn (two frames on): the heavy first drawing of a page is over by then.
const calNext=f=>requestAnimationFrame(()=>requestAnimationFrame(f));
function calGrow(rect,under){VD_TURN=null;const v=$('vd-in');if(RM()||!rect||!v.animate){if(under)under.remove();return}
  if(under){under.classList.add('under');$('vd').classList.add('snap-iso');$('vd').appendChild(under)}
  // The page starts as the door (held there while it is first drawn), and grows from the first frame it shows in.
  const box=v.getBoundingClientRect(),z=calZoom(rect,box);
  v.style.transformOrigin='0 0';v.style.background='var(--surface)';
  const hold=v.animate([{transform:z.t,clipPath:z.c,opacity:.9},{transform:z.t,clipPath:z.c,opacity:.9}],{duration:1e4,fill:'forwards'});
  calNext(()=>{hold.cancel();
  const a=v.animate([{transform:z.t,clipPath:z.c,opacity:.9},{transform:'none',clipPath:'inset(0px 0px 0px 0px round 0px)',opacity:1}],{duration:420,easing:'cubic-bezier(.22,1,.36,1)'});
  a.onfinish=a.oncancel=done});const done=()=>{hold.cancel();v.style.transformOrigin='';v.style.background='';if(under)under.remove();$('vd').classList.remove('snap-iso')};setTimeout(done,1400)}
function calBackFX(id,n){const o=calSnap();openCal(id,{back:n,fx:!!o});VD_TURN=null;if(!o)return;const d=$('vd'),r=document.querySelector('#vd-in .adv-door[data-door="'+n+'"]');d.appendChild(o);
  if(!o.animate||!r){o.remove();return}
  // Measured once back has put the calendar where you were on it (it does that right after this returns), so the page
  // lands on its door.
  // Started on the first frame the calendar is drawn in: started at once, the drawing ate the zoom (on a slow phone the
  // page sat still, then the calendar just appeared).
  calNext(()=>{if(!o.isConnected)return;o.style.top=d.scrollTop+'px';const box=o.getBoundingClientRect(),z=calZoom(r.getBoundingClientRect(),box);o.style.transformOrigin='0 0';
  const a=o.animate([{transform:'none',clipPath:'inset(0px 0px 0px 0px round 0px)',opacity:1},{transform:z.t,clipPath:z.c,opacity:1,offset:.82},{transform:z.t,clipPath:z.c,opacity:0}],{duration:420,easing:'cubic-bezier(.4,0,.2,1)'});
  a.onfinish=a.oncancel=()=>o.remove()});setTimeout(()=>o.remove(),800)}

// On the Coffees page: your calendars, each a little box of doors. With none yet, an invitation in the season.
// One calendar on the Coffees page: a small dark card with character. The box (its photo, or its mark) on a tile, its
// name and roastery, the doors as a little strip of squares (the opened ones filled, today's ringed), and the box's
// score as a honey pill.
function advCard(c){const s=calStats(c),t=calToday(c),sc=calScore(c,s);
  return '<button type="button" class="adv-card am" data-adv="'+c.id+'">'+
    '<span class="am-box">'+(c.img?'<span class="bpic adv-thumb" data-bimg="'+c.id+'"><span class="bph">'+advBoxSVG+'</span></span>':'<span class="am-ic" aria-hidden="true">'+advBoxSVG+'</span>')+'</span>'+
    '<span class="am-tx"><b>'+esc(calName(c))+'</b><small>'+esc([c.roaster&&c.name?c.roaster:'',String(c.year)].filter(Boolean).join(' · '))+'</small>'+
      '<span class="am-doors" aria-label="'+s.open+' of '+c.n+' doors opened">'+Array.from({length:c.n},(_,i)=>'<i class="'+(s.doors.has(i+1)?'on':i+1===t?'now':'')+'"></i>').join('')+'</span>'+
      '<span class="am-f"><em class="am-n">'+s.open+' of '+c.n+' opened</em>'+(sc.v?'<span class="am-sc">'+beanSVG+sc.v.toFixed(1)+'</span>':'')+'</span></span>'+
    '<svg class="am-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>'}
function advHTML(){const m=new Date().getMonth();
  // No calendars yet: nothing here (Add an advent calendar is in the Beans + menu).
  if(!CALS.length)return '';
  const list=CALS.slice().sort((a,b)=>b.year-a.year||b.ts-a.ts),rk=calRanked();
  return '<div class="rhead adv-h"><h3 class="rh">Advent calendars</h3><button type="button" class="sh-mini ic" data-advnew aria-label="Add an advent calendar" title="Add">'+lIc('plus')+'</button></div>'+
    '<div class="adv-list">'+list.map(advCard).join('')+'</div>'+
    // Two or more rated: ranked, so boxes from different roasteries (and years) can be compared at a glance.
    (rk.length>1?'<div class="adv-rank"><b class="adv-rkh">Your calendars ranked</b>'+rk.map((x,i)=>'<button type="button" class="adv-rr" data-adv="'+x.c.id+'"><span class="adv-rn">'+(i+1)+'</span><span class="adv-rt"><b>'+esc(x.c.roaster||calName(x.c))+'</b><small>'+esc([x.c.roaster&&x.c.name?x.c.name:'',String(x.c.year)].filter(Boolean).join(' · '))+'</small></span><span class="adv-r">'+beanSVG+x.sc.v.toFixed(1)+'</span></button>').join('')+'</div>':'')}
const advBoxSVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M3.5 9.5h17M3.5 14.8h17M9.2 4v16M14.8 4v16"/></svg>';

// A calendar's page: the box at a glance, your review of it, every door, and the best of what was inside.
function openCal(id,o){const c=calById(id);if(!c)return;ADVFROM=id;VD_BACK=null;const d=$('vd'),s=calStats(c),t=calToday(c),sc=calScore(c,s),rk=calRanked(),pos=rk.findIndex(x=>x.c.id===c.id),back=o&&o.back;
  // With its photo the page is laid out as a coffee's is: the name over the photo, the total rating in a glass chip on
  // it, and a small copy of the photo pinned in the header once the big one has scrolled away.
  $('vd-in').innerHTML='<div class="vd-head ab-head" style="--c:var(--cherry)"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button>'+
    '<span class="vd-tools"><button type="button" class="vd-tool" id="adv-share" aria-label="Share this calendar" title="Share">'+SXI.share+'</button><button type="button" class="vd-tool" id="adv-edit" aria-label="Edit this calendar" title="Edit">'+SXI.pencil+'</button></span>'+
    '<span class="pill"><i style="background:var(--adv)"></i>Advent '+c.year+'</span><h2 id="vd-title">'+(c.img?'<span class="bpic ab-hpic" data-bimg="'+c.id+'" aria-hidden="true"><span class="bph"></span></span>':'')+esc(calName(c))+'</h2>'+
    '</div>'+
    '<div class="vd-body ab">'+
    // The box: a dark card in the season's colour, the box's photo (or its mark) on a tile, what's in it, then its score in
    // a laurel, the doors opened as a ring, and how many origins.
    '<div class="ab-hero adv-score"><div class="ab-band'+(c.img?' ph':'')+'">'+(c.img?'<span class="bpic hero adv-hero" data-bimg="'+c.id+'"><span class="bph">'+advBoxSVG+'</span></span>':'<span class="ab-bic" aria-hidden="true">'+advBoxSVG+'</span>')+
        (typeof seasonTag==='function'?'<span class="ab-ssn">'+seasonTag().replace(/ · $/,'')+'</span>':'')+'</div><div class="ab-top">'+
      '<span class="ab-ht"><b>'+esc([c.name?c.roaster:'',String(c.year)].filter(Boolean).join(' · '))+'</b><small>'+c.n+' doors · '+c.g+' g each</small><span class="adv-sl"><small>'+advSub(c,s,sc,rk,pos)+'</small></span></span></div>'+
      '<div class="ab-stats"><span class="ab-st" role="img" aria-label="Total rating '+(sc.v?sc.v.toFixed(1):'none yet')+'"><span class="ab-v ab-lr">'+(bbReady(()=>LAUREL)?LAUREL:'')+'<b class="adv-big">'+(sc.v?sc.v.toFixed(1):'–')+'</b></span><small>rating</small></span>'+
        '<span class="ab-st" role="img" aria-label="'+s.open+' of '+c.n+' doors opened"><span class="ab-ring" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" class="gt"/><circle cx="20" cy="20" r="16" class="ga" pathLength="100" stroke-dasharray="'+Math.round(s.open/c.n*100)+' 100" transform="rotate(-90 20 20)"/></svg><b>'+s.open+'</b></span><small>opened</small></span>'+
        '<span class="ab-st"><span class="ab-v ab-fls">'+[...new Set([...s.doors.values()].map(realO).filter(Boolean))].slice(0,3).map(o=>'<i>'+flagOf(o)+'</i>').join('')+'<b class="ab-o">'+s.origins+'</b></span><small>'+(s.origins===1?'origin':'origins')+'</small></span></div></div>'+
    // Today's door, when it's still shut: a call to open it.
    (t&&!s.doors.has(t)?'<button type="button" class="ab-today" data-door="'+t+'"><span class="ab-tn">'+t+'</span><span class="ab-tt"><b>Today’s door</b><small>Add the coffee behind it</small></span><svg class="ab-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14 M5 12h14"/></svg></button>':'')+
    // The doors as the box itself: an opened door shows its coffee on a plate in its region's colour, the number on a
    // tab and the rating under it; today's door glows; the ones still to come show their day; the ones you skipped wait
    // with a plus.
    '<h3 class="ab-h">The doors</h3><div class="adv-grid ab-grid">'+Array.from({length:c.n},(_,i)=>{const n=i+1,b=s.doors.get(n);
      if(b)return '<button type="button" class="adv-door lit" data-door="'+n+'" style="--rc:'+regCol(b.origin)+'" aria-label="Door '+n+': '+esc(beanTitle(b))+(b.rating?', rated '+b.rating+' of 5':'')+'">'+beanPic(b,'adv')+'<span class="adv-n">'+n+'</span>'+(b.rating?'<span class="adv-dr">'+beanSVG+String(b.rating).replace('.5','½')+'</span>':'')+'</button>';
      const fut=t&&n>t,past=calLive(c)?n<t:true;
      return '<button type="button" class="adv-door'+(n===t?' now':fut?' fut':' open')+'" data-door="'+n+'" aria-label="Door '+n+(n===t?', today':'')+': add its coffee"><span class="adv-n">'+n+'</span>'+(n===t?'<small>Today</small>':fut?'<small>Dec '+n+'</small>':'<i class="ab-plus" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 6v12 M6 12h12"/></svg></i>')+'</button>'}).join('')+'</div>'+
    // The box in more depth, in a tab strip as the app's: its tastes on the flavour wheel, where its coffees came from,
    // and how each door rated, door by door.
    (()=>{const bs=[...s.doors.entries()].sort((a,b)=>a[0]-b[0]);if(!bs.length)return '';
      const notes=[];for(const [,b] of bs)for(const w of tnSplit(b.flavours||''))if(!notes.some(x=>tnKey(x)===tnKey(w)))notes.push(w);
      const om=new Map(),pm=new Map();for(const [,b] of bs){const o=realO(b);if(o){const x=om.get(o)||{n:0,r:[]};x.n++;if(b.rating)x.r.push(b.rating);om.set(o,x)}if(b.process&&PROCESSES[b.process])pm.set(b.process,(pm.get(b.process)||0)+1)}
      // Top coffees: the three best on a podium (the winner in the middle, highest, each on its plate with its medal and
      // rating), then the rest of the rated doors in order. Rated the same: an arrow moves one up.
      const rk=calRank(c,[...s.doors.values()].filter(b=>b.rating)),MD=['#E2B866','#C9CDD2','#D49A6A'];
      const pod=b=>{const i=rk.indexOf(b),o=realO(b);return '<button type="button" class="ab-pd p'+(i+1)+'" data-bean="'+b.id+'" style="--rc:'+regCol(b.origin)+';--md:'+MD[i]+'"><span class="ab-ppl">'+beanPic(b,'xs')+'</span>'+
        '<b class="ab-pn">'+esc(beanTitle(b))+'</b><small class="ab-pdo">Door '+b.cal.d+(o?' · '+flagOf(o):'')+'</small><span class="bcl-rt">'+beanSVG+String(b.rating).replace('.5','½')+'</span><span class="ab-step">'+(i+1)+'</span></button>'};
      // Top coffees as the Top 5 page: the three best on the lit stage's podium (the winner crowned, in the middle), each
      // on its plate with its rating; then two honourable mentions.
      const tv=b=>({b,v:b,name:beanTitle(b),ro:b.roaster||'',o:b.origin||'',fl:realO(b)?flagOf(b.origin):''});
      const col=i=>{const b=rk[i],r=i+1;if(!b)return '<span class="t5-col t5-c'+r+' empty" style="--m:'+MEDAL[r]+'"><span class="t5-sp" aria-hidden="true"></span><span class="t5-blk"><b class="t5-nm">Door to rate</b><em class="t5-no" aria-hidden="true">'+r+'</em></span></span>';
        return '<button type="button" class="t5-col t5-c'+r+'" data-bean="'+b.id+'" style="--m:'+MEDAL[r]+'"><span class="t5-sp" aria-hidden="true"></span>'+(r===1?'<span class="t5-cr" aria-hidden="true">'+CROWN+'</span>':'')+t5pl(tv(b))+
          '<span class="t5-blk"><b class="t5-nm">'+esc(beanTitle(b))+'</b><small>Door '+b.cal.d+'</small><span class="bcl-rt ab-prt">'+beanSVG+String(b.rating).replace('.5','½')+'</span><em class="t5-no" aria-hidden="true">'+r+'</em></span></button>'};
      const w=rk[0],hm=rk.slice(3,6);
      // Coffees rated the same: the earlier door comes first, and you can put one above the other (kept with the calendar).
      const tp=rk.slice(0,6).map((b,i)=>i&&b.rating===rk[i-1].rating?[rk[i-1],b]:null).filter(Boolean);
      const ties=tp.length?'<div class="ab-ties"><p>Rated the same? The earlier door comes first.</p><div class="ab-tiel">'+tp.map(([a,b])=>'<button type="button" class="ab-tie" data-advup="'+b.id+'" aria-label="Put '+esc(beanTitle(b))+' above '+esc(beanTitle(a))+'"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></i><span><b>'+esc(beanTitle(b))+'</b><small>Move above '+esc(beanTitle(a))+'</small></span></button>').join('')+'</div></div>':'';
      const topP=rk.length?'<div class="ab-t5"><div class="t5"><div class="t5-stage" style="--rc:'+regCol(w.origin)+'"><span class="t5-bg" aria-hidden="true">'+(realO(w)?bpScene(w.origin,'t5-scene'):'')+'</span>'+
          '<span class="t5-beam" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M40 0h20l40 100H0z" fill="currentColor"/><path d="M45 0h10l22 100H23z" fill="currentColor"/></svg></span><div class="t5-pod" role="group" aria-label="Podium">'+[1,0,2].map(col).join('')+'</div></div>'+ties+
        (hm.length?'<div class="t3hm t5-hm"><div class="t5-hmh"><b>'+HM_SVG+'Honourable mentions</b></div><div class="t3hm-l ab-hml">'+hm.map(b=>'<button type="button" class="t3hm-i" data-bean="'+b.id+'">'+t5pl(tv(b),'ab-hmp')+'<span class="ab-hmt"><b>'+esc(beanTitle(b))+'</b><em>Door '+b.cal.d+'</em><span class="bcl-rt">'+beanSVG+String(b.rating).replace('.5','½')+'</span></span></button>').join('')+'</div></div>':'')+'</div></div>'
        :'<p class="ab-cap">Rate the coffees behind the doors to see your top coffees here.</p>';
      const T=(k,ic,l)=>'<button type="button" data-abt="'+k+'" aria-pressed="'+(ABTAB===k)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+ic+'"/></svg><span>'+l+'</span></button>';
      const taste=notes.length?'<div class="yn-plate ab-wheel">'+noteWheelSVG(notes)+'</div><div class="tn-chips yn-chips ab-chips">'+notes.slice(0,12).map(w=>{const n=tnLeaf(w);return npill(n?n.n:w,n?n.c:tnColor(w),'tn-x')}).join('')+'</div>':'<p class="hint">Add the tasting notes of the coffees behind the doors to see the box’s flavours.</p>';
      const origins='<div class="ab-os">'+[...om.entries()].sort((a,b)=>b[1].n-a[1].n).map(([o,x])=>'<div class="ab-o" style="--rc:'+regCol(o)+'"><span class="ab-of">'+flagOf(o)+'</span><b>'+esc(originName(o))+'</b><small>'+x.n+' door'+(x.n===1?'':'s')+'</small>'+(x.r.length?'<span class="bcl-rt">'+beanSVG+(x.r.reduce((a,v)=>a+v,0)/x.r.length).toFixed(1)+'</span>':'')+'</div>').join('')+'</div>'+
        (pm.size?'<div class="ab-ps">'+[...pm.entries()].sort((a,b)=>b[1]-a[1]).map(([k,n])=>'<span class="bcl-ch"><b>'+n+'</b> '+esc(shortName(PROCESSES[k].name).replace(/\s*\(.*\)$/,''))+'</span>').join('')+'</div>':'');
      // Ratings: the box in figures (its average, the best and the lowest door, how many rated), each door so far as a
      // bar against the box's average, how many doors got each rating, and the box against all your other coffees.
      const rated=bs.filter(([,b])=>b.rating),fr=v=>String(v).replace('.5','½');
      const rates=!rated.length?'<p class="ab-cap">Rate the coffees behind the doors to see how the box is going.</p>':(()=>{
        const avg=rated.reduce((a,[,b])=>a+b.rating,0)/rated.length,hi=rated.reduce((m,x)=>x[1].rating>m[1].rating?x:m),lo=rated.reduce((m,x)=>x[1].rating<m[1].rating?x:m);
        // In figures, as the box's own card: the average and how many are rated as rings, the best and the lowest as their
        // doors (the number on a door tile).
        const ring=(p,v)=>'<span class="ab-ring" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" class="gt"/><circle cx="20" cy="20" r="16" class="ga" pathLength="100" stroke-dasharray="'+Math.round(p)+' 100" transform="rotate(-90 20 20)"/></svg><b>'+v+'</b></span>';
        const door=(n,cls)=>'<span class="ab-rdoor'+(cls?' '+cls:'')+'" aria-hidden="true"><i>'+n+'</i></span>';
        const cell=(vis,k,lab)=>'<span class="ab-st" role="img" aria-label="'+lab+'"><span class="ab-v">'+vis+'</span><small>'+k+'</small></span>';
        const figs='<div class="ab-stats ab-rstats">'+cell(ring(avg/5*100,avg.toFixed(1)),'average','Average '+avg.toFixed(1))+cell(door(hi[0],'hi'),'best','Best: door '+hi[0]+', '+hi[1].rating)+
          cell(door(lo[0]),'lowest','Lowest: door '+lo[0]+', '+lo[1].rating)+cell(ring(rated.length/s.open*100,rated.length),'rated','Rated '+rated.length+' of '+s.open)+'</div>';
        // The doors so far (to today, or the last one opened), the average as a dashed line across them.
        const last=Math.max(t||0,...bs.map(([d])=>d)),nn=Math.min(c.n,Math.max(last,6)),W=300,H=120,bw=W/nn,ay=H-avg/5*H;
        const chart='<div class="ab-chart"><svg viewBox="0 0 '+W+' '+(H+18)+'" role="img" aria-label="Each door’s rating, the box average '+avg.toFixed(1)+'">'+[1,2,3,4,5].map(v=>'<line x1="0" x2="'+W+'" y1="'+(H-v/5*H).toFixed(1)+'" y2="'+(H-v/5*H).toFixed(1)+'" class="ab-gl"/>').join('')+
          Array.from({length:nn},(_,i)=>{const b=s.doors.get(i+1),r=b&&b.rating||0,w=Math.min(bw*.62,26),x=i*bw+(bw-w)/2;
            return (r?'<rect x="'+x.toFixed(1)+'" y="'+(H-r/5*H).toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+(r/5*H).toFixed(1)+'" rx="'+Math.min(w/2,8).toFixed(1)+'" class="ab-bar'+(b===hi[1]?' top':'')+'"/><text x="'+(x+w/2).toFixed(1)+'" y="'+(H-r/5*H-5).toFixed(1)+'" class="ab-bv">'+fr(r)+'</text>':
              '<rect x="'+x.toFixed(1)+'" y="'+(H-6)+'" width="'+w.toFixed(1)+'" height="6" rx="3" class="ab-nr"/>')+'<text x="'+(x+w/2).toFixed(1)+'" y="'+(H+14)+'" class="ab-tx'+(i+1===t?' now':'')+'">'+(i+1)+'</text>'}).join('')+
          '<line x1="0" x2="'+W+'" y1="'+ay.toFixed(1)+'" y2="'+ay.toFixed(1)+'" class="ab-avl"/></svg></div>';
        // How many doors got each rating, best first.
        const steps=[...new Set(rated.map(([,b])=>b.rating))].sort((a,b)=>b-a),mx=Math.max(...steps.map(v=>rated.filter(([,b])=>b.rating===v).length));
        const dist='<div class="ab-dist">'+steps.map(v=>{const n=rated.filter(([,b])=>b.rating===v).length;return '<div class="ab-dr2"><span class="bcl-rt">'+beanSVG+fr(v)+'</span><span class="ab-db"><i style="width:'+Math.round(n/mx*100)+'%"></i></span><b>'+n+' door'+(n===1?'':'s')+'</b></div>'}).join('')+'</div>';
        // The box against the rest of your coffees.
        const others=BEANS.filter(b=>b.rating&&!(b.cal&&b.cal.id===c.id)),oa=others.length?others.reduce((a,b)=>a+b.rating,0)/others.length:0,dd=oa?avg-oa:0;
        // The box against your other coffees, head to head as two doors: the box's own photo behind one, your best other
        // coffee behind the other, each with its average on the door's glass pill, the difference between them.
        const ob=others.slice().sort((a,b)=>b.rating-a.rating)[0],same=Math.abs(dd)<.05,up=dd>0;
        const vd=(pic,tab,v,cls)=>'<span class="ab-vd'+(cls?' '+cls:'')+'">'+pic+'<i class="ab-vt">'+tab+'</i><span class="adv-dr">'+beanSVG+v+'</span></span>';
        const vs=oa?'<div class="ab-vs2"><b class="ab-vsh">'+(same?'Level with your other coffees':up?'Better than your other coffees':'Below your other coffees')+'</b>'+
          '<div class="ab-vsr"><span class="ab-vc">'+vd(c.img?'<span class="bpic hero" data-bimg="'+c.id+'"><span class="bph">'+advBoxSVG+'</span></span>':'<span class="ab-vbx" aria-hidden="true">'+advBoxSVG+'</span>','Box',avg.toFixed(1),up||same?'win':'')+'<small>This box · '+rated.length+' rated</small></span>'+
            '<span class="ab-vm" role="img" aria-label="'+(same?'Level':(up?'Up ':'Down ')+Math.abs(dd).toFixed(1))+'"><i>vs</i><b class="'+(same?'':up?'up':'dn')+'">'+(same?'=':(up?'+':'−')+Math.abs(dd).toFixed(1))+'</b></span>'+
            '<span class="ab-vc">'+vd(beanPic(ob,'adv'),'Others',oa.toFixed(1),!up&&!same?'win':'')+'<small>Your other '+others.length+' coffee'+(others.length===1?'':'s')+'</small></span></div></div>':'';
        return figs+chart+'<p class="ab-cap ab-legend"><i></i>The dashed line is the box’s average</p>'+'<h4 class="ab-sh">How the doors rated</h4>'+dist+vs})();
      return '<div class="l-tabs ntab ab-tabs" id="ab-tabs" role="group" aria-label="The box">'+T('top','M8 4h8v5a4 4 0 0 1-8 0z M8 6H5a3 3 0 0 0 3 4 M16 6h3a3 3 0 0 1-3 4 M12 13v4 M8 21h8 M9 17h6','Top coffees')+T('taste','M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0z M12 3v9l7.8 4.5 M12 12l-7.8 4.5','Tastes')+T('orig','M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M3 12h18 M12 3c3 3.5 3 14.5 0 18 M12 3c-3 3.5-3 14.5 0 18','Origins')+T('rate','M5.6 13.6h1.8v5.8H5.6z M11.1 5.2h1.8v14.2h-1.8z M16.6 9.6h1.8v9.8h-1.8z','Ratings')+'</div>'+
        '<div class="ab-pane" data-abp="top"'+(ABTAB==='top'?'':' hidden')+'>'+topP+'</div><div class="ab-pane" data-abp="taste"'+(ABTAB==='taste'?'':' hidden')+'>'+taste+'</div><div class="ab-pane" data-abp="orig"'+(ABTAB==='orig'?'':' hidden')+'>'+origins+'</div><div class="ab-pane" data-abp="rate"'+(ABTAB==='rate'?'':' hidden')+'>'+rates+'</div>'})()+
    '<h3 class="ab-h">Your review of the box</h3><div class="adv-rev"><textarea id="adv-notes" rows="3" maxlength="600" placeholder="The box as a whole: the range of coffees, the surprises, would you get it again?">'+esc(c.notes)+'</textarea></div>'+
    '<button type="button" class="ab-rm" id="adv-del"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14 M10 7V5h4v2 M7 7l1 12h8l1-12"/></svg><span>Remove this calendar</span></button></div>';
  hydrateImgs($('vd-in'));
  // The box's photo shown whole: its band takes the photo's own shape (between square and twice as wide as tall) once it
  // has loaded, instead of a short strip that cut the box off. Once it has scrolled away, a small copy sits by the name
  // in the top bar.
  {const band=$('vd-in').querySelector('.ab-band.ph'),head=$('vd-in').querySelector('.ab-head');if(band&&head){
    const fit=()=>{const im=band.querySelector('img');if(im&&im.naturalWidth){const r=Math.max(1,Math.min(2,im.naturalWidth/im.naturalHeight));band.style.aspectRatio=r.toFixed(3);band.classList.add('fit')}};
    band.addEventListener('load',fit,true);fit();
    if(window.IntersectionObserver){const io=new IntersectionObserver(es=>{for(const e of es)head.classList.toggle('ab-past',!e.isIntersecting&&e.boundingClientRect.top<200)},{threshold:0,rootMargin:'-90px 0px 0px 0px'});io.observe(band)}}}
  let nt=0;$('adv-notes').oninput=e=>{clearTimeout(nt);nt=setTimeout(()=>{c.notes=str(e.target.value,600);saveCals()},400)};
  $('adv-notes').onchange=e=>{clearTimeout(nt);c.notes=str(e.target.value,600);saveCals()};
  $('adv-edit').onclick=()=>openCalEditor(c);
  $('adv-share').onclick=()=>openShare(calDoc(c));
  $('adv-del').onclick=()=>askSheet({title:'Remove this calendar?',text:'Its coffees stay in your gallery.',ok:'Remove',danger:true}).then(ok=>{if(!ok)return;
    for(const b of BEANS)if(b.cal&&b.cal.id===c.id)delete b.cal;saveBeans();if(c.img)BIMG.del(c.id);CALS=CALS.filter(x=>x.id!==c.id);saveCals();d.close();renderBeans();toast('Calendar removed')});
  $('vd-in').onclick=e=>{const tb=e.target.closest('[data-abt]');if(tb){ABTAB=tb.dataset.abt;document.querySelectorAll('#ab-tabs [data-abt]').forEach(x=>x.setAttribute('aria-pressed',x===tb));document.querySelectorAll('#vd-in [data-abp]').forEach(x=>x.hidden=x.dataset.abp!==ABTAB);return}
    const r=e.target.closest('[data-door]');
    if(r){if(r.classList.contains('opening'))return;const n=+r.dataset.door,b=s.doors.get(n);
      calEnter(c,n,b?()=>{ADVFROM=c.id;openBean(b.id)}:()=>{ADVRET=c.id;openBeanEditor(null,{roaster:c.roaster,bag:c.g,shelf:false,tried:calDay(c,n),cal:{id:c.id,d:n}})});return}
    const up=e.target.closest('[data-advup]');if(up){calUp(c,up.dataset.advup);openCal(c.id);const t=document.querySelector('#vd-in .ab-ties');if(t)t.scrollIntoView({block:'center'});return}
    const bb=e.target.closest('#vd-in [data-bean]');if(bb){const b=beanById(bb.dataset.bean);if(b&&b.cal){const rect=bb.getBoundingClientRect(),under=calSnap();ADVFROM=c.id;openBean(b.id);VD_BACK=()=>calBackFX(c.id,b.cal.d);calGrow(rect,under)}}};
  showDlg(d);$('vd-x').onclick=()=>d.close();
  // Back from a door: the page slides back, and that door swings shut.
  if(back){if(!o.fx)calSlide(-1);const r=document.querySelector('.adv-door[data-door="'+back+'"]');if(r){r.scrollIntoView({block:'center'});if(!RM())r.classList.add('back')}}
  else d.scrollTop=0}

// Under the total: whose number it is and its place among your calendars.
let ABTAB='top';
function advSub(c,s,sc,rk,pos){return [sc.n?'Average of the '+sc.n+' coffee'+(sc.n===1?'':'s')+' you’ve rated':'Rate the coffees behind the doors to see it',
  rk.length>1&&pos>=0?'#'+(pos+1)+' of your '+rk.length+' calendars':''].filter(Boolean).join(' · ')}
// Adding or editing the box itself.
function openCalEditor(c){const d=$('vd'),isNew=!c,C=c||{name:'',roaster:'',year:new Date().getMonth()<6?new Date().getFullYear()-1:new Date().getFullYear(),n:24,g:50};

  // As Add a coffee: the box on its plate over the season's band, a pencil for its photo, the name and the roastery under
  // it; then the box in three tiles (doors, grams behind each, the year), each − value +, and its doors drawn as you set them.
  const I=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
  const ring=(id,lab,v,min,max,unit)=>'<div class="acf-d" data-acd="'+id+'"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="tk-tr" cx="32" cy="32" r="27"/><circle class="tk-ar" cx="32" cy="32" r="27" pathLength="100" stroke-dasharray="0 100"/></svg>'+
    '<span class="acf-dv"><input id="'+id+'" type="number" inputmode="none" readonly tabindex="-1" min="'+min+'" max="'+max+'" value="'+v+'" aria-label="'+lab+'">'+(unit?'<small>'+unit+'</small>':'')+'</span><span class="acf-dl">'+lab+'</span></div>';
  $('vd-in').innerHTML='<div class="vd-head bf3-head"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button></div>'+
   '<div class="vd-body beform bf3 acf">'+
   '<div class="bf3-hero">'+bnBand({origin:'',base:'bf3-band'})+''+
     '<div class="be-photo" id="ac-photo" role="button" tabindex="0" aria-label="Add a photo of the box"><span class="bph">'+advBoxSVG+'</span></div>'+
     '<button type="button" class="ro-logo-ed bf5-ed" id="ac-phed" aria-label="Photo of the box" aria-haspopup="menu" aria-expanded="false" title="Photo">'+I('M4 20h4L19 9l-4-4L4 16z')+'</button>'+
     '<div class="ro-logo-menu bf5-menu" id="ac-phmenu" role="menu" hidden><button type="button" role="menuitem" id="ac-cam">'+I('M4 8h3l2-2.5h6L17 8h3v11H4z M12 10.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z')+'Take a photo</button><button type="button" role="menuitem" id="ac-pick">'+I('M4 5h16v14H4z M4 16l5-5 4 4 2-2 5 5 M15.5 8.5h.01')+'Choose a photo</button><button type="button" role="menuitem" class="danger" id="ac-rmp" hidden>'+I('M5 7h14 M10 7V5h4v2 M7 7l1 12h8l1-12')+'Remove the photo</button></div></div>'+
   '<input type="file" id="ac-camf" accept="image/*" capture="environment" hidden><input type="file" id="ac-file" accept="image/*" hidden>'+
   '<div class="bf3-lab"><h2 class="bf3-k acf-k" id="vd-title"><span class="acf-mk">'+advBoxSVG+'</span>'+(isNew?'Add an advent calendar':'Edit the calendar')+'</h2>'+
     '<label class="vh" for="ac-name">Calendar name</label><textarea id="ac-name" class="bf3-name" rows="1" maxlength="60" autocomplete="off" placeholder="Calendar name">'+esc(C.name)+'</textarea>'+
     '<div class="bf3-ro"><span class="bf3-romk" id="ac-romk" aria-hidden="true"></span><div class="acw"><label class="vh" for="ac-roaster">Roastery</label><input id="ac-roaster" maxlength="50" value="'+esc(C.roaster)+'" autocomplete="off" placeholder="Roastery" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="ac-rsug"><div class="acl" id="ac-rsug" role="listbox" aria-label="Roasteries you’ve had" hidden></div></div></div></div>'+
   // The box as a ticket on the season's card, as Log a brew's cup: three rings (doors, grams behind each, the year), one
   // − value + for the ring you picked, then its doors drawn under the perforation, and when they open.
   '<section class="acf-box" aria-label="The box"><div class="acf-h"><span class="acf-art" aria-hidden="true">'+advBoxSVG+'</span><b>The box</b><span class="acf-kg" id="acf-kg"></span></div>'+
     '<div class="acf-ds" role="group" aria-label="The box in numbers">'+ring('ac-n','Doors',C.n,1,31,'')+ring('ac-g','Each',C.g,1,500,'g')+ring('ac-year','Year',C.year,2000,2100,'')+'</div>'+
     '<div class="acf-st"><button type="button" data-acs="-1" aria-label="Less">−</button><span class="acf-sv" id="acf-sv"></span><button type="button" data-acs="1" aria-label="More">+</button></div>'+
     '<div class="acf-strip" id="acf-strip" aria-hidden="true"></div><p class="acf-sum" id="acf-sum"></p></section>'+
   '<div class="actions ib-row bf5-acts"><button type="button" class="pbtn main" id="ac-save">'+I(isNew?'M12 5v14 M5 12h14':'M5 12.5l4.5 4.5L19 7.5')+'<span>'+(isNew?'Add the calendar':'Save changes')+'</span></button></div></div>';
  {const rows=roasterRows();autoList($('ac-roaster'),$('ac-rsug'),q=>rows(q))}
  const romk=()=>{const v=$('ac-roaster').value.trim();$('ac-romk').innerHTML=v&&typeof roPlate==='function'?roPlate(v):'<span class="bf3-shop">'+I('M4 9.5 5.5 4h13L20 9.5 M4 9.5h16 M5 9.5V20h14V9.5 M9.5 20v-5h5v5')+'</span>'};romk();$('ac-roaster').addEventListener('input',romk);$('ac-roaster').addEventListener('change',romk);
  {const ta=$('ac-name'),fit=()=>{ta.style.height='auto';ta.style.height=ta.scrollHeight+'px'};ta.addEventListener('input',fit);ta.addEventListener('keydown',e=>{if(e.key==='Enter')e.preventDefault()});requestAnimationFrame(fit)}
  // The box as you set it: each ring filled as far as its number goes, one little door per day (those gone by lit, today's
  // marked), how much coffee in all, and when it runs.
  let AK='ac-n';const RG={'ac-n':[1,31],'ac-g':[10,250],'ac-year':[0,0]};
  const strip=()=>{const n=clamp(Math.round(+$('ac-n').value||0),1,31),g=clamp(Math.round(+$('ac-g').value||0),1,500),y=Math.round(+$('ac-year').value||0),kg=n*g;
    const now=new Date(),ty=now.getFullYear(),dec=now.getMonth()===11,open=y<ty?n:y>ty?0:dec?Math.min(n,now.getDate()):0;
    for(const el of $('vd-in').querySelectorAll('[data-acd]')){const k=el.dataset.acd,[lo,hi]=RG[k],v=+$(k).value||0,fr=k==='ac-year'?(n?open/n:0):clamp((v-lo)/(hi-lo),.04,1);
      el.querySelector('.tk-ar').setAttribute('stroke-dasharray',(Math.max(fr,.02)*100).toFixed(1)+' 100');el.classList.toggle('on',k===AK)}
    const lab={'ac-n':'Doors','ac-g':'Grams behind each door','ac-year':'Year'}[AK];
    setHTML($('acf-sv'),'<b>'+esc(String($(AK).value||'–'))+(AK==='ac-g'?'<small>g</small>':'')+'</b><span class="vh">'+lab+'</span>');
    setHTML($('acf-strip'),Array.from({length:n},(_,i)=>'<i class="'+(i<open?'op':'')+(y===ty&&dec&&i+1===now.getDate()?' td':'')+'"><b>'+(i+1)+'</b></i>').join(''));
    setTxt($('acf-kg'),kg>=1000?(Math.round(kg/100)/10)+' kg':kg+' g');
    setTxt($('acf-sum'),'1 to '+n+' December'+(y?' '+y:'')+' · '+n+' × '+g+' g')};strip();
  for(const id of ['ac-n','ac-g','ac-year']){$(id).addEventListener('input',strip);$(id).addEventListener('focus',()=>{AK=id;strip()})}
  $('vd-in').querySelector('.acf-ds').onclick=e=>{const d=e.target.closest('[data-acd]');if(!d)return;AK=d.dataset.acd;strip()};
  $('vd-in').querySelector('.acf-st').onclick=e=>{const b=e.target.closest('[data-acs]');if(!b)return;const x=$(AK),st=AK==='ac-g'?5:1;
    x.value=clamp((Math.round(+x.value||0))+(+b.dataset.acs)*st,+x.min,+x.max);strip()};
  let photo=null,changed=false;
  const show=u=>{const p=$('ac-photo');p.classList.toggle('has',!!u);p.querySelector('img')?.remove();if(u){const i=new Image();i.alt='Photo of the calendar';i.src=u;p.prepend(i)}
    let rm=$('ac-rm');if(u&&!rm){p.insertAdjacentHTML('beforeend','<button type="button" class="be-rm" id="ac-rm" aria-label="Remove the photo">'+XI+'</button>');$('ac-rm').onclick=e=>{e.stopPropagation();photo=null;changed=true;show(null)}}else if(!u&&rm)rm.remove()};
  if(c&&c.img)BIMG.get(c.id).then(u=>{if(u&&!changed){photo=u;show(u)}});
  const take=async f=>{if(!f)return;try{photo=await shrinkPhoto(await fileURL(f),900);changed=true;show(photo)}catch(e){toast('Couldn’t open that photo')}};
  {const m=$('ac-phmenu'),ed=$('ac-phed'),shut=()=>{m.hidden=true;ed.setAttribute('aria-expanded','false')};
    ed.onclick=e=>{e.stopPropagation();const o=m.hidden;m.hidden=!o;ed.setAttribute('aria-expanded',o);$('ac-rmp').hidden=!$('ac-rm')};
    $('vd-in').addEventListener('click',e=>{if(!m.hidden&&!e.target.closest('#ac-phmenu,#ac-phed'))shut()});
    $('ac-cam').onclick=()=>{shut();$('ac-camf').click()};$('ac-pick').onclick=()=>{shut();$('ac-file').click()};$('ac-rmp').onclick=()=>{shut();const r=$('ac-rm');if(r)r.click()}}
  $('ac-photo').onclick=e=>{if(e.target.closest('#ac-rm'))return;$('ac-file').click()};
  $('ac-photo').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('ac-file').click()}};
  $('ac-camf').onchange=$('ac-file').onchange=e=>{const f=e.target.files[0];e.target.value='';take(f)};
  // Saving or cancelling steps back to the calendar (the editor is not left as a step to come back to).
  $('ac-save').onclick=async()=>{const n=okCal({...(c||{}),id:c?c.id:uid().replace(/[^a-z0-9]/g,'').slice(0,20),name:$('ac-name').value,roaster:$('ac-roaster').value,year:$('ac-year').value,n:$('ac-n').value,g:$('ac-g').value,img:changed?!!photo:!!(c&&c.img),ts:c?c.ts:Date.now()});
    if(!n.name&&!n.roaster){toast('Add a name or the roastery first');$('ac-name').focus();return}
    if(changed){if(photo){if(!await BIMG.put(n.id,photo)){n.img=false;toast('The photo couldn’t be saved on this device')}}else BIMG.del(n.id)}
    if(changed&&typeof photoRefresh==='function')photoRefresh(n.id);
    const i=CALS.findIndex(x=>x.id===n.id);if(i>=0)CALS[i]=n;else CALS.unshift(n);saveCals();
    // The roaster of a new box fills in for doors still without one.
    if(c&&c.roaster!==n.roaster){for(const b of BEANS)if(b.cal&&b.cal.id===n.id&&(!b.roaster||b.roaster===c.roaster))b.roaster=n.roaster;saveBeans()}
    renderBeans();if(c)vdBack(()=>openCal(n.id));else openCal(n.id);toast(isNew?'Calendar added: tap a door to add its coffee':'Saved')};
  showDlg(d);d.scrollTop=0;$('vd-x').onclick=()=>{if(c)vdBack(()=>openCal(c.id));else d.close()}}

// Shared as an image, a PDF (the same card) and text: the box, your review, and every door you've opened, in order.
function calDoc(c){const s=calStats(c),doors=[...s.doors.entries()].sort((a,b)=>a[0]-b[0]);
  const sc=calScore(c,s);
  return{heavy:true,card:()=>calCardImg(c),cardTheme:()=>{const o=new Map();for(const b of s.doors.values())if(b.origin)o.set(b.origin,(o.get(b.origin)||0)+1);const t=[...o].sort((a,b)=>b[1]-a[1])[0];return originTheme(t&&t[0])},
    cardName:'advent-'+c.year,cardTitle:'Calendar card',cardSub:'The whole box as one image: its photo, total rating, every door with its coffee, and the best of the box.',
    title:calName(c),sub:s.open+' of '+c.n+' doors opened'+(sc.v?' · rated '+sc.v.toFixed(1)+' of 5':''),
    hero:{pic:{draw:bcAdvBox},tag:'Advent calendar · '+c.year,tagCol:'#C2413A',sub:[c.roaster,c.n+' doors of '+c.g+' g'].filter(Boolean).join('  ·  '),
      stats:(()=>{const o=new Set([...s.doors.values()].map(b=>b.origin).filter(x=>x&&x!=='blend'));return[[sc.v?sc.v.toFixed(1):'–','rating',sc.v/5],[s.open,'of '+c.n+' opened',s.open/c.n],[o.size,o.size===1?'origin':'origins',o.size/Math.max(1,s.open)]]})()},file:'advent-'+c.year,
    blocks:[{kv:[['Roastery',c.roaster||'-'],['Year',String(c.year)],['Doors',c.n+' × '+c.g+' g'],['Total rating',sc.v?sc.v.toFixed(1)+' of 5':'-']],textOnly:true},...(c.notes?[{h:'My review',p:c.notes,textOnly:true},{review:c.notes,r:sc.v,name:window.PROFILE_OK&&PROFILE&&PROFILE.nick||'',what:calName(c)+' '+c.year,fav:(()=>{const b=calRank(c,[...s.doors.values()].filter(b=>b.rating))[0];return b?{id:b.id,t:beanTitle(b),r:b.rating,o:b.origin,sub:['Door '+b.cal.d,b.origin?originName(b.origin):''].filter(Boolean).join('  ·  ')}:null})(),cardOnly:true}]:[]),
      {h:'The doors',doors:doors.map(([n,b])=>[n,beanTitle(b),[b.origin?originName(b.origin):'',b.roaster!==c.roaster?b.roaster:''].filter(Boolean).join(' · '),b.rating||0,b.origin,b.id]),list:doors.map(([n,b])=>'Day '+n+': '+beanTitle(b)+([b.roaster!==c.roaster?b.roaster:'',b.origin?originName(b.origin):''].filter(Boolean).length?' ('+[b.roaster!==c.roaster?b.roaster:'',b.origin?originName(b.origin):''].filter(Boolean).join(', ')+')':'')+(b.rating?' · '+b.rating+' of 5':''))}]}}
