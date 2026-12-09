/* ================= BEAN GALLERY ================= */
// Every coffee you've had, with a photo and a rating in beans. Each year you can crown a top 3, and past years stay
// as your history. It is the Beans tab, with Scan as a page inside it: scanning is how most beans arrive.

// Photos are too big for localStorage, so they live in IndexedDB, keyed by the bean's id. A small cache keeps
// scrolling the gallery from reading the same photo twice.
const BIMG=(()=>{let dbp=null;const cache=new Map();
  const db=()=>dbp||(dbp=new Promise((ok,no)=>{try{const r=indexedDB.open('bb-images',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}}));
  const tx=(mode,fn)=>db().then(d=>new Promise((ok,no)=>{const t=d.transaction('img',mode),r=fn(t.objectStore('img'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)}));
  const get=id=>cache.has(id)?Promise.resolve(cache.get(id)):tx('readonly',s=>s.get(id)).then(v=>{if(typeof v==='string')cache.set(id,v);return v||null}).catch(()=>null);
  // Lists show a smaller copy (720px) of each photo, made once from the full one and kept beside it: decoding a full
  // photo for every row is what made long lists slow on a phone. (It was 360px, which looked soft on a card two
  // columns wide on a sharp phone screen; the new copies are kept under new keys, so the old ones are made again.)
  const T=id=>id+'#t2',S=id=>id+'#s2',OLD=id=>[id+'#t',id+'#s'];
  const thumb=id=>{const k=T(id);if(cache.has(k))return Promise.resolve(cache.get(k));
    return get(k).then(v=>v||get(id).then(full=>full?shrinkPhoto(full,720,.86).then(t=>{cache.set(k,t);tx('readwrite',s=>s.put(t,k)).catch(()=>{});return t}).catch(()=>full):null))};
  // The tiny round pictures (a row's avatar, a podium chip) use a still smaller copy (240px), made from the list copy:
  // decoding the list copy for a 44px circle cost memory and time for nothing.
  const small=id=>{const k=S(id);if(cache.has(k))return Promise.resolve(cache.get(k));
    return get(k).then(v=>v||thumb(id).then(t=>t?shrinkPhoto(t,240,.86).then(u=>{cache.set(k,u);tx('readwrite',s=>s.put(u,k)).catch(()=>{});return u}).catch(()=>t):null))};
  // The old, smaller list copies (from before they were made sharper) are cleared out once, when the phone is idle.
  try{if(!localStorage.getItem('bb-th2'))(window.requestIdleCallback||(f=>setTimeout(f,4000)))(()=>tx('readwrite',s=>{const r=s.openKeyCursor?s.openKeyCursor():s.openCursor();
    r.onsuccess=()=>{const c=r.result;if(!c)return;if(typeof c.key==='string'&&/#[ts]$/.test(c.key))s.delete(c.key);c.continue()};return r}).then(()=>{try{localStorage.setItem('bb-th2','1')}catch(e){}}).catch(()=>{}),{timeout:8000})}catch(e){}
  return{peek:id=>cache.get(id),peekThumb:id=>cache.get(T(id)),peekSmall:id=>cache.get(S(id)),get,thumb,small,
    put:(id,v)=>{cache.set(id,v);cache.delete(T(id));cache.delete(S(id));return tx('readwrite',s=>{s.delete(T(id));s.delete(S(id));OLD(id).forEach(k=>s.delete(k));return s.put(v,id)}).then(()=>true).catch(()=>false)},
    del:id=>{cache.delete(id);cache.delete(T(id));cache.delete(S(id));return tx('readwrite',s=>{s.delete(T(id));s.delete(S(id));OLD(id).forEach(k=>s.delete(k));return s.delete(id)}).then(()=>true).catch(()=>false)},
    // Every photo, for the backup file (not the list copies or the passport stamps, which are made again).
    all:()=>db().then(d=>new Promise(ok=>{const t=d.transaction('img','readonly'),s=t.objectStore('img'),k=s.getAllKeys(),v=s.getAll();
      t.oncomplete=()=>ok(Object.fromEntries(k.result.map((x,i)=>[x,v.result[i]]).filter(([x,u])=>typeof u==='string'&&!/#[ts]$/.test(x)&&!/^stamp:/.test(x))));t.onerror=()=>ok({})})).catch(()=>({})),
    // Everything kept under a prefix ("logo:"), in one read.
    prefix:p=>db().then(d=>new Promise(ok=>{const t=d.transaction('img','readonly'),st=t.objectStore('img'),r=IDBKeyRange.bound(p,p+'\uffff'),k=st.getAllKeys(r),v=st.getAll(r);
      t.oncomplete=()=>ok(Object.fromEntries(k.result.map((x,i)=>[x,v.result[i]]).filter(([,u])=>typeof u==='string')));t.onerror=()=>ok({})})).catch(()=>({})),
    clear:()=>{cache.clear();return tx('readwrite',s=>s.clear()).catch(()=>{})}}})();
// Roastery logos (see roLogo); here so everything that draws the gallery can read them from the start.
const RO_LOGOS=new Map();let LOGOV=0;

const ISO_D=/^\d{4}-\d{2}-\d{2}$/;
const todayISO=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
// Saved beans are checked on the way in: a backup or an old version can't put anything odd on the page.
const BID=/^[a-z0-9]{4,24}$/;
// Days from an ISO date to today (negative for a date still to come).
// The day a coffee joined the gallery, from its timestamp.
const tsISO=t=>{const d=new Date(+t||Date.now());return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
// A coffee's place in time: the day you tried it or, for a bag you haven't opened yet, the day you added it.
const beanDay=b=>b.tried||tsISO(b.ts);
const daysAgo=iso=>Math.round((Date.parse(todayISO()+'T12:00')-Date.parse(iso+'T12:00'))/864e5);
// Diary moments: what kind of entry it is, with its mark and a prompt to start from.
const MOMENTS={opened:['Opened the bag','📦','First impressions: the smell of the bag, the dry grounds…'],note:['Note','✍️','What did you notice in the cup today?'],
  dial:['Dialled in','🎯','The recipe and grind that finally clicked…'],best:['Best cup','🏆','What made this one special?'],shared:['Shared it','🤝','Who did you brew it for, and what did they think?'],
  last:['Last cup','🏁','How it ended, and would you buy it again?']};
// The moments and a brew as line marks, drawn like the app's other icons.
const MOM_IC=(()=>{const P={opened:'M6.5 8.5h11l-.9 12h-9.2z M8 8.5l1.3-4.5h5.4L16 8.5 M12 12.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z',
  note:'M4 20.5h16 M14.6 4.4l3.5 3.5L9 17H5.5v-3.5z M12.4 6.6l3.5 3.5',
  dial:'M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z M12 12l3.8-3.2 M12 6.4v1.4 M6.4 12h1.4 M17.6 12h-1.4',
  best:'M5.5 8.5h11v5a5.5 5.5 0 0 1-5.5 5.5h0a5.5 5.5 0 0 1-5.5-5.5z M16.5 9.5h1.5a2.6 2.6 0 0 1 0 5.2h-1.5 M11 15.6l-2.1-2a1.3 1.3 0 0 1 2.1-1.5 1.3 1.3 0 0 1 2.1 1.5z|-1.5',
  shared:'M2.8 10.5h7.6v3.4a3.8 3.8 0 0 1-7.6 0z M13.6 10.5h7.6v3.4a3.8 3.8 0 0 1-7.6 0z M12 3.5v3 M9.2 4.8l1.3 1.7 M14.8 4.8l-1.3 1.7|0.5',
  last:'M5.5 8.5h11v5a5.5 5.5 0 0 1-5.5 5.5h0a5.5 5.5 0 0 1-5.5-5.5z M16.5 9.5h1.5a2.6 2.6 0 0 1 0 5.2h-1.5 M8.3 13.2l2 2 3.4-3.8|-1.5',
  brew:'M6 9h10v5a5 5 0 0 1-5 5h0a5 5 0 0 1-5-5z M16 10h1.5a2.5 2.5 0 0 1 0 5H16'};
  const SX={opened:'bag',note:'pencil',dial:'gauge',best:'star',shared:'people',last:'cup',brew:'cup'};
  const o={};for(const k in P){const [d,dy]=P[k].split('|');o[k]=SXI[SX[k]]?SXI[SX[k]].replace('class="sxi"','class="sxi mic"'):'<svg class="mic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"'+(dy?' transform="translate(0 '+dy+')"':'')+'/></svg>'}return o})();
const okEntry=e=>{if(!e||typeof e!=='object')return null;const k=MOMENTS[e.k]?e.k:'note',t=str(e.t,600),ph=e.ph===true;if(!t&&k==='note'&&!ph)return null;
  return{id:typeof e.id==='string'&&BID.test(e.id)?e.id:uid().replace(/[^a-z0-9]/g,'').slice(0,20),d:ISO_D.test(e.d)?e.d:todayISO(),k,t,...(ph?{ph}:{})}};
const gramsOrNull=v=>v==null||v===''||!isFinite(+v)?null:Math.round(clamp(+v,0,5000));
const okVar=v=>VBY[String(v||'').split(':')[0]]?String(v):'';
// A coffee's varieties: the first, then up to three more for a blend or a mixed lot. Duplicates and unknowns drop out.
const okVars=b=>{const l=[...new Set([okVar(b.variety),...(Array.isArray(b.vars)?b.vars.map(okVar):[])].filter(Boolean))];return l.slice(0,4)};
function okBean(b){if(!b||typeof b!=='object'||typeof b.id!=='string'||!BID.test(b.id))return null;
  const vl=okVars(b),r=Math.round(clamp(+b.rating||0,0,5)*2)/2,tried=ISO_D.test(b.tried)?b.tried:'',ts=+b.ts||Date.now();
  return{id:b.id,name:str(b.name,60),roaster:str(b.roaster,50),origin:okOrigin(b.origin),...(b.origin==='blend'?{blend:okBlend(b.blend)}:{}),process:PROCESSES[b.process]?b.process:'',
    variety:vl[0]||'',...(vl.length>1?{vars:vl.slice(1)}:{}),roast:['light','medium','dark'].includes(b.roast)?b.roast:'',
    roastDate:ISO_D.test(b.roastDate)?b.roastDate:'',tried,rating:r,flavours:str(b.flavours,300),notes:str(b.notes,600),
    img:!!b.img,scan:typeof b.scan==='string'&&BID.test(b.scan)?b.scan:'',ts,
    // On the shelf: a bag you're drinking now. Coffees saved before shelves existed are on it if tried in the last month.
    shelf:typeof b.shelf==='boolean'?b.shelf:daysAgo(tried||tsISO(ts))<=30,
    // The bag: its size, and what was left when you last said so (brews logged since then are taken off).
    bag:gramsOrNull(b.bag)||0,left:gramsOrNull(b.left),leftAt:+b.leftAt||0,again:b.again==='yes'||b.again==='no'?b.again:'',
    diary:(Array.isArray(b.diary)?b.diary:[]).map(okEntry).filter(Boolean).sort((x,y)=>y.d.localeCompare(x.d)).slice(0,80),
    // Cups brewed with the dial-in's timer: each comes off the bag, unless a logged brew already counts it.
    cups:(Array.isArray(b.cups)?b.cups:[]).filter(c=>c&&typeof c.id==='string'&&BID.test(c.id)&&+c.ts>0&&+c.g>0&&+c.g<=200).map(c=>({id:c.id,ts:+c.ts,g:+c.g})).slice(-60),
    // Earlier bags of the same coffee, kept when you buy it again: roast date, size, and when it was opened and finished.
    // Bags bought before the app, so the count of times you've bought it can start where it really is.
    prior:Math.max(0,Math.min(99,Math.round(+b.prior||0))),
    // Time in the freezer: [from, to] days (to empty while it's still in). The freshness clock stops for those days.
    ...(Array.isArray(b.frz)&&b.frz.length?{frz:b.frz.filter(x=>Array.isArray(x)&&ISO_D.test(x[0])&&(!x[1]||ISO_D.test(x[1]))).map(x=>[x[0],x[1]||'']).slice(-12)}:{}),
    // A door of an advent calendar: which box, and which day.
    ...(b.cal&&typeof b.cal.id==='string'&&BID.test(b.cal.id)&&+b.cal.d>=1&&+b.cal.d<=31?{cal:{id:b.cal.id,d:Math.round(+b.cal.d)}}:{}),
    bags:(Array.isArray(b.bags)?b.bags:[]).filter(x=>x&&typeof x.id==='string'&&BID.test(x.id)).map(x=>({id:x.id,rd:ISO_D.test(x.rd)?x.rd:'',g:gramsOrNull(x.g)||0,on:ISO_D.test(x.on)?x.on:'',off:ISO_D.test(x.off)?x.off:''})).slice(-40)}}
// How many times you've bought a coffee: this bag and every earlier one.
const buys=b=>1+((b&&b.bags)||[]).length+((b&&b.prior)||0);
// The first day you had this coffee: earlier bags count too.
const beanFirst=b=>[beanDay(b),...((b&&b.bags)||[]).map(x=>x.on)].filter(Boolean).sort()[0];
// Bought it again (a "last" entry from an earlier bag doesn't close this one): the bag you finished goes into the coffee's history, and the new one starts fresh on the shelf with
// its own roast date and size. Ratings, notes, the diary and every brew stay as they are.
function rebuyBean(b,rd,g){const opened=b.diary.find(e=>e.k==='opened'),last=b.diary.find(e=>e.k==='last');
  b.bags=[...(b.bags||[]),{id:uid(),rd:b.roastDate||'',g:b.bag||0,on:opened?opened.d:(b.tried||tsISO(b.ts)),off:last&&(!opened||last.d>=opened.d)?last.d:todayISO()}].slice(-40);
  b.roastDate=rd||'';if(g>0)b.bag=g;setLeft(b,b.bag||null);b.shelf=true;b.again='yes';
  b.diary.unshift(okEntry({k:'opened',d:todayISO(),t:'Bought it again'+(buys(b)>2?' ('+ordinal(buys(b))+' bag)':'')}));saveBeans()}
const fmtD=s=>s?new Date(s+'T12:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'';
const ordinal=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
let BEANS=load('bb-beans',[]);BEANS=Array.isArray(BEANS)?BEANS.map(okBean).filter(Boolean):[];
// Blends are kept twice: in the coffee, and in a list of their own that versions of the app from before blends never
// read or write. An older version on another device turns a blend into a coffee with no origin (it doesn't know the
// word), and the sync brings that back here; the list puts the blend back. A coffee given a real origin there stays as it was.
const blendsSide=()=>{const o={};for(const b of BEANS)if(b.origin==='blend'&&b.blend&&b.blend.length)o[b.id]=b.blend;return o};
let BLENDS_TXT=localStorage.getItem('bb-blends')||'';
const BLENDS_BACK=(()=>{let side;try{side=JSON.parse(BLENDS_TXT||'{}')}catch(e){side={}}if(!side||typeof side!=='object')return 0;let n=0;
  for(const b of BEANS)if(!b.origin&&Array.isArray(side[b.id])){const parts=okBlend(side[b.id]);if(parts.length>1){b.origin='blend';b.blend=parts;n++}}return n})();
function saveBlendsSide(){const t=JSON.stringify(blendsSide());if(t===BLENDS_TXT)return;try{localStorage.setItem('bb-blends',t);BLENDS_TXT=t}catch(e){}}
// Put back: saved again so the account has the blend too, and a word that a device still has the older app.
setTimeout(()=>{if(BLENDS_BACK){saveBeans();try{toast(BLENDS_BACK===1?'A blend an older version of the app flattened is back. Update the app on your other devices':BLENDS_BACK+' blends an older version of the app flattened are back. Update the app on your other devices')}catch(e){}}else saveBlendsSide()},1500);
// Top 3 per year: three places (gold, silver, bronze), each a bean id or '' while open, plus a snapshot so a podium
// survives the bean being deleted later.
let TOP3=(t=>{const o={};if(t&&typeof t==='object')for(const [y,v] of Object.entries(t))if(/^\d{4}$/.test(y)&&v&&Array.isArray(v.ids)){
  // Five places (a podium of three, then 4th and 5th) and up to ten honourable mentions. Older saves had three places.
  const ids=[0,1,2,3,4].map(i=>typeof v.ids[i]==='string'&&BID.test(v.ids[i])&&v.ids.indexOf(v.ids[i])===i?v.ids[i]:'');
  const hm=[...new Set((Array.isArray(v.hm)?v.hm:[]).filter(id=>typeof id==='string'&&BID.test(id)&&!ids.includes(id)))].slice(0,10);if(!ids.some(Boolean)&&!hm.length)continue;
  o[y]={ids,hm,snap:(Array.isArray(v.snap)?v.snap:[]).filter(s=>s&&BID.test(s.id)).slice(0,15).map(s=>({id:s.id,name:str(s&&s.name,60),roaster:str(s&&s.roaster,50),origin:okOrigin(s&&s.origin),rating:clamp(+(s&&s.rating)||0,0,5)})),at:+v.at||0}}return o})(load('bb-top3',{}));
const t3has=t=>!!t&&(t.ids.some(Boolean)||(t.hm||[]).length>0);
let BGV=vwGet('bgv','list',v=>v==='list'||v==='grid');
const GV_GRID='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z"/></svg>',GV_LIST='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11 M9 12h11 M9 18h11 M4.5 6h.01 M4.5 12h.01 M4.5 18h.01"/></svg>';
let BQ='',BSORT=vwGet('bsort','recent',v=>['recent','rated','roaster','origin'].includes(v)),BYEAR=vwGet('byear',[],vwStrs).map(String),BF=vwGet('bf',[],vwStrs),BPOD=null,BVIEW='coffees';
// A coffee shows when it fits any of the picked filters and any of the picked years (none picked: all).
const bfAny=b=>!BF.length||BF.some(f=>bfKeep(b,f));
// Cards slide in the first time you see them, not every time the list is sorted or searched.
const BSEEN=new Set();
function saveBeans(){try{localStorage.setItem('bb-beans',JSON.stringify(BEANS));saveBlendsSide();BREV++;if(typeof meSoon==='function')meSoon();reschedule();if(typeof soonCabinet==='function')soonCabinet();return true}catch(e){toast('Couldn’t save: this device’s storage is full');return false}}
const saveTop3=()=>{BREV++;save('bb-top3',TOP3)};
// Changes to the gallery, the log or the scans; opening the tab again with none of them redraws nothing.
let BREV=0,BSIG='';
// What the Beans page shows depends on: your coffees, every change to the brew log (not just new brews), scans, the
// day, trophies and who you are (your brews are the ones under your name).
const beansSig=()=>[BREV,LOGOV,LOGV,LOG.length,SCANS.length,todayISO(),Object.keys(TGOT||{}).length,typeof ME==='string'?ME:''].join('|');
// Every cup you made: brews in your log, plus cups finished with the dial-in's timer that weren't logged. `year` keeps
// it to one year. Each comes with its grams of coffee.
function myCups(year){const inY=ts=>!year||new Date(ts).getFullYear()===year;const used=new Set(LOG.map(l=>l&&l.cup).filter(Boolean));
  const out=LOG.filter(l=>isMine(l)&&inY(brewTs(l))).map(l=>({ts:brewTs(l),g:brewDose(l),log:l}));
  for(const b of BEANS)for(const c of (b.cups||[]))if(!used.has(c.id)&&inY(c.ts))out.push({ts:c.ts,g:c.g,bean:b});return out}
function renderBeansIfChanged(){const s=beansSig();if(s===BSIG&&$('beans-in').firstChild)return;renderBeans()}
const beanYear=b=>+beanDay(b).slice(0,4);
const beanById=id=>BEANS.find(b=>b.id===id);
// Every variety of a coffee, and their names read as a list ("Bourbon & Typica", "Caturra, Castillo & Colombia").
const beanVars=b=>[b.variety,...(b.vars||[])].filter(Boolean);
const varsName=b=>{const n=beanVars(b).map(v=>shortName(vName(v)));return n.length<3?n.join(' & '):n.slice(0,-1).join(', ')+' & '+n[n.length-1]};
const beanTitle=b=>b.name||(b.origin?originName(b.origin)+(b.variety?' '+vName(b.variety):''):'Unnamed coffee');
const flagOf=k=>(oInfo(k)||{}).flag||'';
// Blends: the parts, their flags side by side (or the globe when the parts aren't known), and the origin as words.
const isBlend=b=>!!b&&b.origin==='blend';
const blendParts=b=>isBlend(b)&&Array.isArray(b.blend)?b.blend:[];
const beanFlags=b=>{const p=blendParts(b);return p.length?[...new Set(p.map(x=>flagOf(x.o)))].join(''):flagOf(b&&b.origin)};
// Short: "Blend" or "Ethiopia". Long: "Brazil (Cerrado), Ethiopia (Guji)" for a blend's parts.
const blendPct=x=>x&&x.p?' '+x.p+'%':'';
const beanOrigin=(b,long)=>{const p=blendParts(b);if(long&&p.length)return p.map(x=>originName(x.o)+(x.r?' ('+x.r+')':'')+blendPct(x)).join(', ');return b&&b.origin?originName(b.origin):''};
// The place a bean holds in its year's top 3 (1, 2 or 3), or 0.
const beanRank=b=>{const t=TOP3[beanYear(b)];return t?t.ids.indexOf(b.id)+1:0};
// Up to three honourable mentions a year. A year saved with more (from before the limit) keeps them, but shows its first three.
const HM_MAX=3,hmOf=t=>(t&&t.hm||[]).slice(0,HM_MAX);
const beanMention=b=>{const t=TOP3[beanYear(b)];return !!t&&hmOf(t).includes(b.id)};
const inAnyTop=id=>Object.values(TOP3).some(t=>t.ids.includes(id)||(t.hm||[]).includes(id));
const SH_ICO=SXI.share;
const MEDAL=['','#C9964A','#A49C92','#A8673F','#7F8E97','#8C7B6B'],MEDALN=['','Gold','Silver','Bronze','4th','5th'];
// How a place reads: "Gold · top 3 of 2026", "4th · top 5 of 2026".
const placeLine=(rk,y)=>MEDALN[rk]+' · top '+(rk<=3?3:5)+' of '+y;
// The coffee page's pill, short enough to sit beside its three buttons at any text size: "Gold in 2026", "4th in 2026".
const placeShort=(rk,y)=>MEDALN[rk]+' in '+y;

/* ---------- On the shelf: freshness and what's left in the bag ---------- */
// The brews you logged from the dial-in with this coffee picked (yours only, in a shared log).
// A coffee's brews (yours), in the log's order. The log is filed by coffee once and the index kept only for the work in
// hand (dropped as it ends, when the log changes length, or when it's saved): a page about every coffee asked the whole
// log about each one in turn, a million checks on a big collection.
let BB_IDX=null,BB_LOG=null,BB_N=-1,BB_V=-1;
const beanBrews=b=>{if(!BB_IDX||BB_LOG!==LOG||BB_N!==LOG.length||BB_V!==LOGV){BB_IDX=new Map();BB_LOG=LOG;BB_N=LOG.length;BB_V=LOGV;
    for(const l of LOG){if(!l||!isMine(l))continue;const sid=l.snap&&l.snap.bean&&l.snap.bean.id,add=id=>{if(!id)return;let a=BB_IDX.get(id);if(!a)BB_IDX.set(id,a=[]);a.push(l)};add(sid);if(l.beanId&&l.beanId!==sid)add(l.beanId)}
    queueMicrotask(()=>{BB_IDX=null})}
  return (BB_IDX.get(b.id)||[]).slice()};
// Grams left: what you last said was left (or the full bag), less every brew logged since. null when the bag size isn't known.
// The coffee a brew used: from the dial-in's snapshot, or read from the settings line of a brew logged by hand.
function brewDose(l){const d=l&&l.snap&&+l.snap.dose;if(d>0)return d;const q=typeof parseSettings==='function'?parseSettings(l&&l.settings||''):{};return q.dose>0?q.dose:0}
function gramsLeft(b){const base=b.left!=null?b.left:b.bag;if(!base&&b.left==null)return null;const since=b.left!=null?b.leftAt:b.ts;
  const logged=beanBrews(b).filter(l=>(+l.ts||0)>since),used=new Set(LOG.map(l=>l&&l.cup).filter(Boolean));
  return Math.max(0,Math.round(base-logged.reduce((s,l)=>s+brewDose(l),0)-(b.cups||[]).filter(c=>c.ts>since&&!used.has(c.id)).reduce((s,c)=>s+c.g,0)))}
// A cup brewed with the timer, from the dial-in with this coffee picked: taken off the bag now. Returns its id, so a
// brew logged straight after can say it is the same cup and the bag isn't charged twice.
function takeCup(b,g){if(!b||!(g>0))return null;const c={id:uid(),ts:Date.now(),g:Math.round(g*10)/10};b.cups=[...(b.cups||[]),c].slice(-60);saveBeans();return c.id}
function untakeCup(b,id){if(!b)return;b.cups=(b.cups||[]).filter(c=>c.id!==id);saveBeans()}
const beanDose=b=>{const d=beanBrews(b).map(brewDose).filter(v=>v>0);return d.length?d[0]:(+S.dose||15)};
const cupsLeft=b=>{const g=gramsLeft(b);return g==null?null:Math.floor(g/beanDose(b))};
// Where a bag is in its life, from the roast date: resting (still degassing), at its peak, still lovely, then fading.
const FRESH={rest:['Resting','Give it a few more days: fresh coffee is gassy and brews uneven.'],peak:['At its peak','Brew it now: these are its best weeks.'],
  good:['Still lovely','Past its peak but still sweet. A touch finer if it tastes flat.'],fade:['Fading','Getting tired: grind finer and brew a little hotter to wake it up.']};
// The stretches follow the roast. A light roast is dense and lets its gas out slowly: it tastes muted in its first
// week, is at its best from about day 7 to 30 and stays good for two months. A dark roast is ready in two or three
// days and fades after about a month. A medium roast sits between: resting to day 3, at its peak 4 to 21, still lovely
// to 45. Each is [peak from, peak to, still lovely to]. A bag whose roast isn't set is treated as light, as most
// specialty coffee is.
const FWIN={light:[7,30,60],medium:[4,21,45],dark:[3,14,30]};
// Then the bean itself moves the window by a few days. Dense beans (grown high, or a dense variety such as Geisha,
// the SL types or Ethiopian and Yemeni landraces) let their gas out more slowly: a longer rest and a longer peak. Soft,
// low-grown or large beans (Maragogype, Pacamara) are ready sooner and tire sooner. Naturals, honeys and fermented
// coffees keep their fruit for less long; decaf stales fastest. Brewed mostly as espresso, a coffee wants about five
// more days of rest. And once the bag is open (an "Opened the bag" diary entry) it ages faster: its peak and its
// still-lovely stretch end a few weeks after opening, whatever the roast date says.
const F_DENSE_V=new Set(['geisha','sl28','sl34','sl14','landrace','jarc','kurume','dega','wolisho','wushwush','yemenia','udaini','dawairi','tufahi','jaadi','mokka']),
  F_SOFT_V=new Set(['maragogype','pacamara','maracaturra']),
  F_FRUIT_P=new Set(['natural','pulpednatural','honey','redhoney','blackhoney','hydrohoney','anaerobic','anaerobicnatural','anaerobicwashed','anaerobichoney','doubleanaerobic','carbonic','alchemy','lactic','yeast','koji','extended','thermalshock','mossto','supernatural','coldferment','nitro','raisin','coferment','infused','barrelaged','aerobic','wine']),
  F_DECAF_P=new Set(['swisswater','sugarcane','mountainwater','mcdecaf']),F_OPEN={light:[21,35],medium:[14,28],dark:[10,21]};
// How high the origin grows: the middle of its altitude range ("1,500 to 2,300 m"), or 0 when it isn't given in metres.
const altOf=k=>{const o=k&&oInfo(k),a=o&&o.alt;if(!a)return 0;if(/low/i.test(a))return 900;const n=(a.match(/\d[\d,]*/g)||[]).map(x=>+x.replace(/,/g,'')).filter(x=>x>=100);return n.length?(Math.min(...n)+Math.max(...n))/2:0};
const vBase=v=>String(v||'').split(':')[0];
function freshWin(b){const w=(FWIN[b&&b.roast]||FWIN.light).slice(),why=[];if(!b)return{w,why};
  const vs=[b.variety,...(b.vars||[])].map(vBase).filter(Boolean),alt=isBlend(b)?(a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0)(blendParts(b).map(x=>altOf(x.o)).filter(Boolean)):altOf(b.origin);
  const dense=vs.some(v=>F_DENSE_V.has(v))||alt>=1700,soft=!dense&&(vs.some(v=>F_SOFT_V.has(v))||(alt&&alt<1200));
  if(dense){w[0]+=2;w[1]+=3;w[2]+=5;why.push(vs.some(v=>F_DENSE_V.has(v))?'dense bean':'high-grown')}
  else if(soft){w[0]=Math.max(2,w[0]-1);w[1]-=3;w[2]-=5;why.push(alt&&alt<1200?'low-grown':'large, soft bean')}
  if(F_DECAF_P.has(b.process)){w[0]=Math.max(2,w[0]-1);w[1]=Math.round(w[1]*.75);w[2]=Math.round(w[2]*.7);why.push('decaf')}
  else if(F_FRUIT_P.has(b.process)){w[1]=Math.round(w[1]*.9);w[2]=Math.round(w[2]*.8);why.push(/honey/.test(b.process)?'honey':b.process==='natural'||b.process==='pulpednatural'?'natural':'fermented')}
  // Brewed mostly as espresso (half the brews or more, of at least two): espresso wants a longer rest.
  const br=typeof LOG!=='undefined'?beanBrews(b):[],esp=br.filter(l=>CANONB((l.snap&&l.snap.b)||l.brewer||'')==='espresso').length;
  if(br.length>=2&&esp*2>=br.length){w[0]+=5;w[1]+=5;w[2]+=5;why.push('espresso')}
  // Opened: the bag's clock runs faster from then on.
  const op=b.roastDate&&(b.diary||[]).filter(e=>e.k==='opened'&&e.d>=b.roastDate).map(e=>e.d).sort().pop();
  if(op){const od=Math.round((Date.parse(op+'T12:00')-Date.parse(b.roastDate+'T12:00'))/864e5),cap=F_OPEN[b.roast]||F_OPEN.light;
    const p2=Math.min(w[1],od+cap[0]),g2=Math.min(w[2],od+cap[1]);if(p2<w[1]||g2<w[2]){w[1]=p2;w[2]=g2;why.push('opened '+fmtD(op).replace(/,? \d{4}$/,''))}}
  // Always in order: a peak at least a few days long, and still lovely after it.
  w[1]=Math.max(w[1],w[0]+2);w[2]=Math.max(w[2],w[1]+3);return{w,why}}
// Days spent in the freezer since the roast (a bag still in counts up to today).
const frozenDays=b=>(b.frz||[]).reduce((n,[f,t])=>{const a=Math.max(Date.parse(f+'T12:00'),Date.parse(b.roastDate+'T12:00')),z=t?Date.parse(t+'T12:00'):Date.parse(todayISO()+'T12:00');return n+Math.max(0,Math.round((z-a)/864e5))},0);
const isFrozen=b=>!!(b.frz&&b.frz.length&&!b.frz[b.frz.length-1][1]);
function fresh(b){if(!b.roastDate)return null;const d=daysAgo(b.roastDate)-(b.frz?frozenDays(b):0);if(d<0)return null;const {w,why}=freshWin(b),k=d<w[0]?'rest':d<=w[1]?'peak':d<=w[2]?'good':'fade';
  const fz=isFrozen(b);return{d,k,w,why,fz,roast:b.roast||'',label:fz?'Frozen':FRESH[k][0],tip:fz?'In the freezer: its freshness is on hold at day '+d+'. Thaw it in the sealed bag before opening.':FRESH[k][1]}}
// The bag's window in words, under the line, with what shaped it: so the label isn't a mystery, and a missing roast
// can be set.
const freshWinLine=f=>{const by=[f.roast?f.roast[0].toUpperCase()+f.roast.slice(1)+' roast':'',...f.why].filter(Boolean),lead=by.length?by.join(', ').replace(/^./,c=>c.toUpperCase())+': best':'Best';
  return (f.roast?'':'Taken as light roast. ')+lead+' from day '+f.w[0]+' to '+f.w[1]+', still lovely to day '+f.w[2]};
// Under the freshness tip, only what the line can't show: when the bag was opened (it shortens the window) and, with no
// roast set, that it's read as a light roast.
const freshChips=f=>{const op=(f.why||[]).find(x=>/^opened /.test(x)),c=(d,t)=>'<span class="fr2-chip"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+d+'"/></svg></i>'+esc(t)+'</span>';
  return (op?c('M5 9h14v10.5H5z M7.5 9l1.5-4.5h6L16.5 9 M10 13h4','Opened '+op.slice(7)):'')+(f.roast?'':c('M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z M12 11v5 M12 7.8v.4','Light roast assumed'))};
// The freshness line: its four stretches coloured in proportion (with a little room past "still lovely"), a marker on today.
const freshBar=f=>{const [a,b,c]=f.w,S=c+15,pc=n=>(n/S*100).toFixed(1)+'%';
  return '<span class="fbar" role="img" aria-label="Day '+f.d+' off roast: '+f.label+'"><i class="fz1" style="width:'+pc(a)+'"></i><i class="fz2" style="width:'+pc(b-a+1)+'"></i><i class="fz3" style="width:'+pc(c-b)+'"></i><i class="fz4"></i><b style="left:'+Math.min(100,f.d/S*100).toFixed(1)+'%"></b></span>'};
// A coffee's freshness as a dial: fine ticks all round, a caramel arc from roast day to today (a full ring is the end of
// its lovely weeks), the day in the middle.
const freshRing=f=>{const [,,c]=f.w,S=c+15,t=Math.min(1,f.d/S),R=42,C=2*Math.PI*R;
  return '<span class="bd-fring f-'+f.k+'" role="img" aria-label="Day '+f.d+' off roast: '+esc(f.label)+'"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="'+R+'" class="fr-t"/><circle cx="50" cy="50" r="'+R+'" class="fr-a" transform="rotate(-90 50 50)" stroke-dasharray="'+(C*t).toFixed(1)+' '+C.toFixed(1)+'"/></svg><b>'+f.d+'</b><small>days off roast</small></span>'};
const freshPill=f=>'<span class="fpill f-'+f.k+'">'+f.label+' · day '+f.d+'</span>';
const bagLine=b=>{const g=gramsLeft(b);if(g==null)return '';const pct=b.bag?clamp(g/b.bag*100,0,100):null;
  return '<span class="bagl">'+(pct!=null?'<span class="bagm"><i style="width:'+pct.toFixed(0)+'%"></i></span>':'')+'<small>'+(g?g+' g left'+(b.bag?' of '+b.bag+' g':''):'Bag empty')+'</small></span>'};
// Mark the bag's contents as they are now: brews logged after this are taken off again.
function setLeft(b,g){b.left=gramsOrNull(g);b.leftAt=Date.now()}

/* ---------- Tasting notes in the editor ---------- */
// Notes are kept as words ("Jasmine, Peach"), so a scan, a backup or an older save reads the same. A word on the
// flavour wheel takes its family's colour; anything else (a roaster's "Turkish delight") is kept as you wrote it.
const TN_MAX=12,TN_LEN=300;
// A label's notes as the coffee's notes: whole notes only (never one cut short), up to the most a coffee keeps.
function scanNotes(l){const out=[];for(const n of (Array.isArray(l)?l:[]).map(x=>String(x).trim()).filter(Boolean)){if(out.length>=TN_MAX)break;if([...out,n].join(', ').length>TN_LEN)continue;if(!out.some(x=>x.toLowerCase()===n.toLowerCase()))out.push(n)}return out.join(', ')}
const tnFams=()=>FW.roots.filter(r=>r.n!=='Other');
// Words bags use that the wheel doesn't have, each with the wheel note whose colour and family it takes.
const TN_X={Caramel:'Caramelized','Brown sugar':'Molasses','Cane sugar':'Panela',Sugarcane:'Panela',Cocoa:'Cocoa nib',Cacao:'Cocoa nib',Butterscotch:'Toffee',Fudge:'Brownie',
  Citrus:'Orange',Tangerine:'Mandarin',Clementine:'Mandarin','Blood orange':'Orange','Orange zest':'Orange','Lemon zest':'Lemon','Red apple':'Apple','Green apple':'Apple',
  'Stone fruit':'Peach',Nectarine:'Peach','Red fruit':'Raspberry','Red currant':'Blackcurrant','Black cherry':'Cherry','Tropical fruit':'Mango',Papaya:'Mango',Guava:'Passion fruit',
  Kiwi:'Lime',Watermelon:'Melon',Tamarind:'Date','Dried fruit':'Raisin',
  'Tea-like':'Black tea',Floral:'Jasmine',Lemongrass:'Herb-like',Mint:'Herb-like',Butter:'Custard',Cream:'Custard',Creamy:'Custard',
  Nougat:'Almond',Marzipan:'Almond',Praline:'Hazelnut',Cashew:'Macadamia',Nutty:'Hazelnut','Brown spice':'Cinnamon',Wine:'Winey',Liqueur:'Rum',
  Champagne:'Sparkling wine',Prosecco:'Sparkling wine','Rose wine':'Rosé',Riesling:'White wine','Sauvignon blanc':'White wine','Peach tea':'Peach iced tea','Lemon tea':'Lemon iced tea',
  'Orange flower':'Orange blossom','Coffee flower':'Coffee blossom','Lily of the valley':'Lily','Rose water':'Rose',Florals:'Jasmine','White flowers':'Jasmine','Wildflowers':'Chamomile',
  'Hibiscus tea':'Hibiscus','Pink lemonade':'Lemonade','Yellow peach':'Peach','White peach':'Peach','Ginger beer':'Ginger ale',Soda:'Cream soda',
  'Dr Pepper':'Cola','Lime juice':'Lemonade','Apple juice':'Apple','Cherry pie':'Cherry','Lemon tart':'Lemon','Strawberry jam':'Jam','Candied orange':'Marmalade',Tiramisu:'Brownie',Pastry:'Apple pie'};
// Every note you can pick: the wheel's (bar the defects) and the words above. {n, c, id: the wheel note, g: its group}.
let TN_ALL=null;
const tnNotes=()=>TN_ALL||(TN_ALL=(()=>{const base=FW.leaves.filter(n=>n.cat.n!=='Other'),by=Object.fromEntries(base.map(n=>[n.n,n]));
  return[...base.map(n=>({n:n.n,c:n.c,id:n.id,g:n.parent?n.parent.n:''})),...Object.entries(TN_X).filter(([x,w])=>by[w]&&!by[x]).map(([x,w])=>({n:x,c:by[w].c,id:by[w].id,g:by[w].parent?by[w].parent.n:''}))]})());
// A note's identity keeps its accents (Rosé the wine and Rose the flower are two notes); typing without accents
// still finds the accented one when nothing matches exactly.
const tnKey=t=>String(t).trim().normalize('NFC').toLowerCase().replace(/[’']/g,"'");
// Looked up in two indexes made once (exact, then without accents), not by going through every note each time: the
// Beans page asks for each coffee's notes, which took a phone about 50 ms on its first visit.
let TN_IX=null;
const tnLeaf=w=>{const k=tnKey(w),f=fold(String(w).trim());if(!f)return null;const ns=tnNotes();
  if(!TN_IX||TN_IX.ns!==ns){const ex=new Map(),fo=new Map();for(const n of ns){const a=tnKey(n.n),b=fold(n.n);if(!ex.has(a))ex.set(a,n);if(!fo.has(b))fo.set(b,n)}TN_IX={ns,ex,fo}}
  return TN_IX.ex.get(k)||TN_IX.fo.get(f)||null};
// Every note gets a colour: its own on the wheel, or, for one the wheel doesn't name ("candy", "cherry blossom"), the
// colour of the family its words point to (sweet, fruity, floral…), and a quiet grey only when nothing fits.
const TN_FAM=[[/candy|gumm|lolli|bubblegum|sherbet|jelly bean|sweets/i,'Candy'],[/tropical|exotic|passion|maracuy|pineapple|mango|lychee|guava|papaya|coconut|banana/i,'Tropical fruit'],
  [/stone fruit|peach|apricot|nectarine|plum/i,'Stone fruit'],[/sugar|sweet|syrup|honey|caramel|toffee|molasses|treacle|marshmallow|nougat|fudge|jam|marmalade|cane/i,'Sweet'],
  [/berry|cherry|grape|apple|pear|peach|apricot|plum|mango|melon|lime|lemon|orange|citrus|tropical|fruit|lychee|guava|papaya|kiwi|fig|date|raisin/i,'Fruity'],
  [/blossom|flower|floral|jasmine|rose|lavender|hibiscus|chamomile|bergamot|violet|elder/i,'Floral'],
  [/choc|cocoa|cacao|nut|almond|hazel|peanut|walnut|pecan|praline/i,'Nutty/Cocoa'],
  [/spice|cinnamon|clove|nutmeg|pepper|cardamom|ginger|anise|liquorice|licorice/i,'Spices'],
  [/wine|winey|boozy|rum|whisk|ferment|vinegar|sour|kombucha|sake/i,'Sour/Fermented'],
  [/tea|herb|grass|green|vegetal|mint|tomato|olive|leaf/i,'Green/Vegetative'],
  [/roast|smok|toast|tobacco|cedar|wood|malt|cereal|bread|biscuit/i,'Roasted']];
const tnColor=w=>{const n=tnLeaf(w);if(n)return n.c;const f=TN_FAM.find(([re])=>re.test(w)),r=f&&(FWHEEL.find(x=>x.n===f[1])||FWHEEL.flatMap(x=>x.k).find(x=>x.n===f[1]&&x.c));return r?r.c:'#9AA0A8'};
const tnSplit=s=>{const seen=new Set();return String(s||'').split(/\s*[,;·]\s*/).map(x=>x.trim()).filter(x=>x&&!seen.has(tnKey(x))&&seen.add(tnKey(x)))};
const tnEsc=w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// Notes a coffee is known for: the words in its varieties' and origin's cup descriptions, then the notes the wheel
// links to its process and varieties.
function tnSuggest(o){const base=v=>String(v).split(':')[0];
  const text=fold([...o.vars.map(v=>(VBY[base(v)]||{}).cup),...(o.origins||[o.origin]).map(k=>(oInfo(k)||{}).cup)].filter(Boolean).join(' '));
  const sc2=new Map(),put=(n,v)=>sc2.set(n.n,[n,((sc2.get(n.n)||[])[1]||0)+v]);
  for(const n of tnNotes()){const w=fold(n.n),L=FW.byId[n.id].l||[];if(text&&w.length>2&&new RegExp('\\b'+tnEsc(w)+'\\b').test(text))put(n,3);
    if(TN_X[n.n])continue;for(const l of L){if(o.process&&l==='p:'+o.process)put(n,2);if(o.vars.some(v=>l==='v:'+base(v)))put(n,2)}}
  return[...sc2.values()].sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
// The tasting notes field: the notes as chips, a box to find or type one, notes this coffee is known for, and the
// flavour wheel's families to browse. Returns {val, suggest}.
// The notes as the flavour wheel of the Add a coffee form, to look at: each family a petal in its colour, filled from
// the middle by how many of your notes are in it, the count on it, and all your notes at the centre.
function noteWheelSVG(L){const FAMS=tnFams(),famOf=w=>{const n=tnLeaf(w),f=n&&(FW.byId[n.id]||n);if(f&&f.cat)return f.cat.id;const m=TN_FAM.find(([re])=>re.test(w)),r=m&&FAMS.find(x=>x.n===m[1]);return r?r.id:''};
  const SHORT={'Sour/Fermented':'Sour','Green/Vegetative':'Green','Nutty/Cocoa':'Nutty','Spices':'Spice'};
  const N=FAMS.length,C=160,r0=34,r1=128,P=(a,r)=>[C+r*Math.sin(a*Math.PI/180),C-r*Math.cos(a*Math.PI/180)],f=x=>x.toFixed(1);
  const sec=(a0,a1,ra,rb)=>{const [x0,y0]=P(a0,rb),[x1,y1]=P(a1,rb),[x2,y2]=P(a1,ra),[x3,y3]=P(a0,ra);return 'M'+f(x0)+' '+f(y0)+'A'+rb+' '+rb+' 0 0 1 '+f(x1)+' '+f(y1)+'L'+f(x2)+' '+f(y2)+'A'+ra+' '+ra+' 0 0 0 '+f(x3)+' '+f(y3)+'Z'};
  const cnt={};for(const w of L){const k=famOf(w);if(k)cnt[k]=(cnt[k]||0)+1}
  return '<svg viewBox="0 0 320 320" class="tn-wsvg" role="img" aria-label="'+esc(FAMS.filter(r=>cnt[r.id]).map(r=>r.n+': '+cnt[r.id]).join(', '))+'">'+FAMS.map((r,i)=>{const a0=i*360/N,a1=(i+1)*360/N,am=(a0+a1)/2,n=cnt[r.id]||0,k=n?.34+.2*Math.min(n,3)/3:0,
      [tx,ty]=P(am,r0+(r1-r0)*.73),[ox,oy]=P(am,16).map(v=>v-C),name=SHORT[r.n]||r.n;
    return '<g class="tn-pet'+(n?' has':'')+'" style="--fc:'+r.c+'" transform="translate('+f(ox)+' '+f(oy)+')"><path class="tn-po" d="'+sec(a0,a1,r0,r1)+'"/>'+(n?'<path class="tn-pi" d="'+sec(a0,a1,r0,r0+(r1-r0)*k)+'"/>':'')+
      '<text x="'+f(tx)+'" y="'+f(ty-3)+'" class="tn-pn">'+(n||'')+'</text><text x="'+f(tx)+'" y="'+f(ty+(n?13:4))+'" class="tn-pl">'+esc(name)+'</text></g>'}).join('')+
    '<circle cx="'+C+'" cy="'+C+'" r="44" class="tn-hub"/><text x="'+C+'" y="'+(C+3)+'" class="tn-hn">'+L.length+'</text><text x="'+C+'" y="'+(C+17)+'" class="tn-hl">'+(L.length===1?'note':'notes')+'</text></svg>'}
function tasteInput(host,init,ctx,opt){let L=tnSplit(init),fam=null,at=-1,opts=[];opt=opt||{};
  // Looked up inside this field (the Add a coffee form and the Log a brew form can both be on the page), the count where
  // the caller keeps it.
  const $=id=>id==='tn-n'?(opt.count||document.getElementById('tn-n')):host.querySelector('[id="'+id+'"]');
  host.className='tn-box';
  host.innerHTML='<div class="tn-sel" id="tn-sel"></div>'+
    '<div class="acw tn-find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input id="tn-q" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="Find or type a note" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="tn-list"><div class="acl" id="tn-list" role="listbox" aria-label="Notes" hidden></div></div>'+
    '<div class="tn-sug" id="tn-sug"></div>'+
    '<div class="tn-wheel" id="tn-fams" role="group" aria-label="The flavour wheel"></div>'+
    '<div class="tn-fam" id="tn-fam" hidden></div>';
  const q=$('tn-q'),box=$('tn-list'),has=w=>L.some(x=>tnKey(x)===tnKey(w));
  const chip=(n,on)=>'<button type="button" class="tn-c npill'+(on?' on':'')+'" data-add="'+esc(n.n)+'" aria-pressed="'+on+'" style="--fc:'+n.c+'">'+npD(n.c)+esc(npCap(n.n))+'</button>';
  // The families as petals round a cup, as the flavour wheel: each in its colour, the notes you picked from it
  // filling it from the middle out, how many on it, and your notes in all at the centre. Tap one to open its notes.
  const FAMS=tnFams(),famOf=w=>{const n=tnLeaf(w),f=n&&(FW.byId[n.id]||n);if(f&&f.cat)return f.cat.id;const m=TN_FAM.find(([re])=>re.test(w)),r=m&&FAMS.find(x=>x.n===m[1]);return r?r.id:''};
  const SHORT={'Sour/Fermented':'Sour','Green/Vegetative':'Green','Nutty/Cocoa':'Nutty','Spices':'Spice'};
  const drawWheel=()=>{const N=FAMS.length,C=160,r0=34,r1=128,g=0,P=(a,r)=>[C+r*Math.sin(a*Math.PI/180),C-r*Math.cos(a*Math.PI/180)],f=x=>x.toFixed(1);
    const sec=(a0,a1,ra,rb)=>{const [x0,y0]=P(a0,rb),[x1,y1]=P(a1,rb),[x2,y2]=P(a1,ra),[x3,y3]=P(a0,ra);return 'M'+f(x0)+' '+f(y0)+'A'+rb+' '+rb+' 0 0 1 '+f(x1)+' '+f(y1)+'L'+f(x2)+' '+f(y2)+'A'+ra+' '+ra+' 0 0 0 '+f(x3)+' '+f(y3)+'Z'};
    const cnt={};for(const w of L){const k=famOf(w);if(k)cnt[k]=(cnt[k]||0)+1}
    $('tn-fams').innerHTML='<svg viewBox="0 0 320 320" class="tn-wsvg">'+FAMS.map((r,i)=>{const a0=i*360/N+g,a1=(i+1)*360/N-g,am=(a0+a1)/2,n=cnt[r.id]||0,k=n?.34+.2*Math.min(n,3)/3:0,
        [tx,ty]=P(am,r0+(r1-r0)*.73),[ox,oy]=P(am,16).map(v=>v-C),name=SHORT[r.n]||r.n;
      return '<g class="tn-pet'+(n?' has':'')+'" data-fam="'+r.id+'" role="button" tabindex="0" aria-expanded="false" aria-label="'+esc(r.n)+(n?', '+n+' picked':'')+'" style="--fc:'+r.c+'" transform="translate('+f(ox)+' '+f(oy)+')">'+
        '<path class="tn-po" d="'+sec(a0,a1,r0,r1)+'"/>'+(n?'<path class="tn-pi" d="'+sec(a0,a1,r0,r0+(r1-r0)*k)+'"/>':'')+
        '<text x="'+f(tx)+'" y="'+f(ty-3)+'" class="tn-pn">'+(n||'')+'</text><text x="'+f(tx)+'" y="'+f(ty+(n?13:4))+'" class="tn-pl">'+esc(name)+'</text></g>'}).join('')+
      '<circle cx="'+C+'" cy="'+C+'" r="44" class="tn-hub"/><text x="'+C+'" y="'+(C+3)+'" class="tn-hn">'+L.length+'</text><text x="'+C+'" y="'+(C+17)+'" class="tn-hl">'+(L.length===1?'note':'notes')+'</text></svg>'};
  const drawSel=()=>{const wl=L.map(tnLeaf);drawWheel();
    $('tn-sel').innerHTML=(L.length?'<div class="tn-chips">'+L.map((w,i)=>{const n=wl[i];return'<span class="tn-x npill" style="--fc:'+(n?n.c:'var(--muted)')+'">'+npD(n?n.c:'#9AA0A8')+esc(npCap(n?n.n:w))+'<button type="button" data-rm="'+i+'" aria-label="Remove '+esc(w)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button></span>'}).join('')+'</div>':
      '')+
      (wl.filter(Boolean).length>1?flBar(wl.filter(Boolean).map(n=>[n.id,2])):'');
    {const nn=$('tn-n');if(nn)nn.textContent=L.length?(opt.count?L.length+' note'+(L.length===1?'':'s'):L.length+' of '+TN_MAX):''}if(opt.onChange)opt.onChange(L.slice());drawSug();drawFam()};
  // opt.first: notes to offer before the rest (a brew's bag), under their own label.
  const drawSug=()=>{const fst=(opt.first?opt.first():[]).map(tnLeaf).filter((n,i,a)=>n&&!has(n.n)&&a.findIndex(x=>x&&x.n===n.n)===i),fk=new Set(fst.map(n=>n.n));
    const s=tnSuggest(ctx()).filter(n=>!has(n.n)&&!fk.has(n.n)&&!(opt.skip&&opt.skip(n.n))).slice(0,8);
    $('tn-sug').innerHTML=(fst.length?'<div class="tn-lbl">On the bag</div><div class="tn-cs">'+fst.map(n=>chip(n,false)).join('')+'</div>':'')+(s.length?'<div class="tn-lbl">Known in this coffee</div><div class="tn-cs">'+s.map(n=>chip(n,false)).join('')+'</div>':'')};
  const drawFam=()=>{const f=fam&&FW.byId[fam];$('tn-fam').hidden=!f;host.querySelectorAll('#tn-fams [data-fam]').forEach(b=>{const on=b.dataset.fam===fam;b.setAttribute('aria-expanded',on);b.classList.toggle('on',on)});
    if(!f)return;$('tn-fam').style.setProperty('--fc',f.c);
    // Switching families while one is open eases the new notes in (opening one runs the panel's own entry).
    if(drawFam._f&&drawFam._f!==fam){const e=$('tn-fam');e.classList.remove('again');void e.offsetWidth;e.classList.add('again')}drawFam._f=fam;
    $('tn-fam').innerHTML='<div class="tn-fh"><i style="background:'+f.c+'"></i><b>'+esc(f.n)+'</b></div>'+f.kids.map(g=>{const ls=g.leaf?[g]:g.kids.flatMap(k=>k.leaf?[k]:k.kids);return'<div class="tn-g"><small>'+esc(g.n)+'</small><div class="tn-cs">'+ls.map(n=>chip(n,has(n.n))).join('')+'</div></div>'}).join('')};
  // A chip on the wheel toggles (tap it again to take it off); a note typed or picked from the search never removes
  // one you already have: it's shown as already there.
  const add=(w,toggle)=>{w=String(w).trim().replace(/\s+/g,' ');if(!w)return false;const n=tnLeaf(w);if(n)w=n.n;else w=w[0].toUpperCase()+w.slice(1);
    if(has(w)){if(toggle){L=L.filter(x=>tnKey(x)!==tnKey(w));drawSel()}else flashNote(w);return true}
    if(L.length>=TN_MAX){toast('That’s '+TN_MAX+' notes, plenty for one bag');return false}
    if([...L,w].join(', ').length>TN_LEN){toast('That’s as many notes as fit');return false}
    L.push(w);drawSel();return true};
  const flashNote=w=>{const i=L.findIndex(x=>tnKey(x)===tnKey(w)),el=$('tn-sel').querySelectorAll('.tn-x')[i];if(el){el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}toast(w+' is already in')};
  // Backspace in the empty box takes the last note off only on a second press (the first marks it), so a stray key
  // on a phone keyboard can't remove one.
  let bsArm=false;const unarm=()=>{if(!bsArm)return;bsArm=false;const x=$('tn-sel').querySelector('.tn-x.arm');if(x)x.classList.remove('arm')};
  const close=()=>{box.hidden=true;at=-1;q.setAttribute('aria-expanded','false');q.removeAttribute('aria-activedescendant')};
  const hl=()=>box.querySelectorAll('[role=option]').forEach((o,i)=>{o.setAttribute('aria-selected',i===at);if(i===at){q.setAttribute('aria-activedescendant',o.id);o.scrollIntoView({block:'nearest'})}});
  const draw=()=>{const t=q.value.trim(),f=fold(t);at=-1;if(!f||document.activeElement!==q){close();return}
    const m=tnNotes().filter(n=>fold(n.n).includes(f)).sort((a,b)=>(tnKey(b.n)===tnKey(t))-(tnKey(a.n)===tnKey(t))||fold(a.n).indexOf(f)-fold(b.n).indexOf(f)||a.n.length-b.n.length).slice(0,6);
    opts=m.map(n=>({w:n.n,h:npD(n.c)+'<span class="tn-on">'+esc(n.n)+'</span>'+(has(n.n)?'<em>Added</em>':'<small>'+esc(n.g)+'</small>')}));
    if(!m.some(n=>tnKey(n.n)===tnKey(t)||fold(n.n)===f))opts.push({w:t,h:'<span class="tn-new" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg></span><span class="tn-on">Add “'+esc(t)+'”</span>'});
    box.innerHTML=opts.map((o,i)=>'<div role="option" class="aco tn-o" id="tn-o'+i+'" data-i="'+i+'" aria-selected="false">'+o.h+'</div>').join('');box.hidden=false;q.setAttribute('aria-expanded','true');
    // The closest note on the wheel is ready for Enter; your own words are one step down.
    if(m.length){at=0;hl()}};
  const take=w=>{if(add(w)){q.value='';close()}};
  q.addEventListener('input',draw);q.addEventListener('focus',draw);// Closes a moment after the box loses focus (so a tap on the list lands), unless it has the focus back by then.
  q.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==q)close()},120));
  q.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(box.hidden)return;e.preventDefault();at=(at+(e.key==='ArrowDown'?1:-1)+opts.length)%opts.length;hl()}
    else if(e.key==='Enter'||e.key===','){if(!q.value.trim())return;e.preventDefault();take(at>=0&&!box.hidden?opts[at].w:q.value)}
    else if(e.key==='Escape'&&!box.hidden){e.preventDefault();e.stopPropagation();close()}
    else if(e.key==='Backspace'&&!q.value&&L.length){if(bsArm){bsArm=false;L.pop();drawSel()}else{bsArm=true;const xs=$('tn-sel').querySelectorAll('.tn-x');if(xs.length)xs[xs.length-1].classList.add('arm')}return}
    if(e.key!=='Backspace')unarm()});
  q.addEventListener('blur',unarm);
  // A pasted list ("cherry, cocoa, honey") becomes its notes.
  q.addEventListener('paste',e=>{const t=(e.clipboardData||{}).getData?.('text')||'';if(/[,;·\n]/.test(t)){e.preventDefault();t.split(/\s*[,;·\n]\s*/).forEach(w=>w.trim()&&!has(w)&&add(w));close()}});
  box.addEventListener('pointerdown',e=>e.preventDefault());box.addEventListener('click',e=>{const o=e.target.closest('[data-i]');if(o)take(opts[+o.dataset.i].w)});
  host.addEventListener('click',e=>{const a=e.target.closest('[data-add]'),r=e.target.closest('[data-rm]'),f=e.target.closest('[data-fam]');
    if(a){add(a.dataset.add,true);return}if(r){L.splice(+r.dataset.rm,1);drawSel();return}
    if(f){fam=fam===f.dataset.fam?null:f.dataset.fam;drawFam();if(fam)$('tn-fam').scrollIntoView({block:'nearest',behavior:'smooth'})}});
  $('tn-fams').addEventListener('keydown',e=>{const g=e.target.closest('[data-fam]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();g.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
  drawSel();
  // Whatever is still in the box when you save counts too.
  return{val:()=>{const t=q.value.trim();if(t&&!has(t))add(t);return L.join(', ')},suggest:drawSug,toggle:w=>add(w,true),set:ws=>{L=ws.slice();drawSel()}}}

/* ---------- The diary ---------- */
// A coffee's story: your entries and the brews you logged with it, newest first.
function beanTimeline(b){const fmt=s=>new Date(s+'T12:00');
  return [...b.diary.map(e=>({kind:'entry',d:e.d,t:fmt(e.d).getTime(),e})),
    ...beanBrews(b).map(l=>({kind:'brew',d:'',t:+l.ts||0,l}))].sort((x,y)=>y.t-x.t)}
// One date formatter, made once (making one for every date was a good part of opening a coffee with a long diary).
const DFMT_I=new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short',year:'numeric'}),dfmt=t=>{const d=new Date(t);return isNaN(d)?d.toLocaleDateString():DFMT_I.format(d)};
// The diary as one clean list, a row each: the moment's icon, then the name with the date on the right, and under them
// the details with the rating (or the delete button) on the right, so every row reads the same way.
const DFMT_S=new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short'}),dshort=t=>{const d=new Date(t);return isNaN(d)?'':d.getFullYear()===new Date().getFullYear()?DFMT_S.format(d):dfmt(t)};
function timelineHTML(items,withBean){if(!items.length)return '';
  return '<ol class="tline">'+items.map(it=>{const b=it.bean,head=withBean&&b?'<button type="button" class="tl-bean" data-bean="'+b.id+'" style="--rc:'+regCol(b.origin)+'"><span class="tl-pl">'+beanPic(b,'card')+'</span><b>'+esc(beanTitle(b))+'</b>'+(b.origin?'<span class="tl-fl">'+flagOf(b.origin)+'</span>':'')+'</button>':'';
    const top=(t,d)=>'<div class="tl-row"><b class="tl-t">'+t+'</b><time datetime="'+new Date(d).toISOString().slice(0,10)+'">'+dshort(d)+'</time></div>';
    if(it.kind==='entry'){const [n,ic]=MOMENTS[it.e.k],x=withBean?'':'<button type="button" class="tl-x" data-deldiary="'+it.e.id+'" aria-label="Delete this entry">'+XI+'</button>';
      return '<li class="tl-e k-'+it.e.k+'"><span class="tl-ic" aria-hidden="true">'+(MOM_IC[it.e.k]||ic)+'</span><div class="tl-b">'+head+top(n,it.t)+
      (it.e.t||x?'<div class="tl-row tl-r2">'+(it.e.t?'<p class="tl-note">'+esc(it.e.t)+'</p>':'<span></span>')+x+'</div>':'')+
      (it.e.ph?'<button type="button" class="tl-ph" data-dyph="'+it.e.id+'" aria-label="Open the photo"><span class="tl-pic" data-bimg="'+DPH(it.e.id)+'"></span></button>':'')+'</div></li>'}
    const l=it.l,sn=l.snap||{},B=BREWERS[sn.b||l.brewer],st=+l.stars||0,dz=brewDose(l);
    // A brew: the brewer drawn, then the dose and the recipe as chips, and your rating as the gold pill.
    return '<li class="tl-e k-brew"><span class="tl-ic'+(B?' art':'')+'" aria-hidden="true">'+(B?brewArt(sn.b||l.brewer):MOM_IC.brew)+'</span><div class="tl-b">'+head+top('Brewed'+(B?' on '+esc(B.name):''),it.t)+
      '<div class="tl-row tl-r2"><span class="tl-meta tl-chips">'+[dz?gfmt(dz)+' g':'',sn.rec||''].filter(Boolean).map(x=>'<span class="tl-ch">'+esc(x)+'</span>').join('')+'</span>'+
        (st?'<span class="tl-rt" role="img" aria-label="'+st+' of 5 beans">'+beanSVG+String(st).replace('.5','½')+'</span>':'')+'</div>'+
      (l.notes?'<p class="tl-note">'+esc(l.notes)+'</p>':'')+'</div></li>'}).join('')+'</ol>'}

// A diary photo is kept with the coffee photos, under its entry's id.
const DPH=id=>'dy:'+id;
// A photo full screen; a tap anywhere closes it.
function openPhoto(key){let d=$('phv');if(!d){d=document.createElement('dialog');d.id='phv';d.className='phv';d.setAttribute('aria-label','Photo');document.body.appendChild(d);d.onclick=()=>d.close()}
  d.innerHTML='<button type="button" class="phv-x" aria-label="Close">'+XI+'</button>';const c=BIMG.peek(key)||BIMG.peekThumb(key);
  const add=u=>{d.querySelectorAll('img').forEach(x=>x.remove());const i=new Image();i.alt='';i.src=u;d.appendChild(i)};if(c)add(c);BIMG.get(key).then(u=>{if(u&&u!==c&&d.open)add(u)});d.showModal()}
document.addEventListener('click',e=>{const x=e.target.closest('[data-dyph]');if(x)openPhoto(DPH(x.dataset.dyph))});
// The diary's composer, on a coffee's page (bd) and in the Diary view (dy): the moment, a few words, the day and a photo.
// st keeps what's chosen so far, so a redraw doesn't lose it.
// Writing in the diary: the coffee (in the Diary view) and the kind of moment, each a row of named chips that scrolls
// sideways, then one card holding the words, and under them a slim bar: the date, a photo, and Add.
function dwriteHTML(p,st,top){return '<div class="dwrite" id="'+p+'-write">'+(top?'<p class="dw-lab">Coffee</p>'+top+'<p class="dw-lab">Moment</p>':'')+'<div class="dmoms dw-moms" role="group" aria-label="What kind of moment">'+
    Object.entries(MOMENTS).map(([k,[n,ic]])=>'<button type="button" data-mom="'+k+'" aria-pressed="'+(k===st.mom)+'"><span aria-hidden="true">'+(MOM_IC[k]||ic)+'</span>'+n+'</button>').join('')+'</div>'+
    '<div class="dw-card"><textarea id="'+p+'-dt" rows="2" maxlength="600" aria-label="Diary entry" placeholder="'+esc(MOMENTS[st.mom][2])+'">'+esc(st.t||'')+'</textarea><div class="dw-ph" id="'+p+'-phv"'+(st.ph?'':' hidden')+'>'+dwPh(st)+'</div>'+
    '<div class="dw-bar"><input type="date" id="'+p+'-dd" class="dateinp" value="'+(st.d||todayISO())+'" max="'+todayISO()+'" aria-label="Date" required><input type="file" accept="image/*" id="'+p+'-ph" hidden>'+
      ib('cam','id="'+p+'-cam"',st.ph?'Change the photo':'Add a photo','dw-cam')+pbtn('plus','id="'+p+'-dadd" aria-label="Add to the diary"','Add','main dw-add')+'</div></div></div>'}
const dwPh=st=>st.ph?'<img src="'+st.ph+'" alt="The photo for this entry"><button type="button" class="dw-phx" aria-label="Remove the photo">'+XI+'</button>':'';
// bean(): the coffee it's about. done(b): save and redraw.
function wireDwrite(p,st,bean,done){const w=$(p+'-write');if(!w)return;if(typeof FAB_SHY==='function'){const bar=w.querySelector('.dw-bar');if(bar)FAB_SHY(bar)}
  const ph=()=>{const v=$(p+'-phv');v.hidden=!st.ph;v.innerHTML=dwPh(st);$(p+'-cam').setAttribute('aria-label',st.ph?'Change the photo':'Add a photo')};
  // A moment tapped while you're writing doesn't take the focus from the note (the keyboard would drop and come back).
  w.addEventListener('pointerdown',e=>{if(e.target.closest('[data-mom]')&&document.activeElement===$(p+'-dt'))e.preventDefault()});
  w.onclick=e=>{const m=e.target.closest('[data-mom]');
    if(m){st.mom=m.dataset.mom;w.querySelectorAll('[data-mom]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.mom===st.mom));$(p+'-dt').placeholder=MOMENTS[st.mom][2];$(p+'-dt').focus();
      // With the keyboard up the note stays where you can see it (switching the moment moved it under the top bars).
      requestAnimationFrame(()=>{if(window.kbReveal)kbReveal($(p+'-dt'))});return}
    if(e.target.closest('.dw-phx')){st.ph=null;ph();return}
    if(e.target.closest('.dw-cam'))$(p+'-ph').click()};
  $(p+'-dt').oninput=e=>{st.t=e.target.value};$(p+'-dd').onchange=e=>{st.d=e.target.value};
  $(p+'-ph').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
    try{st.ph=await shrinkPhoto(await fileURL(f),1400);ph()}catch(_){toast('That photo couldn’t be read')}};
  $(p+'-dadd').onclick=async()=>{const b=bean();if(!b){toast('Choose the coffee first');return}const t=$(p+'-dt').value.trim();
    if(!t&&st.mom==='note'&&!st.ph){toast('Write a few words first');$(p+'-dt').focus();return}
    const en=okEntry({k:st.mom,d:$(p+'-dd').value||todayISO(),t,ph:!!st.ph});let msg='Added to the diary';
    if(en.ph&&!await BIMG.put(DPH(en.id),st.ph)){delete en.ph;msg='Added, but the photo couldn’t be saved on this device';if(!t&&en.k==='note'){toast('The photo couldn’t be saved on this device');return}}
    b.diary.unshift(en);b.diary.sort((x,y)=>y.d.localeCompare(x.d));if(en.k==='last')b.shelf=false;if(en.k==='opened'&&!b.shelf)b.shelf=true;
    Object.assign(st,{mom:'note',ph:null,t:'',d:''});done(b,msg)}}
const dropDiaryPhotos=l=>l.forEach(e=>{if(e.ph)BIMG.del(DPH(e.id))});

// Your brews: your own, in a shared log too (logged under the name you joined with, or your profile's name).
const isMine=l=>!!l&&(ownLog(l)||(!l.byId&&!!(window.PROFILE_OK&&PROFILE&&PROFILE.nick&&l.by===PROFILE.nick)));
// Your own brews: trophies and streaks count these, not a teammate's in a shared log.
const MYLOG=()=>LOG.filter(isMine);
const brewTs=l=>+l.ts||Date.parse(l.date)||0;
// Your taste, worked out from the coffees you buy and how you rate them, and from what you brew and taste. A coffee
// you rated 4 or more counts double towards what you like; every bag counts once towards what you buy.
// Rated best: the highest average rating, among keys with at least two rated coffees (one lucky bag can't win); with
// none rated twice, any rated one. Ties go to the one rated more often.
function best(items,f){const m=new Map();for(const b of items){const k=f(b);if(!k||!b.rating)continue;const e=m.get(k)||{k,sum:0,n:0};e.sum+=b.rating;e.n++;m.set(k,e)}
  const all=[...m.values()],pool=all.some(e=>e.n>=2)?all.filter(e=>e.n>=2):all;
  const r=pool.sort((a,c)=>c.sum/c.n-a.sum/a.n||c.n-a.n)[0];return r?{k:r.k,n:r.n,avg:r.sum/r.n}:null}
function tasteOf(bs,ls){const top=(items,f,w)=>{const m=new Map();for(const x of items){const ks=[].concat(f(x)).filter(Boolean),wt=w?w(x):1;for(const k of ks)m.set(k,(m.get(k)||0)+wt)}
    let best=null,n=0;for(const [k,v] of m)if(v>n){best=k;n=v}return best?{k:best,n}:null};
  const like=b=>b.rating>=4?2:b.rating&&b.rating<3?0.5:1;
  const t={origin:top(bs,realO,buys),region:top(bs,b=>{const o=b.origin&&b.origin!=='blend'&&oInfo(b.origin);return o&&o.reg},buys),variety:top(bs,b=>beanVars(b).map(v=>v.split(':')[0]),buys),
    process:top(bs,b=>b.process,buys),roast:top(bs,b=>b.roast,buys),roaster:top(bs,b=>b.roaster&&b.roaster.trim(),buys),
    likedOrigin:best(bs,realO),likedProcess:best(bs,b=>b.process),
    brewer:top(ls,l=>{const b=(l.snap&&l.snap.b)||l.brewer;return b&&CANONB(b)}),regionOrigin:null,recipe:top(ls,l=>{if(!l.snap||!l.snap.rec)return'';const r=bbReady(()=>snapRecipe)?snapRecipe(l.snap):null;return r?r.name:l.snap.rec}),goal:top(ls,l=>l.snap&&l.snap.goal)};
  // Flavours: the families of the notes on the bags you liked and of what you tasted in your brews.
  const fam=new Map(),note=new Map();
  for(const b of bs){const w=like(b);for(const wd of tnSplit(b.flavours)){const n=tnLeaf(wd),leaf=n&&FW.byId[n.id];if(!leaf)continue;fam.set(leaf.cat.id,(fam.get(leaf.cat.id)||0)+w);note.set(leaf.id,(note.get(leaf.id)||0)+w)}}
  for(const l of ls){const w=(+l.stars||3)>=4?2:1;for(const [id,v] of flOf(l)){const leaf=FW.byId[id];if(!leaf)continue;fam.set(leaf.cat.id,(fam.get(leaf.cat.id)||0)+w*v/2);note.set(id,(note.get(id)||0)+w*v/2)}}
  t.families=[...fam].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id])=>FW.byId[id]);t.notes=[...note].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([id])=>FW.byId[id]);
  // The origin you buy most within your favourite region (so the region and its country always agree).
  if(t.region)t.regionOrigin=top(bs.filter(b=>{const o=b.origin&&oInfo(b.origin);return o&&o.reg===t.region.k}),b=>b.origin);
  const rated=bs.filter(b=>b.rating);t.avg=rated.length?rated.reduce((a,b)=>a+b.rating,0)/rated.length:0;t.best=[...rated].sort((a,b)=>b.rating-a.rating||(b.ts||0)-(a.ts||0))[0]||null;
  // Your regular: the coffee you've bought the most times (only once you've bought one again).
  t.regular=[...bs].filter(b=>buys(b)>1).sort((a,b)=>buys(b)-buys(a)||b.rating-a.rating)[0]||null;
  return t}
// One line that sums it up: "Washed Ethiopian heirlooms, light roast, floral and fruity, on a Hario V60."
// Your taste in one sentence of plain statements, each true on its own: the roast and the flavours you like, where your
// coffees mostly come from, and what you brew on ("Light roasts that taste fruity and sweet, mostly from Yemen, brewed
// on a Hario V60"). The top variety and process are listed separately: strung together they read like one coffee.
function tasteLine(t){const o=t.origin&&oInfo(t.origin.k),B=t.brewer&&BREWERS[t.brewer.k],fam=t.families.slice(0,2).map(f=>f.n.toLowerCase().replace(/\//g,' and ')).join(' and ');
  const rs=t.roast?t.roast.k.charAt(0).toUpperCase()+t.roast.k.slice(1)+' roasts':'';
  const head=rs&&fam?rs+' that taste '+fam:rs?'Mostly '+rs.toLowerCase():fam?'Coffees that taste '+fam:'';
  const bits=[head,o?(head?'mostly from ':'Mostly from ')+o.name:'',B?(head||o?'brewed on ':'Brewed on ')+art(B.name)+' '+B.name:''].filter(Boolean);
  return bits.length?bits.join(', ')+'.':''}
// This year in coffee: the counts, then what you bought most (origin, region, variety, process, roast, roastery), how you
// brewed, and the notes you came back to.
// Kept until your coffees, your brews or the day change, so redrawing the page doesn't work it all out again.
// Every year keeps its own card: the year buttons switch between them. A year that is over is saved as it ended
// (bb-yearly), so deleting a coffee or a brew later doesn't change it; anything added to it later still counts.
let YIC_MEMO={k:'',h:''},YIC_Y=null;
let YIC_SNAP=(o=>{const r={};if(o&&typeof o==='object')for(const [y,v] of Object.entries(o))if(/^\d{4}$/.test(y)&&v&&typeof v==='object'&&+v.y===+y)r[y]=v;return r})(load('bb-yearly',{}));
const saveYic=()=>save('bb-yearly',YIC_SNAP);
function yearInCoffeeHTML(){const k=beansSig()+'|'+YIC_Y;if(YIC_MEMO.k===k)return YIC_MEMO.h;const h=yearInCoffeeHTML0();YIC_MEMO={k,h};return h}
// Bags opened in a year: earlier bags by the day they were opened, and each coffee's current bag by its latest
// "opened" entry (or the day it was added). Bags bought before the app have no date and stay out of a year's count.
const bagOn=b=>{const e=b.diary.find(x=>x.k==='opened');return (e&&e.d)||beanDay(b)};
const bagsIn=y=>{const k=String(y);return BEANS.reduce((a,b)=>a+(b.bags||[]).filter(x=>(x.on||'').slice(0,4)===k).length+(String(bagOn(b)).slice(0,4)===k?1:0),0)};
// One year worked out from your coffees and brews: the counts, what you bought most, your taste and notes, and the
// coffees to show (kept by name too, so a saved year still shows them once they're gone).
function yicData(y){const bs=BEANS.filter(b=>beanYear(b)===y),cups=myCups(y);if(!bs.length&&!cups.length)return null;
  const ls=LOG.filter(l=>isMine(l)&&new Date(brewTs(l)).getFullYear()===y),t=tasteOf(bs,ls),K=x=>x?x.k:'';
  const pick=b=>b?{id:b.id,name:beanTitle(b),roaster:b.roaster||'',origin:b.origin||'',rating:b.rating||0,tried:b.tried||'',nb:beanBrews(b).length}:null;
  return {y,n:bs.length,bags:bagsIn(y),cups:cups.length,g:Math.round(cups.reduce((s,c)=>s+(c.g||0),0)),or:new Set(bs.map(realO).filter(Boolean)).size,
    line:bs.length>1?tasteLine(t):'',o:K(t.origin),r:K(t.region),v:K(t.variety),p:K(t.process),ro:K(t.roast),rs:K(t.roaster),br:K(t.brewer),
    notes:t.notes.map(n=>n.id),reg:pick(t.regular),best:pick(t.best),...yicRhythm(y,bs,cups)}}
// How the year went: cups each month, the longest run of days with a cup, the day of the week and the time of day you
// brew most, the coffee you brewed most and the first coffee of the year.
const YIC_HR={early:'Early mornings',morning:'Mornings',afternoon:'Afternoons',evening:'Evenings',late:'Late nights'};
// The year's seasons (the app's: December to February is winter), each with its colour on the card, its icon and the
// shape drawn in the foam of the year's cup.
// Each season: key, name, its colour, icon, months, and a deeper ink of it for text on a light ground.
const YIC_SS=[['winter','Winter','#9CCBEA','snow',[11,0,1],'#2F6E9E'],['spring','Spring','#A8D98F','flower',[2,3,4],'#3F7A2A'],['summer','Summer','#F2C94C','sun',[5,6,7],'#8A6400'],['autumn','Autumn','#E8955A','leaf',[8,9,10],'#A84F17']];
const yicInk=(s,light)=>light?s[5]:s[2];
const yicSsnOf=m=>YIC_SS.find(x=>x[4].includes(m));
const YIC_FOAM={winter:'<g fill="none" stroke="#F6E9D6" stroke-width="2.6" stroke-linecap="round"><path d="M50 36v28 M37.9 43l24.2 14 M37.9 57l24.2-14 M45.5 38.5L50 43l4.5-4.5 M45.5 61.5L50 57l4.5 4.5 M38.6 48.6l5.4-1.4-1.4-5.4 M61.4 51.4l-5.4 1.4 1.4 5.4 M38.6 51.4l5.4 1.4-1.4 5.4 M61.4 48.6l-5.4-1.4 1.4-5.4"/></g>',
  spring:'<g fill="#F6E9D6"><path d="M50 34c4.6 3.8 4.6 9.8 0 13.6-4.6-3.8-4.6-9.8 0-13.6z M66 50c-3.8 4.6-9.8 4.6-13.6 0 3.8-4.6 9.8-4.6 13.6 0z M50 66c-4.6-3.8-4.6-9.8 0-13.6 4.6 3.8 4.6 9.8 0 13.6z M34 50c3.8-4.6 9.8-4.6 13.6 0-3.8 4.6-9.8 4.6-13.6 0z"/><circle cx="50" cy="50" r="3.4" opacity=".7"/></g>',
  summer:'<g fill="#F6E9D6"><circle cx="50" cy="50" r="8"/></g><g fill="none" stroke="#F6E9D6" stroke-width="3" stroke-linecap="round"><path d="M50 34.5v4 M50 61.5v4 M34.5 50h4 M61.5 50h4 M39 39l2.8 2.8 M58.2 58.2L61 61 M39 61l2.8-2.8 M58.2 41.8L61 39"/></g>',
  autumn:'<path fill="#F6E9D6" d="M36 63c-1.6-15 7.6-26 28-27 0 20-11 29-28 27z"/><path fill="none" stroke="#B5773F" stroke-width="2.2" stroke-linecap="round" d="M37 62l17-17 M46 53h7 M50 49v-6"/>'};
const yicCup=k=>LATTE_SVG.replace(/<path class="lt-ht"[^>]*\/>/,YIC_FOAM[k]||'');
function yicRhythm(y,bs,cups){const mo=Array(12).fill(0),dw=Array(7).fill(0),hb={},per=new Map(),days=new Set();let timed=0;
  for(const c of cups){const d=new Date(c.ts);mo[d.getMonth()]++;dw[d.getDay()]++;days.add(new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime());
    // Only cups with a real time of day count for when you brew (a brew logged with just a date has none).
    const real=c.log?+c.log.ts:c.ts;if(real){const h=new Date(real).getHours(),k=h<5||h>=22?'late':h<9?'early':h<12?'morning':h<17?'afternoon':'evening';hb[k]=(hb[k]||0)+1;timed++}
    const l=c.log,id=l?(l.snap&&l.snap.bean&&l.snap.bean.id)||l.beanId:c.bean&&c.bean.id;if(id)per.set(id,(per.get(id)||0)+1)}
  let st=0,run=0,prev=0;for(const t of [...days].sort((a,b)=>a-b)){run=prev&&Math.round((t-prev)/864e5)===1?run+1:1;if(run>st)st=run;prev=t}
  const top=o=>{let k=null,n=0;for(const [a,v] of Object.entries(o))if(v>n){k=a;n=v}return k};
  let most=null;for(const [id,n] of per){const b=beanById(id);if(b&&n>=2&&(!most||n>most.n))most={id,name:beanTitle(b),n}}
  const f=[...bs].sort((a,b)=>beanDay(a).localeCompare(beanDay(b))||(a.ts||0)-(b.ts||0))[0];
  return {mo,st,dw:cups.length>=4?+top(dw):-1,hr:timed>=4?top(hb):'',most,first:f&&bs.length>1?{id:f.id,name:beanTitle(f),d:beanDay(f)}:null}}
const yicSame=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// A year as the card shows it. This year is always worked out afresh. A year that's over uses what's saved, unless
// your coffees and brews now hold at least as much (a brew logged late), and then that is saved instead.
function yicFor(y){const cy=new Date().getFullYear(),live=yicData(y);if(y>=cy)return live;const s=YIC_SNAP[y];
  if(live&&(!s||live.cups>=s.cups&&live.n>=s.n)){if(!s||!yicSame(live,s)){YIC_SNAP[y]=live;saveYic()}return live}
  return s||live}
// The years with something in them, newest first.
function yicYears(){const ys=new Set(Object.keys(YIC_SNAP).map(Number));for(const b of BEANS)ys.add(beanYear(b));for(const c of myCups())ys.add(new Date(c.ts).getFullYear());
  return [...ys].filter(y=>y>1999&&y<3000).sort((a,b)=>b-a)}
// Once a year is over it is saved straight away, so it's kept even if you never open it.
function yicSeal(){const cy=new Date().getFullYear();for(const y of yicYears())if(y<cy)yicFor(y)}
function yearInCoffeeHTML0(){const years=yicYears();if(!years.length)return '';
  // The card opens on the year you picked, else this year, else the latest one with something in it (so in early
  // January last year's card stays until the new year has a coffee or a cup).
  const cy=new Date().getFullYear(),y=years.includes(YIC_Y)?YIC_Y:years[0],D=yicFor(y);if(!D)return '';
  const now=y===cy,g=D.g,origins=D.or,bags=D.bags,n=D.n;
  // The season you brewed most in: its scene and drifting things at the top of the card and its shape in the cup's foam.
  const ssc=YIC_SS.map(x=>x[4].reduce((t,m)=>t+((D.mo||[])[m]||0),0)),smx=Math.max(...ssc),SK=smx?YIC_SS[ssc.indexOf(smx)]:yicSsnOf(now?new Date().getMonth():11);

  const big=[[n,(n===1?'Coffee':'Coffees')+(bags>n?' · '+bags+' bags':'')]];
  const o=D.o&&oInfo(D.o),R=D.r&&REG[D.r],v=D.v&&VBY[D.v],pr=D.p&&PROCESSES[D.p],B=D.br&&BREWERS[D.br];
  // The facts, without counts: short ones as tiles, each in its own colour, the same as the taste tiles on your profile.
  const half=[o&&[flagIc(D.o),'Origin',o.name],R&&[SXI.globe,'Region',R.name],
    v&&[SXI.sprout,'Variety',shortName(v.name)],pr&&[SXI.flask,'Process',pr.name.replace(/\s*\(.*\)$/,'')],D.ro&&[SXI.flame,'Roast',D.ro.charAt(0).toUpperCase()+D.ro.slice(1)],
    D.rs&&[SXI.tag,'Roastery',D.rs],B&&[SXI.dripper,'Brewer',B.name]].filter(Boolean);
  const fp=(half.length>6?half.filter(x=>x[1]!=='Roast'):half).slice(0,6);
  const notes=(D.notes||[]).map(id=>FW.byId[id]).filter(Boolean);
  // The best of the year as the log's top coffee: on its plate, breaking out of a card in its region's colour, its
  // rating in a laurel. A coffee that's been removed since still shows, from what was saved, but doesn't open.
  const S=D.best||D.reg,live=S&&beanById(S.id),best=live||S,bo=S&&S.origin&&S.origin!=='blend'?S.origin:'',nb=live?beanBrews(live).length:S?S.nb:0,tried=live?live.tried:S&&S.tried;
  const tag=live?'button type="button"':'div',end=live?'button':'div';
  const fav=S?'<'+tag+' class="lg-fav yfav"'+(live?' data-bean="'+S.id+'"':'')+' style="--rc:'+regCol(bo)+'"><span class="lg-fbg" aria-hidden="true">'+(bo?bpScene(bo,'lg-fsc'):'')+'</span>'+
      '<span class="lg-fpl" aria-hidden="true">'+beanPic(best,'card')+'</span><small class="yfav-k">'+(D.best?'Best of the year':'Your regular')+'</small><b class="lg-fn">'+esc(live?beanTitle(live):S.name)+'</b>'+
      '<small class="lg-fm">'+[best.roaster?esc(best.roaster):'',bo?flagOf(bo)+' '+esc(originName(bo)):''].filter(Boolean).join(' · ')+'</small>'+
      '<span class="lg-ff">'+(best.rating?'<span class="lg-flr" role="img" aria-label="Rated '+best.rating+' of 5">'+LAUREL+'<b>'+String(best.rating).replace('.5','½')+'</b></span>':'')+
        '<span class="lg-fs"><b>'+nb+'</b><small>'+(nb===1?'brew':'brews')+'</small></span>'+(tried?'<span class="lg-fs"><b>'+esc(new Date(tried+'T12:00').toLocaleDateString(undefined,{month:'short',day:'numeric'}))+'</b><small>first tried</small></span>':'')+'</span></'+end+'>':'';
  // The year month by month: a bar for each month's cups, the busiest in honey with its count; months still to come
  // this year are outlines.
  const MN=i=>new Date(2000,i,1).toLocaleDateString(undefined,{month:'long'}),mo=D.mo||[],mx=Math.max(0,...mo),bi=mx?mo.indexOf(mx):-1,cm=now?new Date().getMonth():11;
  const bars=mx?'<div class="yc-mo"><div class="yc-moh"><small>Month by month</small><span>Busiest <b style="color:'+yicSsnOf(bi)[2]+'">'+esc(MN(bi))+'</b></span></div>'+
      '<div class="yc-bars" role="img" aria-label="'+esc(mo.map((n,i)=>MN(i)+' '+n).join(', '))+'">'+mo.map((n,i)=>'<span class="yc-bar'+(i===bi?' top':'')+(i>cm?' fut':'')+(n?'':' z')+'" style="--sc:'+yicSsnOf(i)[2]+'">'+(i===bi?'<i>'+n+'</i>':'')+
        '<b style="height:'+(n?Math.round(6+n/mx*56):4)+'px"></b><em>'+esc(MN(i).charAt(0))+'</em></span>').join('')+'</div>'+
      // Your seasons: the cups in each, your season (the most) in cream.
      '<div class="yc-ss" role="list">'+YIC_SS.map((x,i)=>'<span class="yc-s'+(ssc[i]===smx?' top':'')+'" role="listitem" style="--sc:'+x[2]+'"><i aria-hidden="true">'+SXI[x[3]]+'</i><b>'+ssc[i]+'</b><small>'+x[1]+'</small></span>').join('')+'</div>'+
      '</div>':'';
  // Highlights as cards you swipe: your longest streak, your coffee day, when you brew, the coffee you brewed most and
  // the first coffee of the year.
  const WD=i=>new Date(2024,0,7+i).toLocaleDateString(undefined,{weekday:'long'})+'s';
  const fmtMD=d=>new Date(d+'T12:00').toLocaleDateString(undefined,{month:'short',day:'numeric'});
  const hl=[D.st>=2&&[SXI.repeat,D.st+' days','Your longest streak'],D.dw>=0&&[SXI.calendar,WD(D.dw),'Your coffee day'],D.hr&&YIC_HR[D.hr]&&[SXI.clock,YIC_HR[D.hr],'When you brew most'],
    D.most&&[SXI.cup,D.most.name,'Most brewed · '+D.most.n+' cups'],D.first&&[SXI.bean,D.first.name,'First of '+y+' · '+fmtMD(D.first.d)]].filter(Boolean);
  const hls=hl.length>=2?'<div class="yc-hlw"><small class="yc-hh">Highlights</small><div class="yc-hl" tabindex="0" role="list">'+hl.map(([ic,v,k])=>'<div class="yc-hc" role="listitem"><i aria-hidden="true">'+ic+'</i><b>'+esc(v)+'</b><small>'+esc(k)+'</small></div>').join('')+'</div></div>':'';
  // Every year with something in it, as buttons under the title; the one shown is pressed.
  // Beside them, share the year as a picture.
  const yrs='<div class="yc-row">'+'<div class="yc-yrs" role="group" aria-label="Year">'+years.map(x=>'<button type="button" data-yy="'+x+'" aria-pressed="'+(x===y)+'">'+x+'</button>').join('')+'</div>'+
    '<button type="button" class="yc-sh" data-ysh="'+y+'" aria-label="Share '+y+' in coffee" title="Share">'+SXI.share+'</button></div>';
  return '<div class="yic yic3" role="region" aria-label="'+y+' in coffee"><div class="yc ssn-light" data-ssn="'+SK[0]+'">'+
      '<div class="yc-top"><span class="yc-tx"><span class="yic-h"><h3>Your year in coffee</h3></span><span class="yc-hero"><b class="yc-n"><i class="rl" data-roll="'+D.cups+'">'+D.cups+'</i></b><em>'+(D.cups===1?'cup brewed':'cups brewed')+'</em></span></span>'+
        '<span class="yc-cup" title="Your season: '+SK[1]+'" aria-hidden="true">'+yicCup(SK[0])+'<i>'+y+'</i></span></div>'+yrs+
      '<div class="yc-strip yc-st2">'+[[SXI.bag,'#E2B866',String(big[0][0]),big[0][1].toLowerCase()],g&&[SXI.scale,'#C9823F',g>=1000?(g/1000).toFixed(g>=10000?0:1)+' kg':g+' g','of coffee'],origins&&[SXI.globe,'#FFF8EE',String(origins),origins===1?'origin':'origins']].filter(Boolean)
        .map(([ic,c,v,k])=>'<span style="--dc:'+c+'"><i aria-hidden="true">'+ic+'</i><b>'+esc(v)+'</b><small>'+esc(k)+'</small></span>').join('')+'</div>'+
      // The coffee of the year, inside the year: on its plate, breaking out of its own panel under the figures.
      fav+
      bars+(D.line?'<p class="yic-line"><b class="yq" aria-hidden="true">“</b><span><small>'+(now?'Your taste this year':'Your taste in '+y)+'</small>'+esc(D.line)+'</span></p>':'')+
      (fp.length?factCard(fp.map(([ic,k,vv,sub])=>[ic,k,esc(vv)+(sub?'<em class="bf-sub">'+esc(sub)+'</em>':''),TASTE_C[k]]),{cols:3,cls:'yic-f yfp'}):'')+
      hls+
      (notes.length?'<div class="yic-notes"><small>Notes you keep coming back to</small><div class="yn-plate">'+noteWheelSVG(notes.map(n=>n.n))+'</div><div class="tn-chips yn-chips">'+notes.map(n=>npill(n.n,n.c,'tn-x')).join('')+'</div></div>':'')+
    '</div></div>'}

/* ================= FOR YOU ================= */
// Which way your taste leans: fruity and floral → brighter and clearer; chocolate, nutty and sweet → sweeter, more body.
const FY_LEAN=t=>{const f=new Set((t.families||[]).map(x=>x.n.toLowerCase()));const bright=['fruity','floral','sour','sour/fermented'].some(k=>f.has(k)),round=['sweet','nutty/cocoa','nutty','cocoa','spices'].some(k=>f.has(k));
  return bright&&!round?'bright':round&&!bright?'round':'balanced'};

// A new recipe for one of your coffees, made around it and your taste. With an AI model at hand (the app running
// inside Claude), the model writes it from your coffee, taste and gear; otherwise it's built here from the same rules
// the dial-in uses: the roast and process set the water and grind, your taste sets the ratio and the pours.
const MK_GOALS=[['balanced','Balanced'],['sweet','Sweeter'],['bright','Brighter'],['clear','Clearer'],['body','More body']];
const MK_TYPES=['Cone dripper','Flat-bottom dripper','Valve and hybrid','Immersion and pressure'];
const mmssF=s=>Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0');
function makeRecipe(bean,bk,goal,seed){const B=BREWERS[bk],t=tasteOf(BEANS,LOG.filter(isMine)),rnd=(k=>()=>(k=(k*9301+49297)%233280)/233280)(seed||1);
  const doses=LOG.filter(l=>isMine(l)&&l.snap&&(BREWERS[l.snap.b]||{}).of===(B.of||bk)||isMine(l)&&l.snap&&l.snap.b===bk).map(l=>+l.snap.dose).filter(v=>v>0).sort((a,b)=>a-b);
  const imm=B.type==='Immersion and pressure',valve=B.type==='Valve and hybrid',aero=/aeropress/i.test(B.name);
  const dose=Math.min(doses.length?doses[doses.length>>1]:imm&&!aero?18:15,aero?16:99);
  const fer=/natural|anaerobic|honey|carbonic|alchemy|ferment|thermal|yeast|koji/i.test(bean.process||''),roast=bean.roast||'medium',fresh=bean.roastDate&&daysAgo(bean.roastDate)<10;
  const ratio=clamp(({balanced:16,sweet:15.5,bright:16.5,clear:17.5,body:14.5})[goal]-(roast==='dark'?.5:0)+(rnd()-.5)*.4,13,18);
  const water=Math.min(Math.round(dose*ratio/5)*5,aero?230:3000);
  let temp=({light:95,medium:92,dark:89})[roast]||92;if(fer)temp-=2;if(goal==='bright')temp-=1;if(goal==='sweet')temp+=1;if(goal==='clear')temp+=2;temp=clamp(Math.round(temp),86,97);
  // Clearer keeps the normal grind: clarity comes from a longer ratio, hotter water and two calm pours, not a coarser
  // grind (that read as too coarse on the ZP6).
  const off=clamp((roast==='dark'?.5:roast==='light'?-.5:0)+(goal==='body'?-.5:0)+(imm?1:0),-2,2);
  const bloomG=Math.round(dose*(fer?2.5:3)/5)*5,bloomT=fresh?45:fer?40:35,steps=[];let why=[],kind='pulse',style='';
  if(aero){kind='aero';const steep=({balanced:90,sweet:105,bright:75,clear:75,body:120})[goal];
    steps.push('0:00 pour '+water+'g and stir 10 seconds.');steps.push(mmssF(steep-30)+' put the plunger in to hold the brew.');steps.push(mmssF(steep)+' press slowly for about 30 seconds.');steps.push(mmssF(steep+30)+' done: stop at the hiss.');
    style='press';why.push('A '+steep+'-second steep and a slow press'+(goal==='body'?' for a fuller cup':goal==='bright'?', kept short for a lively cup':' for a clean, sweet cup')+'.')}
  else if(imm||valve){kind=valve?'hybrid':'imm';const steep=({balanced:180,sweet:210,bright:150,clear:150,body:240})[goal]+(roast==='dark'?-30:roast==='light'?30:0);
    steps.push('0:00 pour all '+water+'g and stir gently 3 times.');if(steep>120)steps.push('1:00 break the crust and skim the foam.');
    steps.push(mmssF(steep)+(valve?' open the valve and let it drain.':' press the plunger down slowly and pour.'));steps.push(mmssF(steep+(valve?60:20))+' done: swirl the cup and taste.');
    style=valve?'switch':'steep';why.push('A '+Math.round(steep/60*10)/10+'-minute steep'+(goal==='body'?' for a fuller, rounder cup':goal==='bright'?' kept short so the acidity stays lively':' for an even, sweet extraction')+'.')}
  else{const n=({balanced:3,sweet:3,bright:4,clear:2,body:3})[goal];const rest=water-bloomG,gap=goal==='clear'?40:30;let at=bloomT,poured=bloomG;
    steps.push('0:00 pour '+bloomG+'g, bloom'+(fresh?' (fresh coffee: let it degas)':'')+'.');
    let lastAt=0;for(let k=1;k<=n;k++){lastAt=at;poured=k===n?water:Math.round((bloomG+rest*k/n)/5)*5;steps.push(mmssF(at)+' pour to '+poured+'g'+(goal==='body'&&k===n?', then stir gently once':goal==='sweet'&&k===n?', then a gentle swirl':'')+'.');at+=gap+(goal==='clear'?15:0)}
    const end=lastAt+(goal==='clear'?50:40);steps.push(mmssF(end)+' let it drain, done by '+mmssF(end+15)+'.');style=goal==='clear'?'two-pour':n>=4?'pulse':'three-pour';
    why.push(n+' pours'+(goal==='bright'?' in short pulses keep the bed agitated, for a livelier cup':goal==='clear'?', big and calm, for a clean, tea-like clarity':goal==='body'?' and a final stir build sweetness and body':' after a '+bloomT+'-second bloom for an even extraction')+'.')}
  why.unshift((fer?beanTitle(bean)+' is a '+(PROCESSES[bean.process]||{name:'fermented'}).name.replace(/\s*\(.*\)$/,'').toLowerCase()+' coffee, so the water is a little cooler ('+temp+'°C) to keep the fruit clean and the ferment in check.':roast==='light'?'A light roast wants hot water ('+temp+'°C) to open up.':roast==='dark'?'A darker roast is brewed cooler ('+temp+'°C) and a little coarser to stay sweet, not bitter.':'Water at '+temp+'°C suits a medium roast.'));
  if(t.families.length)why.push('The 1:'+(Math.round(water/dose*10)/10)+' ratio is set for the '+t.families.slice(0,2).map(f=>f.n.toLowerCase()).join(' and ')+' cups you like.');
  const word=({balanced:'everyday',sweet:'sweet',bright:'bright',clear:'clean',body:'round'})[goal];
  return sanRec({b:bk,kind,// The recipe has its own name ("Everyday three-pour"); the coffee it was made for is its own line under it.
    name:(word+' '+style).replace(/^./,c=>c.toUpperCase()),by:'For '+shortName(beanTitle(bean)).slice(0,52),dose,water,temp,off,why:why.join(' '),
    tip:'Taste it: sour or thin, go a click finer next time; bitter or dry, a click coarser.',steps})}
// The model's version: given the same facts, it writes the recipe as JSON, and it's checked like any recipe.
async function aiRecipe(bean,bk,goal){const B=BREWERS[bk],t=tasteOf(BEANS,LOG.filter(isMine)),P=bean.process&&PROCESSES[bean.process];
  const prompt='You are a specialty coffee brewing coach. Write ONE new pour-over or immersion recipe for this coffee and this person. Do not copy a famous recipe.\n\n'+
    'Coffee: '+beanTitle(bean)+(bean.roaster?' by '+bean.roaster:'')+'; origin '+(bean.origin?originName(bean.origin):'unknown')+'; variety '+(beanVars(bean).map(vName).join(', ')||'unknown')+'; process '+(P?P.name:'unknown')+'; roast '+(bean.roast||'unknown')+
    (bean.roastDate?'; '+daysAgo(bean.roastDate)+' days off roast':'')+(bean.flavours?'; bag notes: '+bean.flavours:'')+'.\n'+
    'Brewer: '+B.name+' ('+B.type+'). Cup goal: '+MK_GOALS.find(g=>g[0]===goal)[1]+'.\n'+
    'Their taste: '+(tasteLine(t)||'not known yet')+(t.notes.length?'; notes they love: '+t.notes.map(n=>n.n).join(', '):'')+'.\n\n'+
    'Reply with ONLY JSON: {"name":"short new name (max 40 chars)","dose":grams,"water":grams,"temp":celsius,"grind_offset":number from -2 (finer) to 2 (coarser) relative to a normal grind for this brewer,'+
    '"steps":["0:00 pour 45g, bloom.","0:40 pour to 150g.","..."],"why":"two or three sentences on why it suits this coffee and this person","tip":"one sentence"}\n'+
    'Each step starts with m:ss and the pours use "pour Xg" or "pour to Xg" with the scale total; the last pour reaches the full water.';
  const j=await SAMPLE.json(prompt,{});if(!j||typeof j!=='object')throw new Error('no reply');
  const r=sanRec({b:bk,kind:B.type==='Immersion and pressure'?'imm':B.type==='Valve and hybrid'?'hybrid':'pulse',name:j.name,by:'For '+shortName(beanTitle(bean)).slice(0,52),dose:j.dose,water:j.water,temp:j.temp,off:j.grind_offset,why:j.why,tip:j.tip,
    steps:(Array.isArray(j.steps)?j.steps:[]).filter(s=>/^\s*\d+:\d\d\b/.test(String(s)))});
  if(!r||r.steps.length<2||!(r.water>r.dose*8&&r.water<r.dose*20))throw new Error('unusable');return r}
// Make a recipe / Surprise me. One sheet: what it's for (your coffee, a brewer, the cup you want) as three rows of chips,
// and the recipe under them, made again at once whenever a pick changes (no "create" step). Surprise me starts from a
// random coffee, brewer and cup; each row has a lock, and Shuffle draws again only the rows that aren't locked. The
// actions sit in the sheet's floating bar: Save and brew it, and Shuffle (or Another version when you picked).
// Surprise me with a brewer that has recipes of its own (the Switch has many) picks one of them, not the same made-up
// shape each time: every one of that brewer's recipes comes up before any comes back, and the cup you pick narrows it
// by ratio (brighter and clearer: longer; more body and sweeter: shorter) when some match.
const SURP_SEEN={};
function surpLib(b,goal,not){const all=RECIPES.map((r,i)=>i).filter(i=>RFAM(RECIPES[i].b)===RFAM(b)&&!ICED(RECIPES[i]));if(all.length<2)return -1;
  const q=i=>{const r=RECIPES[i];return r.dose&&r.water?r.water/r.dose:16};
  const fit={clear:i=>q(i)>=16.5,bright:i=>q(i)>=16,body:i=>q(i)<=15.2,sweet:i=>q(i)<=16,balanced:i=>q(i)>=15&&q(i)<=17}[goal]||(()=>true);
  let pool=all.filter(fit);if(pool.length<2)pool=all;const seen=SURP_SEEN[b]||(SURP_SEEN[b]=new Set());
  let fresh=pool.filter(i=>!seen.has(i)&&i!==not);if(!fresh.length)fresh=all.filter(i=>!seen.has(i)&&i!==not);if(!fresh.length){all.forEach(i=>seen.delete(i));fresh=pool.filter(i=>i!==not)}
  const i=fresh[Math.floor(Math.random()*fresh.length)];seen.add(i);return i}
function openMakeRecipe(bid,surprise){const d=$('vd'),beans=[...BEANS.filter(b=>b.shelf),...BEANS.filter(b=>!b.shelf)];if(!beans.length){toast('Add a coffee to your gallery first');return}
  const brewers=[...new Set([...MYB,'v60','origami','sw','frenchpress'].map(CANONB))].filter(k=>BREWERS[k]&&MK_TYPES.includes(BREWERS[k].type)&&!BREWERS[k].of).slice(0,8);
  const t=tasteOf(BEANS,LOG.filter(isMine)),lean=FY_LEAN(t),leanGoal=t.families.length?(lean==='bright'?'bright':lean==='round'?'sweet':'balanced'):null;
  const st={bean:bid&&beanById(bid)?bid:beans[0].id,b:MYB.find(k=>brewers.includes(k))||brewers[0],goal:leanGoal||'balanced',seed:1,rec:null,lib:-1,busy:false,lock:{bean:false,b:false,goal:false},job:0,open:null,spin:false};
  const mine=brewers.filter(k=>MYB.includes(k)),shelf=beans.filter(b=>b.shelf);
  // A new pick for each unlocked row, a different one where there is a choice, so Shuffle always shows something new.
  const pickNew=(list,cur)=>{const o=list.filter(v=>v!==cur);return(o.length?o:list)[Math.floor(Math.random()*(o.length?o:list).length)]};
  const roll=()=>{if(!st.lock.bean)st.bean=pickNew((shelf.length>1?shelf:beans).map(b=>b.id),st.bean);if(!st.lock.b)st.b=pickNew(mine.length>1?mine:brewers,st.b);
    if(!st.lock.goal)st.goal=pickNew(MK_GOALS.map(g=>g[0]),st.goal);st.seed=1+Math.floor(Math.random()*999)};
  if(surprise)roll();
  const LOCKN={bean:'coffee',b:'brewer',goal:'cup'};
  const lockBtn=k=>surprise?'<button type="button" class="mk-lock" data-lock="'+k+'" aria-pressed="'+st.lock[k]+'" aria-label="Keep this '+LOCKN[k]+'" title="Keep this '+LOCKN[k]+'">'+lIc(st.lock[k]?'lock':'unlock')+'</button>':'';
  const chips=(k,list)=>'<div class="mk-chips" role="group" aria-label="'+LOCKN[k]+'">'+list.map(([v,n,pic,lean])=>'<button type="button" data-mk="'+k+'" data-v="'+esc(v)+'" aria-pressed="'+(v===st[k])+'"'+(lean?' class="lean" title="Your taste leans this way"':'')+'>'+(pic||'')+esc(n)+'</button>').join('')+'</div>';
  const row=(k,label,list)=>'<div class="mk-row"><div class="mk-rh"><span class="lbl">'+label+'</span>'+lockBtn(k)+'</div>'+chips(k,list)+'</div>';
  const beanList=()=>(l=>l.some(b=>b.id===st.bean)?l:[...l.slice(0,9),beanById(st.bean)])(beans.slice(0,10)).map(b=>[b.id,beanTitle(b),beanPic(b,'xs')]);
  // The recipe: a summary card (the coffee's photo, the recipe's name, the coffee and brewer it's for), then the same
  // stats, grind settings, pour graph and steps as every recipe page. While AI writes one, a quiet placeholder.
  const resHTML=()=>{const r=st.rec,bean=beanById(st.bean);if(st.busy||!r)return '<div class="mk-card mk-wait" aria-busy="true"><span class="mk-sk"></span><span class="mk-sk s"></span><span class="mk-sk t"></span><p>Writing your recipe…</p></div>';
    const cup=(MK_GOALS.find(g=>g[0]===st.goal)||[0,''])[1];
    return '<div class="mk-card"><div class="mk-hero">'+(bean?beanPic(bean,'sm'):'')+'<div class="mk-ht"><b>'+esc(rTitle(r))+(r.champ?rBadge('champ',ICO.trophy,champTag(r)+' champion'):'')+'</b><span>'+esc((st.lib>=0?[beanTitle(bean),BREWERS[r.b].name,r.by]:[beanTitle(bean),BREWERS[st.b].name,cup]).filter(Boolean).join(' · '))+'</span></div></div>'+
      recipeBody(r,-1).replace(/<div class="actions[^"]*">[\s\S]*$/,'').replace(/^<p class="hint"[^>]*>[^<]*<\/p>/,'')+'</div>'};
  // The main button as the coffee page's Brew it: the timer on an accent disc, what it does and, under it, the brewer.
  const mkSub=()=>((BREWERS[st.b]||{}).name||'Your brewer')+(st.lib>=0?'':' · saved to your recipes');
  const actsHTML=()=>'<div class="actions ib-row sheet-acts mk-acts">'+'<button type="button" class="pbtn main mk-go" id="mk-save"'+(st.rec&&!st.busy?'':' disabled')+'><i aria-hidden="true">'+lIc('timer')+'</i><span class="mk-gt"><b>'+(st.lib>=0?'Brew it':'Save and brew it')+'</b><small>'+esc(mkSub())+'</small></span></button>'+(surprise?'':ib('reset','id="mk-again"','Another version'))+'</div>';
  // Surprise me: one card with three rows (your coffee, the brewer, the cup), each a picture on a plate, what it is
  // with room for a long name, and its own lock to keep it. Tap a row to choose it yourself: its choices open right
  // under it. Roll again picks the rows that aren't kept, and the recipe it lands on is beneath.
  const GOAL_IC={balanced:SXI.wheel,sweet:SXI.sweet,bright:SXI.acid,clear:SXI.clar,body:SXI.body};
  const CHEV='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5z" fill="currentColor"/></svg>';
  const reel=k=>{const bean=beanById(st.bean),on=st.open===k;
    const art=k==='bean'?(bean?beanPic(bean,'sm'):''):k==='b'?'<span class="spr-art">'+brewArt(st.b)+'</span>':'<span class="spr-ic">'+(GOAL_IC[st.goal]||SXI.wheel)+'</span>';
    const val=k==='bean'?(bean?beanTitle(bean):''):k==='b'?(BREWERS[st.b]||{}).name||'':(MK_GOALS.find(g=>g[0]===st.goal)||[0,''])[1];
    return '<div class="sp-reel'+(st.lock[k]?' kept':'')+(on?' open':'')+'" data-k="'+k+'" data-v="'+esc(st[k])+'"><button type="button" class="sp-face" data-reel="'+k+'" aria-expanded="'+on+'" aria-label="'+LOCKN[k]+': '+esc(val)+'. Choose">'+
      '<span class="sp-pl'+(k==='bean'&&bean&&bean.img?' ph':'')+'">'+art+'</span><span class="sp-tx"><small>'+({bean:'Coffee',b:'Brewer',goal:'Cup'})[k]+'</small><b>'+esc(val)+'</b></span><i class="sp-chev" aria-hidden="true">'+CHEV+'</i></button>'+
      '<button type="button" class="sp-lock" data-lock="'+k+'" aria-pressed="'+st.lock[k]+'" aria-label="Keep this '+LOCKN[k]+'" title="Keep this '+LOCKN[k]+'">'+lIc(st.lock[k]?'lock':'unlock')+'</button></div>'+
      (on?'<div class="sp-pick">'+(k==='bean'?chips('bean',beanList()):k==='b'?chips('b',brewers.map(x=>[x,BREWERS[x].name])):chips('goal',MK_GOALS.map(([v,n])=>[v,n,'',v===leanGoal])))+'</div>':'')};
  const slotHTML=()=>'<div class="sp-reels">'+reel('bean')+reel('b')+reel('goal')+'</div>'+
    '<button type="button" class="sp-roll" id="mk-again"><i aria-hidden="true">'+SXI.dice+'</i><b>'+(st.lock.bean&&st.lock.b&&st.lock.goal?'Another recipe':'Roll again')+'</b></button>';
  const draw=()=>{$('vd-in').innerHTML='<div class="vd-head" style="--c:#8A5A3B"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:#C9964A"></i>'+(SAMPLE?'Made with AI':surprise?'Surprise me':'Made for you')+'</span><h2 id="vd-title">'+(surprise?'A surprise recipe':'A recipe for your coffee')+'</h2></div>'+
      (surprise?'<div class="vd-body mk sp2"><div class="sp-slot" id="sp-slot">'+slotHTML()+'</div>':
      '<div class="vd-body mk"><div class="mk-picks">'+row('bean','Coffee',beanList())+row('b','Brewer',brewers.map(k=>[k,BREWERS[k].name]))+row('goal','Cup',MK_GOALS.map(([v,n])=>[v,n,'',v===leanGoal]))+'</div>')+
      '<div id="mk-res">'+resHTML()+'</div>'+actsHTML()+'</div>';
    hydrateImgs($('vd-in'));$('vd-x').onclick=()=>d.close();centerPicks()};
  // The picked chip in each row is brought into view (sideways only).
  const centerPicks=()=>requestAnimationFrame(()=>$('vd-in').querySelectorAll('.mk-chips').forEach(c=>{const on=c.querySelector('[aria-pressed="true"]');if(on)c.scrollTo({left:Math.max(0,on.offsetLeft-(c.clientWidth-on.offsetWidth)/2),behavior:RM()?'auto':'smooth'})}));
  // A pick changed: the chips and locks show it and the recipe is made again, in place (the sheet keeps its scroll).
  const paint=spin=>{const box=$('vd-in');
    if(surprise){const sl=$('sp-slot');if(!sl){draw();return}sl.innerHTML=slotHTML();hydrateImgs(sl);const sp2=spin||st.spin;st.spin=false;
      if(sp2&&!RM())sl.querySelectorAll('.sp-reel:not(.kept)').forEach((r,i)=>{r.style.animationDelay=(i*70)+'ms';r.classList.add('spin')});
      $('mk-res').innerHTML=resHTML();hydrateImgs($('mk-res'));const s=$('mk-save');if(s){s.disabled=!(st.rec&&!st.busy);const sp=s.querySelector('.mk-gt b');if(sp)sp.textContent=st.lib>=0?'Brew it':'Save and brew it';const sm=s.querySelector('.mk-gt small');if(sm)sm.textContent=mkSub()}
      const pk=sl.querySelector('.mk-chips');if(pk)centerPicks();return}
    if(!box.querySelector('.mk-picks')){draw();return}
    box.querySelectorAll('[data-mk]').forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.v===st[c.dataset.mk])));
    if(!box.querySelector('[data-mk="bean"][aria-pressed="true"]')){box.querySelector('.mk-row').outerHTML=row('bean','Coffee',beanList());hydrateImgs(box)}
    box.querySelectorAll('[data-lock]').forEach(l=>{const k=l.dataset.lock;l.setAttribute('aria-pressed',String(st.lock[k]));l.innerHTML=lIc(st.lock[k]?'lock':'unlock')});
    $('mk-res').innerHTML=resHTML();hydrateImgs($('mk-res'));const s=$('mk-save');if(s){s.disabled=!(st.rec&&!st.busy);const sp=s.querySelector('.mk-gt b');if(sp)sp.textContent=st.lib>=0?'Brew it':'Save and brew it';const sm=s.querySelector('.mk-gt small');if(sm)sm.textContent=mkSub()}centerPicks()};
  const go=async()=>{const bean=beanById(st.bean);if(!bean)return;const job=++st.job;
    if(surprise){const i=surpLib(st.b,st.goal,st.lib);st.lib=i;if(i>=0){st.rec=RECIPES[i];st.busy=false;const sp=st.spin;st.spin=false;paint(sp);return}}
    if(!SAMPLE){st.rec=makeRecipe(bean,st.b,st.goal,st.seed);st.busy=false;paint();return}
    st.busy=true;paint();let r=null;try{r=await aiRecipe(bean,st.b,st.goal)}catch(e){r=null}if(job!==st.job)return;
    st.rec=r||makeRecipe(bean,st.b,st.goal,st.seed);st.busy=false;paint()};
  $('vd-in').onclick=e=>{const c=e.target.closest('[data-mk]');if(c){if(st[c.dataset.mk]===c.dataset.v)return;st[c.dataset.mk]=c.dataset.v;if(surprise)st.open=null;go();return}
    const rl=e.target.closest('[data-reel]');if(rl){st.open=st.open===rl.dataset.reel?null:rl.dataset.reel;paint();return}
    const l=e.target.closest('[data-lock]');if(l){const k=l.dataset.lock;st.lock[k]=!st.lock[k];paint();tapBuzz();return}
    if(e.target.closest('#mk-again')){if(surprise){st.open=null;st.spin=true;tapBuzz();if(st.lock.bean&&st.lock.b&&st.lock.goal)st.seed=1+Math.floor(Math.random()*999);else roll()}else st.seed++;go();return}
    if(e.target.closest('#mk-save')&&st.rec&&!st.busy&&st.lib>=0){const i=st.lib;d.close();setTimeout(()=>openRecipe(i),250);return}
    if(e.target.closest('#mk-save')&&st.rec&&!st.busy){const r=Object.assign({},st.rec,{id:'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),author:ME||'',ts:Date.now()});saveRecipe(r);
      const i=RECIPES.findIndex(x=>x.id===r.id);d.close();okBuzz();toast('Saved to your recipes');if(i>=0)setTimeout(()=>openRecipe(i),250)}};
  if(surprise)st.lib=surpLib(st.b,st.goal,-1);
  st.rec=st.lib>=0?RECIPES[st.lib]:SAMPLE?null:makeRecipe(beanById(st.bean),st.b,st.goal,st.seed);draw();showDlg(d);d.scrollTop=0;if(SAMPLE&&st.lib<0)go()}

/* ---------- Trophies ---------- */
// Earned from the cabinet as it is: each has a goal and counts towards it. The day one is first earned is kept.
const WILD=['anaerobic','anaerobicnatural','anaerobicwashed','anaerobichoney','doubleanaerobic','carbonic','alchemy','lactic','yeast','koji','extended','thermalshock','mossto','coferment','infused','barrelaged'];
function cabStats(){const o=new Set(BEANS.map(b=>b.origin).filter(k=>k&&k!=='blend')),ml=MYLOG(),bl=BEANS.filter(isBlend);
  return{n:BEANS.length,bags:BEANS.reduce((a,b)=>a+buys(b),0),o,regs:new Set([...o].map(k=>(oInfo(k)||{}).reg).filter(Boolean)),procs:new Set(BEANS.map(b=>b.process).filter(Boolean)),
    roasters:new Set(BEANS.map(b=>b.roaster.toLowerCase()).filter(Boolean)),diary:BEANS.reduce((a,b)=>a+b.diary.length,0),done:BEANS.filter(b=>!b.shelf).length+BEANS.reduce((a,b)=>a+(b.bags||[]).length+(b.prior||0),0),rebought:BEANS.filter(b=>buys(b)>1).length,maxBuys:BEANS.reduce((a,b)=>Math.max(a,buys(b)),0),
    crowned:Object.values(TOP3).some(t=>t.ids.slice(0,3).every(Boolean)),perfect:BEANS.some(b=>b.rating===5),wild:BEANS.some(b=>WILD.includes(b.process)),
    geisha:BEANS.some(b=>beanVars(b).some(v=>/^geisha/.test(v))),arabia:BEANS.some(b=>['yemen','saudi','oman','uae'].includes(b.origin)),eth:o.has('ethiopia'),
    brews:ml.length,streak:brewStreak(ml),brewers:new Set(ml.map(l=>l.snap&&l.snap.b).filter(Boolean)).size,champ:ml.some(l=>l.snap&&CHAMP_REC.test(l.snap.rec||'')),
    decaf:BEANS.some(b=>PROCESSES[b.process]&&PROCESSES[b.process].cat==='decaf'),sl:BEANS.some(b=>beanVars(b).some(v=>/^sl(28|34)/.test(v))),
    fresh:BEANS.some(b=>ISO_D.test(b.roastDate||'')&&ISO_D.test(b.tried||'')&&(Date.parse(b.tried)-Date.parse(b.roastDate))/864e5<=3&&b.tried>=b.roastDate),
    two:[...o].some(k=>BEANS.some(b=>b.origin===k&&b.process==='washed')&&BEANS.some(b=>b.origin===k&&/natural/.test(b.process||''))),
    blends:bl.length,blendWide:bl.some(b=>new Set(blendParts(b).map(x=>x.o)).size>=3),
    blendRegs:bl.some(b=>new Set(blendParts(b).map(x=>(oInfo(x.o)||{}).reg).filter(Boolean)).size>=2),
    rated:BEANS.filter(b=>b.rating).length,noted:BEANS.filter(b=>(b.flavours||'').trim()).length,again:BEANS.some(b=>b.again==='yes'||buys(b)>1),...skillStats(ml),...funStats(ml)}}
// Rituals, gear, recipes and rarer coffees: what the newer trophies count.
const YEMEN_V=['udaini','dawairi','tufahi','burai','jaadi','yemenia','khawlani'],RARE_V=['sidra','laurina','eugenioides','stenophylla','bernardina','wushwush','chiroso','ombligon','aji','papayo','java'],
  SPECIES_V=['eugenioides','robusta','liberica','stenophylla'];
function funStats(ml){const hr=l=>{const t=+l.ts;return t?new Date(t).getHours():-1},bk=l=>l.snap&&l.snap.b?(typeof CANONB==='function'?CANONB(l.snap.b):l.snap.b):'',
    vars=BEANS.flatMap(b=>beanVars(b).map(v=>String(v).split(':')[0])),fam=v=>{try{return (vById(v)||{}).fam||''}catch(e){return ''}},
    days=new Set(ml.map(logDay).filter(d=>ISO_D.test(d))),mine=new Set((typeof CREC!=='undefined'?CREC:[]).map(r=>r.name));
  return{early:ml.some(l=>{const h=hr(l);return h>=4&&h<7}),late:ml.some(l=>{const h=hr(l);return h>=22}),
    weekend:[...days].some(d=>new Date(d+'T12:00').getDay()===6&&days.has(isoOf(new Date(Date.parse(d+'T12:00')+864e5)))),
    recs:new Set(ml.map(l=>l.snap&&l.snap.rec).filter(r=>r&&r!=='—')).size,mine:ml.some(l=>l.snap&&mine.has(l.snap.rec)),
    iced:ml.filter(l=>/iced|cold|flash|japanese|kyoto/i.test((l.snap&&l.snap.rec)||'')||bk(l)==='cold').length,
    steeped:ml.some(l=>['frenchpress','clever','sw','aeropress','siphon'].includes(bk(l))),pressure:ml.some(l=>['espresso','moka'].includes(bk(l))),
    heritage:ml.some(l=>['cezve','dallah'].includes(bk(l))),cup5n:ml.filter(l=>Math.round(+l.stars||0)===5).length,
    yemenv:new Set(vars.filter(v=>YEMEN_V.includes(v))).size,heir:BEANS.filter(b=>beanVars(b).some(v=>fam(String(v).split(':')[0])==='landrace')).length,
    rare:vars.some(v=>RARE_V.includes(v)),species:vars.some(v=>SPECIES_V.includes(v)),pink:vars.includes('pinkbourbon')}}
// Skills from your brews, coffee by coffee (oldest first): dialled in within three brews, a sour or bitter cup put right
// next time, three great cups in a row, a big step up from one cup to the next.
function skillStats(ml){const by=new Map();for(let j=ml.length-1;j>=0;j--){const l=ml[j],k=lbNorm(l.coffee||'');if(!k)continue;if(!by.has(k))by.set(k,[]);by.get(k).push(l)}
  const o={dialled:0,fixed:0,steady:0,climb:0,cup5:ml.some(l=>Math.round(+l.stars||0)===5)};
  for(const a of by.values()){const st=a.map(l=>Math.round(+l.stars||0));
    if(st.length>=2&&st[0]&&st[0]<4&&(st[1]>=4||st[2]>=4))o.dialled++;
    for(let i=1;i<a.length;i++){if(a[i].taste==='good'&&['sour','bitter','weak','strong'].includes(a[i-1].taste))o.fixed++;if(st[i]&&st[i-1]&&st[i]-st[i-1]>=2)o.climb++;
      if(i>=2&&st[i]>=4&&st[i-1]>=4&&st[i-2]>=4)o.steady=Math.max(o.steady,1)}}
  return o}
// A champion's recipe, as named in the recipe list ("Pan Wei (Barista 2026)") or credited to one.
const CHAMP_REC=/\((Brewers Cup|AeroPress|Barista) \d{4}\)|champion/i;
// The local day a brew was made, as 2026-12-04. Brews keep their time (ts); their date text is in the phone's own format
// (12/4/2026 or 4.12.2026), so it is read only when there is no time, and only when it is already a plain date.
const logDay=l=>{if(!l)return '';const t=+l.ts||(ISO_D.test(String(l.date||'').slice(0,10))?0:Date.parse(l.date));if(t){const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}const s=String(l.date||'').slice(0,10);return ISO_D.test(s)?s:''};
// The longest run of days in a row with at least one brew logged.
function brewStreak(ml=MYLOG()){const ds=[...new Set(ml.map(logDay).filter(d=>ISO_D.test(d)))].sort();let best=0,run=0,prev=null;
  for(const d of ds){run=prev&&Math.round((Date.parse(d)-Date.parse(prev))/864e5)===1?run+1:1;best=Math.max(best,run);prev=d}return best}
const TROPHIES=[
  ['first','First bag','Add your first coffee to the cabinet','☕',s=>[s.n,1]],['ten','Ten bags','Ten bags bought, bought-again ones included','🛍️',s=>[s.bags,10]],['fifty','The collector','Fifty coffees in the cabinet','🏛️',s=>[s.n,50]],
  ['birth','Where it began','A coffee from Ethiopia, the birthplace of Arabica','🐐',s=>[+s.eth,1]],['mocha','The Mocha road','A coffee from the Arabian Peninsula','⛵',s=>[+s.arabia,1]],
  ['pass5','Stamped passport','Coffees from five origins','🛂',s=>[s.o.size,5]],['pass15','Globetrotter','Coffees from fifteen origins','🌍',s=>[s.o.size,15]],['regions','All five regions','A coffee from every coffee region','🧭',s=>[s.regs.size,5]],
  ['procs','Process explorer','Five different processes','🧪',s=>[s.procs.size,5]],['wild','Wild side','An anaerobic, carbonic or co-fermented coffee','🍷',s=>[+s.wild,1]],['geisha','Geisha club','A Geisha in the cabinet','🌸',s=>[+s.geisha,1]],
  ['roasters','Roastery hopper','Coffees from five roasteries','🔥',s=>[s.roasters.size,5]],['diary','Diarist','Ten diary entries','📖',s=>[s.diary,10]],['done','Clean plate','Finish ten bags','🏁',s=>[s.done,10]],
  ['perfect','Perfect five','Rate a coffee five beans','✨',s=>[+s.perfect,1]],['crowned','Crowned','A full top 3 for a year','👑',s=>[+s.crowned,1]],
  ['atlas','Atlas','Coffees from twenty-five origins','🗺️',s=>[s.o.size,25]],
  ['blend1','The blender','Add your first blend','🌍',s=>[s.blends,1]],['blendworld','Around the world','A blend of three or more countries','🧳',s=>[+s.blendWide,1]],
  ['blendcont','Bridges','A blend from two coffee regions, say Africa and South America','🌉',s=>[+s.blendRegs,1]],['blend5','Master blender','Five blends in the cabinet','🎛️',s=>[s.blends,5]],['two','Two sides','A washed and a natural from the same origin','☯️',s=>[+s.two,1]],
  ['sl','Kenyan classics','An SL28 or SL34','🦁',s=>[+s.sl,1]],['decaf','Night owl','A decaf in the cabinet','🦉',s=>[+s.decaf,1]],
  ['fresh','Straight from the roaster','Add a coffee within three days of its roast','⏱️',s=>[+s.fresh,1]],['critic','The critic','Rate twenty coffees','🧐',s=>[s.rated,20]],
  ['notes','Tasting notes','Tasting notes on ten coffees','👃',s=>[s.noted,10]],['again','Old faithful','Buy a coffee again','💛',s=>[+s.again,1]],
  ['rebuy','Back for more','Buy two different coffees again','🔁',s=>[s.rebought,2]],['regular','The regular','Buy the same coffee three times','🤝',s=>[s.maxBuys,3]],
  ['loyal','House favourites','Buy five different coffees again','🏡',s=>[s.rebought,5]],
  ['brew10','Ten brews','Log ten brews','📝',s=>[s.brews,10]],['brew100','Centurion','Log a hundred brews','💯',s=>[s.brews,100]],
  ['streak','Daily ritual','Brew on seven days in a row','📅',s=>[s.streak,7]],['kit','Toolkit','Brew with three different brewers','🧰',s=>[s.brewers,3]],
  ['champ','Champion\u2019s cup','Brew a world champion\u2019s recipe','🏆',s=>[+s.champ,1]],
  // Skills: what you did with a coffee over a few brews.
  ['dialled','Dialled in','Get a coffee to four beans within three brews','🎯',s=>[s.dialled,1]],['fixer','Put it right','Fix a sour or bitter cup on the next brew','🔧',s=>[s.fixed,1]],
  ['steady','Steady hand','Three brews in a row of one coffee at four beans or more','🤲',s=>[s.steady,1]],['climb','Big step up','Rate a cup two beans higher than the one before','📈',s=>[s.climb,1]],
  ['cup5','Perfect cup','Rate a brew five beans','🌟',s=>[+s.cup5,1]],['dial5','Dial-in master','Dial in five different coffees within three brews','🧭',s=>[s.dialled,5]],
  // Milestones and rituals.
  ['brew50','Half century','Log fifty brews','🥇',s=>[s.brews,50]],['brew250','Bean counter','Log two hundred and fifty brews','🧮',s=>[s.brews,250]],
  ['streak14','Fortnight of mornings','Brew on fourteen days in a row','🗓️',s=>[s.streak,14]],['streak30','Ritual master','Brew on thirty days in a row','🕯️',s=>[s.streak,30]],
  ['early','Dawn patrol','Log a brew before seven in the morning','🌅',s=>[+s.early,1]],['late','Midnight pour','Log a brew after ten at night','🌙',s=>[+s.late,1]],
  ['weekend','Slow Sunday','Brew on a Saturday and the Sunday after it','🛋️',s=>[+s.weekend,1]],['hat','Hat-trick','Rate three brews five beans','🎩',s=>[s.cup5n,3]],
  // Gear and recipes.
  ['kit5','Gear head','Brew with five different brewers','⚙️',s=>[s.brewers,5]],['steeped','Steeped','Brew in a French press, AeroPress, Clever, Switch or siphon','🫖',s=>[+s.steeped,1]],
  ['pressure','Under pressure','Brew an espresso or a moka pot','💥',s=>[+s.pressure,1]],['heritage','Old ways','Brew in a cezve or a dallah','🏺',s=>[+s.heritage,1]],
  ['iced3','Cool customer','Brew three iced or cold coffees','🍹',s=>[s.iced,3]],['recs5','Recipe tourist','Brew five different recipes','🧾',s=>[s.recs,5]],
  ['recs15','Recipe collector','Brew fifteen different recipes','📚',s=>[s.recs,15]],['mine','Your own way','Brew a recipe you wrote yourself','✍️',s=>[+s.mine,1]],
  // Rarer coffees.
  ['yemen3','Yemeni names','Coffees of three Yemeni varieties, such as Udaini, Dawairi and Tufahi','🏔️',s=>[s.yemenv,3]],['heir3','Heirloom hunter','Three coffees of Ethiopian landraces','🌿',s=>[s.heir,3]],
  ['rare','Rare find','A rare variety: Sidra, Laurina, Wush Wush, Bernardina and the like','💎',s=>[+s.rare,1]],['species','Beyond arabica','A coffee of another species: eugenioides, stenophylla, liberica or robusta','🧬',s=>[+s.species,1]],
  ['pink','Think pink','A Pink Bourbon in the cabinet','🎀',s=>[+s.pink,1]],['procs10','Process nerd','Ten different processes','⚗️',s=>[s.procs.size,10]],
  ['pass10','Frequent flyer','Coffees from ten origins','✈️',s=>[s.o.size,10]],['roast10','Roastery road trip','Coffees from ten roasteries','🚐',s=>[s.roasters.size,10]]];
/* Seasonal trophies: each runs in its own window every year (northern-hemisphere seasons, coffee's new-crop arrivals,
   International Coffee Day, the month of a world final) and is earned once per year, kept with its year. Only what
   you do inside the window counts. */
const CA_O=['guatemala','honduras','elsalvador','nicaragua','costarica','panama','mexico'];
const inWin=(iso,w)=>!!iso&&iso>=w.from&&iso<=w.to;
const brewsIn=w=>MYLOG().filter(l=>inWin(logDay(l),w));
const addedIn=w=>BEANS.filter(b=>inWin(beanDay(b),w));
const months=(y,m1,m2)=>{const a=new Date(y,m1-1,1),b=new Date(y,m2,0);return{from:isoOf(a),to:isoOf(b)}};
const isoOf=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
// A few days in one month, every year.
const dayWin=(m,d1,d2)=>d=>{const y=d.getFullYear(),p=n=>String(n).padStart(2,'0');return d.getMonth()+1===m&&d.getDate()>=d1&&d.getDate()<=d2?{from:y+'-'+p(m)+'-'+p(d1),to:y+'-'+p(m)+'-'+p(d2),key:y}:null};
// [id, name, what to do, icon, window for a date (or null when not running), progress in that window]
const SEASONAL=[
  ['winter','Winter warmer','Brew fifteen times this winter (December to February)','❄️',d=>{const m=d.getMonth()+1,y=d.getFullYear();return m===12?{...months(y,12,12),to:isoOf(new Date(y+1,2,0)),key:y}:m<=2?{from:isoOf(new Date(y-1,11,1)),to:isoOf(new Date(y,2,0)),key:y-1}:null},w=>[brewsIn(w).length,15]],
  ['spring','Spring clean','Add three new coffees this spring (March to May)','🌱',d=>{const m=d.getMonth()+1,y=d.getFullYear();return m>=3&&m<=5?{...months(y,3,5),key:y}:null},w=>[addedIn(w).length,3]],
  ['summer','Iced summer','Brew five iced or cold coffees this summer (June to August)','🧊',d=>{const m=d.getMonth()+1,y=d.getFullYear();return m>=6&&m<=8?{...months(y,6,8),key:y}:null},w=>[brewsIn(w).filter(l=>/iced|cold|flash|japanese|kyoto/i.test((l.snap&&l.snap.rec)||'')||(l.snap&&l.snap.b)==='cold').length,5]],
  ['autumn','Harvest moon','Coffees from three origins this autumn (September to November)','🍂',d=>{const m=d.getMonth()+1,y=d.getFullYear();return m>=9&&m<=11?{...months(y,9,11),key:y}:null},w=>[new Set(addedIn(w).map(realO).filter(Boolean)).size,3]],
  ['bloom','In bloom','Add a floral coffee this spring: jasmine, rose, bergamot, blossom (March to May)','🌸',d=>{const m=d.getMonth()+1,y=d.getFullYear();return m>=3&&m<=5?{...months(y,3,5),key:y}:null},w=>[+addedIn(w).some(b=>/floral|jasmine|rose|bergamot|blossom|lavender|honeysuckle|violet/i.test(b.flavours||'')),1]],
  ['fruitbowl','Fruit bowl','Add two natural or anaerobic coffees this summer (June to August)','🍑',d=>{const m=d.getMonth()+1,y=d.getFullYear();return m>=6&&m<=8?{...months(y,6,8),key:y}:null},w=>[addedIn(w).filter(b=>/natural|anaerobic|carbonic|ferment|alchemy|rooftop/i.test(b.process||'')).length,2]],
  ['spice','Spice route','Add a Yemeni, Indonesian or Indian coffee this autumn (September to November)','🌶️',d=>{const m=d.getMonth()+1,y=d.getFullYear();return m>=9&&m<=11?{...months(y,9,11),key:y}:null},w=>[+addedIn(w).some(b=>['yemen','indonesia','india'].includes(b.origin)),1]],
  ['newyear','First cup','Log a brew on 1 January','🎆',dayWin(1,1,1),w=>[Math.min(1,brewsIn(w).length),1]],
  ['longnight','Longest night','Brew on the longest night of the year (20 to 22 December)','🌌',dayWin(12,20,22),w=>[Math.min(1,brewsIn(w).length),1]],
  ['longday','Longest day','Brew on the longest day of the year (20 to 22 June)','🌞',dayWin(6,20,22),w=>[Math.min(1,brewsIn(w).length),1]],
  ['icd','International Coffee Day','Log a brew on 1 October','🎉',d=>{const y=d.getFullYear();return d.getMonth()===9&&d.getDate()===1?{from:y+'-10-01',to:y+'-10-01',key:y}:null},w=>[Math.min(1,brewsIn(w).length),1]],
  ['ethcrop','Ethiopian new crop','Add an Ethiopian coffee while the new crop arrives (June to September)','🐐',d=>{const m=d.getMonth()+1,y=d.getFullYear();return m>=6&&m<=9?{...months(y,6,9),key:y}:null},w=>[+addedIn(w).some(b=>b.origin==='ethiopia'),1]],
  ['kencrop','Kenyan new crop','Add a Kenyan coffee while the new crop arrives (April to July)','🦁',d=>{const m=d.getMonth()+1,y=d.getFullYear();return m>=4&&m<=7?{...months(y,4,7),key:y}:null},w=>[+addedIn(w).some(b=>b.origin==='kenya'),1]],
  ['cacrop','Central American harvest','Add a Central American coffee in harvest arrivals (March to June)','🌋',d=>{const m=d.getMonth()+1,y=d.getFullYear();return m>=3&&m<=6?{...months(y,3,6),key:y}:null},w=>[+addedIn(w).some(b=>CA_O.includes(b.origin)),1]],
  ['brcrop','Brazilian new crop','Add a Brazilian coffee as the new crop lands (October to January)','🇧🇷',d=>{const m=d.getMonth()+1,y=d.getFullYear();return m>=10?{from:y+'-10-01',to:isoOf(new Date(y+1,1,0)),key:y}:m===1?{from:(y-1)+'-10-01',to:isoOf(new Date(y,1,0)),key:y-1}:null},w=>[+addedIn(w).some(b=>b.origin==='brazil'),1]],
  ['finals','Final watch','Brew a champion\u2019s recipe in the month of a world final','📺',d=>{if(typeof EVENTS==='undefined')return null;const t=d.getTime(),e=EVENTS.find(e=>{const s=new Date(e.start);return d.getFullYear()===s.getFullYear()&&d.getMonth()===s.getMonth()});if(!e)return null;const s=new Date(e.start);return{...months(s.getFullYear(),s.getMonth()+1,s.getMonth()+1),key:e.c+e.y,label:COMPS[e.c].name+' '+e.y}},w=>[+brewsIn(w).some(l=>l.snap&&CHAMP_REC.test(l.snap.rec||'')),1]]];
// What's running now (or on another day), with progress, and the next one to start.
function seasonNow(when){const d=when||new Date(),today=isoOf(d);return SEASONAL.map(([id,n,desc,ic,win,f])=>{const w=win(d);if(!w)return null;const [h,need]=f(w),key=id+'-'+w.key;
  return{id,key,n,desc,ic,w,h:Math.min(h,need),need,done:!!(TGOT&&TGOT[key]),left:Math.max(0,Math.round((Date.parse(w.to+'T23:59')-Date.parse(today+'T12:00'))/864e5))}}).filter(Boolean)}
function seasonNext(){const d=new Date();for(let i=1;i<=370;i++){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()+i),y=new Date(x.getFullYear(),x.getMonth(),x.getDate()-1);
  for(const [id,n,desc,ic,win] of SEASONAL){const w=win(x);if(w&&!win(y))return{id,n,ic,days:i,w}}}return null}
const seasonEarned=()=>Object.keys(TGOT||{}).filter(k=>/-[a-z0-9]+$/.test(k)&&SEASONAL.some(t=>k.startsWith(t[0]+'-'))).map(k=>{const id=k.slice(0,k.indexOf('-')),t=SEASONAL.find(t=>t[0]===id);return{k,n:t[1],ic:t[3],y:k.slice(id.length+1).replace(/^[a-z]+/,''),at:TGOT[k]}}).sort((a,b)=>b.at.localeCompare(a.at))
let TGOT=load('bb-trophies',null);
// New trophies are announced; the first time this runs, the ones already earned are noted quietly.
function checkTrophies(){const st=cabStats(),first=!TGOT||typeof TGOT!=='object';if(first)TGOT={};const news=[];
  for(const [id,n,,ic,f] of TROPHIES){const [h,need]=f(st);if(h>=need&&!TGOT[id]){TGOT[id]=todayISO();news.push(ic+' '+n)}}
  const sn=[];for(const t of seasonNow())if(t.h>=t.need&&!TGOT[t.key]){TGOT[t.key]=todayISO();news.push(t.ic+' '+t.n);sn.push(t)}
  // A seasonal trophy gets its own moment with the Seasons look: the season's things fall past its name (seasons.js).
  if(!first&&sn.length&&UI.vibe==='seasons'&&typeof seasonCelebrate==='function')setTimeout(()=>seasonCelebrate(sn[0]),700);
  save('bb-trophies',TGOT);if(!first&&news.length)setTimeout(()=>(okBuzz([12,50,12,50,22]),toast((news.length>1?'Trophies unlocked: ':'Trophy unlocked: ')+(news.length>3?news.slice(0,3).join(', ')+' and '+(news.length-3)+' more':news.join(', ')),'tro')),600)}

/* ---------- From your cabinet: one coffee a day ---------- */
// Like the word of the day: a coffee from your cabinet, chosen for the date. A bag that needs you comes first (just at
// its peak, nearly empty, or fading), then one you tried on this day in an earlier year, then a memory from your diary
// or a favourite worth another look.
function cabinetDay(when){const day=when||new Date(),iso=day.getFullYear()+'-'+String(day.getMonth()+1).padStart(2,'0')+'-'+String(day.getDate()).padStart(2,'0');
  const seed=Math.floor(Date.parse(iso+'T12:00')/864e5),pick=l=>l[((seed%l.length)+l.length)%l.length],at=t=>Math.round((Date.parse(iso+'T12:00')-Date.parse(t+'T12:00'))/864e5);
  if(!BEANS.length)return null;const shelf=BEANS.filter(b=>b.shelf),need=[];
  for(const b of shelf){const d=b.roastDate?at(b.roastDate):null,c=cupsLeft(b),fw=freshWin(b).w;
    // Each nudge comes on a few days, not every day: the peak on days 4 and 5, fading once a week, running low every third day.
    if(d!=null&&d>=fw[0]&&d<=fw[0]+1)need.push({b,k:'peak',title:beanTitle(b)+' is at its peak',text:'Day '+d+' off roast: its best weeks start now. Brew it today.'});
    else if(c!=null&&c<=2&&seed%3===0)need.push({b,k:'low',title:c?'Only '+gramsLeft(b)+' g of '+beanTitle(b)+' left':beanTitle(b)+' is empty',text:c?'Make the last of it count, or note how it ended in its diary.':'Finish the bag in its page to move it into the cabinet.'});
    else if(d!=null&&d>fw[2]&&d<=fw[2]+30&&(d-fw[2]-1)%7===0)need.push({b,k:'fade',title:beanTitle(b)+' is fading',text:'Day '+d+' off roast. Brew it soon: a little finer and hotter brings it back.'})}
  if(need.length)return pick(need);
  const md=iso.slice(5),ago=BEANS.filter(b=>b.tried&&b.tried.slice(5)===md&&b.tried<iso);
  if(ago.length){const b=pick(ago),y=+iso.slice(0,4)-+b.tried.slice(0,4);return{b,k:'ago',title:(y===1?'A year':y+' years')+' ago today',text:'You tried '+beanTitle(b)+(b.roaster?' from '+b.roaster:'')+(b.rating?' and gave it '+String(b.rating).replace('.5','½')+' beans.':'.')}}
  const mem=[];for(const b of BEANS)for(const e of b.diary)if(e.t&&at(e.d)>=14)mem.push({b,e});
  const fav=BEANS.filter(b=>b.rating>=3.5);
  if(mem.length&&(seed%2||!fav.length)){const {b,e}=pick(mem);return{b,e,k:'mem',title:'From your diary',text:'“'+(e.t.length>140?e.t.slice(0,137).replace(/\s+\S*$/,'')+'…':e.t)+'”  '+beanTitle(b)+', '+dfmt(Date.parse(e.d+'T12:00'))}}
  const b=pick(fav.length?fav:BEANS);return{b,k:'fav',title:beanTitle(b),text:[b.roaster,b.origin?originName(b.origin):'',b.rating?String(b.rating).replace('.5','½')+' beans':''].filter(Boolean).join(' · ')+(b.flavours?'. You tasted '+b.flavours.split(/\s*[,;·]\s*/).slice(0,3).join(', ')+'.':'.')}}
const DAYK={peak:'At its peak',low:'Running low',fade:'Brew it soon',ago:'On this day',mem:'A memory',fav:'From your cabinet'};
/* ---------- The daily reminder on the phone ---------- */
// In the Android app, the coffee of the day can also arrive as a notification at a time you choose. The next two weeks
// are scheduled ahead, each with that day's coffee, and scheduled again whenever the app opens or the cabinet changes.
let REMIND=(v=>({on:!!(v&&v.on),t:v&&/^\d\d:\d\d$/.test(v.t)?v.t:'09:00'}))(load('bb-remind',null));
const LN=()=>plugin('LocalNotifications'),RIDS=[...Array(14)].map((_,i)=>7101+i);
async function scheduleReminders(){const ln=LN();if(!ln)return false;
  try{await ln.cancel({notifications:RIDS.map(id=>({id}))})}catch(e){}
  if(!REMIND.on)return dailyNotes('cabinet',[]);const [h,m]=REMIND.t.split(':').map(Number),now=new Date(),list=[];
  const ph={};for(let i=0;i<14;i++){const at=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i,h,m);if(at<=now)continue;const c=cabinetDay(at),yn=at.getMonth()===0&&at.getDate()===1?yicNote(at.getFullYear()-1,RIDS[i],at):null;if(yn){list.push(yn);continue}
    list.push(c?await cabinetNote(c,RIDS[i],at,ph):{id:RIDS[i],at,tag:'Coffee of the day',title:'Time for a good cup',body:'Add the bag you’re drinking to your cabinet and keep its story.',line:'Add the bag you’re drinking to your cabinet.',text:'Add the bag you’re drinking to your cabinet and keep its story.',icon:'bean',open:'beans',acts:[['Add a coffee','beans']]})}
  return dailyNotes('cabinet',list)}
// One coffee-of-the-day note, laid out for the phone's own notification (DailyNotes.java): the photo (a small copy, made
// once per coffee for the two weeks), the title and one line closed; opened, a line of facts, your diary note in its
// panel or the nudge's text, three tasting notes with their colours, and Brew it (set up the Brew page for it) and Open.
async function cabinetNote(c,id,at,ph){const b=c.b,mem=c.k==='mem'&&c.e,day=mem?new Date(Date.parse(c.e.d+'T12:00')).toLocaleDateString('en',{month:'short',day:'numeric'}):'';
  if(!(b.id in ph))ph[b.id]=await widgetThumb(b).catch(()=>'')||'';
  const P=b.process&&typeof PROCESSES!=='undefined'&&PROCESSES[b.process],meta=[b.roaster,b.origin?originName(b.origin):'',P?P.name.replace(/\s*\(.*\)$/,''):''].filter(Boolean).join(' · ');
  const note=mem?(c.e.t.length>160?c.e.t.slice(0,157).replace(/\s+\S*$/,'')+'…':c.e.t):'';
  const chips=b.flavours&&bbReady(()=>tnSplit)?tnSplit(b.flavours).slice(0,3).map(f=>[f,tnColor(f)]):[];
  return {id,at,tag:mem?'From your diary':DAYK[c.k],title:mem?beanTitle(b):c.title,body:c.text,open:'bean:'+b.id,
    line:mem?'“'+note+'” · '+day:meta||c.text,meta,note,noteLabel:mem?'Your note · '+day:'',text:mem?'':c.text,chips,icon:'bean',photo:ph[b.id],
    acts:[['Brew it','brewbean:'+b.id],[mem?'Open diary':'Open','bean:'+b.id]]}}
// The daily notes are drawn by the Android app itself (DailyNotes.java), in the app's look: a header saying what it is
// ("From your cabinet"), the coffee or fact as the title, your chosen icon as the picture and your vibe's colour.
// Elsewhere, and in an app from before that, they go through the notifications plugin as before.
// The app's accent as it looks now (theme, accent and season) and whether that is the dark look, for the notes and the brew timer.
const lookAcc=()=>{const t=widgetTheme(true);return t&&/^#[0-9a-f]{6}$/i.test(t.acc)?{accent:t.acc,dark:!t.light}:{accent:'#C9823F',dark:false}};
async function dailyNotes(kind,list){const w=plugin('Widget');
  if(w&&w.daily){try{await w.daily({kind,...lookAcc(),items:list.map(x=>Object.assign({},x,{at:+x.at}))});return true}catch(e){}}
  const ln=LN();if(!ln)return false;
  try{if(list.length)await ln.schedule({notifications:list.map(x=>({id:x.id,title:x.title,body:x.body,largeBody:x.body,summaryText:x.tag,schedule:{at:x.at,allowWhileIdle:true},isExactNotification:false,
    extra:/^bean:/.test(x.open)?{bean:x.open.slice(5)}:/^year:/.test(x.open)?{year:x.open.slice(5)}:/^fact:/.test(x.open)?{fact:(()=>{try{return JSON.parse(x.open.slice(5))}catch(e){return null}})()}:{}}))});return true}catch(e){return false}}
let RST=0;function reschedule(){if(!REMIND.on||!LN())return;clearTimeout(RST);RST=setTimeout(scheduleReminders,1200)}
// Turning it on asks Android for permission to notify, the first time.
async function setReminder(on,t){const ln=LN();if(t)REMIND.t=t;
  if(on&&!REMIND.on){if(!ln){toast('Phone reminders work in the Android app');return false}
    try{let p=await ln.checkPermissions();if(p.display!=='granted')p=await ln.requestPermissions();if(p.display!=='granted'){toast('Allow notifications for Brew Bench in your phone’s settings first');return false}}catch(e){toast('Couldn’t turn on reminders');return false}}
  REMIND.on=on;save('bb-remind',REMIND);await scheduleReminders();if(on)toast('Your coffee of the day arrives at '+REMIND.t);return true}
// Tapping a notification takes you to what it's about, whether the app was closed or in the background: the coffee of
// the day opens that coffee (or the Beans page when the day's note has no coffee), a coffee fact opens what it's about
// (or Today in coffee on Explore). The listener is set up as the app loads, so the tap that opened the app isn't
// missed, and the tap is acted on once the app has finished opening (after the splash and the start page), so the
// start page doesn't land on top of it. Older notifications already on the phone are told apart by their ids.
(()=>{const ln=LN();if(!ln)return;let pend=null;
  const go=n=>{const x=(n&&n.extra)||{},id=+(n&&n.id)||0;document.querySelectorAll('dialog[open]').forEach(d=>d.close());
    if(x.bean&&beanById(x.bean)){showTab('beans');openBean(x.bean);return}
    if(x.year){goYear(+x.year);return}
    if(x.fact||(id>=7201&&id<7215)){if(goFact(x.fact))return;goTab('explore');setTimeout(()=>{const t=document.querySelector('#explore .today');if(t)t.scrollIntoView({block:'start',behavior:'smooth'})},400);return}
    if(id>=7101&&id<7115||x.bean)showTab('beans')};
  // The tap is acted on as soon as the app can move (under the opening scene, which then lifts straight onto the place
  // the tap asked for), so the start page never shows first.
  const run=()=>{if(!pend)return;if(!NAV_READY){setTimeout(run,60);return}const n=pend;pend=null;try{go(n)}catch(e){}liftSplash()};
  try{ln.addListener('localNotificationActionPerformed',a=>{pend=a&&a.notification;run()})}catch(e){}
  if(REMIND.on)setTimeout(scheduleReminders,3000)})();
// The opening scene lifts at once onto the place the app moved to.
// From a widget (cut): no fade, and the phone's own opening screen, kept up meanwhile, goes once the place is drawn.
function liftSplash(cut){const fin=()=>{if(cut){const w=plugin('Widget');if(w&&w.shown)w.shown().catch(()=>{})}};
  if(!document.documentElement.classList.contains('splashing')||!window.bbSplashEnd){if(cut)requestAnimationFrame(()=>requestAnimationFrame(fin));return}let n=0;
  // Only once the place it went to is showing (a page switch can take a few frames on a slow phone), and drawn.
  const f=()=>{if(curSec()||++n>45)requestAnimationFrame(()=>requestAnimationFrame(()=>{window.bbSplashEnd(cut?true:undefined);requestAnimationFrame(fin)}));else requestAnimationFrame(f)};requestAnimationFrame(f)}
// The home-screen widget (Android, see BrewWidget.java): the coffee you're drinking, meaning the cabinet coffee you
// brewed most recently (or added most recently, before any brews), sent when the app starts and each time you leave
// it. The widget works out the day's freshness itself from the roast date and window. Tapping it opens that coffee;
// its Log brew button opens the brew form with that coffee picked.
// A coffee you chose for the widget (from its page) stays on it while it's in your cabinet.
const wPinned=()=>{try{return localStorage.getItem('bb-wbean')||''}catch(e){return''}};
function widgetBean(){const sh=BEANS.filter(b=>b.shelf);if(!sh.length)return null;const pin=sh.find(b=>b.id===wPinned());if(pin)return pin;const last=b=>beanBrews(b).reduce((m,l)=>Math.max(m,+l.ts||0),0);
  return sh.map(b=>[b,last(b)]).sort((a,c)=>c[1]-a[1]||(+c[0].ts||0)-(+a[0].ts||0))[0][0]}
// The roast date the widgets count from: a frozen bag's days in the freezer don't count (its freshness was on hold),
// so the date moves on by them, and the widget's "Day 12 · At its peak" matches the app's.
const wRoast=b=>{if(!b.roastDate)return'';const z=b.frz?frozenDays(b):0;return z?new Date(Date.parse(b.roastDate+'T12:00')+z*864e5).toISOString().slice(0,10):b.roastDate};
const wLeft=b=>{const c=cupsLeft(b);return c==null?'':c?c+(c===1?' cup left':' cups left'):'Bag empty'};
// The other widgets: Your cabinet (up to four shelf coffees, most recently brewed first), Quick brew (the recipe you've
// brewed most in the last two months, else the last one opened) and Coffee word of the day (the coming six weeks'
// words, the same as Today in coffee, so the widget moves on each day by itself).
// Every coffee in the cabinet (up to 30): the widget shows as many as its height holds and counts the rest.
const wCups=b=>{const c=cupsLeft(b);return c==null?'':c?c+(c===1?' cup':' cups'):'Empty'};
// In the shelf card's order (the bags you've started first, the most used at the top), each with what its row on the
// card shows: roastery and origin, your rating, and what's left in the bag for its ring.
function widgetCabinet(){return shelfOrder().slice(0,30).map(b=>{const g=gramsLeft(b);
  return{id:b.id,title:beanTitle(b),sub:[b.roaster,b.origin?originName(b.origin):''].filter(Boolean).join(' · '),roastDate:wRoast(b),win:freshWin(b).w.join(','),cups:wCups(b),
    flag:isBlend(b)?BLEND_O.flag:b.origin?flagOf(b.origin):'',rating:+b.rating||0,g:g!=null?Math.round(g):-1,bag:+b.bag||0,rc:cssHex(regCol(b.origin),'#8A5A3B')}})}
// A widget's colours: the app's own, as it looks now (light or dark, the house colours or the season's): the page's
// colour behind (its card colour in dark), the accent, and the deep colour its icon discs and buttons use. Every widget
// takes the same, so they sit together on a home screen as the app's pages do.
// A colour as #rrggbb. A plain hex is taken as it is; anything else is read once through a hidden element (which costs
// the page a style pass) and kept: the same colours come again at every widget update.
const CSSHEX=new Map();
const cssHex=(v,fb)=>{if(v){const t=v.trim();if(/^#[0-9a-f]{6}$/i.test(t))return t.toLowerCase();if(CSSHEX.has(t)&&!/var\(|currentcolor/i.test(t))return CSSHEX.get(t)||fb}const r=cssHex0(v,null);if(v&&r&&!/var\(|currentcolor/i.test(v)){if(CSSHEX.size>200)CSSHEX.clear();CSSHEX.set(v.trim(),r)}return r||fb};
const cssHex0=(v,fb)=>{try{if(!v||!v.trim())return fb;const e=document.createElement('i');e.style.cssText='display:none;color:'+v;document.body.appendChild(e);const c=getComputedStyle(e).color;e.remove();
  const n=(c.match(/[\d.]+/g)||[]).map(Number);if(n.length<3)return fb;const k=/^color\(/.test(c)?255:1;return '#'+n.slice(0,3).map(x=>Math.round(Math.max(0,Math.min(255,x*k))).toString(16).padStart(2,'0')).join('')}catch(e){return fb}};
// The look for the home-screen widgets, from the app's own colours: the card, accent, ink, the dock's deep and cream
// (--pop, --pop-ink) and, in the Seasons look, the season and its colour. When the app follows the phone's light or dark
// mode, both looks go, and the phone shows the widget in the one it's in (switching with it, the app closed or not).
function wtLook(cs,dark){const g=k=>cs.getPropertyValue(k),acc=cssHex(g('--accent'),dark?'#EBA868':'#C9823F'),bg=dark?cssHex(g('--surface'),'#211A16'):cssHex(g('--paper'),'#F5EDE2'),
    pop=cssHex(g('--pop'),dark?'#F1E7DA':'#22190F'),ssn=UI.vibe==='seasons'?liveVibe():'';
  return{bg:[bg,bg,bg],glow:acc,acc,ink:cssHex(g('--ink'),dark?'#FFF8EE':'#1C130D'),sv:dark?'#1C130D':pop,pop,popInk:cssHex(g('--pop-ink'),dark?'#16110E':'#F5EDE2'),
    ssn,band:ssn?cssHex(g('--sband'),''):'',light:!dark}}
// The other mode's colours, read without touching the page: a hidden frame holding only the rules that set the look's
// colours on the root, with the page's own look settings and the mode asked for.
let WT_FR=null,WT_SIG=null;
function wtMode(mode){try{const sig=(document.getElementById('bb-phoneacc')||{}).textContent||'';if(WT_FR&&sig!==WT_SIG){WT_FR.remove();WT_FR=null}if(!WT_FR){WT_SIG=sig;const f=document.createElement('iframe');f.setAttribute('aria-hidden','true');f.tabIndex=-1;
      f.style.cssText='position:fixed;left:-10px;top:-10px;width:1px;height:1px;border:0;visibility:hidden;pointer-events:none';document.body.appendChild(f);
      const d=f.contentDocument;d.open();d.write('<!doctype html><html><head></head><body></body></html>');d.close();
      // (Made again when your phone's colours change: their rules are the one part of the look written while running.)
      // Rules on the root itself (":root", ":root[data-vibe=winter]", "html.x"…), their custom properties only.
      // Kept between starts (they change only with the app or your phone's colours): read once, not at every start.
      const key=(typeof BUILD_ID==='string'?BUILD_ID:'')+'|'+[...document.styleSheets].map(x=>{try{return x.cssRules.length}catch(e){return 0}}).join(',')+'|'+sig.length+'|'+sig.slice(-80);
      let css=null;try{const c=JSON.parse(localStorage.getItem('bb-wtcss')||'null');if(c&&c.k===key)css=c.css}catch(e){}
      if(css===null){css='';const ROOT=/^\s*(:root|html)(\[[^\]]*\]|:not\([^)]*\)|\.[\w-]+)*\s*$/,root=r=>r.selectorText&&r.selectorText.split(',').every(x=>ROOT.test(x));
      const vars=r=>{let o='';for(let i=0;i<r.style.length;i++){const k=r.style[i];if(k.startsWith('--')){const v=r.style.getPropertyValue(k);if(!/url\(/.test(v))o+=k+':'+v+';'}}return o?r.selectorText+'{'+o+'}':''};
      for(const sh of document.styleSheets){let rs;try{rs=sh.cssRules}catch(e){continue}
        for(const r of rs){if(r.type===1){if(root(r))css+=vars(r)}else if(r.type===4){let x='';for(const q of r.cssRules)if(q.type===1&&root(q))x+=vars(q);if(x)css+='@media '+r.conditionText+'{'+x+'}'}}}
        try{localStorage.setItem('bb-wtcss',JSON.stringify({k:key,css}))}catch(e){}}
      const st=d.createElement('style');st.textContent=css;d.head.appendChild(st);WT_FR=f}
    const h=WT_FR.contentDocument.documentElement,src=document.documentElement,want={};
    for(const a of src.attributes)if(a.name==='style'||a.name==='class'||a.name.startsWith('data-'))want[a.name]=a.value;want['data-theme']=mode;
    for(const a of [...h.attributes])if(!(a.name in want))h.removeAttribute(a.name);for(const k in want)if(h.getAttribute(k)!==want[k])h.setAttribute(k,want[k]);
    return WT_FR.contentWindow.getComputedStyle(h)}catch(e){return null}}
// (A computed style is live: read each look before asking for the next.)
function widgetTheme(nowOnly){try{const r=document.documentElement,dark=r.dataset.theme==='dark'||(r.dataset.theme!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);
  const now=wtLook(getComputedStyle(r),dark);if(nowOnly||r.hasAttribute('data-theme'))return now;
  let l=wtMode('light');l=l&&wtLook(l,false);let d=wtMode('dark');d=d&&wtLook(d,true);return l&&d?Object.assign(now,{l,d}):now}catch(e){return null}}
function widgetShelfStats(){const sh=BEANS.filter(b=>b.shelf);return{bags:sh.length,ros:new Set(sh.map(b=>(b.roaster||'').toLowerCase()).filter(Boolean)).size,ors:new Set(sh.map(realO).filter(Boolean)).size}}
// Every coffee on the shelf carries a small photo (160 px for the first six, sharp at the rows' biggest; 96 px for the
// rest, which show as smaller tiles when the widget holds them all). Made once per photo and kept, so a widget update
// doesn't redo them.
const WTHUMB=new Map();
async function widgetThumb(b,px){px=px||160;if(!b||!b.img)return'';try{const t=await BIMG.thumb(b.id);if(!t)return'';const k=b.id+':'+t.length+':'+px;if(WTHUMB.has(k))return WTHUMB.get(k);const u=await shrinkPhoto(t,px);WTHUMB.set(k,u||'');return u||''}catch(e){return''}}
function widgetRecipe(){const since=Date.now()-60*864e5,n=new Map();for(const l of LOG)if(isMine(l)&&(+l.ts||0)>=since&&l.snap&&l.snap.rec){const r=snapRecipe(l.snap);if(r){const k=rkey(r);n.set(k,(n.get(k)||0)+1)}}
  let i=-1;const top=[...n].sort((a,b)=>b[1]-a[1])[0];if(top)i=rByKey(top[0]);
  if(i<0&&typeof RECENT!=='undefined'&&RECENT.length)i=rByKey(RECENT[0]);if(i<0)return{};
  const r=RECIPES[i],sc=scaled(r),B=BREWERS[r.b];
  // The steps and length too, so the widget's Start can run the brew without opening the app.
  let steps=[],total=0;try{const ev=parseSteps(sc.steps);total=Math.round(clockTotal(sc.steps,ev)*1000);steps=total?tmSteps(ev):[]}catch(e){}
  return{key:rkey(r),name:r.name,steps,total,brewer:B?B.name:'',dose:gfmt(sc.dose)+' g',water:gfmt(sc.water)+' g',temp:r.temp?r.temp+'°C':'',line:[B&&B.name,gfmt(sc.dose)+' g : '+gfmt(sc.water)+' g',r.temp?r.temp+'°C':''].filter(Boolean).join(' · ')}}
// The passport for its home-screen widget: origins had (on the map) out of all, the share, each region's count and the
// next origin to try (the passport's own first "still to discover" of the day).
function widgetPassport(){const by={};for(const b of BEANS)if(b.origin)by[b.origin]=1;const all=Object.keys(ALLO()),got=all.filter(k=>by[k]),n=got.length,total=all.length;
  const regs=Object.entries(REG).map(([rk,r])=>{const a=all.filter(k=>ALLO()[k].reg===rk);return [r.name.replace(' and Caribbean','').replace(' and Pacific',''),a.filter(k=>by[k]).length,a.length,r.color]});
  const todo=all.filter(k=>!by[k]),seed=Math.floor(Date.now()/864e5),nx=todo.length?todo[(seed*7)%todo.length]:null;
  return {n,total,pct:total?Math.round(n/total*100):0,stamps:Object.keys(by).length,regs,next:nx?[ALLO()[nx].flag||'',originName(nx)]:null}}
// The passport widget's world map: the app's own map as a grid of dots (sea, land, each coffee-growing country), worked
// out once from the map's shapes and kept, then each time the widget is sent each country's dots marked with its region
// and whether you've had a coffee from it. A dot is '.' (sea), '-' (land), a region's letter (a…) or, had, its capital.
const WMAP_KEY='bb-wmap-1',WMAP_C=64,WMAP_R=28,WMAP_VB=[55,48,900,430];
async function wmapBase(){try{const c=localStorage.getItem(WMAP_KEY);if(c){const j=JSON.parse(c);if(j&&j.g&&j.g.length===WMAP_C*WMAP_R)return j}}catch(e){}
  if(typeof loadMap!=='function')return null;let M;try{M=await loadMap()}catch(e){return null}if(!M||!M.c)return null;
  const vb=WMAP_VB,K=Object.keys(M.c).filter(k=>ALLO()[k]),W=WMAP_C*4,H=WMAP_R*4;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');if(!x)return null;
  x.setTransform(W/vb[2],0,0,H/vb[3],-vb[0]*W/vb[2],-vb[1]*H/vb[3]);
  // Each shape in a colour of its own, read back exactly (an edge's blended pixel matches nothing and counts as sea).
  const col=i=>[i<0?0:20+i*4,i<0?0:180,i<0?220:0],code=new Map([['0,0,220',-1]]);
  x.fillStyle='rgb(0,0,220)';try{x.fill(new Path2D(M.bg))}catch(e){return null}
  K.forEach((k,i)=>{const c=col(i);code.set(c.join(','),i);x.fillStyle='rgb('+c.join(',')+')';try{x.fill(new Path2D(M.c[k]))}catch(e){}});
  const px=x.getImageData(0,0,W,H).data,cell=[];
  for(let r=0;r<WMAP_R;r++)for(let c=0;c<WMAP_C;c++){let land=0,cnt={};
    for(let sy=0;sy<4;sy++)for(let sx=0;sx<4;sx++){const o=((r*4+sy)*W+c*4+sx)*4;if(px[o+3]<250)continue;const v=code.get(px[o]+','+px[o+1]+','+px[o+2]);if(v===undefined)continue;if(v<0)land++;else cnt[v]=(cnt[v]||0)+1}
    const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];cell.push(top&&top[1]>=3?String.fromCharCode(48+ +top[0]):land+Object.values(cnt).reduce((a,b)=>a+b,0)>=6?'-':'.')}
  // Every growing country shows, however small: its middle's dot is its own.
  K.forEach((k,i)=>{const p=M.cent&&M.cent[k];if(!p)return;const c=Math.floor((p[0]-vb[0])/vb[2]*WMAP_C),r=Math.floor((p[1]-vb[1])/vb[3]*WMAP_R);if(c>=0&&c<WMAP_C&&r>=0&&r<WMAP_R&&cell[r*WMAP_C+c].charCodeAt(0)<48)cell[r*WMAP_C+c]=String.fromCharCode(48+i)});
  const j={k:K,g:cell.join('')};try{localStorage.setItem(WMAP_KEY,JSON.stringify(j))}catch(e){}return j}
async function widgetMapGrid(){const b=await wmapBase();if(!b)return null;const by={};for(const x of BEANS)if(x.origin)by[x.origin]=1;
  const regs=Object.keys(REG),ri=b.k.map(k=>Math.max(0,regs.indexOf((ALLO()[k]||{}).reg))),had=b.k.map(k=>!!by[k]);
  let g='';for(const ch of b.g){const i=ch.charCodeAt(0)-48;g+=i<0?ch:String.fromCharCode((had[i]?65:97)+ri[i])}
  return {c:WMAP_C,r:WMAP_R,g}}
function widgetWords(){const d0=Math.floor(Date.now()/864e5),out=[];for(let d=d0;d<d0+42;d++){const w=GLOSSARY[d%GLOSSARY.length];out.push([d,w[0],w[2],(GCAT[w[1]]||[''])[0]])}return out}
// Drinking now shows the coffee's photo (a small copy, 192 px) or, without one, its origin's flag.
async function updWidget(){const w=plugin('Widget');if(!w)return;try{
  // In a quiet moment while the app is in use (the first look after an update reads the app's styles); at once on leaving.
  if(!document.hidden&&window.requestIdleCallback)await new Promise(r=>requestIdleCallback(r,{timeout:1500}));const b=widgetBean();let rc={},photo='';try{rc=widgetRecipe()}catch(e){}
  if(b&&b.img)try{const t=await BIMG.thumb(b.id);if(t)photo=await shrinkPhoto(t,192)}catch(e){}
  w.update(Object.assign(b?{id:b.id,title:beanTitle(b),sub:[b.roaster,b.origin?originName(b.origin):''].filter(Boolean).join(' · '),flag:b.origin?flagOf(b.origin):'',photo,
    roastDate:wRoast(b),win:freshWin(b).w.join(','),left:wLeft(b),rating:String(+b.rating||0),g:String((g=>g!=null?Math.round(g):-1)(gramsLeft(b))),bag:String(+b.bag||0),roaster:b.roaster||'',origin:b.origin?originName(b.origin):'',rc:cssHex(regCol(b.origin),'#8A5A3B')}:{id:''},
    (th=>({theme:th,shelfTheme:th,homeTheme:th}))(JSON.stringify(widgetTheme()||{})),{shelfStats:JSON.stringify(widgetShelfStats())},{cabinet:JSON.stringify(await (async()=>{const l=widgetCabinet();for(let i=0;i<l.length;i++)l[i].ph=await widgetThumb(beanById(l[i].id),i<6?160:96);return l})()),brew:JSON.stringify(rc.key&&b?Object.assign({},rc,{bean:{id:b.id,title:beanTitle(b),flag:isBlend(b)?BLEND_O.flag:b.origin?flagOf(b.origin):'',ph:await widgetThumb(b)}}):rc),words:JSON.stringify(widgetWords()),passport:JSON.stringify(Object.assign(widgetPassport(),{map:await widgetMapGrid()}))})).catch(()=>{})}catch(e){}}
(()=>{const W=!!plugin('Widget');if(W){setTimeout(updWidget,2500);document.addEventListener('visibilitychange',()=>{if(document.hidden)updWidget()})}
  const go=o=>{const [k,id]=String(o||'').split(':');
    // The brew timer's notification or widget: back to the timer as it is (reopened where the brew is if it was closed).
    if(k==='resume'){if(!$('timer').open)tmResume(false);return}
    // Your year in coffee (the 1 January note): that year's card on Beans.
    if(k==='year'&&+id){goYear(+id);return}
    // Brew it, on a coffee of the day: the Brew page set up for that coffee, as its own Brew button does.
    if(k==='brewbean'){const b=beanById(id);if(b){document.querySelectorAll('dialog[open]').forEach(d=>d.close());useBean(b);showTab('dial');
      if(!dialRec()){const t=techList(S.brewer)[0];if(t)S.rec=t[1]}if(dialRec())tune('Tuned for '+beanTitle(b));else{render();toast('Set up for '+beanTitle(b))}return}}
    // "Log this brew" on a finished brew's notification, with its timer still open: the timer's own log, with the brew.
    if(k==='log'&&!id&&$('timer').open&&TM&&TM.fin&&TM.log){TM.log();return}
    document.querySelectorAll('dialog[open]').forEach(d=>d.close());
    if(k==='bean'&&beanById(id)){showTab('beans');openBean(id);return}
    // A coffee fact's note: what it is about, or Today in coffee on Explore.
    if(k==='fact'){let g=null;try{g=JSON.parse(String(o).slice(5))}catch(e){}if(goFact(g))return;goTab('explore');setTimeout(()=>{const t=document.querySelector('#explore .today');if(t)t.scrollIntoView({block:'start',behavior:'smooth'})},400);return}
    if(k==='log'){if(LEDIT)endEdit();LBEAN=id&&beanById(id)?id:null;renderLBean();renderFlForm();showTab('log');openLogForm(false);return}
    // Recipe keys hold a colon themselves ("r:kasuya-4-6"), so the rest of the request is the key.
    const rest=String(o).slice(k.length+1);
    if(k==='recipe'||k==='timer'){const i=rByKey(rest);if(i>=0){showTab('recipes');if(k==='timer')openTimer(i);else openRecipe(i);return}showTab('recipes');return}
    if(k==='recipes'){showTab('recipes');return}
    // From the icon's long-press shortcuts: a brew (your go-to recipe's timer, else the dial-in), a scan, the log.
    if(k==='brew'){const rc=widgetRecipe(),i=rc&&rc.key?rByKey(rc.key):-1;if(i>=0){showTab('recipes');openTimer(i)}else showTab('dial');return}
    if(k==='scan'){showTab('scan');try{newScan()}catch(e){}scrollTo(0,0);return}
    // The shelf widget's heading: your shelf, at the top of Coffees.
    if(k==='shelf'){showTab('beans');if(BVIEW!=='coffees'){bvStep(BVIEW,'coffees');BVIEW='coffees';renderBeanViews()}scrollTo(0,0);return}
    if(k==='passport'){showTab('beans');bvStep(BVIEW,'passport');BVIEW='passport';BDIRTY.add('passport');renderBeanViews();setTimeout(()=>{const e=$('bv-passport');if(e)e.scrollIntoView({block:'start'})},80);return}
    if(k==='word'&&GBY[rest]){openWord(rest);return}
    if(k==='word'||k==='explore'){goTab('explore');return}
    showTab('beans')};
  // Asked on start (a tap that opened the app) and by the app when a tap arrives while it's running. A tap that opened
  // the app goes to its place as soon as the app can move, under the opening scene, which then lifts straight onto it:
  // the start page never shows first. Started from the icon with a brew still running on the phone: its timer opens
  // where the brew is, once the scene is over.
  const ready=()=>NAV_READY&&!document.documentElement.classList.contains('splashing');
  let first=true;const ask=()=>{if(!NAV_READY){setTimeout(ask,60);return}const cold=first;first=false;plugin('Widget').pending().then(r=>{if(r&&r.open){go(r.open);liftSplash(true)}else if(cold){const t=()=>ready()?tmResume(true):setTimeout(t,150);t()}}).catch(()=>{})};
  if(W){window.bbWidget=ask;ask();return}
  // The installed web app's shortcuts (long-press its icon): the same requests, as ?open=brew, scan or log.
  let q='';try{q=new URLSearchParams(location.search).get('open')||''}catch(e){}
  if(/^(brew|scan|log)$/.test(q)){try{history.replaceState(history.state,'',location.pathname+location.hash)}catch(e){}const t=()=>ready()?go(q):setTimeout(t,150);t()}})();
function cabinetDayHTML(){const c=cabinetDay();if(!c)return '';
  // The coffee on its plate inside a ring that fills with its days off roast (green at its peak, honey while good,
  // terracotta once it's fading), the reason as a pill, the title and the line, and a round arrow to open it.
  const f=typeof fresh==='function'?fresh(c.b):null,fc={rest:'#6E8FA8',peak:'#4F8A3C',good:'#C9823F',fade:'#B5533C'}[f&&f.k]||'#C9823F',fr=f?Math.max(.06,Math.min(1,f.d/60)):0,C=2*Math.PI*36;
  return '<button type="button" class="cday cday2 k-'+c.k+'" data-bean="'+c.b.id+'" style="--fc:'+fc+'"><span class="cd-pl">'+(f?'<svg class="cd-ring" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36" class="t"/><circle cx="40" cy="40" r="36" class="a" stroke-dasharray="'+(fr*C).toFixed(1)+' '+C.toFixed(1)+'" transform="rotate(-90 40 40)"/></svg>':'')+beanPic(c.b,'cd')+(f?'<span class="cd-day"><b>'+f.d+'</b>days</span>':'')+'</span>'+
    '<span class="cd-tx"><small class="cd-k">'+esc(c.k==='fav'?'From your cabinet':DAYK[c.k])+'</small><b>'+esc(c.title)+'</b><span>'+esc(c.text)+'</span></span><span class="cd-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span></button>'}

/* Ratings are drawn as coffee beans: a filled bean, half a bean, or an empty one. */
const BEAN_G='<g transform="rotate(30 12 12)"><path class="bo" d="M12 2.6c4.1 0 6.6 4.3 6.6 9.4s-2.5 9.4-6.6 9.4-6.6-4.3-6.6-9.4 2.5-9.4 6.6-9.4z"/><path class="bc" d="M12.7 3.2c-2.4 2.6-.4 5.6-1.3 8.8s1.3 5.9-.6 8.8"/></g>';
const beanSVG='<svg viewBox="0 0 24 24" aria-hidden="true">'+BEAN_G+'</svg>';
const RATEW=['Not rated','Not for me','Okay','Good','Great','Outstanding'];
const rateWord=r=>RATEW[Math.floor(r)]||RATEW[0];
// An honourable mention's mark: a rosette, drawn like the app's other icons.
const HM_SVG='<svg class="hm-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a5 5 0 1 0 0 10a5 5 0 1 0 0-10z M12 6l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 8.1l2-.3z M9 12.4L7.6 20l4.4-2.4 4.4 2.4-1.4-7.6"/></svg>';
function beanRow(r,cls){let h='';for(let i=1;i<=5;i++){const f=r>=i?100:r>=i-0.5?50:0;h+='<span class="rb">'+beanSVG+'<span class="rbf" style="width:'+f+'%">'+beanSVG+'</span></span>'}
  return '<span class="beans-r'+(cls?' '+cls:'')+'" role="img" aria-label="'+(r?r+' out of 5 beans':'Not rated')+'">'+h+'</span>'}
// The rating input: tap the left half of a bean for a half, the right half for a whole one; arrow keys step by halves.
function beanRateInput(id,get,set){const el=$(id);
  const draw=()=>{const r=get();el.innerHTML=beanRow(r,'big')+'<span class="br-w">'+(r?'<b>'+r.toString().replace('.5','½')+'</b><small><i class="br-sep"> · </i>':'<small>')+rateWord(r)+'</small></span>';el.setAttribute('aria-valuenow',r);el.setAttribute('aria-valuetext',r?r+' beans, '+rateWord(r):'Not rated')};
  el.setAttribute('role','slider');el.tabIndex=0;el.setAttribute('aria-valuemin','0');el.setAttribute('aria-valuemax','5');el.setAttribute('aria-label','Your rating');
  el.onclick=e=>{const rb=e.target.closest('.rb');if(!rb)return;const i=[...el.querySelectorAll('.beans-r>.rb')].indexOf(rb)+1,box=rb.getBoundingClientRect();
    let v=e.clientX-box.left<box.width/2?i-0.5:i;if(v===get())v=v===i?i-0.5:0;set(v);draw();
    // The beans up to the new rating pop in turn, with a light tap.
    if(v){const r=el.querySelector('.beans-r');if(r){r.querySelectorAll(':scope>.rb').forEach((x,k)=>x.style.setProperty('--i',k));r.classList.add('pop')}if(typeof tapBuzz==='function')tapBuzz()}};
  el.onkeydown=e=>{const k=e.key,r=get();let v=null;if(k==='ArrowRight'||k==='ArrowUp')v=Math.min(5,r+0.5);else if(k==='ArrowLeft'||k==='ArrowDown')v=Math.max(0,r-0.5);
    else if(k==='Home')v=0;else if(k==='End')v=5;else if(/^[0-5]$/.test(k))v=+k;if(v==null)return;e.preventDefault();set(v);draw()};
  draw()}

/* Photos are shrunk to fit 900px and saved as JPEG: sharp on a phone, small enough to keep hundreds. */
// Photos are kept as WebP where the phone can make it (about a third smaller than JPEG at the same look), JPEG elsewhere.
const WEBP=(()=>{try{const c=document.createElement('canvas');c.width=c.height=1;return c.toDataURL('image/webp',.8).startsWith('data:image/webp')}catch(e){return false}})();
// Made off the main thread where the phone can: the photo is decoded and scaled by createImageBitmap and compressed by
// toBlob, both in the background. Compressing on the page (toDataURL) took a phone close to half a second for each
// copy, and opening Roastery or a long list made a dozen of them at once, freezing every tap meanwhile.
async function shrinkPhoto(src,max,q){max=max||900;q=q||0.8;
  if(window.createImageBitmap&&HTMLCanvasElement.prototype.toBlob)try{const blob=await (await fetch(src)).blob(),probe=await createImageBitmap(blob);
    const s=Math.min(1,max/Math.max(probe.width,probe.height)),w=Math.max(1,Math.round(probe.width*s)),h=Math.max(1,Math.round(probe.height*s));
    const bm=s<1?await createImageBitmap(blob,{resizeWidth:w,resizeHeight:h,resizeQuality:'high'}):probe;if(bm!==probe&&probe.close)probe.close();
    const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(bm,0,0);if(bm.close)bm.close();
    const out=await new Promise(r=>c.toBlob(r,WEBP?'image/webp':'image/jpeg',q));if(out)return await fileURL(out)}catch(e){}
  return shrinkPhotoMain(src,max,q)}
function shrinkPhotoMain(src,max,q){q=q||0.8;return new Promise((ok,no)=>{const img=new Image();img.onload=()=>{const s=Math.min(1,(max||900)/Math.max(img.width,img.height)),c=document.createElement('canvas');
  c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);try{ok(WEBP?c.toDataURL('image/webp',q):c.toDataURL('image/jpeg',q))}catch(e){no(e)}};
  img.onerror=()=>no(new Error('image'));img.src=src})}
const fileURL=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(f)});
// Fill in the photos once the cards are on the page. Photos already read show at once, with no fade, so sorting and
// searching don't flicker.
// Photos not yet read load as they come near the screen, so a long gallery (or a view you haven't opened) costs nothing.
// Only the large photo on a coffee's page uses the full image; every list uses the small copy.
// Pictures drawn no bigger than about 80px (round avatars, list rows) take the small copy.
// The shelf's big plates (Drinking now) need the sharper copy; every other card and row the small one.
const SMALLPIC=el=>el.matches('.xs,.av')&&!el.closest('#bp-body')||!!el.closest('.crow:not(.bnc)');
function loadImg(el){const id=el.dataset.bimg;if(!id)return;el.removeAttribute('data-bimg');el.dataset.bid=id;const big=el.classList.contains('hero');
  // A photo that comes in late (its small copy made or read just now) is decoded before it's put in, so the phone never
  // decodes it while drawing a frame of a scroll.
  const put=(u,now)=>{const i=new Image();i.alt='';i.decoding='async';i.src=u;if(now){i.className='now';el.classList.add('has');el.prepend(i)}else{const show=()=>{if(!el.isConnected)return;el.classList.add('has');el.prepend(i)};(i.decode?i.decode():Promise.reject()).then(show,()=>{i.onload=show;if(i.complete)show()})}};
  // A coffee's big picture shows its thumbnail at once and the full photo once the sheet has finished opening, so
  // decoding a camera-sized photo doesn't stall the slide.
  if(big){const t=BIMG.peekThumb(id),f=BIMG.peek(id);if(f&&!t){put(f,true);return}if(t)put(t,true);
    setTimeout(()=>(f?Promise.resolve(f):BIMG.get(id)).then(u=>{if(!u||!el.isConnected)return;const i=new Image();i.alt='';i.decoding='async';i.src=u;(i.decode?i.decode():Promise.resolve()).then(()=>{if(!el.isConnected)return;i.className='now hi';const old=el.querySelector(':scope>img');if(old)old.after(i);else el.prepend(i);el.classList.add('has');if(old)setTimeout(()=>old.remove(),300)}).catch(()=>{})}),620);return}
  // A tiny picture takes the small copy.
  if(SMALLPIC(el)){const s=BIMG.peekSmall(id);if(s){put(s,true);return}BIMG.small(id).then(u=>{if(u)put(u,false)});return}
  const c=BIMG.peekThumb(id);if(c){put(c,true);return}BIMG.thumb(id).then(u=>{if(u)put(u,false);else if(el.classList.contains('tl-pic'))(el.closest('.tl-ph,.otd-pic')||el).remove()})}
// A photo changed: every picture of it already on a page (a list, the log, the last brew…) takes the new one.
function photoRefresh(id){document.querySelectorAll('.bpic[data-bid="'+id+'"]').forEach(el=>{el.querySelectorAll(':scope>img').forEach(i=>i.remove());el.classList.remove('has');el.dataset.bimg=id;loadImg(el)})}
const BIO='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){BIO.unobserve(e.target);loadImg(e.target)}}),{rootMargin:'400px 0px'}):null;
// Before the Beans tab is first opened, the small photos of its first coffees are read and decoded in the background, one
// at a time, and put into the page that was built ahead: opening the tab then shows them at once instead of filling in.
async function warmBeanPhotos(){const root=$('beans');if(!root)return;const order=[...BEANS.filter(b=>b.shelf),...BEANS.filter(b=>!b.shelf)].filter(b=>b.img).slice(0,24);
  for(const b of order){if(document.hidden)await new Promise(r=>setTimeout(r,1500));let u=BIMG.peekThumb(b.id);if(!u)try{u=await BIMG.thumb(b.id)}catch(e){u=null}
    if(u)try{await BIMG.small(b.id)}catch(e){}
    if(u){try{const i=new Image();i.src=u;await i.decode()}catch(e){}root.querySelectorAll('[data-bimg="'+b.id+'"]').forEach(el=>{if(!el.classList.contains('hero'))loadImg(el)})}
    await new Promise(r=>(window.requestIdleCallback||setTimeout)(r,{timeout:500}))}}
function hydrateImgs(root){root.querySelectorAll('[data-bimg]').forEach(el=>{if(BIMG.peekThumb(el.dataset.bimg)&&!SMALLPIC(el)||BIMG.peekSmall(el.dataset.bimg)&&SMALLPIC(el)||!BIO||root.closest&&root.closest('dialog'))loadImg(el);else BIO.observe(el)});requestAnimationFrame(()=>loadNear(root))}
// Photos already on screen (or close) load straight away. A list drawn while its tab was hidden never heard from the
// observer when the tab was shown, so its first rows stayed blank until you scrolled. Watching them again fixes that:
// the observer always reports where a newly watched photo is. (Measuring each photo here instead made the browser lay
// out the whole page in the middle of drawing it, a long stall on a phone with a big gallery.)
function loadNear(root){if(!root)return;const els=root.querySelectorAll('[data-bimg]');
  if(!BIO){els.forEach(loadImg);return}els.forEach(el=>{BIO.unobserve(el);BIO.observe(el)})}
// The photo area: a placeholder in the origin's flag and coffee tones until the photo loads (or when there isn't one).
// Without a photo, a coffee gets a tile in its origin region's colour (the map's colours) with a large bean.
const regCol=k=>{const o=oInfo(k);return o&&REG[o.reg]?REG[o.reg].color:'var(--cherry)'};
// Small illustrations for empty pages, drawn in the theme's colours: bags for the gallery, an open notebook for the
// diary, a passport with a stamp for the passport.
const EMPTY_IL={
  bags:'<svg class="il" viewBox="0 0 160 104" aria-hidden="true"><ellipse class="il-sh" cx="80" cy="96" rx="62" ry="6"/><path class="il-b" d="M34 34h40l4 58H30z"/><path class="il-l" d="M34 34l6-10h28l6 10"/><rect class="il-t" x="40" y="52" width="28" height="18" rx="3"/><path class="il-a" d="M84 26h44l5 66H79z"/><path class="il-l" d="M84 26l7-12h30l7 12"/><rect class="il-t" x="92" y="46" width="28" height="20" rx="3"/><ellipse class="il-k" cx="140" cy="88" rx="7" ry="9.5" transform="rotate(-30 140 88)"/></svg>',
  book:'<svg class="il" viewBox="0 0 160 104" aria-hidden="true"><ellipse class="il-sh" cx="80" cy="96" rx="62" ry="6"/><path class="il-b" d="M80 24c-14-8-34-9-52-4v68c18-5 38-4 52 4z"/><path class="il-a" d="M80 24c14-8 34-9 52-4v68c-18-5-38-4-52 4z"/><path class="il-l" d="M80 24v68 M40 38c10-2 22-2 30 2 M40 50c10-2 22-2 30 2 M40 62c10-2 22-2 30 2 M92 40c8-3 20-3 28-1 M92 52c8-3 20-3 28-1"/><ellipse class="il-k" cx="108" cy="70" rx="7" ry="9.5" transform="rotate(-30 108 70)"/></svg>',
  pass:'<svg class="il" viewBox="0 0 160 104" aria-hidden="true"><ellipse class="il-sh" cx="80" cy="96" rx="62" ry="6"/><rect class="il-a" x="46" y="14" width="62" height="80" rx="8"/><circle class="il-t" cx="77" cy="46" r="15"/><path class="il-l" d="M62 46h30 M77 31c-6 8-6 22 0 30 M77 31c6 8 6 22 0 30 M60 74h34"/><circle class="il-s" cx="118" cy="70" r="16"/><path class="il-l il-sw" d="M110 70l6 6 10-12"/></svg>'};
// A coffee with no photo yet: the small round pictures keep the bean; the bigger ones a latte from above (below).
const BAG_SVG='<svg class="bbag" viewBox="0 0 40 52" aria-hidden="true"><path class="bb-b" d="M7 11h26l2.6 35.4a2.6 2.6 0 0 1-2.6 2.8H7a2.6 2.6 0 0 1-2.6-2.8z"/><path class="bb-s" d="M26 11h7l2.6 35.4a2.6 2.6 0 0 1-2.6 2.8h-5z"/><path class="bb-t" d="M6.5 11V5.6l2.25 1.6 2.25-1.6 2.25 1.6 2.25-1.6 2.25 1.6 2.25-1.6 2.25 1.6 2.25-1.6 2.25 1.6 2.25-1.6 2.25 1.6 2.25-1.6 2.25 1.6 2.25-1.6V11z"/><circle class="bb-v" cx="20" cy="15.5" r="1.7"/><rect class="bb-l" x="10" y="21" width="20" height="17" rx="3"/><ellipse class="bb-n" cx="20" cy="27.4" rx="2.7" ry="3.6" transform="rotate(30 20 27.4)"/><path class="bb-c" d="M21.2 24.6c-1.4 1.2-.2 2.6-1.4 4s0 2.2-.5 2.8"/><path class="bb-x" d="M14 33.6h12"/></svg>';
// The bigger pictures without a photo: a latte seen from above, in its saucer (cream saucer and cup, a roasted rim,
// crema and a milk heart), on a ground in the region's colour.
const LATTE_SVG='<svg class="blatte" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="47" class="lt-sh"/><circle cx="50" cy="50" r="47" class="lt-sc"/><circle cx="50" cy="50" r="39" class="lt-sr"/><circle cx="50" cy="50" r="33" class="lt-cup"/><circle cx="50" cy="50" r="27.5" class="lt-rim"/><circle cx="50" cy="50" r="24.5" class="lt-cr"/><path class="lt-ht" d="M50 66c-9-6-15-11.5-15-18.2 0-4.6 3.5-8 7.6-8 3.2 0 5.6 1.9 7.4 4.6 1.8-2.7 4.2-4.6 7.4-4.6 4.1 0 7.6 3.4 7.6 8C65 54.5 59 60 50 66z"/></svg>';
const beanPic=(b,cls)=>{const small=!cls||/\b(xs|sm|av|x)\b/.test(cls);return '<span class="bpic'+(cls?' '+cls:'')+(small?'':' bagged')+'" style="--rc:'+regCol(b.origin)+'"'+(b.img?' data-bimg="'+b.id+'"':'')+'><span class="bph">'+(small?beanSVG:LATTE_SVG)+(b.origin?'<span class="bfl">'+flagOf(b.origin)+'</span>':'')+'</span></span>'};
const CROWN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>';

/* ---------- The Beans page ---------- */
// The coffees list's filters.
const BFILTERS=[['all','All'],['open','Open'],['done','Finished'],['rebought','Bought again'],['blend','Blends'],['advent','Advent'],['top','4 beans and up'],['fav','Favourites']];
const bfKeep=(b,f)=>f==='all'||(f==='open'?!!b.shelf:f==='blend'?isBlend(b):f==='done'?!b.shelf:f==='rebought'?buys(b)>1:f==='advent'?!!b.cal:f==='again'?b.again==='yes'||buys(b)>1:f==='top'?b.rating>=4:inAnyTop(b.id));
function beanList(){const q=BQ.trim().toLowerCase();
  let l=BEANS.filter(b=>inSel(BYEAR,String(beanYear(b)))&&bfAny(b)&&(!q||[b.name,b.roaster,originName(b.origin),beanOrigin(b,true),b.process&&PROCESSES[b.process].name,beanVars(b).map(vName).join(' '),b.flavours,b.notes].join(' ').toLowerCase().includes(q)));
  const by={recent:(a,b)=>beanDay(b).localeCompare(beanDay(a))||b.ts-a.ts,rated:(a,b)=>b.rating-a.rating||beanDay(b).localeCompare(beanDay(a)),
    roaster:(a,b)=>(a.roaster||'~').localeCompare(b.roaster||'~')||b.rating-a.rating,origin:(a,b)=>(originName(a.origin)||'~').localeCompare(originName(b.origin)||'~')||b.rating-a.rating};
  return l.sort(by[BSORT])}
// Cards are grouped the way they're sorted: by year, roastery or origin. Top rated is one ranked list.
function beanGroups(l){if(BSORT==='rated')return [['',l]];const g=new Map();
  for(const b of l){const k=BSORT==='recent'?String(beanYear(b)):BSORT==='roaster'?(b.roaster||'Roastery not set'):(b.origin?flagOf(b.origin)+' '+originName(b.origin):'Origin not set');if(!g.has(k))g.set(k,[]);g.get(k).push(b)}
  return [...g]}
const beanYears=()=>[...new Set([...BEANS.map(beanYear),...Object.keys(TOP3).filter(y=>t3has(TOP3[y])).map(Number)])].sort((a,b)=>b-a);
const t3name=(t,id)=>{const b=beanById(id),s=(t.snap||[]).find(x=>x.id===id)||{};return b?beanTitle(b):s.name||'A coffee'};
// The year's top five on a podium: the first three coffees on their plates standing on gold, silver and bronze steps
// (the winner crowned, highest, in the middle), their names on the steps. Fourth and fifth beneath in laurels, then the
// five in figures, your honourable mentions, and earlier years. An open place is a button: tap it to crown a coffee.
const t5v=(t,id)=>{const b=beanById(id),s=(t.snap||[]).find(x=>x.id===id)||{},o=(b?b.origin:s.origin)||'';
  return {b,v:Object.assign({},b||Object.assign({id,origin:''},s),{img:b?b.img:true}),name:t3name(t,id),ro:(b?b.roaster:s.roaster)||'',o,
    fl:b&&isBlend(b)&&(b.blend||[]).length?flagOf(b.blend[0].o):o&&o!=='blend'?flagOf(o):''}};
const t5pl=(x,cls)=>'<span class="t5-plt'+(cls?' '+cls:'')+'" style="--rc:'+regCol(x.o)+'" aria-hidden="true"><span class="t5-pi">'+beanPic(x.v,'card')+'</span>'+(x.fl?'<span class="t5-fl">'+x.fl+'</span>':'')+'</span>';
const T5_PLUS='<span class="t5-plt t5-open" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg></span>';
function podiumHTML(y,years){const t=TOP3[y],n=BEANS.filter(b=>beanYear(b)===y).length,cy=new Date().getFullYear(),has=t3has(t),ORDS=['','1st','2nd','3rd','4th','5th'];
  const at=i=>{const id=t&&t.ids[i];return id?t5v(t,id):null};
  const open=(i,lab)=>(n?' data-top3="'+y+'" data-slot="'+i+'" aria-label="'+MEDALN[i+1]+(i>2?' place':'')+': crown a coffee of '+y+'"':' disabled aria-label="'+MEDALN[i+1]+(i>2?' place':'')+': open"');
  const go=(x,i)=>x.b?' data-bean="'+x.b.id+'"':' data-top3="'+y+'" data-slot="'+i+'"';
  const col=i=>{const x=at(i),rk=i+1,cr=rk===1?'<span class="t5-cr" aria-hidden="true">'+CROWN+'</span>'+(x?'<span class="t5-spk" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>':''):'';
    return '<button type="button" class="t5-col t5-c'+rk+(x?'':' empty')+'" style="--m:'+MEDAL[rk]+'"'+(x?go(x,i):open(i))+'><span class="t5-sp" aria-hidden="true"></span>'+cr+
      (x?t5pl(x):T5_PLUS)+'<span class="t5-blk"><b class="t5-nm">'+(x?esc(x.name):n?'Crown a coffee':'Open')+'</b>'+(x&&x.ro?'<small>'+esc(x.ro)+'</small>':'')+'<em class="t5-no" aria-hidden="true">'+rk+'</em></span></button>'};
  const run=i=>{const x=at(i),rk=i+1,lr='<span class="t5-lr" aria-hidden="true">'+LAUREL+'<b>'+ORDS[rk]+'</b></span>';
    if(!x)return '<button type="button" class="t5-run empty"'+open(i)+'>'+lr+T5_PLUS+'<span class="t5-rt"><b>'+(n?'Crown a coffee':'Open')+'</b></span></button>';
    const o=x.o&&x.o!=='blend'?originName(x.o):'';
    return '<button type="button" class="t5-run"'+go(x,i)+'>'+lr+t5pl(x)+'<span class="t5-rt"><b>'+esc(x.name)+'</b>'+(x.ro||o?'<small>'+esc([x.ro,o].filter(Boolean).join(' · '))+'</small>':'')+'</span>'+
      '<i class="t5-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></i></button>'};
  // The five in figures, on a ticket as on a roastery's page.
  const tix=()=>{const bs=(t?t.ids:[]).filter(Boolean).map(beanById).filter(Boolean);if(!bs.length)return '';
    const o=new Set(bs.map(realO).filter(Boolean)).size,r=new Set(bs.map(b=>(b.roaster||'').toLowerCase()).filter(Boolean)).size,rt=bs.filter(b=>b.rating),av=rt.length?rt.reduce((s,b)=>s+b.rating,0)/rt.length:0,
      tk=(v,k)=>'<span><b>'+v+'</b><small>'+k+'</small></span>';
    return '<div class="ro-tix t5-tix" role="group" aria-label="Your top 5 in figures">'+tk(o,o===1?'Origin':'Origins')+'<i aria-hidden="true"></i>'+tk(r,r===1?'Roastery':'Roasteries')+'<i aria-hidden="true"></i>'+tk(av?av.toFixed(1).replace(/\.0$/,''):'–','Average')+'</div>'};
  const yrs=[...new Set([cy,...years])].sort((a,b)=>b-a),w=at(0)||at(1)||at(2);
  const hm=t?hmOf(t):[];
  return '<div class="shelf-h crown-h"><b>Top 5 of '+y+'</b><span class="rov-acts">'+(t&&t.ids.some(Boolean)?'<button type="button" class="sh-mini ic" data-t5share="'+y+'" aria-label="Share your top 5 of '+y+'" title="Share">'+SH_ICO+'</button>':'')+
      (n?'<button type="button" class="sh-mini ic" data-top3="'+y+'" data-slot="0" aria-label="'+(has?'Change your top 5 of '+y:'Pick your top 5 of '+y)+'" title="'+(has?'Change':'Pick')+'">'+lIc(has?'edit':'plus')+'</button>':'')+'</span></div>'+
    (yrs.length>1?'<div class="crown-yrs" role="group" aria-label="Year">'+yrs.map(x=>'<button type="button" data-py="'+x+'" aria-pressed="'+(x===y)+'">'+x+'</button>').join('')+'</div>':'')+
    '<div class="t5-stage" style="--rc:'+regCol(w?w.o:'')+'"><span class="t5-bg" aria-hidden="true">'+(w&&w.o?bpScene(w.o,'t5-scene'):'')+'</span>'+
      '<span class="t5-beam" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M40 0h20l40 100H0z" fill="currentColor"/><path d="M45 0h10l22 100H23z" fill="currentColor"/></svg></span><div class="t5-pod" role="group" aria-label="Podium">'+[1,0,2].map(col).join('')+'</div></div>'+
    (n>3||(t&&(t.ids[3]||t.ids[4]))?'<div class="t5-runs">'+[3,4].map(run).join('')+'</div>':'')+tix()+
    (hm.length||n>3?'<div class="t3hm t5-hm"><div class="t5-hmh"><b>'+HM_SVG+'Honourable mentions</b>'+(n&&hm.length?'<button type="button" class="t5-chg" data-top3="'+y+'" data-slot="hm">Change</button>':'')+'</div>'+
      '<div class="t3hm-l">'+hm.map(id=>{const x=t5v(t,id);return '<button type="button" class="t3hm-i"'+(x.b?' data-bean="'+id+'"':'')+'>'+t5pl(x)+'<small>'+esc(x.name)+'</small></button>'}).join('')+
        (n&&hm.length<HM_MAX?'<button type="button" class="t5-hmadd" data-top3="'+y+'" data-slot="hm" aria-label="Add an honourable mention">'+T5_PLUS+'<small>Add</small></button>':'')+'</div></div>':'')+
    (n?'':'<p class="crown-empty">Add the coffees you drink in '+y+', then crown your favourites here.</p>')}
const SCAN_ICO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2 M16 4h2a2 2 0 0 1 2 2v2 M20 16v2a2 2 0 0 1-2 2h-2 M8 20H6a2 2 0 0 1-2-2v-2 M12 8.5c2 0 3.5 1.6 3.5 3.5S14 15.5 12 15.5 8.5 14 8.5 12 10 8.5 12 8.5z"/></svg>',
  PLUS_ICO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
// The view switch sticks just under the app bar, whose height follows the text size.
function setAbBottom(){const a=$('appbar');if(!a)return;const top=parseFloat(getComputedStyle(a).top)||0;document.documentElement.style.setProperty('--ab-b',Math.round(top+a.offsetHeight)+'px')}
addEventListener('resize',setAbBottom);
// The page: a compact hero with the two ways in, then one of three views (your coffees, the top 3, your scans).
function renderBeans(){const el=$('beans-in');if(!el)return;BSIG=beansSig();setAbBottom();
  if(!el.firstChild)el.innerHTML='<div id="bg-hero"></div><div class="seg bviews scrollrow ntab" id="bg-views" role="group" aria-label="Show"></div>'+
    '<div class="bview" role="region" id="bv-coffees" aria-label="Your coffees"></div><div class="bview" role="region" id="bv-roasteries" aria-label="Your roasteries"></div><div class="bview" role="region" id="bv-diary" aria-label="Your coffee diary"></div><div class="bview" role="region" id="bv-passport" aria-label="Your coffee passport"></div>'+
    '<div class="bview" role="region" id="bv-top3" aria-label="Top 3"></div><div class="bview" role="region" id="bv-scans" aria-label="Your scans"></div>';
  // "From your cabinet" lives on Explore only.
  // Only the view on screen is drawn now; the others are drawn when you switch to them.
  // The top shows at once; the long list follows a frame later, so the tab opens without a pause.
  renderBeanHero();BDIRTY=new Set(Object.keys(BVIEWS));
  if(!$('bv-'+BVIEW).firstChild&&!BVPEND){BVPEND=1;seg('bg-views',BVTABS,()=>BVIEW,()=>{});
    requestAnimationFrame(()=>setTimeout(()=>{BVPEND=0;renderBeanViews()},16))}
  else if(!BVPEND)renderBeanViews()}
let BVPEND=0,BVDIR=0;
// The other views are built while the phone is idle, one at a time, so switching to one only has to show it. A tap
// or a page change in the meantime pushes the work back.
let BVPRE=0;function prebuildBViews(){if(BVPRE)return;BVPRE=1;const next=()=>{BVPRE=0;const v=[...BDIRTY].find(k=>k!==BVIEW);if(!v||!$('bv-'+v))return;
    if(performance.now()-NAV_AT<800||document.hidden){BVPRE=1;setTimeout(()=>whenIdle(next),600);return}
    BDIRTY.delete(v);try{BVIEWS[v]()}catch(e){}BVPRE=1;whenIdle(next)};whenIdle(next)}
let BDIRTY=new Set();
const BVIEWS={coffees:()=>renderCoffees(),roasteries:()=>renderRoasteriesView(),diary:()=>renderDiaryView(),passport:()=>renderPassport(),top3:()=>renderTop3View(),scans:()=>renderBeanScans()};
// The views in the strip, in order. Your scans open from the Scans button on the card at the top instead (the card
// already starts a scan), in place of the views until you pick one.
const BVTABS=[['coffees',''+SXI.bag+'<span>Coffees</span>'],['roasteries',''+SXI.store+'<span>Roastery</span>'],['diary',''+SXI.book+'<span>Diary</span>'],['passport',''+SXI.globe+'<span>Passport</span>'],['top3',''+SXI.trophy+'<span>Top 5</span>']];
// Roastery: the roasteries you have coffee from, laid out like Drinking now. A heading with how many coffees, three
// figures (roasteries, origins, your favourite), then one card with a row per roastery, most coffees first: its logo, name and
// your average, how many coffees and where from, and its bags in small pictures. A tap opens its page.
// Your favourite roastery: the one you picked (kept on the account like your other choices), or until you pick one,
// the one you rate highest. Picking the automatic choice again clears your pick.
const favRo=()=>{const v=load('bb-favro','');return typeof v==='string'?v:''};
function setFavRo(name){save('bb-favro',name||'');if(typeof syncSoon==='function')syncSoon();
  if(BVIEW==='roasteries'&&$('bv-roasteries')&&$('bv-roasteries').firstChild)afterPaint(renderRoasteriesView);else BDIRTY.add('roasteries')}
// The Roastery view's order: most coffees (the default), highest rated, or the one you had most recently.
const ROSORTS=[['count','Most coffees'],['rated','Highest rated'],['recent','Most recent']];let ROSORT=(v=>ROSORTS.some(x=>x[0]===v)?v:'count')(load('bb-rosort','count'));
const roSorted=all=>ROSORT==='rated'?[...all].sort((a,b)=>b.avg-a.avg||b.list.length-a.list.length||a.name.localeCompare(b.name)):ROSORT==='recent'?[...all].sort((a,b)=>b.last.localeCompare(a.last)||b.list.length-a.list.length):all;
function renderRoasteriesView(){const p=$('bv-roasteries');if(!p)return;const all=roasteries();
  // Roasteries you added with no coffee from them yet come last, with their logo. (Adding one is on the + button.)
  const extra=roAdded().filter(n=>!all.some(r=>roKey(r.name)===roKey(n)));
  const acts='<span class="rov-acts">'+(all.length>1?'<button type="button" class="sh-mini ic" id="rov-sort" aria-label="Sort: '+ROSORTS.find(x=>x[0]===ROSORT)[1]+'" title="Sort: '+ROSORTS.find(x=>x[0]===ROSORT)[1]+'">'+SXI.sortd+'</button>':'')+(all.length?'<button type="button" class="sh-mini ic" id="rov-share" aria-label="Share your roasteries" title="Share">'+SH_ICO+'</button>':'')+'</span>';
  const xrow=n=>'<button type="button" class="crow rov-row" data-ro="'+esc(n)+'">'+roMark(n,true)+'<span class="cr-tx"><span class="cr-top"><b>'+esc(n)+'</b></span><small>No coffees yet</small></span></button>';
  p.onclick=e=>{{const f=e.target.closest('[data-rvfav]');if(f){e.stopPropagation();const n=f.dataset.rvfav,on=f.getAttribute('aria-pressed')!=='true';setFavRo(on?n:'');toast(on?n+' is your favourite roastery':'Favourite roastery cleared');renderRoasteriesView();return}}
    if(e.target.closest('#rov-sort')){e.stopPropagation();openChoices({title:'Sort roasteries',one:'roastery',get:()=>ROSORT,set:(k,v)=>{ROSORT=v;save('bb-rosort',v)},render:renderRoasteriesView,count:()=>roasteries().length,secs:()=>[{key:'sort',opts:ROSORTS}]});return}if(e.target.closest('#rov-share')){e.stopPropagation();openShare(roasteriesDoc())}};
  if(!all.length){p.innerHTML='<div class="shelf-h"><b>Your roasteries</b>'+acts+'</div>'+(extra.length?'<div class="clist rov">'+extra.map(xrow).join('')+'</div>':'<div class="bg-empty">'+epl(beanSVG)+'<b>No roasteries yet</b><p>They gather here as you add coffees.</p>'+pbtn('plus','data-empty="bean"','Add a coffee','main empty-go')+'</div>');return}
  const coffees=all.reduce((n,r)=>n+r.list.length,0),top=all.filter(r=>r.avg).sort((a,b)=>b.avg-a.avg||b.list.length-a.list.length)[0],pick=favRo(),
    picked=pick&&all.find(r=>roKey(r.name)===roKey(pick)),fav=picked||top;
  const half=v=>String(Math.round(v*2)/2).replace('.5','½');
  const cnt=(n,w)=>n+' '+w+(n===1?'':'s');
  // Your favourite roastery leads, as the Coffees view's Drinking now card: its mark on a round plate breaking out of a
  // card in its colour, then the rest as the Coffees grid's cards (mark on a tinted tile, coffees and rating as chips,
  // the name and its origins' flags under it). The Beans header already counts roasteries and the average, so no figures.
  // Where the roastery is based (set on its page): its flag, and on the favourite card its country's name too.
  const flags=(r,full)=>{const h=roHome(r.name);return h?'<span class="rvc-f" title="'+esc(ccName(h))+'">'+ccFlag(h)+'</span>'+(full?'<span class="rvc-cn">'+esc(ccName(h))+'</span>':''):''};
  const nO=r=>new Set(r.list.map(realO).filter(Boolean)).size,cnt2=r=>cnt(r.list.length,'coffee')+(nO(r)?' · '+cnt(nO(r),'origin'):'');
  // A few of its coffees as small overlapping plates (their photos when you have them), and how many more.
  const pics=(r,k)=>{const l=[...r.list].sort((a,b)=>(!!b.img)-(!!a.img)||beanDay(b).localeCompare(beanDay(a))),sh=l.slice(0,k),more=l.length-sh.length;
    return sh.length?'<span class="rvc-pics" aria-hidden="true">'+sh.map(b=>'<span class="rvc-pic" style="--rc:'+regCol(b.origin)+'">'+beanPic(b,'card')+'</span>').join('')+(more>0?'<em>+'+more+'</em>':'')+'</span>':''};
  // The leading roastery, filled: its home country's scene behind (the season's with Seasons on), its mark on the plate,
  // the chip, name and where it's based, its average in a laurel on the right, and at the foot a stack of its coffees
  // with the best of them named, and the arrow.
  const favCard=r=>{const h=roHome(r.name),hO=h&&typeof oInfo==='function'&&oInfo(ccName(h).toLowerCase())?ccName(h).toLowerCase():'',
      top=[...r.list].filter(b=>b.rating).sort((a,b)=>b.rating-a.rating||beanDay(b).localeCompare(beanDay(a)))[0];
    return '<button type="button" class="crow now bnc rv-fav" data-ro="'+esc(r.name)+'" aria-label="'+(picked?'Your favourite roastery':'Your top rated roastery')+': '+esc(r.name)+'" style="--rc:'+roCol(r.name)+'">'+
      '<span class="rv-bg" aria-hidden="true">'+(hO?bpScene(hO,'rv-scene'):'')+'</span>'+
      '<span class="bnc-pl" aria-hidden="true">'+(!roLogo(r.name)&&roPhotoBean(r.name)?'<span class="ro-plate ro-ph">'+beanPic(roPhotoBean(r.name),'card')+'</span>':roPlate(r.name))+'</span>'+
      '<span class="rv-mid"><span class="rv-nm"><b class="bnc-n">'+esc(r.name)+'</b>'+(h?'<small class="bnc-m rv-home"><span class="rvc-fl">'+flags(r,1)+'</span></small>':'')+'<small class="bnc-m">'+cnt2(r)+'</small></span>'+
        (r.avg?'<span class="rv-lr" role="img" aria-label="Average '+r.avg.toFixed(1)+'">'+LAUREL+'<b>'+r.avg.toFixed(1).replace(/\.0$/,'')+'</b></span>':'')+'</span>'+
      '<span class="bnc-f">'+pics(r,4)+(top?'<span class="rv-best"><small>Their best</small><b>'+esc(beanTitle(top))+'</b></span>':'')+
      '<span class="bnc-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span></button>'};
  const star=(n,on)=>'<button type="button" class="rv-star" data-rvfav="'+esc(n)+'" aria-pressed="'+on+'" aria-label="'+(on?'Your favourite roastery: '+esc(n)+'. Tap to clear':'Make '+esc(n)+' your favourite roastery')+'">'+RO_STAR+'</button>';
  const card=(r,i)=>'<div class="rv-cw"><button type="button" class="crow bcc rv-card" data-ro="'+esc(r.name)+'" style="--i:'+Math.min(i,12)+';--rc:'+roCol(r.name)+'">'+
      (()=>{const pb=!roLogo(r.name)&&roPhotoBean(r.name);return '<span class="bcc-top'+(pb?' ph':'')+'">'+(pb?beanPic(pb,'card'):roPlate(r.name))})()+(r.avg?'<span class="bcc-rate">'+beanSVG+half(r.avg)+'</span>':'')+'</span>'+
      '<span class="cr-tx"><b>'+esc(r.name)+'</b>'+(roHome(r.name)?'<span class="rvc-fl rvc-home">'+flags(r,1)+'</span>':'')+'<small class="rvc-n">'+cnt2(r)+'</small>'+pics(r,3)+'</span></button>'+star(r.name,false)+'</div>';
  const xcard=n=>'<button type="button" class="crow bcc rv-card" data-ro="'+esc(n)+'" style="--rc:'+roCol(n)+'"><span class="bcc-top">'+roPlate(n)+'</span><span class="cr-tx"><b>'+esc(n)+'</b><small>No coffees yet</small></span></button>';
  const rest=roSorted(all).filter(r=>!fav||r!==fav);
  p.innerHTML='<div class="shelf-h"><b>Your roasteries</b>'+acts+'</div>'+
    (fav?'<div class="rv-lead">'+favCard(fav)+star(fav.name,!!picked)+'</div>':'')+
    // Your roasteries in figures, on a ticket as on a roastery's page.
    (()=>{const o=new Set(all.flatMap(r=>r.list.map(realO)).filter(Boolean)).size,rated=BEANS.filter(b=>b.roaster&&b.rating),av=rated.length?rated.reduce((n,b)=>n+b.rating,0)/rated.length:0,tk=(v,k)=>'<span><b>'+v+'</b><small>'+k+'</small></span>';
      return '<div class="ro-tix rv-tix" role="group" aria-label="Your roasteries">'+tk(all.length,all.length===1?'Roastery':'Roasteries')+'<i aria-hidden="true"></i>'+tk(o,o===1?'Origin':'Origins')+'<i aria-hidden="true"></i>'+tk(av?av.toFixed(1).replace(/\.0$/,''):'–','Average')+'</div>'})()+
    '<div class="clist bccgrid rov2">'+rest.map(card).join('')+extra.map(xcard).join('')+'</div>';
  hydrateImgs(p);if(typeof seasonDeck==='function')seasonDeck(p)}
// The journal's season, in the corner of the Beans header (northern-hemisphere seasons, as the seasonal trophies).
// With the Seasons look, the season it shows (one you picked included).
const seasonTag=()=>{const k=UI.vibe==='seasons'?liveVibe():yearSeason();return {winter:'❄️ Winter',spring:'🌱 Spring',summer:'☀️ Summer',autumn:'🍂 Autumn'}[k]+' · '};
function renderBeanHero(){const cy=new Date().getFullYear(),N=BEANS.length,rated=BEANS.filter(b=>b.rating),avg=rated.length?rated.reduce((s,b)=>s+b.rating,0)/rated.length:0,
    roasters=new Set(BEANS.map(b=>b.roaster.toLowerCase()).filter(Boolean)).size,origins=new Set(BEANS.map(realO).filter(Boolean)).size,
    last=[...BEANS].sort((a,b)=>beanDay(b).localeCompare(beanDay(a))||b.ts-a.ts).slice(0,3);
  const h=$('bg-hero');h.className='bg-hero'+(N?'':' empty');
  h.innerHTML='<div class="bgh-tx"><span class="bgh-k"><span class="bgh-ss">'+seasonTag().replace(/ · $/,'')+'</span><span class="bgh-j">'+(window.PROFILE_OK&&PROFILE?esc(PROFILE.nick)+'’s journal':'Your coffee journal')+'</span></span>'+
      (N?'<h3><span class="nw">'+'<i class="rl" data-roll="'+N+'">'+N+'</i>'+' coffee'+(N===1?'':'s')+'</span>'+(origins?' <em>'+'<i class="rl" data-roll="'+origins+'">'+origins+'</i>'+' origin'+(origins===1?'':'s')+'</em>':'')+'</h3>'+
        '<div class="bgh-stats"><button type="button" class="bgh-ro" id="bg-ros" aria-label="Your roasteries"><b>'+'<i class="rl" data-roll="'+roasters+'">'+roasters+'</i>'+'</b>'+(roasters===1?'roastery':'roasteries')+'</button><span><b>'+(avg?'<i class="rl" data-roll="'+avg.toFixed(1)+'">'+avg.toFixed(1)+'</i>':'–')+'</b>average</span><span><b>'+'<i class="rl" data-roll="'+BEANS.filter(b=>beanYear(b)===cy).length+'">'+BEANS.filter(b=>beanYear(b)===cy).length+'</i>'+'</b>in '+cy+'</span></div>'
        :'<h3>Start your <em>coffee journal</em></h3><p>Scan a bag or add one by hand, then rate it in beans.</p>')+
      '</div><div class="bgh-fan" aria-hidden="true">'+(last.length?last.map(b=>beanPic(b)).join(''):'<span class="bpic"><span class="bph">'+beanSVG+'</span></span>')+'</div>'+
    // An empty collection gets scan and add right here; once there are coffees the page's + has them (and your scans).
    (N?'':'<div class="bgh-acts"><button type="button" class="bgh-btn main" id="bg-scan" aria-label="Scan a bag" title="Scan a bag">'+SCAN_ICO+'</button><button type="button" class="bgh-btn" id="bg-add" aria-label="Add a coffee" title="Add a coffee">'+PLUS_ICO+'</button>'+
      '</div>');
  // The figures sit across the card's foot, under the words and the bags.
  {const st=h.querySelector('.bgh-tx>.bgh-stats');if(st)h.appendChild(st)}
  hydrateImgs(h);rollIn(h);seasonFX(h)}
// Going from Coffees into another view (Roastery, Diary, Passport, Top 5, your scans) is one step: back returns to
// Coffees rather than leaving Beans. Moving between the other views replaces that step, so back is still one step.
let BV_SILENT=false;
function bvStep(from,to){if(from===to)return;try{if(from==='coffees'&&to!=='coffees')history.pushState({bv:1},'',location.hash||'#beans');else if(to==='coffees'&&history.state&&history.state.bv){BV_SILENT=true;history.back()}}catch(e){}}
function bvBack(){if(BV_SILENT){BV_SILENT=false;return true}if(!$('beans')||!$('beans').classList.contains('pgon')||BVIEW==='coffees')return false;BVDIR=-1;BVIEW='coffees';renderBeanViews();return true}
function renderBeanViews(){const cy=new Date().getFullYear();
  seg('bg-views',BVTABS,()=>BVIEW,v=>{if(v===BVIEW)return;bvStep(BVIEW,v);const K=Object.keys(BVIEWS);BVDIR=K.indexOf(v)>K.indexOf(BVIEW)?1:-1;BVIEW=v;
    // The strip shows the pick at once (seg); the view, already built in the background, follows in the next frame.
    renderBeanViews()});
  // Top 5 has its own change and share buttons; the + would sit on the third coffee's name on a narrow phone.
  {const f=$('b-fab'),a=$('b-fab-add');if(f)f.classList.toggle('off',BVIEW==='top3');if(a)a.classList.toggle('off',BVIEW==='top3')}
  if(BDIRTY.has(BVIEW)){BDIRTY.delete(BVIEW);BVIEWS[BVIEW]()}
  if(BDIRTY.size)prebuildBViews();
  requestAnimationFrame(()=>setTimeout(()=>loadNear($('bv-'+BVIEW)),30));
  for(const v of Object.keys(BVIEWS)){const p=$('bv-'+v),on=v===BVIEW;if(p.hidden===!on)continue;p.hidden=!on;
    // The view slides in a little from the side it comes from. An animation started from script needs no layout first
    // (restarting a CSS animation by class does: the whole page laid out once more in the middle of the switch).
    // (At full strength: dimmed as it came in, the old view vanishing and the new one fading up read as a blink.)
    if(on&&!RM()&&BVDIR&&p.animate)p.animate([{transform:'translateX('+(BVDIR>0?14:-14)+'px)'},{transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.3,1)'})}BVDIR=0;
  // Switched while scrolled down: the new view starts just under the stuck tab strip, not partway down or with the page
  // jumping back up (each view is at least a screen tall, so a short one can't pull the page up).
  // Only when the page is scrolled: at the top there is nothing to measure, so the switch lays nothing out early.
  // (A remembered position for the strip went wrong when it was taken while the page was hidden, and measured every switch.)
  // At the larger text sizes the six views can be wider than the strip: the picked one is scrolled fully into view.
  // Measured just after the switch is drawn, when the layout is already done and reading it costs nothing (reading it
  // here would lay the whole page out early, in the middle of the switch).
  requestAnimationFrame(()=>setTimeout(()=>{const st=$('bg-views');if(!st||st.scrollWidth<=st.clientWidth+1)return;const b=st.querySelector(':scope>button[aria-pressed="true"]');
    if(b){const l=b.offsetLeft-8,r=b.offsetLeft+b.offsetWidth+8;if(l<st.scrollLeft||r>st.scrollLeft+st.clientWidth)st.scrollTo({left:l<st.scrollLeft?l:r-st.clientWidth,behavior:RM()?'auto':'smooth'})}},0));
  {const st=$('bg-views'),p=$('bv-'+BVIEW);if(st&&p){if(scrollY>0){const sb=st.getBoundingClientRect().bottom,pt=p.getBoundingClientRect().top;if(pt<sb)scrollBy(0,pt-sb-8)}}}}
function renderCoffees(){const p=$('bv-coffees'),years=beanYears();BYEAR=BYEAR.filter(y=>years.includes(+y));
  if(!BEANS.length){p.innerHTML='<div class="bg-empty il-on">'+epl(EMPTY_IL.bags)+'<b>Your coffee gallery</b><p>Every bag you try, with its photo, notes and brews.</p><div class="empty-acts">'+pbtn('scan','data-empty="scan"','Scan a bag','main')+pbtn('plus','data-empty="bean"','Add by hand')+'</div></div>';return}
  const fs=BFILTERS.filter(([f])=>f==='all'||BEANS.some(b=>bfKeep(b,f)));BF=BF.filter(f=>fs.some(([x])=>x===f));
  p.innerHTML=shelfHTML()+(typeof advHTML==='function'?advHTML():'')+seasonDeckHTML()+'<div id="bg-yic"></div>'+'<div class="rhead cab-h"><h3 class="rh">All your coffees</h3><button type="button" class="sh-mini ic" id="bg-gv" aria-label="'+(BGV==='grid'?'Show as a list':'Show as photos')+'" title="'+(BGV==='grid'?'List':'Photos')+'">'+(BGV==='grid'?GV_LIST:GV_GRID)+'</button><button type="button" class="sh-mini ic" data-galshare aria-label="Share your coffee gallery" title="Share">'+SH_ICO+'</button></div><div class="bg-tools">'+ltHTML('bg-lt',{q:{id:'bg-q',ph:'Search coffees',label:'Search your coffees',value:BQ},filter:fs.length>1||years.length>1,sort:true})+'</div><div id="bg-grid"></div>';
  // The shelf, season card and trophies above the grid have photos too: they're watched like the grid's, so a redraw
  // (after adding or editing a coffee) shows them again instead of leaving the ones off screen blank until a restart.
  {const fc=p.querySelector('.fcrop');if(fc)fc.onclick=e=>{const o=e.target.closest('[data-fco]');if(o){showTab('map');selectOrigin(o.dataset.fco,true);return}if(e.target.closest('[data-fcmap]'))showTab('map')}}
  // The season deck: swiped card by card, the dot under it following.
  {const d=p.querySelector('.cdeck'),dots=p.querySelectorAll('.cd-dots i');if(d&&dots.length){let raf=0;d.addEventListener('scroll',()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const w=d.firstElementChild?d.firstElementChild.getBoundingClientRect().width+12:1,k=Math.round(d.scrollLeft/w);dots.forEach((x,i)=>x.classList.toggle('on',i===k))})},{passive:true})}}
  {const gv=$('bg-gv');if(gv)gv.onclick=()=>{BGV=BGV==='grid'?'list':'grid';vwSet('bgv',BGV);gv.innerHTML=BGV==='grid'?GV_LIST:GV_GRID;gv.setAttribute('aria-label',BGV==='grid'?'Show as a list':'Show as photos');gv.title=BGV==='grid'?'List':'Photos';renderGrid()}}
  hydrateImgs(p);
  renderBeanSort();
  // The year in coffee is the costliest block and sits below the fold: it's drawn once the page has opened.
  whenIdle(()=>{const e=$('bg-yic');if(e&&!e.firstChild){yicSeal();e.innerHTML=yearInCoffeeHTML();hydrateImgs(e);yicWire(e);yicDress(e)}})}
// The card's season: its scene and drifting things at the top (the season you brewed most in), and the cups counting up.
// The season you brewed most in, in a year's figures (else the season the year is in now).
function yicTopSsn(D,y){const mo=D&&D.mo||[],ssc=YIC_SS.map(s=>s[4].reduce((t,m)=>t+(mo[m]||0),0)),mx=Math.max(...ssc);return mx?YIC_SS[ssc.indexOf(mx)]:yicSsnOf(y===new Date().getFullYear()?new Date().getMonth():11)}
// Straight to a year's card on Beans (from the New Year moment or its notification).
function goYear(y){document.querySelectorAll('dialog[open]').forEach(d=>d.close());YIC_Y=y;try{localStorage.setItem('bb-yicmoment',String(y))}catch(e){}
  if(typeof BVIEW!=='undefined'&&BVIEW!=='coffees'){BVIEW='coffees';try{renderBeanViews()}catch(e){}}showTab('beans');
  setTimeout(()=>{const e=$('bg-yic');if(!e)return;e.innerHTML=yearInCoffeeHTML();hydrateImgs(e);yicWire(e);yicDress(e);scrollTo({top:Math.max(0,e.getBoundingClientRect().top+scrollY-96),behavior:RM()?'auto':'smooth'})},420)}
// The New Year moment: in January, once, the year just gone says it's ready. A card slides up with its cup (the season
// you brewed most in drawn in the foam), its cups and your season, See your year and Later. Not shown for a year with
// no cups, nor while a sheet is open (it waits).
function yicMoment(){const now=new Date(),py=now.getFullYear()-1;if(now.getMonth()!==0||now.getDate()>21||document.querySelector('.yic-mom'))return;
  let seen='';try{seen=localStorage.getItem('bb-yicmoment')||''}catch(e){}if(seen===String(py))return;
  const D=yicFor(py);if(!D||!D.cups)return;if(document.querySelector('dialog[open]')||document.documentElement.classList.contains('splashing')){setTimeout(yicMoment,4000);return}
  try{localStorage.setItem('bb-yicmoment',String(py))}catch(e){}const SK=yicTopSsn(D,py);
  const el=document.createElement('div');el.className='yic-mom';el.setAttribute('role','dialog');el.setAttribute('aria-label','Your '+py+' in coffee is ready');
  el.innerHTML='<div class="ym-card" style="--sc:'+SK[2]+'"><span class="ym-cup" aria-hidden="true">'+yicCup(SK[0])+'<i>'+py+'</i></span><span class="ym-tx"><small>Happy new year</small><b>Your '+py+' in coffee is ready</b>'+
    '<em>'+D.cups+' cup'+(D.cups===1?'':'s')+' · '+SK[1]+' was your season</em></span><span class="ym-acts"><button type="button" class="ym-go">See your year</button><button type="button" class="ym-x" aria-label="Later">Later</button></span></div>';
  const bye=()=>{el.classList.add('out');setTimeout(()=>el.remove(),RM()?0:260)};
  el.querySelector('.ym-go').onclick=()=>{bye();goYear(py)};el.querySelector('.ym-x').onclick=bye;document.body.appendChild(el);if(typeof okBuzz==='function')try{okBuzz()}catch(e){}}
setTimeout(()=>{try{yicMoment()}catch(e){}},2600);document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(()=>{try{yicMoment()}catch(e){}},1200)});
// The 1 January note (in place of that day's coffee of the day): the year just gone is ready, and opens it.
function yicNote(py,id,at){const D=yicFor(py);if(!D||!D.cups)return null;const SK=yicTopSsn(D,py),S=D.best||D.reg,line=D.cups+' cup'+(D.cups===1?'':'s')+', '+SK[1].toLowerCase()+' was your season'+(S?' and '+S.name+' your coffee of the year':'')+'.';
  return {id,at,tag:'Your year in coffee',title:'Your '+py+' in coffee is ready',body:line,line,text:line,icon:'bean',open:'year:'+py,acts:[['See your year','year:'+py]]}}
function yicDress(e){const c=e.querySelector('.yc[data-ssn]');if(c&&typeof seasonFX==='function')try{const k=c.dataset.ssn;seasonFX(c,false,k);
  // The wide scene, edge to edge across the card's top (the small one sits in a corner).
  const sc=c.querySelector(':scope>.sfx>.sfx-scene');if(sc&&typeof SSN_WIDE!=='undefined'&&SSN_WIDE[k])sc.outerHTML='<svg class="sfx-scene yc-scn" viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice">'+SSN_WIDE[k]+'</svg>'}catch(x){}rollIn(e)}
// The year buttons redraw just the card, keeping its place on the page.
function yicWire(e){if(e.dataset.w)return;e.dataset.w=1;e.addEventListener('click',ev=>{const sh=ev.target.closest('[data-ysh]');if(sh){ev.stopPropagation();openShare(yearDoc(+sh.dataset.ysh));return}const t=ev.target.closest('[data-yy]');if(!t)return;ev.stopPropagation();const y=+t.dataset.yy;if(y===YIC_Y)return;YIC_Y=y;
  const top=e.getBoundingClientRect().top;e.innerHTML=yearInCoffeeHTML();hydrateImgs(e);yicDress(e);const d=e.getBoundingClientRect().top-top;if(d)scrollBy(0,d);const nb=e.querySelector('[data-yy="'+y+'"]');if(nb){nb.focus({preventScroll:true});nb.scrollIntoView({block:'nearest',inline:'center'})}})}
// Sorting and filtering redraw only the cards and the chips' state, so the page doesn't jump.
// The coffee list's filter and sort, in the same sheet as every other list.
const BSORTS=[['recent','Recent'],['rated','Top rated'],['roaster','Roastery'],['origin','Origin']];
const bFilterName=()=>selName([...BF.map(f=>(BFILTERS.find(x=>x[0]===f)||[,f])[1]),...BYEAR],x=>x,'All coffees');
function renderBeanSort(){vwSet('bsort',BSORT);vwSet('byear',BYEAR);vwSet('bf',BF);ltSync('bg-lt',{on:BF.length+BYEAR.length>0,filter:bFilterName(),sort:BSORTS.find(x=>x[0]===BSORT)[1]});renderQuickF();renderGrid()}
// One tap filters: All, Open, Finished, Advent, Top rated (only those with coffees in them), under the search.
const BQF=[['all','All'],['open','Open'],['done','Finished'],['advent','Advent'],['top','Top rated']];
function renderQuickF(){const t=document.querySelector('#bv-coffees .bg-tools');if(!t)return;let r=$('bg-qf');
  const fs=BQF.filter(([f])=>f==='all'||BEANS.some(b=>bfKeep(b,f)));if(fs.length<3){if(r)r.remove();return}
  if(!r){t.insertAdjacentHTML('beforeend','<div class="seg scrollrow ntab bq-chips" id="bg-qf" role="group" aria-label="Show"></div>');r=$('bg-qf');
    r.onclick=e=>{const b=e.target.closest('[data-bqf]');if(!b)return;const f=b.dataset.bqf;BF=f==='all'||(BF.length===1&&BF[0]===f)?[]:[f];renderBeanSort()}}
  const cur=!BF.length?'all':BF.length===1?BF[0]:'';
  const BQI={all:'grid',open:'bag',done:'check',advent:LI.gift,top:'star'};
  r.innerHTML=fs.map(([f,n])=>'<button type="button" data-bqf="'+f+'" aria-pressed="'+(cur===f)+'" aria-label="'+n+'">'+(SXI[BQI[f]]||'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+BQI[f]+'"/></svg>')+'<span>'+n+'</span></button>').join('')}
function openBeanFilter(){const years=beanYears(),fs=BFILTERS.filter(([f])=>f==='all'||BEANS.some(b=>bfKeep(b,f)));
  openChoices({title:'Filter coffees',one:'coffee',get:k=>k==='bf'?BF:BYEAR,set:(k,v)=>{if(k==='bf')BF=v;else BYEAR=v},render:renderBeanSort,count:()=>beanList().length,
    secs:()=>[fs.length>1?{h:'Show',key:'bf',multi:true,opts:fs.map(([f,n])=>[f,f==='all'?'All coffees':n])}:null,years.length>1?{h:'Year',key:'year',multi:true,chips:1,opts:[['all','All years'],...years.map(y=>[String(y),String(y)])]}:null]})}
function openBeanSort(){openChoices({title:'Sort coffees',one:'coffee',get:()=>BSORT,set:(k,v)=>{BSORT=v},render:renderBeanSort,count:()=>beanList().length,secs:()=>[{key:'sort',opts:BSORTS}]})}
// Idle time after the page has opened (the tab swing takes about a third of a second), or soon anyway.
// Later parts of a list: drawn in idle time, never in the middle of a page sliding in.
const whenIdle=fn=>{const go=()=>afterSlide(fn);window.requestIdleCallback?requestIdleCallback(go,{timeout:450}):setTimeout(go,180)};
// The first rows are drawn at once; the rest of a long gallery follows when the phone is idle.
let GRID_GEN=0;
function renderGrid(){const g=$('bg-grid');if(!g)return;const list=beanList(),gen=++GRID_GEN;let n=0;const FIRST=8;
  if(!list.length){g.innerHTML='<p class="hint">'+(BQ.trim()?'No coffees match that search.':'No coffees here yet.')+'</p>';return}
  const groups=beanGroups(list),later=[];
  const one=BGV==='grid'?coffeeCard:coffeeLine,cls=BGV==='grid'?'clist bccgrid':'clist bclist';
  g.innerHTML=groups.map(([h,l],gi)=>(h?(BSORT==='roaster'&&l[0].roaster?'<button type="button" class="bg-gh ro-gh" data-ro="'+esc(l[0].roaster.trim())+'">'+roMark(l[0].roaster.trim())+'<b>'+esc(h)+'</b><i aria-hidden="true">›</i></button>':'<div class="bg-gh"><b>'+esc(h)+'</b></div>'):'')+'<div class="'+cls+'" data-g="'+gi+'">'+l.map(b=>{const i=n++;if(i<FIRST)return one(b,i);later.push([gi,b,i]);return ''}).join('')+'</div>').join('');
  hydrateImgs(g);if(!later.length)return;
  // The rest follow in small batches, each in its own idle moment, so a long gallery (hundreds of coffees) never holds
  // the phone for one long stretch; a newer drawing of the list stops the old one.
  let at=0;const step=()=>{if(gen!==GRID_GEN)return;const part=later.slice(at,at+40);at+=part.length;const by=new Map();
    for(const [gi,b,i] of part){if(!by.has(gi))by.set(gi,'');by.set(gi,by.get(gi)+one(b,i))}
    for(const [gi,h] of by){const c=g.querySelector('.clist[data-g="'+gi+'"]');if(c)c.insertAdjacentHTML('beforeend',emoIc(h))}hydrateImgs(g);if(at<later.length)whenIdle(step)};
  whenIdle(step)}
// A coffee in the list: no card, a row on the page. Its picture on a plate ringed in its region's colour (the door
// number on it for an advent coffee), its name and your rating, the roastery and origin, then a few chips: where the
// bag is (open, how fresh, or finished), its process and roast.
function coffeeLine(b,i){const isNew=!BSEEN.has(b.id)&&(i||0)<12;BSEEN.add(b.id);const o=b.origin?originName(b.origin):'',fl=isBlend(b)&&(b.blend||[]).length?b.blend.map(x=>flagOf(x.o)).join(''):b.origin?flagOf(b.origin):'';
  const f=b.shelf?fresh(b):null,P=b.process&&PROCESSES[b.process];
  const chips=[b.shelf?(f&&f.fz?'':'<span class="bcl-ch on'+(f?' f-'+f.k:'')+'"><i aria-hidden="true">'+SXI.bean+'</i>'+(f?'Day '+f.d:'Open')+'</span>'):'<span class="bcl-ch">Finished</span>',
    b.cal?'<span class="bcl-ch adv">'+advBoxSVG+'Door '+b.cal.d+'</span>':'',P?'<span class="bcl-ch">'+esc(shortName(P.name).replace(/\s*\(.*\)$/,''))+'</span>':'',b.roast?'<span class="bcl-ch">'+esc(b.roast.charAt(0).toUpperCase()+b.roast.slice(1))+' roast</span>':''].filter(Boolean).join('');
  return '<button type="button" class="crow bcl'+(isNew?' enter':'')+(b.cal?' adv':'')+(f&&f.fz?' frz':'')+'" data-bean="'+b.id+'" style="--i:'+Math.min(i||0,12)+';--rc:'+regCol(b.origin)+'">'+
    '<span class="bcl-pl">'+beanPic(b,'xs').replace(beanSVG,SXI.bean)+(f&&f.fz?'<i class="bcl-frz" role="img" aria-label="In the freezer">'+SXI.flake+'</i>':'')+(b.cal?'<i class="bcl-adb">'+b.cal.d+'</i>':'')+'</span>'+
    '<span class="bcl-tx"><span class="bcl-r1"><b>'+esc(beanTitle(b))+'</b>'+(b.rating?'<span class="bcl-rt">'+SXI.bean+String(b.rating).replace('.5','½')+'</span>':'')+'</span>'+
      '<small>'+[b.roaster?esc(b.roaster):'',o?(fl?'<span class="bcl-fl">'+fl+'</span> ':'')+esc(o):''].filter(Boolean).join(' · ')+'</small>'+
      '<span class="bcl-chs">'+chips+'</span></span></button>'}
// This season, as one deck of the season's dark cards swiped sideways: your advent calendars, the season's trophy
// challenges and the new crop arriving. Dots under it show where you are.
const CD_TRO=SXI.trophy,
  CD_LEAF='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21v-8 M12 13c0-4 3-7 8-7 0 5-3 8-8 7z M12 15c0-3-2-6-7-6 0 4 2 7 7 6z"/></svg>';
function seasonDeckHTML(){const cards=[];
  const tro=seasonCardHTML(false,true);if(tro)cards.push(tro);
  const fc=freshCropHTML(true);if(fc)cards.push(fc);
  if(!cards.length)return '';
  return '<div class="rhead cd-head"><h3 class="rh">This season</h3></div><div class="cdeck'+(cards.length===1?' one':'')+'" role="region" aria-label="This season">'+cards.join('')+'</div>'+
    (cards.length>1?'<div class="cd-dots" aria-hidden="true">'+cards.map((_,i)=>'<i'+(i?'':' class="on"')+'></i>').join('')+'</div>':'')}
// A coffee's region as a small flat scene (the Brew page's region tile pictures): an acacia on the savannah for
// Africa, mountains for the Andes, terraces for Asia...
/* ---- The banner ----
   The band across the top of the pages built like a coffee's (the coffee, an origin, a roastery, and the forms that
   add or change them). Yours to choose, the same on all of them (a button on the banner opens the picker): Automatic
   (the coffee's photo when it has one, else the season with the Seasons look, else the origin), the season all year
   round, the origin's landscape, a plain colour (your theme's or one you pick), or a picture of your own (kept small,
   a 1200 px JPEG, in the phone). */
const BN_KEY='bb-banner';
const bnPic=()=>{try{return localStorage.getItem(BN_KEY)||''}catch(e){return ''}};
// Plain's colours: your theme's first (it follows the accent and the season), then a set to pick from, then any.
const BN_COLS=[['#5A3220','Coffee'],['#2B1A12','Espresso'],['#C9823F','Caramel'],['#C4521A','Terracotta'],['#B5475C','Rose'],['#6B3A6E','Plum'],['#2563B0','Ocean'],['#1F7A7A','Teal'],['#2E7D4A','Forest'],['#5E6B2E','Olive'],['#3E4A5A','Slate']];
const bnColV=()=>{const c=UI.bannerColor||'theme';return /^#[0-9a-f]{6}$/i.test(c)?c:'theme'};
const bnCol=()=>{const c=bnColV();return c==='theme'?'color-mix(in srgb,var(--accent) 86%,#1A100A)':c};
// c: what the page is about: {bean (a coffee, for its photo), img (it has one), origin, base (the band's own classes), tag, id}.
// A coffee with its own photo always shows it across the top (the banner choice is for coffees without one); the
// picker's previews (want) still show each choice.
function bnMode(c,want){let m=want||UI.banner||'auto';if(m==='mine'&&!bnPic())m='auto';if(!want&&c&&c.img&&c.bean)m='photo';
  if(m==='auto')m=c&&c.img?'photo':ssnKey()?'season':'origin';
  if(m==='photo'&&!(c&&c.img))m='origin';
  return {m,k:m==='season'?(ssnKey()||yearSeason()):''}}
const bnBeanCtx=b=>({bean:b,img:!!(b&&b.img),origin:b&&b.origin||'',base:'bp-band'});
// The band's markup (want: a choice to show instead of the setting, for the picker's previews, which have no button).
function bnBand(c,want){const {m,k}=bnMode(c,want),base=c.base||'bp-band',tag=c.tag||'span';
  const inner=m==='photo'?'<span class="bp-ph">'+beanPic(c.bean,'hero')+'</span>':m==='origin'?bnLand(c.origin):m==='mine'?'<img class="bn-mine" src="'+bnPic()+'" alt="" decoding="async">':'';
  return '<'+tag+(c.id&&!want?' id="'+c.id+'"':'')+' class="'+base+' bn-band bn-'+m+(k?' bn-wide bn-s-'+k:'')+'" data-bn="'+m+'|'+k+'|'+(m==='plain'?bnColV():'')+'"'+(k?' data-ssn="'+k+'"':'')+
    ' data-base="'+base+'" data-bo="'+esc(c.origin||'')+'"'+(c.bean?' data-bean="'+c.bean.id+'"':'')+(m==='plain'?' style="--bnc:'+bnCol()+'"':'')+'>'+inner+
    (want?'':'<button type="button" class="bn-btn" aria-label="Change the banner" title="Banner">'+SXI.image+'</button>')+'</'+tag+'>'}
function bnCtx(band){const bean=band.dataset.bean?beanById(band.dataset.bean):null;
  return {bean,img:!!(bean&&bean.img),origin:band.dataset.bo||'',base:band.dataset.base,tag:band.tagName.toLowerCase(),id:band.id||''}}
// The origin's landscape across the whole banner.
function bnLand(o){const i=o&&typeof oInfo==='function'?oInfo(o):null,r=i&&RG_WIDE[i.reg]?i.reg:'none';
  return '<svg class="bn-scene" viewBox="0 0 400 150" preserveAspectRatio="xMidYMax meet" aria-hidden="true">'+RG_WIDE[r]+'</svg>'}
// Puts the season's scene in (and its things drifting) once the band is on the page.
function bnFX(band){if(band&&band.dataset.ssn)seasonFX(band,false,band.dataset.ssn)}
// A band drawn again if what it should show has changed (the setting, the season, the look, its origin); force: always.
function bnRedraw(band,force){if(!band)return band;const c=bnCtx(band),{m,k}=bnMode(c);
  if(!force&&band.dataset.bn===m+'|'+k+'|'+(m==='plain'?bnColV():'')){bnFX(band);return band}
  const t=document.createElement('div');t.innerHTML=bnBand(c);const nb=t.firstChild;band.replaceWith(nb);
  if(c.base==='bp-band')nb.parentNode.classList.toggle('has-ph',m==='photo');bnFX(nb);return nb}
// On an origin's or a roastery's page the band runs up behind the bar at the top, which stays clear over it and takes
// its colour once the band has scrolled under it.
function bnHead(){const h=document.querySelector('#vd-in>.vd-head.ro-full'),band=document.querySelector('#vd .ro-hero>.bn-band');if(!h||!band)return;
  if(!h.classList.contains('bn-over'))h.classList.add('bn-over');h.style.setProperty('--bnsolid',getComputedStyle(band).backgroundColor);
  const solid=$('vd').scrollTop>band.offsetHeight-h.offsetHeight-24;if(h.classList.contains('solid')!==solid)h.classList.toggle('solid',solid)}
{const v=$('vd');if(v){v.addEventListener('scroll',bnHead,{passive:true});
  // Each page's band, once it is on the page: the season's scene put in, the bar over it set.
  new MutationObserver(()=>requestAnimationFrame(()=>{document.querySelectorAll('#vd .bn-band[data-ssn]').forEach(bnFX);bnHead();bnTool()})).observe($('vd-in'),{childList:true})}}
// The banner button sits in the sheet's top row with share, edit and close (it used to float over the banner, out of
// line with the others). The banner's own button stays in the page for the sheet's code, hidden.
function bnTool(){const band=document.querySelector('#vd-in .bn-band'),h=document.querySelector('#vd-in>.vd-head');if(!h)return;let t=h.querySelector('.bn-tool');
  if(!band||!band.querySelector('.bn-btn')){if(t)t.remove();return}if(t){band.classList.add('bn-moved');requestAnimationFrame(()=>bkFit(h));return}let tools=h.querySelector('.vd-tools');
  if(!tools){if(!h.classList.contains('bf3-head'))return;tools=document.createElement('span');tools.className='vd-tools';h.appendChild(tools)}
  band.classList.add('bn-moved');
  tools.insertAdjacentHTML('afterbegin','<button type="button" class="vd-tool bn-tool" aria-label="Change the banner" title="Banner">'+SXI.image+'</button>');requestAnimationFrame(()=>bkFit(h))}
// A back button whose label would run under the top icons becomes a round back button (its label stays for screen readers).
function bkFit(h){const bk=h&&h.querySelector(':scope>.vd-back'),f=h&&h.querySelector('.vd-tools>.vd-tool');if(!bk||!f||h.classList.contains('bk-tight'))return;
  if(bk.getBoundingClientRect().right>f.getBoundingClientRect().left-6){bk.setAttribute('aria-label',bk.textContent.replace(/^\W+/,'Back to '));h.classList.add('bk-tight')}}
document.addEventListener('click',e=>{if(!e.target.closest('#vd .bn-tool'))return;e.preventDefault();e.stopPropagation();const b=document.querySelector('#vd-in .bn-band');if(b)bnSheet(b)},true);
function bnRefresh(){document.querySelectorAll('#vd .bn-band').forEach(b=>bnRedraw(b));bnHead();bnTool()}
function bnSet(m){UI.banner=m;save('bb-ui',UI);bnRefresh()}
// Any page's banner button opens the picker.
// Caught on the way down: the banner itself opens its origin's map when tapped, and that closed the coffee's page
// under the picker. The button only opens the picker, over the page you're on.
document.addEventListener('click',e=>{const x=e.target.closest('#vd .bn-btn');if(!x)return;e.preventDefault();e.stopPropagation();bnSheet(x.closest('.bn-band'))},true);
const BN_OPTS=[['season','Season','All year round'],['origin','Origin','Its landscape'],['plain','Plain','A colour you pick'],['mine','Your picture','From your phone']];
const BN_NOW={photo:'its photo',season:'the season',origin:'its origin'};
// The picker. Automatic on its own at the top (it changes by itself: the coffee's photo, the season with the Seasons
// look, or its origin, shown fanned out), then the fixed choices two to a row, each a small banner of this page; the
// one in use ringed. With Plain, its colours under them. Your picture asks for one first.
function bnSheet(band){const d=$('selsheet'),c=bnCtx(band),cur=UI.banner==='mine'&&!bnPic()?'auto':UI.banner||'auto',now=bnMode(c,'auto').m;
  const pc=Object.assign({},c,{base:'bp-band',tag:'span',id:''});
  const pv=m=>'<span class="bn-pv bp-hero'+(bnMode(c,m).m==='photo'?' has-ph':'')+'" style="--rc:'+regCol(c.origin)+'">'+bnBand(pc,m)+'</span>';
  const tile=([m,n,sub])=>{const has=m!=='mine'||bnPic();
    return '<button type="button" class="bn-opt'+(m===cur?' on':'')+'" data-bn="'+m+'">'+(has?pv(m):'<span class="bn-pv"><span class="bp-band bn-add">'+lIc('plus')+'</span></span>')+'<b>'+n+'</b><small>'+(m==='mine'&&bnPic()?'Tap to change':sub)+'</small></button>'};
  const fan=[c.img?'photo':null,'season','origin'].filter(Boolean).map((m,i,a)=>'<span class="bn-fc" style="--i:'+(i-(a.length-1)/2)+'">'+pv(m)+'</span>').join('');
  const cv=bnColV(),sw=([h,n])=>'<button type="button" class="bn-sw'+(cv===h?' on':'')+'" data-col="'+h+'" style="--sw:'+h+'" aria-label="'+n+'" title="'+n+'"></button>',
    custom=cv!=='theme'&&!BN_COLS.some(x=>x[0]===cv);
  $('sel-in').innerHTML='<div class="selhead"><div class="grab"></div><h3 id="sel-title">Banner</h3><button type="button" class="vd-close" id="sel-x" aria-label="Close">'+XI+'</button></div>'+
    '<p class="bn-lead">The top of the coffee, origin and roastery pages.</p>'+
    '<button type="button" class="bn-auto'+(cur==='auto'?' on':'')+'" data-bn="auto"><span class="bn-fan" aria-hidden="true">'+fan+'</span><span class="bn-at"><b><i aria-hidden="true">'+lIc('auto')+'</i>Automatic</b><small>Picks for each page: the coffee’s photo, the season or the origin.</small><em>Now: '+BN_NOW[now]+'</em></span><span class="bn-tick" aria-hidden="true">'+lIc('ok')+'</span></button>'+
    '<h4 class="bn-h">Or keep one</h4><div class="bn-grid">'+BN_OPTS.map(tile).join('')+'</div>'+
    (cur==='plain'?'<h4 class="bn-h">Colour</h4><div class="bn-cols"><button type="button" class="bn-sw bn-th'+(cv==='theme'?' on':'')+'" data-col="theme" aria-label="Your theme’s colour" title="Your theme’s colour"><span>Theme</span></button>'+BN_COLS.map(sw).join('')+
      '<label class="bn-sw bn-cc'+(custom?' on':'')+'"'+(custom?' style="--sw:'+cv+'"':'')+' title="Any colour">'+(custom?'':lIc('plus'))+'<input type="color" id="bn-cc" value="'+(custom?cv:'#8A5A3B')+'" aria-label="Any colour"></label></div>':'')+
    (bnPic()?'<div class="bn-foot"><button type="button" class="bn-rm" id="bn-rm">'+lIc('del')+'<span>Remove your picture</span></button></div>':'')+
    '<input type="file" id="bn-file" accept="image/*" hidden>';
  d.querySelectorAll('.bn-pv .bp-band').forEach(bnFX);
  // The page's band once it has been drawn again (it is a new element each time).
  const live=()=>document.querySelector('#vd .bn-band')||band,again=()=>{const y=d.scrollTop;bnSheet(live());d.scrollTop=y};
  const pick=()=>$('bn-file').click();
  $('bn-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
    try{const u=await shrinkPhoto(await fileURL(f),1200);try{localStorage.setItem(BN_KEY,u)}catch(_){toast('That picture is too big to keep');return}bnSet('mine');again()}catch(_){toast('That picture couldn’t be read')}};
  if($('bn-cc'))$('bn-cc').oninput=e=>{UI.bannerColor=e.target.value;save('bb-ui',UI);bnRefresh()};
  if($('bn-cc'))$('bn-cc').onchange=()=>again();
  $('sel-in').onclick=e=>{if(e.target.closest('#sel-x')){d.close();return}
    if(e.target.closest('#bn-rm')){try{localStorage.removeItem(BN_KEY)}catch(_){}if(UI.banner==='mine')bnSet('auto');again();return}
    const w=e.target.closest('.bn-sw[data-col]');if(w){UI.bannerColor=w.dataset.col;save('bb-ui',UI);bnRefresh();again();return}
    const o=e.target.closest('.bn-opt,.bn-auto');if(!o)return;const m=o.dataset.bn;
    if(m==='mine'&&(!bnPic()||UI.banner==='mine')){pick();return}
    const was=UI.banner;bnSet(m);if((was==='plain')!==(m==='plain'))again();else d.querySelectorAll('.bn-opt,.bn-auto').forEach(x=>x.classList.toggle('on',x===o))};
  d.classList.add('bn-sheet');d.addEventListener('close',()=>d.classList.remove('bn-sheet'),{once:true});if(!d.open)showDlg(d)}
function bpScene(o,cls){if(typeof RG_ART==='undefined'||!o)return '';const i=typeof oInfo==='function'?oInfo(o):null,r=i&&RG_ART[i.reg]?i.reg:'none';
  return '<span class="'+cls+'" aria-hidden="true"><svg viewBox="0 0 120 80" preserveAspectRatio="xMaxYMax meet">'+RG_ART[r]+'</svg></span>'}
// The Beans page's cards, in the app's design language.
// A bag you're drinking now: a tall card in a deep shade of its region's colour, the coffee on a round plate breaking
// out of its top, how fresh it is as a chip, its name, roastery and origin, and at its foot what's left and a round
// button that brews it.
function nowCard(b,i){const f=fresh(b),g=gramsLeft(b),rk=beanRank(b),isNew=!BSEEN.has(b.id)&&(i||0)<12;BSEEN.add(b.id);
  const o=b.origin?originName(b.origin):'',fl=isBlend(b)&&(b.blend||[]).length?b.blend.map(x=>flagOf(x.o)).join(''):b.origin?flagOf(b.origin):'';
  return '<article class="crow now bnc'+(isNew?' enter':'')+(f&&f.fz?' frz':'')+'" data-bean="'+b.id+'" style="--i:'+Math.min(i||0,12)+';--rc:'+regCol(b.origin)+'">'+
    '<button type="button" class="vh" data-bean="'+b.id+'">Open '+esc(beanTitle(b))+'</button><span class="bnc-pl" aria-hidden="true">'+beanPic(b,'card')+'</span>'+(f&&f.fz?'<i class="bnc-frost" aria-hidden="true">'+SXI.flake+'</i>':'')+
    '<span class="bnc-chip f-'+(f?(f.fz?'frz':f.k):'none')+'">'+(f&&f.fz?'':'<i aria-hidden="true">'+SXI.bean+'</i>')+(f?(f.fz?'Frozen · day '+f.d:'Day '+f.d+' · '+esc(f.label)):'No roast date')+'</span>'+
    '<b class="bnc-n">'+esc(beanTitle(b))+'</b><small class="bnc-m">'+esc([b.roaster,o?(fl?fl+' ':'')+o:''].filter(Boolean).join(' · '))+'</small>'+
    '<span class="bnc-f"><span class="bnc-left">'+(g!=null?(g?'<b>'+g+' g</b> left':'<b>Bag empty</b>'):(b.rating?'<b>'+String(b.rating).replace('.5','½')+'</b> beans':''))+'</span>'+
    '<button type="button" class="bnc-go" data-bnbrew="'+b.id+'" aria-label="Brew '+esc(beanTitle(b))+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4L18.5 12z"/></svg></button></span></article>'}
// Any coffee in the gallery: a card, two to a row, its picture on a tile tinted in its region's colour with your rating
// in the corner, then its name, roastery, and flag and origin.
function coffeeCard(b,i){const isNew=!BSEEN.has(b.id)&&(i||0)<12;BSEEN.add(b.id);const o=b.origin?originName(b.origin):'',fl=isBlend(b)&&(b.blend||[]).length?b.blend.map(x=>flagOf(x.o)).join(''):b.origin?flagOf(b.origin):'',rk=beanRank(b);
  return '<button type="button" class="crow bcc'+(isNew?' enter':'')+'" data-bean="'+b.id+'" style="--i:'+Math.min(i||0,12)+';--rc:'+regCol(b.origin)+'">'+
    '<span class="bcc-top">'+beanPic(b,'card')+(b.rating?'<span class="bcc-rate">'+beanSVG+String(b.rating).replace('.5','½')+'</span>':'')+(b.shelf?'<span class="bcc-open">Open</span>':'')+'</span>'+
    '<span class="cr-tx"><b>'+esc(beanTitle(b))+'</b><small>'+esc(b.roaster||'')+'</small>'+(o?'<span class="bcc-o">'+(fl?'<span class="bcc-fl">'+fl+'</span>':'')+esc(o)+'</span>':'')+'</span></button>'}
// One coffee as a row: the bag, its name, where it's from, and your rating. Bags you're drinking now (now=true) also
// show how fresh they are and what's left.
function coffeeRow(b,now,i,opt){const rk=beanRank(b),f=now&&fresh(b),g=now?gramsLeft(b):null,isNew=!BSEEN.has(b.id)&&(i||0)<12;BSEEN.add(b.id);
  const meta=[opt&&opt.noRoaster?'':b.roaster,b.origin?beanFlags(b)+' '+beanOrigin(b):'',!now&&b.process?shortName(PROCESSES[b.process].name):''].filter(Boolean).join(' · ');
  // One clean row: name with its medal and rating on the right, roaster and origin below, then (for bags you're
  // drinking) a single line of freshness and what's left, with a thin bar for the bag.
  const badges=(rk?'<span class="cr-medal'+(rk>3?' r45':'')+'" style="--m:'+MEDAL[rk]+'" title="'+placeLine(rk,beanYear(b))+'">'+(rk>3?rk:CROWN)+'</span>':beanMention(b)?'<span class="cr-medal hm" title="Honourable mention, '+beanYear(b)+'">'+HM_SVG+'</span>':'')+
    (buys(b)>1?'<span class="cr-buys" title="Bought '+buys(b)+' times">'+buys(b)+'×</span>':''),rate=b.rating?'<span class="cr-rate">'+beanSVG+String(b.rating).replace('.5','½')+'</span>':'';
  // On a roastery's page the name gets the room: only the rating sits beside it, and the medal and times bought lead the
  // tasting notes below.
  const low=!!(opt&&opt.noRoaster),end=low?'':badges+rate;
  const bagPct=now&&g!=null&&b.bag>0?Math.max(0,Math.min(100,g/b.bag*100)):null;
  return '<button type="button" class="crow'+(now?' now':'')+(isNew?' enter':'')+'" data-bean="'+b.id+'" style="--i:'+Math.min(i||0,12)+'">'+beanPic(b,'rw')+
    '<span class="cr-tx"><span class="cr-top"><b>'+esc(beanTitle(b))+'</b>'+(end?'<span class="cr-end">'+end+'</span>':'')+'</span>'+(low&&(rate||meta)?'<small class="cr-meta">'+rate+(rate&&meta?'<span class="cr-sep" aria-hidden="true">·</span>':'')+esc(meta)+'</small>':meta?'<small>'+esc(meta)+'</small>':'')+
      (low&&badges&&!b.flavours?'<span class="cr-notes">'+badges+'</span>':'')+
      (!now&&b.flavours?'<span class="cr-notes">'+(low?badges:'')+b.flavours.split(/\s*[,;·]\s*/).filter(Boolean).slice(0,3).map(w=>{const n=tnLeaf(w);return '<span class="cr-fl" style="--fc:'+tnColor(w)+'"><i aria-hidden="true"></i>'+esc(n?n.n:w)+'</span>'}).join('')+'</span>':'')+
      (now?'<span class="cr-now">'+(f?'<span class="cr-fresh f-'+f.k+'"><i aria-hidden="true"></i>Day '+f.d+' · '+esc(f.label)+'</span>':'<span class="cr-fresh none"><i aria-hidden="true"></i>No roast date</span>')+(g!=null?'<span class="cr-left">'+(g?g+' g':'Bag empty')+'</span>':'')+'</span>'+
        (bagPct!=null?'<span class="cr-bar" aria-hidden="true"><i style="width:'+bagPct.toFixed(0)+'%"></i></span>':''):'')+'</span></button>'}
// The bags you're drinking now, each with its freshness and what's left.
// Drinking now: the bags you've started come first, the most used at the top (they're the ones to finish), then the
// bags not opened yet; ties go by roastery, A to Z. A bag counts as started once you've tried it or brewed from it.
function shelfOrder(){const k=new Map();for(const b of BEANS.filter(x=>x.shelf)){const g=gramsLeft(b),used=g!=null&&b.bag>0?Math.max(0,Math.min(1,1-g/b.bag)):0;
    k.set(b,{s:b.tried||used>0||beanBrews(b).length?1:0,u:used})}
  return [...k.keys()].sort((a,b)=>{const x=k.get(a),y=k.get(b);return (y.s-x.s)||(y.u-x.u)||(a.roaster||'').localeCompare(b.roaster||'',undefined,{sensitivity:'base'})||beanTitle(a).localeCompare(beanTitle(b))})}
function shelfHTML(){const sh=shelfOrder();
  return '<div class="shelf-h"><b>Drinking now</b>'+(sh.length?'<button type="button" class="sh-mini ic" data-shelfshare aria-label="Share what you’re drinking" title="Share">'+SH_ICO+'</button>':'')+'</div>'+
    (sh.length?'<div class="clist now bshelf2">'+sh.map((b,i)=>nowCard(b,i)).join('')+'</div>'
     :'<p class="shelf-empty">The bags you’re drinking now show here, with how fresh they are and what’s left. Mark a coffee as “Drinking it” from its page.</p>')}
// New crop: the origins whose harvest ended a few months ago, so their fresh coffee is reaching roasters now (from
// each origin's harvest months, as the map's In season). The ones already in your gallery say how many you have.
// Tapping one opens it on the map. With the Seasons look it takes the season's colours like the rest of the page.
function freshCropHTML(deck){if(typeof seasonList!=='function')return '';const mo=new Date().getMonth(),ks=seasonList('arriving',mo);if(!ks.length)return '';
  const have=new Map();for(const b of BEANS){const o=realO(b);if(o)have.set(o,(have.get(o)||0)+1)}
  const order=ks.slice().sort((a,b)=>(have.get(b)||0)-(have.get(a)||0)||ALLO()[a].name.localeCompare(ALLO()[b].name)).slice(0,10);
  const mine=ks.filter(k=>have.get(k)).length;
  if(deck)return '<div class="fcrop cd-c" role="region" aria-label="New crop arriving"><span class="lgf-ah"><span class="lgf-ai" aria-hidden="true">'+CD_LEAF+'</span><span class="lgf-at"><b>New crop arriving</b><small>'+
    esc('Fresh from '+ks.length+' origins this month'+(mine?', '+mine+' in your gallery':''))+'</small></span></span>'+
    '<span class="cd-flags">'+order.slice(0,8).map(k=>{const o=ALLO()[k],n=have.get(k)||0;return '<button type="button" class="fc-o cd-f'+(n?' have':'')+'" data-fco="'+k+'"><span class="cd-ff" aria-hidden="true">'+flagOf(k)+'</span><small>'+esc(o.name)+'</small>'+(n?'<i class="cd-tk" aria-label="In your gallery">'+SXI.check+'</i>':'')+'</button>'}).join('')+'</span><button type="button" class="cd-tros cd-map" data-fcmap><span class="cd-mt">See them on the map</span><svg class="cd-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>';
  return '<div class="fcrop" role="region" aria-label="New crop arriving"><div class="fc-h"><span class="fc-ic" aria-hidden="true">🌱</span><span class="fc-tx"><b>New crop arriving</b><small>'+
    esc(mine?'Fresh from '+ks.length+' origins this month, '+mine+' in your gallery':'Fresh from '+ks.length+' origins this month: look for them at your roaster')+'</small></span></div>'+
    '<div class="fc-row">'+order.map(k=>{const o=ALLO()[k],n=have.get(k)||0;return '<button type="button" class="fc-o'+(n?' have':'')+'" data-fco="'+k+'"><span class="fc-fl" aria-hidden="true">'+(o.flag||'')+'</span><span class="fc-n">'+esc(o.name)+'</span>'+(n?'<span class="fc-c" aria-label="'+n+' in your gallery">'+n+'</span>':'')+'</button>'}).join('')+'</div></div>'}
// The trophies you've earned, along the top of the cabinet.
// This season's challenges: what's running, how far along you are and how long is left.
function seasonCardHTML(full,deck){const now=seasonNow(),nx=seasonNext();if(!now.length&&!nx)return '';
  if(deck){const got=TROPHIES.filter(t=>TGOT&&TGOT[t[0]]),list=now.filter(t=>!t.done).slice(0,3);
    // Each challenge as a ring that fills toward its goal, its mark inside; how far and how long left beside it.
    const ring=t=>{const pc=Math.max(0,Math.min(100,Math.round(t.h/t.need*100)));return '<div class="ssn cd-g"><span class="cd-rg" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" class="gt"/><circle cx="20" cy="20" r="17" class="ga" pathLength="100" stroke-dasharray="'+pc+' 100" transform="rotate(-90 20 20)"/></svg><i class="ssn-ic">'+t.ic+'</i></span>'+
      '<span class="cd-gt"><b>'+esc(t.w.label?t.n+': '+t.w.label:t.n)+'</b><small>'+esc(t.desc)+'</small></span><span class="cd-gn"><b>'+t.h+'<small>/'+t.need+'</small></b><em>'+(t.left?t.left+' day'+(t.left===1?'':'s')+' left':'Last day')+'</em></span></div>'};
    return '<div class="season cd-c cd-tro"><span class="lgf-ah"><span class="lgf-ai" aria-hidden="true">'+CD_TRO+'</span><span class="lgf-at"><b>This season’s trophies</b><small>'+
        (nx?'Next: '+esc(nx.n)+', in '+nx.days+' day'+(nx.days===1?'':'s'):'Seasonal challenges')+'</small></span></span>'+
      (list.length?'<span class="cd-goals">'+list.map(ring).join('')+'</span>':'<p class="cd-done">Every challenge this season is done. Nice work.</p>')+
      '<button type="button" class="cd-tros" data-tro="1" aria-label="Trophies: '+got.length+' of '+TROPHIES.length+'. Open your trophies"><span class="cd-ti">'+got.slice(-6).map(t=>'<i title="'+esc(t[1])+'">'+t[3]+'</i>').join('')+'</span><b>'+got.length+'<small>/'+TROPHIES.length+'</small></b><svg class="cd-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>'}
  const row=t=>'<div class="ssn'+(t.done?' lit':'')+'"><span class="ssn-ic" aria-hidden="true">'+t.ic+'</span><span class="ssn-tx"><b>'+esc(t.w.label?t.n+': '+t.w.label:t.n)+'</b><small>'+(t.done?'Earned '+dfmt(Date.parse(TGOT[t.key]+'T12:00')):esc(t.desc))+'</small>'+
    (t.done?'':'<span class="tro-p" role="img" aria-label="'+t.h+' of '+t.need+'"><i style="width:'+(t.h/t.need*100).toFixed(0)+'%"></i></span>')+'</span><span class="ssn-n">'+(t.done?'✓':t.h+'/'+t.need)+'<small>'+(t.left?t.left+' day'+(t.left===1?'':'s')+' left':'Last day')+'</small></span></div>';
  const list=full?now:now.filter(t=>!t.done).slice(0,2);
  return '<div class="season"><div class="ssn-h"><span class="pp-k">This season</span>'+(full?'':'<button type="button" class="linkbtn" data-tro="1">All trophies</button>')+'</div>'+
    (list.length?list.map(row).join(''):'<p class="hint" style="margin:6px 0 0">Every challenge this season is done. Nice work.</p>')+
    (nx?'<p class="ssn-next">Next: '+nx.ic+' '+esc(nx.n)+(nx.w.label?' ('+esc(nx.w.label)+')':'')+', in '+nx.days+' day'+(nx.days===1?'':'s')+'</p>':'')+'</div>'}
function trophyRowHTML(){const got=TROPHIES.filter(t=>TGOT&&TGOT[t[0]]);
  return '<button type="button" class="tshelf" data-tro="1" aria-label="Trophies: '+got.length+' of '+TROPHIES.length+'. Open your trophies"><span class="ts-k">Trophies</span><span class="ts-row">'+
    (got.length?got.map(t=>'<i title="'+esc(t[1])+'">'+t[3]+'</i>').join(''):'<em>Your first comes with your first coffee</em>')+'</span><b>'+got.length+'<small>/'+TROPHIES.length+'</small></b></button>'}
// The year buttons under the title reach every earlier year, so no list of them below.
function renderTop3View(){const p=$('bv-top3'),years=beanYears(),cy=new Date().getFullYear();if(BPOD==null||!(years.includes(BPOD)||BPOD===cy))BPOD=cy;
  p.innerHTML='<div class="t5">'+podiumHTML(BPOD,years)+'</div>';
  hydrateImgs(p);if(typeof seasonDeck==='function')seasonDeck(p)}
/* ---------- The diary: every coffee's story in one timeline ---------- */
let DLIM=40,DYF=vwGet('dyf',[],vwStrs),DYB=null,DYI=[];const DYST={mom:'note',ph:null,t:'',d:''};
const DYFILTERS=[['all','All'],['written','Written'],['photos','Photos'],['brews','Brews'],['best','Best cups'],['dial','Dialled in']];
// Best cups: the entries you marked so, and the brews you gave five stars.
const dyKeep=(it,f)=>f==='all'||(f==='brews'?it.kind==='brew':f==='best'?(it.kind==='entry'?it.e.k==='best':+it.l.stars===5):it.kind==='entry'&&(f==='written'?!!it.e.t:f==='photos'?!!it.e.ph:it.e.k===f));
const dyBeanOrder=()=>[...BEANS].sort((a,c)=>(c.shelf-a.shelf)||beanDay(c).localeCompare(beanDay(a))||c.ts-a.ts);
// Which coffee you're writing about: the open bags first, the rest a tap away.
function dyBeansHTML(){const list=dyBeanOrder();if(!beanById(DYB))DYB=list[0].id;const sel=beanById(DYB),o=sel.origin?originName(sel.origin):'';
  // The coffee you're writing about, on its plate (tap to choose any coffee), and your other open bags beside it to switch.
  const others=list.filter(b=>b.id!==DYB&&b.shelf).slice(0,3);
  return '<div class="dyp-cof" id="dy-beans" role="group" aria-label="Which coffee"><button type="button" class="dyp-sel" data-dyb="more" style="--rc:'+regCol(sel.origin)+'" aria-label="Writing about '+esc(beanTitle(sel))+'. Choose another coffee">'+
      '<span class="dyb-pl">'+beanPic(sel,'card')+'</span><span class="dyp-st"><small>About</small><b>'+esc(beanTitle(sel))+'</b>'+(o?'<em>'+(sel.origin?flagOf(sel.origin):'')+esc(o)+'</em>':'')+'</span><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></i></button>'+
    (others.length?'<span class="dyp-alt">'+others.map(b=>'<button type="button" data-dyb="'+b.id+'" style="--rc:'+regCol(b.origin)+'" aria-label="Write about '+esc(beanTitle(b))+'"><span class="dyb-pl">'+beanPic(b,'card')+'</span></button>').join('')+'</span>':'')+'</div>'}
// The Diary view's page to write on: today's date set large as a diary's heading (tap to change it), the coffee, the
// moment as marks in circles, ruled lines to write on, and a photo and Add at the foot. No card: it's the page itself.
function dyPageHTML(st){const d=new Date((st.d||todayISO())+'T12:00');
  return '<div class="dwrite dypage" id="dy-write">'+
    '<div class="dyp-head"><label class="dyp-date"><b id="dy-day">'+d.getDate()+'</b><span><em id="dy-wd">'+d.toLocaleDateString(undefined,{weekday:'long'})+'</em><small id="dy-my">'+d.toLocaleDateString(undefined,{month:'long',year:'numeric'})+'</small></span>'+
      '<input type="date" id="dy-dd" class="dyp-din" value="'+(st.d||todayISO())+'" max="'+todayISO()+'" aria-label="Date" required></label></div>'+
    dyBeansHTML()+
    '<div class="dmoms dw-moms dyp-moms" role="group" aria-label="What kind of moment">'+Object.entries(MOMENTS).map(([k,[n,ic]])=>'<button type="button" data-mom="'+k+'" aria-pressed="'+(k===st.mom)+'" aria-label="'+esc(n)+'"><span aria-hidden="true">'+(MOM_IC[k]||ic)+'</span><b aria-hidden="true">'+({opened:'Opened',shared:'Shared',last:'Last cup'}[k]||n)+'</b></button>').join('')+'</div>'+
    '<div class="dyp-lines"><textarea id="dy-dt" rows="6" maxlength="600" aria-label="Diary entry" placeholder="'+esc(MOMENTS[st.mom][2])+'">'+esc(st.t||'')+'</textarea><div class="dw-ph" id="dy-phv"'+(st.ph?'':' hidden')+'>'+dwPh(st)+'</div></div>'+
    '<div class="dw-bar dyp-bar"><input type="file" accept="image/*" id="dy-ph" hidden>'+ib('cam','id="dy-cam"',st.ph?'Change the photo':'Add a photo','dw-cam')+
      '<button type="button" class="dyp-add" id="dy-dadd"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></i>Add to the diary</button></div></div>'}
function setDyBean(id){DYB=id;const r=$('dy-beans');if(!r)return;r.outerHTML=dyBeansHTML();hydrateImgs($('dy-write'))}
// A memory: what you wrote on this day in an earlier year, or else a month ago today.
function onThisDayHTML(items){const t=todayISO(),y=+t.slice(0,4),e=items.filter(it=>it.kind==='entry');
  let l=e.filter(it=>it.e.d.slice(5)===t.slice(5)&&+it.e.d.slice(0,4)<y),k='';
  if(l.length){const n=y-+l[0].e.d.slice(0,4);k='On this day · '+(n===1?'a year ago':n+' years ago')}
  else{const m=new Date(t+'T12:00');m.setMonth(m.getMonth()-1);const iso=m.getFullYear()+'-'+String(m.getMonth()+1).padStart(2,'0')+'-'+String(m.getDate()).padStart(2,'0');
    l=e.filter(it=>it.e.d===iso);k='A month ago today'}
  const it=l.find(x=>x.e.t||x.e.ph)||l[0];if(!it)return '';const b=it.bean;
  return '<button type="button" class="otd" data-bean="'+b.id+'">'+(it.e.ph?'<span class="otd-pic tl-pic" data-bimg="'+DPH(it.e.id)+'"></span>':beanPic(b,'xs'))+
    '<span class="otd-tx"><span class="otd-k">'+k+'</span><b>'+esc(beanTitle(b))+' · '+MOMENTS[it.e.k][0]+'</b>'+(it.e.t?'<small>'+esc(it.e.t)+'</small>':'')+'</span></button>'}
function renderDiaryView(){const p=$('bv-diary');if(!p)return;const items=[];
  for(const b of BEANS)for(const it of beanTimeline(b))items.push(Object.assign(it,{bean:b}));items.sort((x,y)=>y.t-x.t);DYI=items;
  const n=items.filter(i=>i.kind==='entry').length,fs=DYFILTERS.filter(([f])=>f==='all'||items.some(it=>dyKeep(it,f)));DYF=DYF.filter(f=>fs.some(([x])=>x===f));
  // Your diary in figures, on a ticket as in the Roastery view: entries, brews and the coffees they're about.
  const nb=items.length-n,nc=new Set(items.map(i=>i.bean.id)).size,tk=(v,k)=>'<span><b>'+v+'</b><small>'+k+'</small></span>';
  p.innerHTML=(BEANS.length?'<div class="ro-tix rv-tix dy-tix" role="group" aria-label="Your diary">'+tk(n,n===1?'Entry':'Entries')+'<i aria-hidden="true"></i>'+tk(nb,nb===1?'Brew':'Brews')+'<i aria-hidden="true"></i>'+tk(nc,nc===1?'Coffee':'Coffees')+'</div>'
      :'')+
    onThisDayHTML(items)+(BEANS.length?dyPageHTML(DYST):'')+
    (fs.length>2?ltHTML('dy-lt',{filter:true}):'')+'<div id="dy-list"></div>';
  dySync();
  if(BEANS.length)wireDwrite('dy',DYST,()=>beanById(DYB),(b,msg)=>{saveBeans();checkTrophies();renderBeans();toast(msg)});
  // The lines grow with what you write, so the whole entry stays in view.
  // (Measured only with the diary showing, or once you start writing: measuring it while the view is built in the
  // background laid out the whole page, a 100 ms pause on a slower phone.)
  if(BEANS.length&&$('dy-dt')){const ta=$('dy-dt'),fit=()=>{ta.style.height='auto';ta.style.height=Math.max(ta.scrollHeight,206)+'px'};ta.addEventListener('input',fit);ta.addEventListener('focus',fit,{once:true});
    if(ta.value&&BVIEW==='diary'&&$('beans').classList.contains('pgon'))requestAnimationFrame(fit)}
  if(BEANS.length&&$('dy-dd'))$('dy-dd').addEventListener('change',e=>{const d=new Date((e.target.value||todayISO())+'T12:00');$('dy-day').textContent=d.getDate();$('dy-wd').textContent=d.toLocaleDateString(undefined,{weekday:'long'});$('dy-my').textContent=d.toLocaleDateString(undefined,{month:'long',year:'numeric'})});
  renderDiaryList();hydrateImgs(p)}
// The timeline under the filters, by month; the newest 40 first and the rest a tap away, so a long diary opens at once.
// The diary's filter: the same button and sheet as every list, with what it's showing beside it.
const dyAny=it=>!DYF.length||DYF.some(f=>dyKeep(it,f));
const dyName=()=>selName(DYF,f=>(DYFILTERS.find(x=>x[0]===f)||[,f])[1],'Everything');
function dySync(){const n=DYI.filter(dyAny).length;ltSync('dy-lt',{on:DYF.length>0,filter:dyName(),k:dyName()})}
function openDiaryFilter(){openChoices({title:'Filter the diary',one:'item',get:()=>DYF,count:()=>DYI.filter(dyAny).length,
  set:(k,v)=>{DYF=v},render:()=>{DLIM=40;dySync();renderDiaryList()},secs:()=>[{key:'dyf',multi:true,opts:DYFILTERS.filter(([f])=>f==='all'||DYI.some(it=>dyKeep(it,f))).map(([f,n])=>[f,f==='all'?'Everything':n])}]})}
// The first dozen rows are drawn at once; the rest of the page's 40 follow a frame later, so the view opens at once.
let DYTOK=0;
function renderDiaryList(){vwSet('dyf',DYF);const p=$('dy-list');if(!p)return;const items=DYI.filter(dyAny),tok=++DYTOK;
  const mk=(list,prev)=>{const g=[];for(const it of list){const m=new Date(it.t).toLocaleDateString(undefined,{month:'long',year:'numeric'});if(!g.length||g[g.length-1][0]!==m)g.push([m,[]]);g[g.length-1][1].push(it)}
    return g.map(([m,l],i)=>'<div class="dy-grp">'+(i||m!==prev?'<h4 class="dy-m">'+esc(m)+'</h4>':'')+timelineHTML(l,true)+'</div>').join('')};
  const shown=items.slice(0,DLIM),FIRST=DLIM>40?1e9:12,more=items.length>DLIM?'<button type="button" class="btn ghost dy-more" id="dy-more">Show '+Math.min(60,items.length-DLIM)+' more</button>':'';
  if(!items.length){p.innerHTML=DYI.length?'<p class="hint">Nothing here yet.</p>':'<div class="bg-empty il-on">'+epl(EMPTY_IL.book)+'<b>'+(BEANS.length?'Nothing written yet':'Your coffee diary')+'</b><p>'+(BEANS.length?'Write the first entry above.':'Each bag’s story starts here.')+'</p>'+(BEANS.length?'':pbtn('plus','data-empty="bean"','Add a coffee','main empty-go'))+'</div>';return}
  const mo=it=>new Date(it.t).toLocaleDateString(undefined,{month:'long',year:'numeric'});
  p.innerHTML=mk(shown.slice(0,FIRST))+(shown.length>FIRST?'':more);hydrateImgs(p);
  if(shown.length>FIRST)afterPaint(()=>{if(tok!==DYTOK||!p.isConnected)return;p.insertAdjacentHTML('beforeend',mk(shown.slice(FIRST),mo(shown[FIRST-1]))+more);hydrateImgs(p)})}
// All your coffees, to choose which one the entry is about (open bags first).
function openDiaryPick(){const d=$('vd'),list=[...BEANS].sort((a,c)=>(c.shelf-a.shelf)||beanDay(c).localeCompare(beanDay(a)));
  $('vd-in').innerHTML='<div class="vd-head" style="--c:var(--cherry)"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:var(--cherry)"></i>Your diary</span><h2 id="vd-title">Which coffee is this about?</h2></div>'+
    '<div class="vd-body"><div class="t3list">'+list.map(b=>'<button type="button" class="t3opt" data-dypick="'+b.id+'" style="--m:var(--cherry)">'+beanPic(b,'xs')+'<span class="t3o-tx"><b>'+esc(beanTitle(b))+'</b><small>'+esc([b.shelf?'On the shelf':'',b.roaster].filter(Boolean).join(' · '))+'</small></span></button>').join('')+'</div></div>';
  hydrateImgs($('vd-in'));$('vd-in').querySelector('.t3list').onclick=e=>{const o=e.target.closest('[data-dypick]');if(o){$('vd').close();setDyBean(o.dataset.dypick)}};
  showDlg(d);d.scrollTop=0;$('vd-x').onclick=()=>d.close()}

/* ---------- The passport: a stamp for every origin you've had ---------- */
// Stamps are drawn once with the card's stamp, inked in the origin's colours as on a light card, and kept.
const STAMPS=new Map();
const PP_GLOBE='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.9 5.2 3.9 8.5s-1.3 6.1-3.9 8.5c-2.6-2.4-3.9-5.2-3.9-8.5S9.4 5.9 12 3.5z"/></svg>';
function stampURL(k){if(STAMPS.has(k))return STAMPS.get(k);let u='';
  try{const c=document.createElement('canvas');c.width=c.height=240;const x=c.getContext('2d');BC.F=getComputedStyle(document.body).fontFamily;
    bcStamp(x,120,120,cardStyle(originTheme(k),{mode:'light',col:'origin'}));u=c.toDataURL('image/png')}catch(e){}
  if(u)STAMPS.set(k,u);return u}
// A stamp not yet drawn shows as a faint ring; the real ones are drawn one at a time while the phone is idle.
const STAMP_WAIT='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><circle cx="120" cy="120" r="92" fill="none" stroke="rgba(120,80,40,.18)" stroke-width="3" stroke-dasharray="6 8"/></svg>');
const idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:300}):setTimeout(f,16);
function fillStamps(root){const left=[...root.querySelectorAll('img[data-stamp]')].filter(i=>!STAMPS.has(i.dataset.stamp));
  // Each stamp is a canvas drawing, so none is drawn while you're moving between pages.
  // A stamp drawn before is kept on the phone (with the photos), so it's read back rather than drawn again each time
  // the app opens; the key holds the app's version, so a redesigned stamp is drawn afresh.
  const show=(k,u)=>root.querySelectorAll('img[data-stamp="'+k+'"]').forEach(x=>{if(u)x.src=u});
  const next=()=>{if(performance.now()-NAV_AT<800){setTimeout(()=>idle(next),400);return}const im=left.shift();if(!im||!im.isConnected)return;const k=im.dataset.stamp;
    if(STAMPS.has(k)){show(k,STAMPS.get(k));if(left.length)idle(next);return}
    BIMG.get(stampKey(k)).then(saved=>{if(saved){STAMPS.set(k,saved);show(k,saved)}else{const u=stampURL(k);show(k,u);if(u)BIMG.put(stampKey(k),u)}if(left.length)idle(next)})};
  root.querySelectorAll('img[data-stamp]').forEach(i=>{if(STAMPS.has(i.dataset.stamp))i.src=STAMPS.get(i.dataset.stamp)});if(left.length)idle(next)}
const stampKey=k=>'stamp:'+k+':'+(typeof BUILD_ID==='string'?BUILD_ID:'')
/* Trophies have their own page (a sheet), opened from the trophy row and "All trophies": the season, seasonal
   trophies and the medal grid. The passport keeps to stamps and origins. */
// A trophy's badge: a scalloped seal in cream with ribbon tails in its kind's colour, the trophy's mark inside.
const TR_KIND={collect:['#C98A3D',['first','ten','fifty','done','again','rebuy','regular','loyal','fresh']],origin:['#4F8A74',['birth','mocha','pass5','pass10','pass15','regions','atlas','two','sl','roast10']],
  ritual:['#6F7FA0',['brew10','brew50','brew100','brew250','streak','streak14','streak30','early','late','weekend','hat','cup5']],gear:['#9A6B3E',['kit','kit5','steeped','pressure','heritage','iced3','recs5','recs15','mine','champ']],
  rare:['#7A5A8E',['yemen3','heir3','rare','species','pink','procs10']],
  bean:['#8E5A7E',['procs','wild','geisha','decaf']],taste:['#B8603A',['roasters','diary','notes','critic','perfect','crowned']],blend:['#4F7393',['blend1','blendworld','blendcont','blend5']]};
const trCol=id=>{for(const k in TR_KIND)if(TR_KIND[k][1].includes(id))return TR_KIND[k][0];return '#7B4F32'};
const TR_SEAL='M50.0 2.0 L59.8 7.1 L70.8 6.8 L77.4 15.6 L87.5 20.1 L89.6 30.9 L96.8 39.3 L94.0 50.0 L96.8 60.7 L89.6 69.1 L87.5 79.9 L77.4 84.4 L70.8 93.2 L59.8 92.9 L50.0 98.0 L40.2 92.9 L29.2 93.2 L22.6 84.4 L12.5 79.9 L10.4 69.1 L3.2 60.7 L6.0 50.0 L3.2 39.3 L10.4 30.9 L12.5 20.1 L22.6 15.6 L29.2 6.8 L40.2 7.1z';
const trBadge=(ic,big)=>'<span class="tr-bdg'+(big?' big':'')+'" aria-hidden="true"><svg class="tr-rib" viewBox="0 0 100 120"><path d="M30 70L18 116l16-9 10 13 8-44z M70 70l12 46-16-9-10 13-8-44z"/></svg><svg class="tr-seal" viewBox="0 0 100 100"><path d="'+TR_SEAL+'"/><circle cx="50" cy="50" r="33"/></svg><i class="tro-ic">'+ic+'</i></span>';
function trophiesHTML(){const st=cabStats(),T=TGOT||{},N=TROPHIES.length,got=TROPHIES.filter(t=>T[t[0]]),earned=got.length,pc=N?Math.round(earned/N*100):0;
  const prog=t=>{const [h,need]=t[4](st);return Math.min(1,Math.max(0,h/need))},left=TROPHIES.filter(t=>!T[t[0]]).map(t=>[t,prog(t)]).sort((a,b)=>b[1]-a[1]);
  const ring=(v,r,cls)=>'<svg class="'+cls+'" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="'+r+'" class="gt"/>'+(v>0?'<circle cx="50" cy="50" r="'+r+'" class="ga" pathLength="100" stroke-dasharray="'+Math.max(2,Math.round(v*100))+' 100" transform="rotate(-90 50 50)"/>':'')+'</svg>';
  const day=iso=>new Date(iso+'T12:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
  // The top: how many you've earned as a big ring on glass over warm colour, and the three you're closest to.
  const hero='<div class="tr-hero"><div class="gl-scene" aria-hidden="true"><i class="o1"></i><i class="o2"></i><i class="o3"></i></div>'+
    '<div class="tr-big" role="img" aria-label="'+earned+' of '+N+' earned">'+ring(earned/N,42,'tr-ring')+'<span><b>'+earned+'</b><small>of '+N+'</small></span></div>'+
    '<div class="tr-near">'+left.slice(0,3).map(([t,v])=>'<div><i class="tr-ni" aria-hidden="true">'+t[3]+'</i><span><b>'+esc(t[1])+'</b><em><i style="width:'+Math.round(v*100)+'%"></i></em></span></div>').join('')+'</div></div>';
  // This season: each challenge a tall coloured card, swiped; the next one to come at the end.
  const now=seasonNow(),nx=seasonNext(),SC=['#B8763E','#4F8A74','#6F7FA0','#9A5B78'];
  const ssn=(now.length||nx)?'<div class="season tr-sw"><h3 class="rh">This season</h3><div class="tr-ssn" tabindex="0">'+now.map((t,i)=>'<div class="tr-sc'+(t.done?' lit':'')+'" style="--sc:'+SC[i%SC.length]+'"><span class="tr-sci" aria-hidden="true">'+t.ic+'</span>'+
      '<b>'+esc(t.w.label?t.n+': '+t.w.label:t.n)+'</b><small>'+(t.done?'Earned '+esc(dfmt(Date.parse(T[t.key]+'T12:00'))):esc(t.desc.replace(/\s*\([^)]*\)\s*$/,'')))+'</small>'+
      '<span class="tr-scf"><em><i style="width:'+Math.round(t.h/t.need*100)+'%"></i></em><span>'+(t.done?'✓':t.h+'/'+t.need)+'</span></span><span class="tr-left">'+(t.left?t.left+' day'+(t.left===1?'':'s')+' left':'Last day')+'</span></div>').join('')+
      (nx?'<div class="tr-sc tr-next"><span class="tr-sci" aria-hidden="true">'+nx.ic+'</span><b>'+esc(nx.n)+'</b><span class="tr-left">In '+nx.days+' day'+(nx.days===1?'':'s')+'</span></div>':'')+'</div>':'';
  const se=seasonEarned();
  const sEarn=se.length?'<h3 class="rh">Seasonal trophies</h3><div class="tr-bgrid" tabindex="0">'+se.map((t,i)=>'<div class="tr-bc ssnm" style="--kc:'+SC[i%SC.length]+'" title="Earned '+esc(dfmt(Date.parse(t.at+'T12:00')))+'">'+trBadge(t.ic)+'<b>'+esc(t.n)+'</b><small>'+esc(t.y)+'</small></div>').join('')+'</div>':'';
  // Earned: the latest as a wide card with its badge large, the rest as badge cards in their kind's colour.
  const gs=[...got].sort((a,b)=>T[b[0]].localeCompare(T[a[0]])||TROPHIES.indexOf(b)-TROPHIES.indexOf(a)),top=gs[0];
  const earnH=got.length?'<h3 class="rh">Earned</h3><div class="tro lit tr-top" style="--kc:'+trCol(top[0])+'">'+trBadge(top[3],1)+'<span class="tr-tt"><small>Latest</small><b>'+esc(top[1])+'</b><em>'+esc(top[2])+'</em><small>'+day(T[top[0]])+'</small></span></div>'+
    (gs.length>1?'<div class="tr-bgrid" tabindex="0">'+gs.slice(1).map(([id,n,desc,ic])=>'<div class="tro lit tr-bc" style="--kc:'+trCol(id)+'" title="'+esc(desc)+'">'+trBadge(ic)+'<b>'+esc(n)+'</b><small>'+day(T[id])+'</small></div>').join('')+'</div>':''):'';
  const winH=left.length?'<h3 class="rh">Trophies to win</h3><div class="tr-win" tabindex="0">'+left.map(([[id,n,desc,ic,f],v])=>{const [h,need]=f(st);return '<div class="tro tr-w" style="--kc:'+trCol(id)+'"><i class="tr-wm" aria-hidden="true">'+ic+'</i><span class="tr-wi" role="img" aria-label="'+Math.min(h,need)+' of '+need+'">'+ring(v,45,'tr-wr')+'<svg class="tr-ws" viewBox="0 0 100 100" aria-hidden="true"><path d="'+TR_SEAL+'"/></svg><i class="tro-ic" aria-hidden="true">'+ic+'</i></span><span class="tr-wn">'+Math.min(h,need)+'<i>/'+need+'</i></span><b>'+esc(n)+'</b><small>'+esc(desc)+'</small></div>'}).join('')+'</div>':'';
  return hero+ssn+sEarn+earnH+winH}
function openTrophies(){const d=$('vd');
  $('vd-in').innerHTML='<div class="vd-head" style="--c:#C9964A"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:#C9964A"></i>Your trophies</span><h2 id="vd-title">Trophies</h2></div><div class="vd-body tro-page">'+trophiesHTML()+'</div>';
  $('vd-x').onclick=()=>d.close();showDlg(d);d.scrollTop=0}
// What the passport shows, for the page and its share card: the origins you've had (first had first), each region's
// count, blends, and how many of the map's origins you've collected.
function passportData(){const total=Object.keys(ALLO()).length,by={};for(const b of BEANS)if(b.origin)(by[b.origin]=by[b.origin]||[]).push(b);
  const nBags=k=>by[k].reduce((a,b)=>a+buys(b),0),first=k=>by[k].map(beanFirst).sort()[0],got=Object.keys(by).sort((a,b)=>first(a).localeCompare(first(b)));
  const regs=Object.entries(REG).map(([rk,r])=>({k:rk,name:r.name.replace(' and Caribbean','').replace(' and Pacific',''),color:r.color,all:Object.keys(ALLO()).filter(k=>ALLO()[k].reg===rk).length,have:got.filter(k=>ALLO()[k]&&ALLO()[k].reg===rk).length}));
  const onMap=got.filter(k=>ALLO()[k]).length,off=got.filter(k=>k!=='blend').length-onMap;
  return{total,by,got,nBags,first,regs,onMap,off,nbl:(by.blend||[]).length}}
function passportDoc(){const D=passportData(),mon=iso=>new Date(iso+'T12:00').toLocaleDateString(undefined,{month:'short',year:'numeric'});
  return{title:'My coffee passport',sub:D.onMap+' of '+D.total+' origins',file:'coffee-passport',heavy:D.got.length>16,
    card:()=>passportCardImg(),cardTheme:()=>originTheme(D.got[D.got.length-1]),cardName:'coffee-passport',cardTitle:'Passport card',cardSub:'Your passport as one image: a stamp for every origin you’ve had, how far you are in each region, and your blends.',
    blocks:[{h:'Regions',kv:D.regs.map(r=>[r.name,r.have+' of '+r.all]).concat(D.nbl?[['Blends',String(D.nbl)]]:[])},
      {h:'Stamps',list:D.got.map(k=>originName(k)+' ('+(k==='blend'?D.nbl+' blend'+(D.nbl===1?'':'s'):D.nBags(k)+' bag'+(D.nBags(k)===1?'':'s'))+', since '+mon(D.first(k))+')')}]}}
function renderPassport(){const p=$('bv-passport');if(!p)return;const st=cabStats(),total=Object.keys(ALLO()).length,by={};
  for(const b of BEANS)if(b.origin)(by[b.origin]=by[b.origin]||[]).push(b);
  // Every bag counts, bought-again ones included; "since" is the first of them.
  const nBags=k=>by[k].reduce((a,b)=>a+buys(b),0);
  const first=k=>by[k].map(beanFirst).sort()[0],got=Object.keys(by).sort((a,b)=>first(a).localeCompare(first(b)));
  // Each region as a tile in its colour: its landscape drawn behind, its name, how many of its origins you have, and a
  // ring filling to that share. Blends get a tile of their own, counted in coffees.
  const RGK={africa:'africa',arabia:'arabia',asia:'asia',central:'central',south:'south'};
  // A tap on a region shows only its stamps (tap it again, or Show all, for every stamp).
  const tile=(name,have,of,col,art,lab,fl,todo,rk)=>'<button type="button" class="pp-rt" data-ppreg="'+(rk||'')+'" aria-pressed="false" style="--rc:'+col+'" aria-label="'+esc(lab)+'. Show its stamps">'+
      (art&&typeof RG_ART!=='undefined'&&RG_ART[art]?'<svg class="pp-rt-art" viewBox="0 0 120 80" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">'+RG_ART[art]+'</svg>':'')+
      '<span class="pp-rt-top"><em>'+esc(name)+'</em><span class="pp-rt-g" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" class="gt"/>'+(have?'<circle cx="20" cy="20" r="15" class="ga" pathLength="100" stroke-dasharray="'+(of?Math.max(4,Math.round(Math.min(1,have/of)*100)):100)+' 100" transform="rotate(-90 20 20)"/>':'')+'</svg></span></span>'+
      '<b class="pp-rt-n">'+have+(of?'<small>/'+of+'</small>':'')+'</b>'+
      (fl&&fl.length?'<span class="pp-rt-fl">'+fl.slice(0,4).map(k=>flagOf(k)).join('')+(fl.length>4?'<i>+'+(fl.length-4)+'</i>':'')+'</span>':todo&&todo.length?'<span class="pp-rt-fl todo" title="To discover">'+todo.slice(0,4).map(k=>flagOf(k)).join('')+'</span>':'')+'</button>';
  const regs=Object.entries(REG).map(([rk,r])=>{const all=Object.keys(ALLO()).filter(k=>ALLO()[k].reg===rk),have=got.filter(k=>ALLO()[k]&&ALLO()[k].reg===rk).length,nm=r.name.replace(' and Caribbean','').replace(' and Pacific','');
    return tile(nm,have,all.length,r.color,RGK[rk]||'',nm+': '+have+' of '+all.length,got.filter(k=>ALLO()[k]&&ALLO()[k].reg===rk),all.filter(k=>!got.includes(k)),rk)}).join('');
  const nbl=(by.blend||[]).length;
  const blendReg=tile('Blends',nbl,0,'#4F8A74','none','Blends: '+nbl,null,null,'blend').replace('class="pp-rt"','class="pp-rt pp-blend"');
  // A few origins still to collect, different each day.
  const todo=Object.keys(ALLO()).filter(k=>!by[k]),seed=Math.floor(Date.now()/864e5),next=[];for(let i=0;i<Math.min(6,todo.length);i++)next.push(todo[(seed*7+i*11)%todo.length]);
  // The count is of the map's origins; countries off the map still get a stamp, counted on their own.
  const onMap=got.filter(k=>ALLO()[k]).length,T=TGOT||{},earned=TROPHIES.filter(t=>T[t[0]]).length;
  // A leather cover (how far you are, by region) over cream pages holding the stamps.
  const pct=total?Math.round(onMap/total*100):0,off=got.filter(k=>k!=='blend').length-onMap;
  const ppHTML='<div class="passport"><div class="pp-cover"><div class="pp-h"><span class="pp-k pp-k2"><span class="pp-em" aria-hidden="true">'+PP_GLOBE+'</span><span class="pp-kt"><b>Coffee passport</b><small>'+esc([window.PROFILE_OK&&PROFILE&&PROFILE.nick?PROFILE.nick:'',got.length?'Since '+first(got[0]).slice(0,4):''].filter(Boolean).join(' · ')||'Your origins')+'</small></span></span>'+(got.length?'<button type="button" class="pp-share2" data-ppshare aria-label="Share your passport" title="Share">'+SH_ICO+'</button>':'')+'</div>'+
    // The coffee belt as a map, your origins lit in their regions' colours (drawn once the map's shapes are in).
    '<div class="pp-map" id="pp-map" aria-hidden="true"></div>'+
    // The ring on the left with the share it shows, the count beside it, and your latest stamp.
    '<div class="pp-sum2"><span class="pp-ring2" role="img" aria-label="'+pct+'% of origins collected"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" pathLength="100" class="t"/>'+(pct?'<circle class="on" cx="32" cy="32" r="27" pathLength="100" stroke-dasharray="'+Math.max(3,pct)+' 100" transform="rotate(-90 32 32)"/>':'')+'</svg><b>'+pct+'<small>%</small></b></span>'+
      '<span class="pp-sum2-tx"><b><i class="rl" data-roll="'+onMap+'">'+onMap+'</i><em> of '+total+'</em></b><small>origins collected'+(off>0?' · +'+off+' more':'')+'</small>'+
      '</span></div>'+
    // Three facts across the cover: regions explored, where most of your stamps are from, and the latest one.
    (()=>{const rk=Object.keys(REG),hit=rk.filter(r=>got.some(k=>ALLO()[k]&&ALLO()[k].reg===r)),cnt=r=>got.filter(k=>ALLO()[k]&&ALLO()[k].reg===r).length,
        top=hit.slice().sort((a,b)=>cnt(b)-cnt(a))[0],k=got[got.length-1],nm=r=>REG[r].name.replace(' and Caribbean','').replace(' and Pacific','');
      const fi=d=>'<i class="pf-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+d+'"/></svg></i>';
      return got.length?'<div class="pp-facts"><span>'+fi('M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z M3.5 12h17 M12 3.5c2.6 2.7 3.8 5.5 3.8 8.5s-1.2 5.8-3.8 8.5c-2.6-2.7-3.8-5.5-3.8-8.5s1.2-5.8 3.8-8.5z')+'<b>'+hit.length+'<small>/'+rk.length+'</small></b><small>Regions</small></span>'+
        '<span>'+fi('M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z M12 7.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z')+'<b class="t">'+esc(top?nm(top):'–')+'</b><small>Most from</small></span>'+
        '<span><i class="pf-ic fl" aria-hidden="true">'+(k==='blend'?BLEND_O.flag:flagOf(k))+'</i><b class="t">'+esc(originName(k))+'</b><small>Latest</small></span></div>':''})()+
    // The passport's coded line, as printed at the foot of a real one: your name and your origins.
    (()=>{const nm=((window.PROFILE_OK&&PROFILE&&PROFILE.nick)||'Coffee').toUpperCase().replace(/[^A-Z]/g,'').slice(0,12),os=got.filter(k=>k!=='blend').map(k=>originName(k).toUpperCase().replace(/[^A-Z]/g,'').slice(0,3)).join('<');
      const pad=t=>(t+'<'.repeat(44)).slice(0,44);return '<div class="pp-mrz" aria-hidden="true"><span>'+esc(pad('P<BREW<<'+nm+'<<PASSPORT'))+'</span><span>'+esc(pad(os+'<<'+String(got.length).padStart(2,'0')+'<<'+(got.length?first(got[0]).slice(0,4):'')))+'</span></div>'})()+
'</div><div class="pp-regs2">'+regs+blendReg+'</div>'+
    // Your next stop as a boarding pass: from your latest origin to one you haven't had, one whose new crop is arriving now if any.
    (()=>{const mo=new Date().getMonth(),ins=typeof seasonList==='function'?seasonList('arriving',mo).filter(k=>!by[k]):[],pool=ins.length?ins:todo;if(!pool.length||!got.length)return '';
      const to=pool[seed%pool.length],fr=got[got.length-1],O=ALLO()[to]||{},R=REG[O.reg]||{},code=k=>(originName(k).replace(/[^A-Za-z]/g,'').slice(0,3)||'COF').toUpperCase();
      return '<button type="button" class="pp-pass" data-o="'+to+'" style="--rc:'+(R.color||'#4F8A74')+'" aria-label="Next stop: '+esc(originName(to))+'. See it on the map">'+
        '<span class="pp-pass-l"><span class="pp-pass-k">Next stop'+(ins.length?'<em>New crop arriving</em>':'')+'</span>'+
          '<span class="pp-route"><span><b>'+code(fr)+'</b><small>'+(fr==='blend'?BLEND_O.flag:flagOf(fr))+esc(originName(fr))+'</small></span>'+
          '<i aria-hidden="true"><svg viewBox="0 0 60 12"><path d="M2 6h48" stroke-dasharray="3 4"/><path d="M48 2l8 4-8 4z" class="f"/></svg></i>'+
          '<span class="to"><b>'+code(to)+'</b><small>'+flagOf(to)+esc(originName(to))+'</small></span></span>'+
          '<span class="pp-pass-f"><span><small>Region</small><b>'+esc((R.name||'').replace(' and Caribbean','').replace(' and Pacific',''))+'</b></span>'+(O.harvest?'<span><small>Harvest</small><b>'+esc(O.harvest)+'</b></span>':'')+(O.alt?'<span><small>Altitude</small><b>'+esc(O.alt.replace(/ to /,'–'))+'</b></span>':'')+'</span></span>'+
        '<span class="pp-pass-r" aria-hidden="true"><span class="pp-bar"></span><b>'+code(to)+'</b></span></button>'})()+
    '<div class="pp-pages">'+
    (got.length?'<div class="pp-ph" id="pp-sth"><span>Stamps</span><button type="button" class="pp-all" data-ppreg="" hidden>Show all</button></div><div class="pp-grid" id="pp-grid">'+got.map((k,i)=>'<button type="button" class="pp-st" data-ppo="'+k+'" data-reg="'+(k==='blend'?'blend':(ALLO()[k]||{}).reg||'other')+'" style="--r:'+(((i*37)%19)-9)+'deg"><img alt="" src="'+(STAMPS.get(k)||STAMP_WAIT)+'" data-stamp="'+k+'"><b>'+(k==='blend'?'':flagOf(k))+esc(originName(k))+'</b><small>'+(k==='blend'?by.blend.length+' blend'+(by.blend.length===1?'':'s'):nBags(k)+' bag'+(nBags(k)===1?'':'s'))+' · '+first(k).slice(0,4)+'</small></button>').join('')+'</div>'
      :'<div class="bg-empty il-on pp-none">'+epl(EMPTY_IL.pass)+'<b>No stamps yet</b><p>One for every origin you try.</p>'+pbtn('plus','data-empty="bean"','Add a coffee','main empty-go')+'</div>')+
    // Origins still to collect: empty stamp spaces with the country's flag, each opening it on the map.
    (next.length?'<div class="pp-next"><div class="pp-ph"><span>Still to discover</span></div><div class="pp-slots">'+[...new Set(next)].map(k=>{const o=ALLO()[k],r=REG[o.reg];
      return '<button type="button" class="pp-slot" data-o="'+k+'" aria-label="'+esc(originName(k))+': see it on the map"><span class="pp-sc" aria-hidden="true">'+(o.flag||'')+'</span><b>'+esc(originName(k))+'</b><small>'+esc(r?r.name.replace(' and Caribbean','').replace(' and Pacific',''):'')+'</small></button>'}).join('')+'</div></div>':'')+'</div></div>';
  // Drawn again only when what it shows changed (with the look it's drawn in): a brew logged or deleted redrew the
  // whole passport and its world map behind the scenes, a 250 ms pause on a slower phone.
  const ppKey=ppHTML+'|'+(document.documentElement.getAttribute('data-theme')||'')+'|'+(document.documentElement.getAttribute('data-vibe')||'')+'|'+(document.documentElement.getAttribute('data-accent')||'');
  if(p.firstChild&&p._pp===ppKey)return;p._pp=ppKey;p.innerHTML=ppHTML;fillStamps(p);rollIn(p);if(typeof seasonDeck==='function')seasonDeck(p);
  if(typeof loadMap==='function')loadMap().then(M=>{const el=$('pp-map');if(!el||!M)return;const have=new Set(got);
    // The map frames your stamps: the countries you've collected with room around them, widening as you add origins
    // further afield (Asia included) and closing in when they sit together; with none yet, the whole coffee belt.
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const k of have){const bb=M.bbox[k],c=M.cent[k];if(bb){x0=Math.min(x0,bb[0][0]);y0=Math.min(y0,bb[0][1]);x1=Math.max(x1,bb[1][0]);y1=Math.max(y1,bb[1][1])}else if(c){x0=Math.min(x0,c[0]);y0=Math.min(y0,c[1]);x1=Math.max(x1,c[0]);y1=Math.max(y1,c[1])}}
    if(x0>x1){x0=0;x1=1000;y0=M.tropics[0]-40;y1=M.tropics[1]+40}
    const pad=70;x0-=pad;x1+=pad;y0-=pad*.8;y1+=pad*.8;
    {const mw=300,cx=(x0+x1)/2;if(x1-x0<mw){x0=cx-mw/2;x1=cx+mw/2}}
    // Match the card's shape, then keep within the world.
    {const ar=(el.clientWidth||320)/(el.clientHeight||150),w=x1-x0,h=y1-y0;if(w/h<ar){const nw=h*ar,cx=(x0+x1)/2;x0=cx-nw/2;x1=cx+nw/2}else{const nh=w/ar,cy=(y0+y1)/2;y0=cy-nh/2;y1=cy+nh/2}}
    {const w=x1-x0,h=y1-y0;if(w>1000){x0=0;x1=1000}else{if(x0<0){x1-=x0;x0=0}if(x1>1000){x0-=x1-1000;x1=1000}}if(h<=520){if(y0<0){y1-=y0;y0=0}if(y1>520){y0-=y1-520;y1=520}}}
    let g='<svg viewBox="'+x0.toFixed(0)+' '+y0.toFixed(0)+' '+(x1-x0).toFixed(0)+' '+(y1-y0).toFixed(0)+'" preserveAspectRatio="xMidYMid meet"><path d="'+M.bg+'" class="pm-land"/>';
    for(const k in M.c){const o=ALLO()[k];if(!o)continue;g+='<path d="'+M.c[k]+'" class="pm-o'+(have.has(k)?' on':'')+'"'+(have.has(k)?' style="fill:'+REG[o.reg].color+'"':'')+'/>'}
    // Your journey: a flight path from each origin to the next in the order you collected them, a plane at the latest.
    const route=got.filter(k=>M.cent[k]).map(k=>M.cent[k]);
    for(let i=1;i<route.length;i++){const [a,b]=[route[i-1],route[i]],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2-Math.min(90,Math.hypot(b[0]-a[0],b[1]-a[1])*.28);
      g+='<path class="pm-fly" d="M'+a[0]+' '+a[1]+'Q'+mx.toFixed(1)+' '+my.toFixed(1)+' '+b[0]+' '+b[1]+'" style="animation-delay:'+(i*.18).toFixed(2)+'s"/>'}
    // Pins, paths and the plane keep one size on screen however close the map is framed.
    const z=Math.max(.45,Math.min(1.4,(x1-x0)/560));g=g.replace(/class="pm-fly"/g,'class="pm-fly" stroke-width="'+(2.2*z).toFixed(2)+'" stroke-dasharray="'+(6*z).toFixed(1)+' '+(6*z).toFixed(1)+'"');
    for(const k of have){const c=M.cent[k];if(c)g+='<circle cx="'+c[0]+'" cy="'+c[1]+'" r="'+(7*z).toFixed(1)+'" stroke-width="'+(3.5*z).toFixed(1)+'" class="pm-pin" style="stroke:'+REG[(ALLO()[k]||{}).reg]?.color+'"/>'}
    if(route.length){const l=route[route.length-1];g+='<g class="pm-plane" transform="translate('+l[0]+' '+(l[1]-22*z).toFixed(1)+') scale('+z.toFixed(2)+')"><circle r="15"/><path d="M-8 1l16-6-4 6 4 6z" transform="rotate(-20)"/></g>'}
    el.innerHTML=g+'</svg>'}).catch(()=>{})}

/* Your scans, each one a tap away from the gallery. A scan counts as added when a gallery coffee came from it or has
   the same name and roastery. */
const scanBean=s=>{const n=scanTitle(s.sc,s.info).toLowerCase(),r=(scRoaster(s)||'').toLowerCase();return BEANS.find(b=>b.scan&&b.scan===s.id)||BEANS.find(b=>beanTitle(b).toLowerCase()===n&&(b.roaster||'').toLowerCase()===r)};
function renderBeanScans(){const p=$('bv-scans');if(!p)return;
  const inG=SCANS.filter(s=>scanBean(s)).length;
  p.innerHTML='<div class="shelf-h"><b>Your scans</b><span class="rov-acts">'+(inG?'<button type="button" class="sh-mini ic" id="sc-tidy" aria-label="Clear the '+inG+' scan'+(inG===1?'':'s')+' already in your gallery" title="Clear scans already in your gallery">'+lIc('sweep')+'</button>':'')+'<button type="button" class="sh-mini ic" data-view="coffees" aria-label="Back to your coffees" title="Back to your coffees"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></span></div>'+
    (SCANS.length?'<div class="srows">'+SCANS.map((s,i)=>{const b=scanBean(s);return '<div class="srow"><button type="button" class="srow-main" data-scan="'+i+'" aria-label="Open this scan"><span class="srow-pic">'+(s.t?'<img src="'+s.t+'" alt="">':beanSVG)+'</span>'+
      '<span class="srow-tx"><b>'+esc(scanTitle(s.sc,s.info))+'</b><small>'+esc([scRoaster(s),s.when].filter(Boolean).join(' · '))+'</small></span></button>'+
      '<span class="srow-acts">'+(b?ib('ok','data-bean="'+b.id+'"','In your gallery: open '+beanTitle(b),'sm srow-in'):ib('plus','data-scanadd="'+i+'"','Add to gallery','main sm'))+ib('del','data-scandel="'+i+'"','Delete this scan','sm')+'</span>'+'</div>'}).join('')+'</div>'
     :'<p class="hint" style="margin-top:14px">Bags you scan appear here, ready to add to your gallery.</p>')}
// Tidy scans: take some off the list at once, with undo; their photos go once the undo has passed.
function dropScans(list,msg){const before=SCANS.slice();SCANS=before.filter(x=>!list.includes(x));save('bb-scans',SCANS);
  const redraw=()=>{renderBeanScans();if(typeof renderScanList==='function')renderScanList();renderBeansIfChanged()};redraw();
  undoToast(msg,()=>{SCANS=before;save('bb-scans',SCANS);redraw()},()=>{for(const x of list)if(x.id&&!SCANS.some(y=>y.id===x.id)&&!BEANS.some(b=>b.scan===x.id))BIMG.del(x.id)})}
// A saved scan opens the gallery editor with its details and photo (the full photo when kept, else its thumbnail).
async function addScanToGallery(i){const s=SCANS[i];if(!s)return;const inf=s.info,full=await BIMG.get(s.id),photo=full||s.t||null;
  openBeanEditor(null,{name:scanTitle(s.sc,inf),roaster:scRoaster(s)||'',origin:s.sc.origin,blend:s.sc.blend||[],process:s.sc.process,variety:s.sc.variety,vars:scanVars(s.sc,inf),roast:s.sc.roast,roastDate:s.sc.date||'',bag:s.sc.bag||0,
    flavours:inf&&Array.isArray(inf.tasting_notes)?scanNotes(inf.tasting_notes):'',photo,scan:s.id,lowres:!full&&!!s.t})}
$('beans-in').addEventListener('input',e=>{if(e.target.id!=='bg-q')return;BQ=e.target.value;renderGrid()});
$('beans-in').addEventListener('click',e=>{if(e.target.closest('#bg-lt-f'))openBeanFilter();else if(e.target.closest('#bg-lt-s'))openBeanSort();else if(e.target.closest('#dy-lt-f'))openDiaryFilter()});
$('beans-in').addEventListener('click',e=>{if(e.target.closest('#bg-add')){openBeanEditor();return}if(e.target.closest('#bg-scan,#bg-scan2')){showTab('scan');newScan();scrollTo(0,0);return} /* the Scan page offers taking or choosing a photo */
  const v=e.target.closest('[data-view]');if(v){bvStep(BVIEW,v.dataset.view);BVIEW=v.dataset.view;if(BVIEW==='scans')BDIRTY.add('scans');renderBeanViews();if(v.classList.contains('tshelf'))$('bg-views').scrollIntoView({block:'start',behavior:RM()?'auto':'smooth'});return}
  if(e.target.closest('[data-advnew]')){openCalEditor();return}const adv=e.target.closest('[data-adv]');if(adv){openCal(adv.dataset.adv);return}
  const dyb=e.target.closest('[data-dyb]');if(dyb){if(dyb.dataset.dyb==='more')openDiaryPick();else setDyBean(dyb.dataset.dyb);return}
  if(e.target.closest('#dy-more')){DLIM+=60;renderDiaryList();return}
  if(e.target.closest('[data-tro]')){openTrophies();return}
  const pr=e.target.closest('[data-ppreg]');if(pr){const g=$('pp-grid');if(!g)return;const cur=g.dataset.f||'',k=pr.dataset.ppreg,f=k&&k!==cur?k:'';g.dataset.f=f;
    let n=0;for(const st of g.children){const on=!f||st.dataset.reg===f;st.hidden=!on;if(on){st.style.setProperty('--d',(n++*30)+'ms');replay(st,'pp-in')}}
    document.querySelectorAll('#bv-passport .pp-rt').forEach(t=>t.setAttribute('aria-pressed',String(!!f&&t.dataset.ppreg===f)));
    const sh=$('pp-sth');sh.querySelector('span').textContent=f?'Stamps · '+(f==='blend'?'Blends':(REG[f]?REG[f].name.replace(' and Caribbean','').replace(' and Pacific',''):''))+' ('+n+')':'Stamps';sh.querySelector('.pp-all').hidden=!f;
    if(!n&&f){sh.querySelector('span').textContent+=' · none yet'}
    if(pr.classList.contains('pp-rt'))sh.scrollIntoView({block:'start',behavior:RM()?'auto':'smooth'});return}
  const po=e.target.closest('[data-ppo]');if(po){openOrigin(po.dataset.ppo);return}
  const oo=e.target.closest('[data-o]');if(oo){showTab('map');selectOrigin(oo.dataset.o,true);return}
  const py=e.target.closest('[data-py]');if(py){BPOD=+py.dataset.py;renderTop3View();if(py.classList.contains('t3tile'))$('bv-top3').scrollIntoView({block:'start',behavior:RM()?'auto':'smooth'});return}
  const t5=e.target.closest('[data-t5share]');if(t5){openShare(top5Doc(+t5.dataset.t5share));return}
  if(e.target.closest('[data-shelfshare]')){openShare(shelfDoc());return}
  if(e.target.closest('[data-galshare]')){openShare(galleryDoc());return}
  {const ro=e.target.closest('#beans [data-ro]');if(ro){openRoaster(ro.dataset.ro);return}if(e.target.closest('#bg-ros')){openRoasters();return}}
  if(e.target.closest('[data-ppshare]')){openShare(passportDoc());return}
  const t=e.target.closest('[data-top3]');if(t){openTop3(+t.dataset.top3,t.dataset.slot==='hm'?'hm':+(t.dataset.slot||0));return}
  const sa=e.target.closest('[data-scanadd]');if(sa){addScanToGallery(+sa.dataset.scanadd);return}
  {const sd=e.target.closest('[data-scandel]');if(sd){const x=SCANS[+sd.dataset.scandel];if(x)dropScans([x],'Scan deleted');return}}
  if(e.target.closest('#sc-tidy')){const l=SCANS.filter(s=>scanBean(s));if(l.length)dropScans(l,l.length+' scan'+(l.length===1?'':'s')+' cleared: '+(l.length===1?'it’s':'they’re')+' in your gallery');return}
  const sc=e.target.closest('[data-scan]');if(sc){openSavedScan(+sc.dataset.scan);return}
  {const nb=e.target.closest('[data-bnbrew]');if(nb){const x=beanById(nb.dataset.bnbrew);if(x){useBean(x);showTab('dial');if(!dialRec()){const t=techList(S.brewer)[0];if(t)S.rec=t[1]}if(dialRec())tune('Tuned for '+beanTitle(x));else render()}return}}
  const b=e.target.closest('[data-bean]');if(b){const id=b.dataset.bean;tapOpen(b,()=>openBean(id))}});

/* ---------- One coffee ---------- */
function beanLogStats(b){const n=b.name.toLowerCase();if(n.length<3)return null;const l=LOG.filter(x=>(x.coffee||'').toLowerCase().includes(n));if(!l.length)return null;
  const r=l.filter(x=>x.rating);return{n:l.length,avg:r.length?r.reduce((s,x)=>s+x.rating,0)/r.length:0}}
/* Coffee compare: two bags side by side, like Recipe compare. What they are (roastery, origin, process, variety,
   roast), how they did with you (rating, cups, the recipe you rated best) and the grind you last used, then each one's
   tasting notes. */
function beanCmpFacts(b){const P=b.process&&PROCESSES[b.process],l=beanBrews(b),rated=l.filter(x=>+x.stars>0),best=rated.slice().sort((x,y)=>y.stars-x.stars||y.ts-x.ts)[0];
  const m=(typeof dialNextFor==='function'&&dialNextFor(b.id))||(typeof lastBrewFor==='function'&&lastBrewFor(b.id));
  return{Roastery:b.roaster||'–',Origin:isBlend(b)?'Blend':b.origin?originName(b.origin):'–',Process:P?P.name.replace(/\s*\(.*\)$/,''):'–',Variety:b.variety?varsName(b):'–',
    Roast:b.roast?b.roast[0].toUpperCase()+b.roast.slice(1):'–',Rating:b.rating?b.rating.toString().replace('.5','½')+' · '+rateWord(b.rating):rated.length?(rated.reduce((s,x)=>s+(+x.stars),0)/rated.length).toFixed(1)+' avg':'–',
    Cups:l.length?String(l.length):'–',
    'Best recipe':best&&best.settings?best.settings.split(',')[0]:'–',
    Grind:m&&m.g&&GRINDERS[m.g]?gLabel(m.g,m.set)+(m.brewer&&BREWERS[m.brewer]?' · '+BREWERS[m.brewer].name:''):'–'}}
function openBeanCmpPick(id){const d=$('vd'),a=beanById(id);if(!a)return;let q='';
  const rows=()=>{const l=BEANS.filter(x=>x.id!==id&&(!q||(beanTitle(x)+' '+(x.roaster||'')+' '+originName(x.origin||'')).toLowerCase().includes(q)));
    return l.length?l.map(x=>'<button type="button" class="rcp-row" data-bcp="'+x.id+'"><b>'+esc(beanTitle(x))+'</b><small>'+esc([x.roaster,x.origin&&originName(x.origin),x.process&&PROCESSES[x.process]&&PROCESSES[x.process].name.replace(/\s*\(.*\)$/,'')].filter(Boolean).join(' · '))+'</small></button>').join(''):'<p class="hint">No coffee matches.</p>'};
  $('vd-in').innerHTML='<div class="vd-head" style="--c:var(--cherry)"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><button type="button" class="vd-back" id="bcp-back">‹ '+esc(beanTitle(a))+'</button><span class="pill"><i style="background:var(--cherry)"></i>Compare</span><h2 id="vd-title">Compare with…</h2>'+
    '<input type="search" id="bcp-q" class="rcp-q" placeholder="Search your coffees" aria-label="Search your coffees" autocomplete="off"></div><div class="vd-body"><div class="rcp-list" id="bcp-list">'+rows()+'</div></div>';
  $('bcp-q').oninput=e=>{q=e.target.value.trim().toLowerCase();$('bcp-list').innerHTML=rows()};
  $('bcp-list').onclick=e=>{const b=e.target.closest('[data-bcp]');if(b)openBeanCmp(id,b.dataset.bcp)};
  $('bcp-back').onclick=()=>openBean(id);$('vd-x').onclick=()=>d.close();delete d.dataset.bean;showDlg(d);d.scrollTop=0}
function openBeanCmp(i,j){const d=$('vd'),a=beanById(i),b=beanById(j);if(!a||!b)return;const A=beanCmpFacts(a),B=beanCmpFacts(b);
  const notes=x=>x.flavours&&bbReady(()=>tnSplit)?'<div class="chips">'+tnSplit(x.flavours).map(f=>'<span class="chip npill">'+npD(tnColor(f))+esc(npCap(f))+'</span>').join('')+'</div>':'<p class="hint">No tasting notes.</p>';
  $('vd-in').innerHTML='<div class="vd-head" style="--c:var(--cherry)"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><button type="button" class="vd-back" id="bc-back">‹ '+esc(beanTitle(a))+'</button><span class="pill"><i style="background:var(--cherry)"></i>Compare</span><h2 id="vd-title" class="rc-title">'+esc(beanTitle(a))+' <span>vs</span> '+esc(beanTitle(b))+'</h2></div>'+
    '<div class="vd-body"><div class="bc-pics"><button type="button" class="bc-pic" data-bco="'+a.id+'">'+beanPic(a)+'<b>'+esc(beanTitle(a))+'</b></button><button type="button" class="bc-pic" data-bco="'+b.id+'">'+beanPic(b)+'<b>'+esc(beanTitle(b))+'</b></button></div>'+
      '<table class="rc-tab bc-tab"><thead class="sr"><tr><th scope="col">Detail</th><th scope="col">'+esc(beanTitle(a))+'</th><th scope="col">'+esc(beanTitle(b))+'</th></tr></thead><tbody>'+
      Object.keys(A).filter(k=>A[k]!=='–'||B[k]!=='–').map(k=>'<tr'+(A[k]!==B[k]?' class="diff"':'')+'><th scope="row">'+esc(k)+'</th><td>'+esc(A[k])+'</td><td>'+esc(B[k])+'</td></tr>').join('')+'</tbody></table>'+
      '<h3 class="rcp-h">Tasting notes</h3><div class="rc-steps"><div><b>'+esc(beanTitle(a))+'</b>'+notes(a)+'</div><div><b>'+esc(beanTitle(b))+'</b>'+notes(b)+'</div></div>'+
      '<div class="actions ib-row sheet-acts">'+ib('swap','id="bc-swap"','Swap sides')+ib('cmp','id="bc-other"','Compare another coffee')+'</div></div>';
  d.querySelectorAll('[data-bco]').forEach(x=>x.onclick=()=>openBean(x.dataset.bco));
  $('bc-back').onclick=()=>openBean(i);$('bc-swap').onclick=()=>openBeanCmp(j,i);$('bc-other').onclick=()=>openBeanCmpPick(i);$('vd-x').onclick=()=>d.close();delete d.dataset.bean;showDlg(d);d.scrollTop=0}
// A coffee's page. write: open it at the diary, ready to write.
/* A stamp in the passport opens its origin: every coffee you've had from there, newest first. A coffee opened from
   here has a "‹ Yemen" button back to the list, and closing the sheet (or the back button) returns to the passport. */
let BFROM=null;$('vd').addEventListener('close',()=>{BFROM=null;RFROM=null});
/* ---------- Roasteries: a page for each roastery you've bought from ----------
   Its coffees (your favourite first), how you rate it, how often you go back, what it roasts (origins, processes,
   roast levels), and a quick way to add the next bag from it. Opened from a coffee's roastery, the gallery's
   roastery headings and the roasteries count; Back from a coffee returns here. */
let RFROM=null;
const roKey=r=>String(r||'').trim().toLowerCase();
function roasteries(){const m=new Map();for(const b of BEANS){const k=roKey(b.roaster);if(!k)continue;if(!m.has(k))m.set(k,{name:b.roaster.trim(),list:[]});m.get(k).list.push(b)}
  for(const r of m.values()){const rated=r.list.filter(b=>b.rating);r.avg=rated.length?rated.reduce((a,b)=>a+b.rating,0)/rated.length:0;r.bags=r.list.reduce((a,b)=>a+buys(b),0);r.last=r.list.map(beanDay).sort().pop()||''}
  return [...m.values()].sort((a,b)=>b.list.length-a.list.length||b.avg-a.avg||a.name.localeCompare(b.name))}
// Roasteries you added yourself, before your first coffee from them: kept on the account, offered when you type a
// roastery (in the coffee editor and the scan) and listed in the Roastery view.
// (Read straight: load() keeps only objects in a list.)
const roJSON=(k,d)=>{try{const t=localStorage.getItem(k);return t?JSON.parse(t):d}catch(e){return d}};
const roAdded=()=>{const v=roJSON('bb-roasteries',[]);return Array.isArray(v)?v.filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim().slice(0,50)):[]};
function addRoastery(name){name=String(name||'').trim().slice(0,50);if(!name)return '';const l=roAdded();if(!l.some(x=>roKey(x)===roKey(name))){l.push(name);save('bb-roasteries',l);if(typeof syncSoon==='function')syncSoon()}return name}
function dropRoastery(name){save('bb-roasteries',roAdded().filter(x=>roKey(x)!==roKey(name)));if(typeof syncSoon==='function')syncSoon()}
// A roastery by name: from your coffees, or one you added with no coffee from it yet.
function roFind(name){const k=roKey(name),r=roasteries().find(x=>roKey(x.name)===k);if(r)return r;const n=roAdded().find(x=>roKey(x)===k);return n?{name:n,list:[],avg:0,bags:0,last:'',added:true}:null}
// Your favourite coffee from each roastery: the one you starred on its page (else its best rated). Kept on the account.
const roFavBeans=()=>{const v=roJSON('bb-rofavbean',{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{}};
function setRoFavBean(name,id){const m=roFavBeans();if(id)m[roKey(name)]=id;else delete m[roKey(name)];save('bb-rofavbean',m);if(typeof syncSoon==='function')syncSoon()}
// Where each roastery is based: a country (its flag code), set on the roastery's page. Kept on the account.
const roHomes=()=>{const v=roJSON('bb-rohome',{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{}};
// A roastery in the app's list of specialty roasters (by its name or a short form of it) starts with that roaster's
// country; one you set yourself always wins, and clearing yours goes back to it.
let RO_KNOWN=null;
const roKnownHome=name=>{if(typeof ROASTERS==='undefined'||typeof ROASTER_HOME==='undefined')return '';
  if(!RO_KNOWN){RO_KNOWN=new Map();for(const e of ROASTERS){const [n,...al]=e.split('|'),cc=ROASTER_HOME[n];if(cc)for(const a of [n,...al])RO_KNOWN.set(roKey(a),cc)}}
  return RO_KNOWN.get(roKey(name))||''};
const roHome=name=>{const m=roHomes(),k=roKey(name);return Object.prototype.hasOwnProperty.call(m,k)?m[k]:roKnownHome(name)};
function setRoHome(name,cc){const m=roHomes();if(cc)m[roKey(name)]=cc;else if(roKnownHome(name))m[roKey(name)]='';else delete m[roKey(name)];save('bb-rohome',m);if(typeof syncSoon==='function')syncSoon()}
const ccName=cc=>{try{return new Intl.DisplayNames(['en'],{type:'region'}).of(cc.toUpperCase())}catch(e){return cc.toUpperCase()}};
const ccFlag=cc=>cc&&FLAG_SET.has(cc)?'<img class="flg" src="vendor/flags/'+cc+'.svg" alt="" aria-hidden="true" decoding="async">':'';
// Pick where a roastery is based: every country with a flag, by name, with a search box; Clear removes it.
// Where a roastery is based: as Add a roastery, its plate over the season's band, then the countries to search and pick.
function openRoHome(name,fromList){const d=$('vd'),cur=roHome(name),L=[...FLAG_SET].map(c=>[c,ccName(c)]).sort((a,b)=>a[1].localeCompare(b[1]));let q='';
  const row=([c,n])=>'<button type="button" class="rh-c'+(c===cur?' on':'')+'" data-cc="'+c+'">'+ccFlag(c)+'<span>'+esc(n)+'</span>'+(c===cur?'<i aria-hidden="true">'+RO_I('M5 12.5l4.5 4.5L19 7.5')+'</i>':'')+'</button>';
  const list=()=>{const k=q.trim().toLowerCase(),l=k?L.filter(x=>x[1].toLowerCase().includes(k)):L;return l.length?l.map(row).join(''):'<p class="rh-none">No country by that name.</p>'};
  $('vd-in').innerHTML='<div class="vd-head bf3-head"><button type="button" class="vd-close raf-back" id="rh-back" aria-label="Back to '+esc(name)+'">'+RO_I(RO_BACK)+'</button><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button></div>'+
   '<div class="vd-body beform bf3 raf rhf">'+
   '<div class="bf3-hero">'+bnBand({origin:'',base:'bf3-band'})+'<div class="be-photo raf-pl has" aria-hidden="true"><span class="raf-mk">'+roPlate(name)+'</span></div>'+
     (cur?'<span class="rhf-flag" aria-hidden="true">'+ccFlag(cur)+'</span>':'')+'</div>'+
   '<div class="bf3-lab"><h2 class="bf3-k raf-k" id="vd-title">'+RO_I(RO_PIN)+'Where are they based?</h2><p class="rhf-name">'+esc(name)+'</p>'+
     (cur?'<span class="rhf-cur">'+ccFlag(cur)+'<span>'+esc(ccName(cur))+'</span><button type="button" class="rhf-clr" id="rh-clear" aria-label="Clear '+esc(ccName(cur))+'">'+RO_I('M6 6l12 12 M18 6 6 18')+'</button></span>':'')+'</div>'+
   '<section class="raf-cc rhf-cc" aria-label="Countries"><input type="search" class="rh-q" id="rh-q" placeholder="Search countries" aria-label="Search countries" autocomplete="off"><div class="rh-list" id="rh-list">'+list()+'</div></section></div>';
  const back=()=>openRoasterNow(name,fromList);
  $('rh-q').oninput=e=>{q=e.target.value;$('rh-list').innerHTML=list()};
  $('vd-in').onclick=e=>{const c=e.target.closest('[data-cc]');if(c){setRoHome(name,c.dataset.cc);BDIRTY.add('roasteries');if(BVIEW==='roasteries')afterPaint(renderRoasteriesView);toast(name+' · '+ccName(c.dataset.cc));back();return}
    if(e.target.closest('#rh-clear')){setRoHome(name,'');BDIRTY.add('roasteries');if(BVIEW==='roasteries')afterPaint(renderRoasteriesView);back();return}
    if(e.target.closest('#rh-back')){back();return}};
  $('vd-x').onclick=()=>d.close();d.scrollTop=0}
// A roastery's initials and colour (its mark without a logo), the same every time.
function roIni(name){return name.replace(/&/g,' ').split(/\s+/).filter(w=>/^[\p{L}\p{N}]/u.test(w)&&!/^(coffee|roasters?|roastery|roasting|co\.?|the|and|of)$/i.test(w)).slice(0,2).map(w=>w[0].toUpperCase()).join('')||name[0].toUpperCase()}
function roHue(name){let h=0;for(const ch of roKey(name))h=(h*31+ch.charCodeAt(0))%360;return h}
/* Roastery logos: one picture per roastery, added on its page, kept with the photos (and in backups) under
   "logo:" and its name. Read all at once when the app starts; the gallery is drawn again once they're in. */
// How each logo sits on its round plate, worked out once from the picture and kept: the plate takes the logo's own
// background colour (its edges), so the circle is filled; a logo on a see-through background gets a plate it shows up
// on (dark for a light logo, white otherwise); a near-square logo fills the circle edge to edge, and a wide or tall one
// (a name written out) is fitted whole inside it, never cut.
const RO_LMETA=new Map();let RO_LM_CACHE={};try{RO_LM_CACHE=JSON.parse(localStorage.getItem('bb-logo-meta')||'{}')}catch(e){}
const roLmKey=(k,u)=>'2|'+k+'|'+u.length+'|'+u.slice(-24);
function roLogoMeta(k,u){const ck=roLmKey(k,u);if(RO_LM_CACHE[ck]){RO_LMETA.set(k,RO_LM_CACHE[ck]);return Promise.resolve(RO_LM_CACHE[ck])}
  return new Promise(res=>{const im=new Image();im.onload=()=>{try{const W=48,c=document.createElement('canvas');c.width=W;c.height=W;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,W,W);
      const d=x.getImageData(0,0,W,W).data,px=(i,j)=>{const o=(j*W+i)*4;return[d[o],d[o+1],d[o+2],d[o+3]]};
      let r=0,g=0,b=0,a=0,n=0;for(let t=0;t<W;t++)for(const [i,j] of [[t,0],[t,W-1],[0,t],[W-1,t]]){const q=px(i,j);r+=q[0];g+=q[1];b+=q[2];a+=q[3];n++}
      a/=n*255;let bg;
      if(a<.6){let lr=0,lg=0,lb=0,m=0;for(let j=0;j<W;j++)for(let i=0;i<W;i++){const q=px(i,j);if(q[3]>140){lr+=q[0];lg+=q[1];lb+=q[2];m++}}
        const L=m?(.299*lr+.587*lg+.114*lb)/m/255:0;bg=L>.62?'#1C130E':'#FFFFFF'}
      else bg='rgb('+Math.round(r/n)+','+Math.round(g/n)+','+Math.round(b/n)+')';
      const ra=im.naturalWidth/Math.max(1,im.naturalHeight),sq=ra>.84&&ra<1.19;
      // The fitted box: as big as it can be with its corners still inside the circle (a little in from the edge).
      const fit=sq?(a>=.6?1:.74):Math.min(.8,.8/Math.sqrt(1+Math.min(ra,1/ra)**2));
      const m={bg,fill:sq&&a>=.6,fit:+fit.toFixed(3)};RO_LMETA.set(k,m);RO_LM_CACHE[ck]=m;try{localStorage.setItem('bb-logo-meta',JSON.stringify(RO_LM_CACHE))}catch(e){}res(m)}catch(e){res(null)}};
    im.onerror=()=>res(null);im.src=u})}
function roLmStyle(name){const m=RO_LMETA.get(roKey(name));return m?'--lbg:'+m.bg+';--lfit:'+(m.fit*100).toFixed(1)+'%;':''}
function roLmClass(name){const m=RO_LMETA.get(roKey(name));return m?(m.fill?' lg lg-fill':' lg lg-fit'):' lg'}
const roLmAll=()=>Promise.all([...RO_LOGOS].map(([k,u])=>roLogoMeta(k,u))).then(()=>{LOGOV++;try{BDIRTY.add('roasteries')}catch(e){}if($('beans')&&$('beans').classList.contains('pgon'))renderBeansIfChanged()});
BIMG.prefix('logo:').then(o=>{for(const [k,v] of Object.entries(o))RO_LOGOS.set(k.slice(5),v);if(RO_LOGOS.size){LOGOV++;for(const [k,u] of RO_LOGOS){const c=RO_LM_CACHE[roLmKey(k,u)];if(c)RO_LMETA.set(k,c)}if($('beans')&&$('beans').classList.contains('pgon'))renderBeansIfChanged();roLmAll()}});
const roLogo=name=>RO_LOGOS.get(roKey(name))||'';
function setRoLogo(name,url){const k=roKey(name);if(!k)return Promise.resolve(false);LOGOV++;
  if(url){RO_LOGOS.set(k,url);RO_LMETA.delete(k);roLogoMeta(k,url).then(()=>{LOGOV++;try{BDIRTY.add('roasteries')}catch(e){}});return BIMG.put('logo:'+k,url)}RO_LOGOS.delete(k);RO_LMETA.delete(k);return BIMG.del('logo:'+k)}
// A roastery's mark: its logo when you've added one, else its initials on a colour taken from its name, the same every time.
function roMark(name,big){const lg=roLogo(name);if(lg)return '<span class="ro-mark logo'+roLmClass(name)+(big?' big':'')+'" style="'+roLmStyle(name)+'" aria-hidden="true"><img alt="" src="'+lg+'"></span>';const h=roHue(name),ini=roIni(name);
  return '<span class="ro-mark'+(big?' big':'')+'" style="--h:'+h+'" aria-hidden="true">'+esc(ini)+'</span>'}
// A roastery's colour (from its name, as its mark) and its mark on a round plate, as a coffee sits on its plate.
const roCol=name=>'hsl('+roHue(name)+' 42% 42%)';
// A roastery without a logo: its shop front, drawn like the coffee's latte (flat, a touch tilted): a striped awning in
// the roastery's own colour, its initial on the sign, a window of bags, the door, and steam from the roaster's
// chimney. Small marks (a chip, a row) keep just the initial.
function roShop(ini){const sc=[0,1,2,3,4,5].map(i=>'<path class="rs-aw'+(i%2?'b':'a')+'" d="M'+(21+i*10)+' 41h10v8a5 5 0 0 1-10 0z"/>').join('');
  return '<svg class="ro-shop" viewBox="0 0 100 100" aria-hidden="true"><ellipse class="rs-sh" cx="50" cy="85" rx="31" ry="3.6"/>'+
    '<path class="rs-st" d="M70 22c-3-4 3-6 0-10M74.5 21c-3-4 3-6 0-10" />'+
    '<rect class="rs-ch" x="66" y="22" width="8" height="12" rx="1.5"/>'+
    '<rect class="rs-wl" x="24" y="44" width="52" height="40" rx="2.5"/>'+
    '<rect class="rs-bd" x="19" y="29" width="62" height="13" rx="3"/>'+
    (ini?'<text class="rs-in" x="50" y="39.3" text-anchor="middle">'+esc(ini)+'</text>':'<ellipse class="rs-bn" cx="50" cy="35.5" rx="3.4" ry="4.6" transform="rotate(-30 50 35.5)"/><path class="rs-bc" d="M49 32c-1.6 2.4 1.6 4.4 0 7" transform="rotate(-30 50 35.5)"/>')+
    '<path class="rs-awt" d="M20 41h60v1.6H20z"/>'+sc+
    '<rect class="rs-wn" x="29" y="56" width="20" height="17" rx="2"/><path class="rs-sf" d="M29 66.5h20"/>'+
    '<path class="rs-bg1" d="M32 66.5v-6.2l1.6-1.3h3.6l1.6 1.3v6.2z"/><path class="rs-bg2" d="M40.5 66.5v-5l1.3-1.1h3l1.3 1.1v5z"/><path class="rs-bg2" d="M33 73v-4.6l1.2-1h2.8l1.2 1v4.6z"/>'+
    '<rect class="rs-dr" x="55" y="57" width="15" height="27" rx="2"/><rect class="rs-dw" x="58" y="60.5" width="9" height="8" rx="1.2"/><circle class="rs-kb" cx="67" cy="73" r="1.2"/>'+
    '<path class="rs-gd" d="M24 84h52"/></svg>'}
// A roastery without a logo shows its best coffee's photo (highest rated, then the latest) when there is one.
const roPhotoBean=name=>{const r=roasteries().find(x=>roKey(x.name)===roKey(name));if(!r)return null;
  return [...r.list].filter(b=>b.img).sort((a,b)=>(b.rating||0)-(a.rating||0)||beanDay(b).localeCompare(beanDay(a)))[0]||null};
function roPlate(name){const lg=roLogo(name),ini=roIni(name);return '<span class="ro-plate'+(lg?roLmClass(name):' ro-def')+'" style="--h:'+roHue(name)+';'+(lg?roLmStyle(name):'')+'" aria-hidden="true">'+(lg?'<img alt="" src="'+lg+'">':roShop(ini)+'<b>'+esc(ini)+'</b>')+'</span>'}
const roRateHTML=v=>v?'<span class="ro-rate">'+beanSVG+'<b>'+v.toFixed(1)+'</b></span>':'<span class="ro-rate none">Not rated</span>';
// A tap shows as pressed first; the sheet opens in the next frame (see fromTap).
function openRoasters(){if(fromTap(()=>openRoastersNow()))return;openRoastersNow()}
function openRoastersNow(){const d=$('vd'),all=roasteries();
  $('vd-in').innerHTML='<div class="vd-head" style="--c:var(--cherry)"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:var(--cherry)"></i>Your roasteries</span><h2 id="vd-title">'+all.length+' roaster'+(all.length===1?'y':'ies')+'</h2><p class="hint" style="margin:0">Most coffees first. Tap one to see everything you’ve had from it.</p></div>'+
    '<div class="vd-body">'+(all.length?'<div class="ro-list">'+all.map(r=>'<button type="button" class="ro-row" data-ro="'+esc(r.name)+'">'+roMark(r.name)+'<span class="ro-tx"><b>'+esc(r.name)+'</b><small>'+r.list.length+' coffee'+(r.list.length===1?'':'s')+(r.bags>r.list.length?' · '+r.bags+' bags':'')+'</small></span>'+roRateHTML(r.avg)+'<span class="ro-chev" aria-hidden="true">›</span></button>').join('')+'</div>'
      :'<p class="hint">Add the roastery to your coffees and they’ll gather here.</p>')+'</div>';
  $('vd-in').onclick=e=>{const r=e.target.closest('[data-ro]');if(r)openRoaster(r.dataset.ro,true)};$('vd-x').onclick=()=>d.close();showDlg(d);d.scrollTop=0}
// A tap shows as pressed first; the sheet opens in the next frame (see fromTap).
function openRoaster(name,fromList){if(fromTap(()=>openRoasterNow(name,fromList)))return;openRoasterNow(name,fromList)}
const RO_STAR=SXI.star;
function openRoasterNow(name,fromList){const d=$('vd'),r=roFind(name);if(!r){openRoasters();return}delete d.dataset.bean;
  RFROM=null;
  // Your favourite from them: the coffee you starred, else the best rated.
  const list=[...r.list].sort((a,b)=>(b.rating||0)-(a.rating||0)||beanDay(b).localeCompare(beanDay(a))),pid=roFavBeans()[roKey(r.name)],best=list.find(b=>b.id===pid)||list.find(b=>b.rating)||null;
  const tot=r.list.length;
  const isFav=roKey(favRo())===roKey(r.name);
  // The page, as the coffee page: a flat band in the roastery's colour (the season's colour with Seasons on; its home
  // country's scene when that's a coffee origin) with its mark on a round plate breaking out of it (tap to add or change
  // the logo), the name and where it's based (tap to set);
  // its honours (its place among your roasteries in a laurel, its average over five beans), the bag tiles (coffees,
  // bags bought), then its coffees, and a dock: your favourite roastery (star) and Add a coffee from them.
  const ALL=roasteries(),rank=[...ALL].sort((x,y)=>(y.avg||0)-(x.avg||0)||y.list.length-x.list.length).findIndex(x=>roKey(x.name)===roKey(r.name))+1;
  const ORD=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
  const home=roHome(r.name),homeO=home&&typeof oInfo==='function'&&oInfo(ccName(home).toLowerCase())?ccName(home).toLowerCase():'';
  const half=v=>String(Math.round(v*2)/2).replace('.5','½'),bn='<span>'+beanSVG.repeat(5)+'</span>';
  const hon=(rank&&ALL.length>1&&r.avg)||r.avg?'<div class="bp-hon'+(rank&&ALL.length>1&&r.avg?' two':'')+'">'+
      (rank&&ALL.length>1&&r.avg?'<div class="hon hon-rk" style="--m:'+(rank<4?MEDAL[rank]:'var(--accent)')+'" role="img" aria-label="'+ORD(rank)+' of your '+ALL.length+' roasteries"><span class="hon-w">'+LAUREL+'<b>'+ORD(rank)+'</b></span><small>of '+ALL.length+' roasteries</small></div><i class="hon-dv" aria-hidden="true"></i>':'')+
      '<div class="hon hon-rt" role="img" aria-label="Average '+r.avg.toFixed(1)+' of 5"><b>'+r.avg.toFixed(1).replace(/\.0$/,'')+'</b><span class="hon-bn" style="--p:'+(r.avg/5*100)+'%">'+bn+bn+'</span></div></div>':'';
  // Below the honours: the figures on one ticket (coffees · bags bought · origins), your favourite from them in a
  // spotlight card, then what they roast for you: origins as a ranked bar chart, processes as a ring, roast as three beans.
  const cntBy=f=>{const m=new Map();for(const b of r.list)for(const v of f(b))if(v)m.set(v,(m.get(v)||0)+1);return [...m].sort((x,y)=>y[1]-x[1])};
  const ors=cntBy(b=>isBlend(b)?['blend']:[b.origin]),prs=cntBy(b=>[b.process]),rls=new Map(cntBy(b=>[b.roast])),nO=new Set(r.list.map(realO).filter(Boolean)).size;
  const tk=(v,k)=>'<span><b>'+v+'</b><small>'+k+'</small></span>';
  const ticket=tot?'<div class="ro-tix" role="group" aria-label="From them">'+tk(tot,tot===1?'Coffee':'Coffees')+'<i aria-hidden="true"></i>'+tk(r.bags||0,'Bags bought')+'<i aria-hidden="true"></i>'+tk(nO,nO===1?'Origin':'Origins')+'</div>':'';
  const spot=best?'<button type="button" class="ro-spot" data-bean="'+best.id+'" style="--rc:'+regCol(best.origin)+'"><span class="ro-sp-pl" aria-hidden="true">'+beanPic(best,'card')+'</span>'+
      '<span class="ro-sp-tx"><span class="ro-sp-k">'+RO_STAR+'Your favourite</span><b>'+esc(beanTitle(best))+'</b><small>'+esc([beanOrigin(best),best.process&&PROCESSES[best.process]?PROCESSES[best.process].name.replace(/\s*\(.*\)$/,''):''].filter(Boolean).join(' · '))+'</small>'+(best.rating?'<span class="ro-sp-rt">'+beanSVG+half(best.rating)+'</span>':'')+'</span></button>':'';
  const mx=ors.length?ors[0][1]:1;
  const oBars=ors.length?'<section class="ro-sec"><h3 class="ro-h">Origins</h3><div class="ro-bars">'+ors.map(([o,n])=>'<div class="ro-bar" style="--rc:'+(o==='blend'?'#8A5A3B':regCol(o))+';--w:'+Math.max(8,Math.round(n/mx*100))+'%"><span class="ro-bl">'+(o==='blend'?BLEND_O.flag:flagOf(o))+'<span>'+esc(originName(o))+'</span></span><span class="ro-bt"><i></i></span><b>'+n+'</b></div>').join('')+'</div></section>':'';
  const ptot=prs.reduce((n,x)=>n+x[1],0)||1;let acc=0;
  const pName=k=>{const P=PROCESSES[k];return P?P.name.replace(/\s*\(.*\)$/,''):k},pCol=k=>{const P=PROCESSES[k];return P&&PCOL[P.cat]||'#A59C93'};
  const pRing=prs.length?'<section class="ro-sec"><h3 class="ro-h">Processes</h3><div class="ro-pr"><span class="ro-donut" role="img" aria-label="'+esc(prs.map(([k,n])=>pName(k)+' '+n).join(', '))+'"><svg viewBox="0 0 42 42">'+
      prs.map(([k,n],i)=>{const len=n/ptot*100,gap=prs.length>1?1.2:0,seg='<circle cx="21" cy="21" r="15.9" pathLength="100" stroke="'+pCol(k)+'" stroke-dasharray="'+Math.max(.5,len-gap).toFixed(2)+' '+(100-Math.max(.5,len-gap)).toFixed(2)+'" stroke-dashoffset="'+(25-acc).toFixed(2)+'"/>';acc+=len;return seg}).join('')+
      '</svg><span class="ro-dc"><b>'+prs.reduce((n,x)=>n+x[1],0)+'</b></span></span>'+
      '<ul class="ro-pl">'+prs.map(([k,n])=>'<li style="--pc:'+pCol(k)+'"><i aria-hidden="true"></i><span>'+esc(pName(k))+'</span><b>'+n+'</b></li>').join('')+'</ul></div></section>':'';
  const RB=[['light','Light','#D9B48A'],['medium','Medium','#9C6A44'],['dark','Dark','#4A3226']];
  const roast=rls.size?'<section class="ro-sec"><h3 class="ro-h">Roast</h3><div class="ro-roast2">'+RB.map(([k,n,c])=>'<span class="'+(rls.get(k)?'on':'')+'" style="--bc:'+c+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c5 0 8 4.3 8 9.5s-3 9.5-8 9.5-8-4.3-8-9.5 3-9.5 8-9.5z"/><path d="M12 3.5c-2.6 3.2 2.6 5.8 0 8.5s2.6 5.8 0 8.5" fill="none" stroke="rgba(255,248,238,.75)" stroke-width="1.5" stroke-linecap="round"/></svg><b>'+(rls.get(k)||0)+'</b><small>'+n+'</small></span>').join('')+'</div></section>':'';
  // Their coffees as the Coffees grid's cards, two to a row: the coffee on a plate on a tile in its region's colour, your
  // rating in the corner and the star (your favourite from them) opposite, then its name, flag and origin · process,
  // bags bought, and its first two notes.
  const cf=(b,i)=>{const o=b.origin?originName(b.origin):'',P=b.process&&PROCESSES[b.process],fav=!!best&&best.id===b.id;
    return '<div class="ro-cw"><button type="button" class="crow rcf2" data-bean="'+b.id+'" style="--rc:'+regCol(b.origin)+';--i:'+Math.min(i,12)+'">'+
      '<span class="rcf2-top'+(b.img?' ph':'')+'" aria-hidden="true">'+beanPic(b,'card')+(b.rating?'<span class="rcf2-rt">'+beanSVG+half(b.rating)+'</span>':'')+'</span>'+
      '<span class="rcf2-tx"><b>'+esc(beanTitle(b))+'</b>'+
        // Where it's from (flag and country), then how it was made (process · variety) on its own quieter line.
        (()=>{const v=b.variety&&b.variety!=='arabica'&&typeof vName==='function'?vName(b.variety):'',pm=[P?P.name.replace(/\s*\(.*\)$/,''):'',v].filter(Boolean).join(' · ');
          return (o?'<span class="rcf2-o">'+(b.origin?flagOf(b.origin):'')+'<span>'+esc(o)+'</span></span>':'')+(pm?'<span class="rcf2-p">'+esc(pm)+'</span>':'')})()+'</span></button>'+
      '<button type="button" class="ro-bstar" data-rofav="'+b.id+'" aria-pressed="'+fav+'" aria-label="Your favourite from '+esc(r.name)+': '+esc(beanTitle(b))+'">'+RO_STAR+'</button></div>'};
  // Once the roastery's name has scrolled under the top bar, its logo and name come in at the bar's left, as a coffee's do.
  $('vd-in').innerHTML='<div class="vd-head bd-full ro-full" style="--rc:'+roCol(r.name)+'"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="ro-hm" aria-hidden="true">'+roMark(r.name)+'<b>'+esc(r.name)+'</b></span>'+
      '<span class="vd-tools"><button type="button" class="vd-tool" id="ro-ren" aria-label="Rename or merge '+esc(r.name)+'" title="Rename or merge">'+SXI.pencil+'</button>'+
        (r.list.length?'<button type="button" class="vd-tool" id="ro-share" aria-label="Share this roastery" title="Share">'+SXI.share+'</button>'
          :r.added?'<button type="button" class="vd-tool" id="ro-drop" aria-label="Remove '+esc(r.name)+'" title="Remove">'+SXI.trash+'</button>':'')+'</span>'+(fromList?'<button type="button" class="vd-back" id="ro-back">‹ Roasteries</button>':'')+'</div>'+
    '<div class="vd-body">'+
      '<div class="ro-hero" style="--rc:'+roCol(r.name)+'">'+bnBand({origin:homeO,base:'ro-band',tag:'div'})+''+
        '<button type="button" class="ro-logo-btn ro-pbtn" id="ro-logo" aria-label="'+(roLogo(r.name)?'Change':'Add')+' the logo of '+esc(r.name)+'" title="'+(roLogo(r.name)?'Change the logo':'Add a logo')+'">'+(!roLogo(r.name)&&roPhotoBean(r.name)?'<span class="ro-plate ro-ph" aria-hidden="true">'+beanPic(roPhotoBean(r.name),'card')+'</span>':roPlate(r.name))+'<span class="ro-logo-ed" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+(roLogo(r.name)?'M4 20h4L19 9l-4-4L4 16z':'M12 5v14M5 12h14')+'"/></svg></span></button><input type="file" id="ro-logo-f" accept="image/*" hidden>'+
        (roLogo(r.name)?'<div class="ro-logo-menu" id="ro-logo-menu" role="menu" hidden><button type="button" role="menuitem" id="ro-logo-ch">Change logo</button><button type="button" role="menuitem" class="danger" id="ro-logo-rm">Remove logo</button></div>':'')+
        '<h2 id="vd-title" class="ro-name">'+esc(r.name)+'</h2>'+
        '<button type="button" class="ro-home'+(home?'':' unset')+'" id="ro-home" aria-label="'+(home?'Based in '+esc(ccName(home))+'. Change':'Where are they based?')+'">'+(home?ccFlag(home)+'<span>'+esc(ccName(home))+'</span>':'<i aria-hidden="true">+</i><span>Where are they based?</span>')+'</button></div>'+
      hon+ticket+spot+oBars+pRing+roast+
      (list.length?'<h3 class="ro-h">Their coffees</h3><div class="ro-cl2 ro-cg">'+list.map(cf).join('')+'</div>'
        :'<div class="bg-empty">'+epl(beanSVG)+'<b>No coffees from them yet</b><p>Add one below.</p></div>')+
      '<div class="bd-dock ro-dock"><button type="button" class="bd-dk-d ro-star" id="ro-fav" aria-pressed="'+isFav+'" aria-label="Your favourite roastery" title="Your favourite roastery">'+RO_STAR+'</button>'+
        '<button type="button" class="bd-dk-b" id="ro-add"><i aria-hidden="true">'+PLUS_ICO+'</i><span class="dk-tx"><b>Add a coffee</b></span></button></div>'+
    '</div>';
  hydrateImgs($('vd-in'));if(typeof seasonDeck==='function')seasonDeck($('vd'));
  $('vd-in').onclick=e=>{const b=e.target.closest('#vd-in [data-bean]');if(b){RFROM={name:r.name,list:!!fromList};openBean(b.dataset.bean);return}
    if(e.target.closest('#ro-add')){openBeanEditor(null,{roaster:r.name});return}
    {const f=e.target.closest('#ro-fav');if(f){const on=f.getAttribute('aria-pressed')!=='true';f.setAttribute('aria-pressed',on);setFavRo(on?r.name:'');toast(on?r.name+' is your favourite roastery':'Favourite roastery cleared');return}}
    {const f=e.target.closest('[data-rofav]');if(f){const id=f.dataset.rofav,on=f.getAttribute('aria-pressed')!=='true'||roFavBeans()[roKey(r.name)]!==id;
      setRoFavBean(r.name,on?id:'');const y=d.scrollTop;openRoasterNow(r.name,fromList);d.scrollTop=y;
      toast(on?beanTitle(beanById(id))+' is your favourite from '+r.name:'Your favourite from '+r.name+' is the best rated again');return}}
    if(e.target.closest('#ro-drop')){dropRoastery(r.name);setRoLogo(r.name,'');d.close();BDIRTY.add('roasteries');if(BVIEW==='roasteries')afterPaint(renderRoasteriesView);toast(r.name+' removed');return}
    if(e.target.closest('#ro-back')){vdBack(openRoasters);return}
    if(e.target.closest('#ro-ren')){openRenameRoastery(r.name,fromList);return}
    if(e.target.closest('#ro-home')){openRoHome(r.name,fromList);return}
    // With a logo, the pen opens a small menu (change or remove); without one, it goes straight to the picture.
    if(e.target.closest('#ro-logo')){const m=$('ro-logo-menu');if(m){m.hidden=!m.hidden;$('ro-logo').setAttribute('aria-expanded',!m.hidden)}else $('ro-logo-f').click();return}
    if(e.target.closest('#ro-logo-ch')){$('ro-logo-menu').hidden=true;$('ro-logo-f').click();return}
    if($('ro-logo-menu')&&!$('ro-logo-menu').hidden&&!e.target.closest('#ro-logo-menu'))$('ro-logo-menu').hidden=true;
    if(e.target.closest('#ro-logo-rm')){setRoLogo(r.name,'').then(()=>{toast('Logo removed');openRoasterNow(r.name,fromList);renderBeansIfChanged()});return}
    if(e.target.closest('#ro-share')){openShare(roasterDoc(r.name));return}};
  // A logo: any picture, kept small (256 px) and as a PNG so a logo on a clear background stays clear.
  $('ro-logo-f').onchange=async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
    try{const u=await logoPicture(f);await setRoLogo(r.name,u);toast('Logo added for '+r.name);openRoasterNow(r.name,fromList);renderBeansIfChanged()}catch(err){toast('Couldn’t use that picture. Try another.')}};
  $('vd-x').onclick=()=>d.close();showDlg(d);d.scrollTop=0}
// Rename a roastery, or merge it into another you have ("Archers" into "Archers Coffee"): its coffees move across,
// with its logo, your star and your favourite coffee from it, where the other has none of its own.
function renameRoastery(from,to){to=String(to||'').trim().slice(0,50);const fk=roKey(from),tk=roKey(to);if(!fk||!tk)return '';
  const t=tk!==fk&&roFind(to),name=t?t.name:to;
  for(const b of BEANS)if(roKey(b.roaster)===fk)b.roaster=name;
  const added=roAdded(),had=added.some(x=>roKey(x)===fk),l=added.filter(x=>roKey(x)!==fk&&roKey(x)!==tk);if(had||added.some(x=>roKey(x)===tk))l.push(name);save('bb-roasteries',l);
  const lg=RO_LOGOS.get(fk);if(lg&&tk!==fk){if(!RO_LOGOS.has(tk))setRoLogo(name,lg);RO_LOGOS.delete(fk);BIMG.del('logo:'+fk)}
  if(roKey(favRo())===fk)save('bb-favro',name);
  const m=roFavBeans();if(m[fk]&&tk!==fk){if(!m[tk])m[tk]=m[fk];delete m[fk];save('bb-rofavbean',m)}
  {const h=roHomes();if(h[fk]&&tk!==fk){if(!h[tk])h[tk]=h[fk];delete h[fk];save('bb-rohome',h)}}
  saveBeans();BDIRTY.add('roasteries');if(typeof syncSoon==='function')syncSoon();LOGOV++;return name}
function openRenameRoastery(name,fromList){const d=$('vd'),r=roFind(name);if(!r)return;
  const others=[...roasteries().map(x=>x.name),...roAdded()].filter((x,i,a)=>roKey(x)!==roKey(r.name)&&a.findIndex(y=>roKey(y)===roKey(x))===i).sort((a,b)=>a.localeCompare(b));
  const cnt=n=>n+' coffee'+(n===1?'':'s');
  // As Add a roastery: its plate over the season's band and its name large to type over; then where it goes (its plate,
  // an arrow, the plate it becomes, how many coffees move), and the roasteries you could merge it into.
  $('vd-in').innerHTML='<div class="vd-head bf3-head"><button type="button" class="vd-close raf-back" id="rn-back" aria-label="Back to '+esc(r.name)+'">'+RO_I(RO_BACK)+'</button><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button></div>'+
   '<div class="vd-body beform bf3 raf rnm">'+
   '<div class="bf3-hero">'+bnBand({origin:'',base:'bf3-band'})+''+
     '<div class="be-photo raf-pl has" aria-hidden="true"><span class="raf-mk">'+roPlate(r.name)+'</span></div></div>'+
   '<div class="bf3-lab"><h2 class="bf3-k raf-k" id="vd-title">'+RO_I(RO_PEN)+'Rename or merge</h2>'+
     '<label class="vh" for="rn-name">Name</label><textarea id="rn-name" class="bf3-name" rows="1" maxlength="50" autocomplete="off" placeholder="Roastery name">'+esc(r.name)+'</textarea></div>'+
   '<section class="rnm-out" id="rn-out" aria-live="polite"></section>'+
   (others.length?'<section class="rnm-into" aria-label="Or merge into"><h3 class="rnm-h">Or merge into</h3><div class="rnm-list" id="rn-list">'+others.map(n=>{const f=roFind(n),c=f?f.list.length:0;
     return '<button type="button" class="rnm-row" data-into="'+esc(n)+'" aria-pressed="false"><span class="rnm-pl">'+roPlate(n)+'</span><span class="rnm-tx"><b>'+esc(n)+'</b><small>'+(c?cnt(c):'No coffees yet')+'</small></span><i class="rnm-ck" aria-hidden="true">'+RO_I('M5 12.5l4.5 4.5L19 7.5')+'</i></button>'}).join('')+'</div></section>':'')+
   '<div class="actions ib-row bf5-acts"><button type="button" class="pbtn main" id="rn-save">'+RO_I('M5 12.5l4.5 4.5L19 7.5')+'<span id="rn-sl">Save</span></button></div></div>';
  const back=()=>openRoasterNow(r.name,fromList);
  const out=()=>{const v=$('rn-name').value.trim(),same=!v||roKey(v)===roKey(r.name),t=!same&&roFind(v),to=t?t.name:v;
    for(const b of $('vd-in').querySelectorAll('[data-into]')){const on=!!t&&roKey(b.dataset.into)===roKey(to);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}
    $('rn-sl').textContent=same?'Done':t?'Merge':'Rename';
    $('rn-out').innerHTML=same?'':'<div class="rnm-flow"><span class="rnm-end"><span class="rnm-pl">'+roPlate(r.name)+'</span><b>'+esc(r.name)+'</b></span><span class="rnm-ar" aria-hidden="true">'+RO_I('M5 12h14 M13 6l6 6-6 6')+'</span><span class="rnm-end"><span class="rnm-pl">'+roPlate(to)+'</span><b>'+esc(to)+'</b></span></div>'+
      '<p class="rnm-sum">'+(r.list.length?cnt(r.list.length)+(t?' move across':' take the new name'):'No coffees to move')+'</p>'};
  const go=to=>{const t=roKey(to)!==roKey(r.name)&&roFind(to),n=renameRoastery(r.name,to);if(!n){toast('Give it a name');return}
    renderBeansIfChanged();if(BVIEW==='roasteries')afterPaint(renderRoasteriesView);openRoasterNow(n,fromList);toast(t?r.name+' merged into '+n:'Renamed to '+n)};
  {const ta=$('rn-name'),fit=()=>{ta.style.height='auto';ta.style.height=ta.scrollHeight+'px'};ta.addEventListener('input',()=>{fit();out()});ta.addEventListener('keydown',e=>{if(e.key==='Enter')e.preventDefault()});requestAnimationFrame(fit)}
  out();$('rn-back').onclick=back;$('vd-x').onclick=()=>d.close();
  $('vd-in').onclick=e=>{const m=e.target.closest('[data-into]');if(m){const on=m.classList.contains('on');$('rn-name').value=on?r.name:m.dataset.into;$('rn-name').dispatchEvent(new Event('input'));return}
    if(e.target.closest('#rn-save')){const v=$('rn-name').value.trim();if(!v||v===r.name){back();return}go(v)}};
  d.scrollTop=0}
function logoPicture(f){return fileURL(f).then(src=>new Promise((ok,no)=>{const img=new Image();img.onload=()=>{const k=Math.min(1,256/Math.max(img.width,img.height)),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));c.getContext('2d').drawImage(img,0,0,c.width,c.height);try{ok(c.toDataURL('image/png'))}catch(err){no(err)}};img.onerror=()=>no(new Error('image'));img.src=src}))}
function roasterDoc(name){const r=roFind(name);const list=[...r.list].sort((a,b)=>(b.rating||0)-(a.rating||0));
  return{card:()=>roasteryCardImg(r.name),cardTheme:()=>originTheme(list[0]&&list[0].origin),cardName:'roastery-card',cardTitle:'Roastery card',
    cardSub:'This roastery as one image: its logo, your ratings, every coffee you’ve had from it and what you tasted.',title:r.name,sub:r.list.length+' coffee'+(r.list.length===1?'':'s')+(r.avg?' · rated '+r.avg.toFixed(1)+' on average':''),file:'roastery-'+r.name,
    blocks:[{kv:[['Coffees',String(r.list.length)],['Bags bought',String(r.bags)],['Average rating',r.avg?r.avg.toFixed(1)+' of 5':'Not rated']]},{h:'Coffees',list:list.map(b=>beanTitle(b)+(beanOrigin(b)?' ('+beanOrigin(b)+')':'')+(b.rating?' · '+b.rating+' of 5':''))}]}}
// Every roastery you have coffee from, as one image (shared from the Roastery view).
function roasteriesDoc(){const all=roasteries(),n=all.reduce((a,r)=>a+r.list.length,0);
  return{card:()=>roasteriesCardImg(),cardTheme:()=>originTheme(all[0]&&all[0].list[0]&&all[0].list[0].origin),cardName:'my-roasteries',cardTitle:'Roasteries card',
    cardSub:'Your roasteries as one image: each with its logo, how many coffees and origins, and your average.',title:'My roasteries',sub:all.length+' roaster'+(all.length===1?'y':'ies')+' · '+n+' coffee'+(n===1?'':'s'),file:'my-roasteries',
    blocks:[{h:'Roasteries',list:all.map(r=>r.name+' · '+r.list.length+' coffee'+(r.list.length===1?'':'s')+(r.avg?' · '+r.avg.toFixed(1)+' of 5':''))}]}}
// Add a roastery: its name and, if you like, its logo. It's offered from then on when you type a roastery.
function openAddRoastery(){if(fromTap(()=>openAddRoasteryNow()))return;openAddRoasteryNow()}
// As Add a coffee: the roastery's plate over the season's band (its logo, or its initials in its colour as you type),
// a pencil for the logo, the name large under it, where they're based, and the pill to add it.
const RO_I=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>',RO_SHOP='M4 9.5 5.5 4h13L20 9.5 M4 9.5h16 M5 9.5V20h14V9.5 M9.5 20v-5h5v5',RO_PIN='M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z M12 7.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
  RO_PEN='M4 20h4L19 9l-4-4L4 16z',RO_BACK='M15 5l-7 7 7 7';
function openAddRoasteryNow(){const d=$('vd');let logo='',cc='',q='';const L=[...FLAG_SET].map(c=>[c,ccName(c)]).sort((a,b)=>a[1].localeCompare(b[1]));
  $('vd-in').innerHTML='<div class="vd-head bf3-head"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button></div>'+
   '<div class="vd-body beform bf3 raf">'+
   '<div class="bf3-hero">'+bnBand({origin:'',base:'bf3-band'})+''+
     '<div class="be-photo raf-pl" id="ra-pick" role="button" tabindex="0" aria-label="Add a logo"><span class="bph raf-ph"><span class="ro-plate ro-def ro-new" style="--h:28">'+roShop('')+'</span></span><span class="raf-mk" id="ra-mark"></span></div>'+
     '<button type="button" class="ro-logo-ed bf5-ed" id="ra-ed" aria-label="Logo" aria-haspopup="menu" aria-expanded="false" title="Logo">'+RO_I(RO_PEN)+'</button>'+
     '<div class="ro-logo-menu bf5-menu" id="ra-menu" role="menu" hidden><button type="button" role="menuitem" id="ra-ch">'+RO_I('M4 5h16v14H4z M4 16l5-5 4 4 2-2 5 5 M15.5 8.5h.01')+'Choose a logo</button><button type="button" role="menuitem" class="danger" id="ra-rm" hidden>'+RO_I('M5 7h14 M10 7V5h4v2 M7 7l1 12h8l1-12')+'Remove the logo</button></div></div>'+
   '<input type="file" id="ra-file" accept="image/*" hidden>'+
   '<div class="bf3-lab"><h2 class="bf3-k raf-k" id="vd-title">'+RO_I(RO_SHOP)+'Add a roastery</h2>'+
     '<label class="vh" for="ra-name">Roastery name</label><textarea id="ra-name" class="bf3-name" rows="1" maxlength="50" autocomplete="off" placeholder="Roastery name"></textarea>'+
     '<button type="button" class="raf-home" id="ra-home" aria-expanded="false"></button></div>'+
   '<section class="raf-cc" id="ra-cc" hidden aria-label="Where they’re based"><input type="search" class="rh-q" id="ra-q" placeholder="Search countries" aria-label="Search countries" autocomplete="off"><div class="rh-list raf-list" id="ra-list"></div></section>'+
   (()=>{const all=roasteries().map(r=>r.name).concat(roAdded()).filter((x,i,a)=>a.findIndex(y=>roKey(y)===roKey(x))===i).sort((a,b)=>a.localeCompare(b));
     return all.length?'<section class="raf-have" aria-label="Your roasteries"><h3 class="rnm-h">Your roasteries</h3><div class="raf-strip" id="ra-have">'+all.map(n=>'<button type="button" class="raf-chip" data-ro-open="'+esc(n)+'" data-rk="'+esc(roKey(n))+'"><span class="rnm-pl">'+roPlate(n)+'</span><b>'+esc(n)+'</b></button>').join('')+'</div></section>':''})()+
   '<div class="actions ib-row bf5-acts"><button type="button" class="pbtn main" id="ra-save">'+RO_I('M12 5v14 M5 12h14')+'<span>Add the roastery</span></button></div></div>';
  const mark=()=>{const n=$('ra-name').value.trim(),k=roKey(n);for(const ch of $('vd-in').querySelectorAll('[data-rk]'))ch.classList.toggle('on',!!k&&ch.dataset.rk===k);$('ra-pick').classList.toggle('has',!!(n||logo));$('ra-rm').hidden=!logo;
    $('ra-mark').innerHTML=logo?'<span class="ro-plate"><img alt="" src="'+logo+'"></span>':n?roPlate(n):''};
  const home=()=>{$('ra-home').innerHTML=cc?ccFlag(cc)+'<span>'+esc(ccName(cc))+'</span>':'<span class="raf-pin">'+RO_I(RO_PIN)+'</span><span>Where they’re based</span>';$('ra-home').classList.toggle('set',!!cc)};
  const list=()=>{const k=q.trim().toLowerCase(),l=k?L.filter(x=>x[1].toLowerCase().includes(k)):L;
    $('ra-list').innerHTML=(cc?'<button type="button" class="rh-c raf-clr" data-cc="">Not set</button>':'')+(l.length?l.map(([c,n])=>'<button type="button" class="rh-c'+(c===cc?' on':'')+'" data-cc="'+c+'">'+ccFlag(c)+'<span>'+esc(n)+'</span>'+(c===cc?'<i aria-hidden="true">✓</i>':'')+'</button>').join(''):'<p class="rh-none">No country by that name.</p>')};
  const openCC=on=>{$('ra-cc').hidden=!on;$('ra-home').setAttribute('aria-expanded',on);if(on){q='';$('ra-q').value='';list();requestAnimationFrame(()=>$('ra-cc').scrollIntoView({block:'nearest',behavior:'smooth'}))}};
  mark();home();
  {const ta=$('ra-name'),fit=()=>{ta.style.height='auto';ta.style.height=ta.scrollHeight+'px'};ta.addEventListener('input',()=>{fit();mark()});ta.addEventListener('keydown',e=>{if(e.key==='Enter')e.preventDefault()});requestAnimationFrame(fit)}
  const menu=on=>{$('ra-menu').hidden=!on;$('ra-ed').setAttribute('aria-expanded',on)};
  $('ra-pick').onclick=()=>logo?menu(true):$('ra-file').click();$('ra-pick').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('ra-pick').click()}};
  $('ra-ed').onclick=e=>{e.stopPropagation();if(!logo){menu(false);$('ra-file').click();return}menu($('ra-menu').hidden)};
  $('ra-ch').onclick=()=>{menu(false);$('ra-file').click()};$('ra-rm').onclick=()=>{menu(false);logo='';mark()};
  $('ra-file').onchange=async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;try{logo=await logoPicture(f);mark()}catch(err){toast('Couldn’t use that picture. Try another.')}};
  $('ra-home').onclick=()=>openCC($('ra-cc').hidden);$('ra-q').oninput=e=>{q=e.target.value;list()};
  $('ra-list').onclick=e=>{const c=e.target.closest('[data-cc]');if(!c)return;cc=c.dataset.cc;home();openCC(false)};
  $('vd-in').onclick=e=>{const m=$('ra-menu');if(m&&!m.hidden&&!e.target.closest('#ra-menu,#ra-ed,#ra-pick'))menu(false);const o=e.target.closest('[data-ro-open]');if(o){openRoasterNow(o.dataset.roOpen)}};
  $('ra-save').onclick=async()=>{const n=$('ra-name').value.trim();if(!n){$('ra-name').focus();toast('Give the roastery a name');return}
    const have=roasteries().find(r=>roKey(r.name)===roKey(n)),name=have?have.name:addRoastery(n);if(logo)await setRoLogo(name,logo);if(cc)setRoHome(name,cc);
    d.close();BDIRTY.add('roasteries');if(BVIEW==='roasteries')afterPaint(renderRoasteriesView);renderBeansIfChanged();toast(have?(logo?'Logo added for '+name:name+' is already in your roasteries'):name+' added')};
  $('vd-x').onclick=()=>d.close();showDlg(d);d.scrollTop=0}
// What the country is like, so the page is full even before you've had a coffee from there: its notes as flavour
// tiles, altitude, harvest and processing as rows, the growing regions as pills, the varieties grown there, and a fact.
function ogKnow(k,col){const K=k!=='blend'&&typeof ALLO==='function'&&ALLO()[k];if(!K)return'';
  const notes=typeof vNotes==='function'&&typeof oiNote==='function'?vNotes(K.cup):[],ico=l=>{const t=typeof tileKey==='function'&&tileKey(l);return t?t[2]:'M12 7v6 M12 16.5v.5'};
  const vars=(K.vars||[]).map(id=>typeof VBY!=='undefined'&&VBY[id]).filter(Boolean);
  return '<div class="og-know" style="--c:'+col+'">'+
    (notes.length?'<h3 class="ro-h">In the cup</h3><div class="vx-nc og-nc">'+notes.map(oiNote).join('')+'</div>':'')+
    '<div class="og-gl">'+[['Altitude',K.alt],['Harvest',K.harvest],['Processing',K.process]].filter(([,v])=>v).map(([l,v])=>'<div class="og-gt"><i aria-hidden="true">'+tileSV(tileKey(l))+'</i><span><small>'+l+'</small><b>'+esc(v)+'</b></span></div>').join('')+'</div>'+
    (K.subs&&K.subs.length?'<h3 class="ro-h">Regions</h3><div class="og-rg">'+K.subs.map(s=>'<span>'+esc(s)+'</span>').join('')+'</div>':'')+
    (vars.length?'<h3 class="ro-h">Varieties grown here</h3><div class="vt2-g">'+(K.vars||[]).map(id=>varTile(id,false)).join('')+'</div>':'')+
    (typeof tipCard==='function'?tipCard(K.fact):'')+
  '</div>'}
function openOrigin(k){const d=$('vd'),o=oInfo(k);if(!o)return;BFROM=k;const list=BEANS.filter(b=>b.origin===k).sort((a,c)=>beanDay(c).localeCompare(beanDay(a))||c.ts-a.ts);
  const bags=list.reduce((a,b)=>a+buys(b),0),first=list.length?list.map(beanFirst).sort()[0]:'',R=REG[o.reg],rated=list.filter(b=>b.rating),avg=rated.length?rated.reduce((a,b)=>a+b.rating,0)/rated.length:0;
    // The origin's page: a band in its region's colour with the flag drawn large, what you've had from there as tiles,
  // then the coffees, and the map.
  const since=first?new Date(first+'T12:00').toLocaleDateString(undefined,{month:'short',year:'numeric'}):'';
  // The stamp's page, as a roastery's: a band in the region's colour with its landscape (the season's with Seasons on),
  // the stamp on a round plate breaking out of it, the country with its flag and region; a ticket of coffees, bags,
  // since and average; your coffees from there as cards; and the map in the dock.
  const col=R?R.color:'#4F8A74',half=v=>String(Math.round(v*2)/2).replace('.5','½'),tk=(v,l)=>'<span><b>'+v+'</b><small>'+l+'</small></span>',sep='<i aria-hidden="true"></i>';
  const cf=(b,i)=>{const P=b.process&&PROCESSES[b.process];
    return '<div class="ro-cw"><button type="button" class="crow rcf2" data-bean="'+b.id+'" style="--rc:'+col+';--i:'+Math.min(i,12)+'"><span class="rcf2-top'+(b.img?' ph':'')+'" aria-hidden="true">'+beanPic(b,'card')+(b.rating?'<span class="rcf2-rt">'+beanSVG+half(b.rating)+'</span>':'')+'</span>'+
      '<span class="rcf2-tx"><b>'+esc(beanTitle(b))+'</b>'+
      // Who roasted it, then how it was made (process · variety), as the roastery's cards show where from and how made.
      (b.roaster?'<span class="rcf2-o"><span>'+esc(b.roaster)+'</span></span>':'')+(()=>{const v=b.variety&&b.variety!=='arabica'&&typeof vName==='function'?vName(b.variety):'',pm=[P?P.name.replace(/\s*\(.*\)$/,''):'',v].filter(Boolean).join(' · ');return pm?'<span class="rcf2-p">'+esc(pm)+'</span>':''})()+'</span></button></div>'};
  $('vd-in').innerHTML='<div class="vd-head bd-full ro-full og2-head" style="--rc:'+col+'"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button></div>'+
    '<div class="vd-body">'+
      '<div class="ro-hero og-hero" style="--rc:'+col+'">'+bnBand({origin:k,base:'ro-band og-band',tag:'div'})+''+
        '<span class="ro-pbtn og-plate"><img alt="" data-stamp="'+k+'" src="'+(STAMPS.get(k)||STAMP_WAIT)+'">'+(k!=='blend'?'<span class="og-flag" aria-hidden="true">'+flagOf(k)+'</span>':'')+'</span>'+
        '<h2 id="vd-title" class="ro-name">'+esc(originName(k))+'</h2>'+
        '<span class="ro-home og-reg">'+(k==='blend'?BLEND_O.flag:(o.reg&&typeof contIcon==='function'&&contIcon(o.reg))||flagOf(k))+'<span>'+(R?esc(R.name):k==='blend'?'Blends':'Origin')+'</span></span></div>'+
      (list.length?'<div class="ro-tix og-tix" role="group" aria-label="From '+esc(originName(k))+'">'+tk(list.length,list.length===1?'Coffee':'Coffees')+sep+tk(bags,bags===1?'Bag':'Bags')+sep+tk(first?first.slice(0,4):'–',first?'Since '+new Date(first+'T12:00').toLocaleDateString(undefined,{month:'short'}):'Since')+(avg?sep+tk(half(avg),'Average'):'')+'</div>':'')+
      (list.length?'<h3 class="ro-h">Your coffees from here</h3>':'')+'<div class="ro-cl2 ro-cg og-list">'+list.map(cf).join('')+'</div>'+ogKnow(k,col)+
      (k==='blend'?'':'<div class="bd-dock ro-dock og-dock" style="--rc:'+col+'"><button type="button" class="bd-dk-d" id="og-share" aria-label="Share this origin" title="Share"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4 M8 8l4-4 4 4 M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg></button><button type="button" class="bd-dk-b" id="og-map"><i aria-hidden="true">'+SXI.map+'</i><span class="dk-tx"><b>See it on the map</b><small>'+esc(originName(k))+(R?' · '+esc(R.name):'')+'</small></span>'+(o.reg&&typeof contIcon==='function'&&contIcon(o.reg)?'<span class="dk-art" aria-hidden="true">'+contIcon(o.reg)+'</span>':'')+'</button></div>')+
    '</div>';
  if(typeof fillStamps==='function')fillStamps($('vd-in'));if(typeof seasonDeck==='function')seasonDeck($('vd'));
  hydrateImgs($('vd-in'));$('vd-in').onclick=e=>{if(!$('vd-in').querySelector('.og-list'))return;const r=e.target.closest('#vd-in [data-bean]');if(r){BFROM=k;openBean(r.dataset.bean);return}if(e.target.closest('#og-share')&&typeof openShare==='function'&&typeof originDoc==='function'){openShare(originDoc(k));return}if(e.target.closest('#og-map')){d.close();goTab('map');setTimeout(()=>{try{selectOrigin(k,true)}catch(x){}},350)}};
  $('vd-x').onclick=()=>d.close();showDlg(d);d.scrollTop=0}
// Your cups against the bag: every note you tasted across this coffee's brews as a small wheel, the bag's notes each
// marked found (you tasted it), close (you tasted something next to it on the wheel) or not yet, and what else you
// keep finding that the bag doesn't say.
function cupsVsBag(b){if(typeof LOG==='undefined'||typeof flOf!=='function'||typeof FW==='undefined')return'';
  const brews=LOG.filter(l=>l&&((l.snap&&l.snap.bean&&l.snap.bean.id===b.id)||l.beanId===b.id)&&flOf(l).length);if(!brews.length)return'';
  const sc=new Map();brews.forEach(l=>flOf(l).forEach(([id,v])=>{if(FW.byId[id])sc.set(id,(sc.get(id)||0)+v)}));if(!sc.size)return'';
  const max=Math.max(...sc.values()),fl=[...sc].sort((a,c)=>c[1]-a[1]).map(([id,v])=>[id,Math.max(1,Math.ceil(3*v/max))]);
  const grp=id=>{const n=FW.byId[id];return n?(n.path[1]||n.path[0]||{}).n:''},tg=new Set(fl.map(([id])=>grp(id)));
  const bag=b.flavours?tnSplit(b.flavours):[],bl=bag.map(w=>{const L=tnLeaf(w);return{w,L,st:L&&sc.has(L.id)?'hit':L&&FW.byId[L.id]&&tg.has(grp(L.id))?'near':'miss'}});
  const bIds=new Set(bl.filter(x=>x.L).map(x=>x.L.id)),bG=new Set(bl.filter(x=>x.L&&FW.byId[x.L.id]).map(x=>grp(x.L.id)));
  const extra=fl.filter(([id])=>!bIds.has(id)&&!bG.has(grp(id))).slice(0,4),hits=bl.filter(x=>x.st!=='miss').length;
  const mark={hit:['✓','Found'],near:['≈','Close'],miss:['○','Not yet']};
  return '<h3>Your cups vs the bag</h3><div class="cvb"><div class="cvb-top"><span class="cvb-w">'+fwStatic(fl)+'</span><span class="cvb-h"><small>From '+brews.length+' brew'+(brews.length===1?'':'s')+'</small>'+
      (bag.length?'<b>'+hits+' of '+bag.length+' on the bag</b><span>'+(hits===bag.length?'You taste everything it promises.':hits?'You’re finding most of it.':'Not tasted yet: try a little finer or hotter.')+'</span>':'<b>'+sc.size+' note'+(sc.size===1?'':'s')+' tasted</b><span>The bag lists none to compare.</span>')+'</span></div>'+
    (bag.length?'<div class="cvb-l"><small>On the bag</small><div class="chips">'+bl.map(x=>'<span class="chip npill cvb-'+x.st+'" title="'+mark[x.st][1]+'">'+npD(tnColor(x.w))+esc(npCap(x.w))+'<em aria-label="'+mark[x.st][1]+'">'+mark[x.st][0]+'</em></span>').join('')+'</div></div>':'')+
    (extra.length?'<div class="cvb-l"><small>Also in your cup</small><div class="chips">'+flChips(extra)+'</div></div>':'')+'</div>'}
// The coffee's honours under its name, in one card: its place in the year's top five inside a laurel in the medal's
// colour, and its rating over a row of five beans with how many brews it comes from.
const LAUREL=(()=>{const R=25,cx=40,cy=31,P=(t,r)=>[cx+r*Math.cos(t*Math.PI/180),cy+r*Math.sin(t*Math.PI/180)],f=n=>n.toFixed(1);let l='';
  const leaf=(t,d,rx,ry)=>{const [x,y]=P(t,R),a=t+d,ax=x+rx*.95*Math.cos(a*Math.PI/180),ay=y+rx*.95*Math.sin(a*Math.PI/180);
    l+='<ellipse cx="'+f(ax)+'" cy="'+f(ay)+'" rx="'+rx+'" ry="'+ry+'" transform="rotate('+f(a)+' '+f(ax)+' '+f(ay)+')"/>'};
  for(let i=0;i<7;i++){const t=122+i*16;leaf(t,48,5.4,2.1);if(i<6)leaf(t+6,132,4.2,1.7)}leaf(230,90,5,2)
  const [x0,y0]=P(108,R),[x1,y1]=P(230,R),side='<path d="M'+f(x0)+' '+f(y0)+'A'+R+' '+R+' 0 0 1 '+f(x1)+' '+f(y1)+'" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><g fill="currentColor">'+l+'</g>';
  return '<svg class="hon-lr" viewBox="0 0 80 64" aria-hidden="true"><g>'+side+'</g><g transform="matrix(-1 0 0 1 80 0)">'+side+'</g></svg>'})();
function bpHonours(b,rk,n){if(!rk&&!b.rating)return '';const ORD=['','1st','2nd','3rd','4th','5th'];
  const rkC=rk?'<div class="hon hon-rk" style="--m:'+(rk<4?MEDAL[rk]:'var(--accent)')+'" role="img" aria-label="'+esc(placeShort(rk,beanYear(b)))+'"><span class="hon-w">'+LAUREL+'<b>'+ORD[rk]+'</b></span><small>Top 5 · '+esc(String(beanYear(b)))+'</small></div>':'';
  const bn='<span>'+beanSVG.repeat(5)+'</span>',rtC=b.rating?'<div class="hon hon-rt" role="img" aria-label="Rated '+b.rating+' of 5"><b>'+String(b.rating).replace('.5','½')+'</b><span class="hon-bn" style="--p:'+(b.rating/5*100)+'%">'+bn+bn+'</span></div>':'';
  return '<div class="bp-hon'+(rkC&&rtC?' two':'')+'">'+rkC+(rkC&&rtC?'<i class="hon-dv" aria-hidden="true"></i>':'')+rtC+'</div>'}
function openBean(id,write){const b=beanById(id);if(!b)return;if(write){openBeanDiary(id,true);return}$('vd').dataset.bean=b.id;
  // To the top before the page is drawn: scrolling after it forced the whole new page to be laid out at once.
  if(!write&&$('vd').scrollTop)$('vd').scrollTop=0;const d=$('vd'),rk=beanRank(b),P=b.process&&PROCESSES[b.process],ls=beanLogStats(b),f=b.shelf&&fresh(b);
  const cal=b.cal&&calById(b.cal.id);
  const fmt=s=>s?new Date(s+'T12:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'';
  // The coffee's tiles: where it's from, then its process and roast side by side, then the rest.
  const XORD=k=>/^(Origin|Blend of)$/.test(k)?0:k==='Process'?1:k==='Roast'?2:3;
  const kv=[isBlend(b)?['Blend of',blendParts(b).map(x=>flagOf(x.o)+' '+originName(x.o)+(x.r?' ('+x.r+')':'')+blendPct(x)).join(', ')||'Several origins']:['Origin',b.origin?originName(b.origin):''],['Process',P?P.name.replace(/\s*\(.*\)$/,''):''],[b.vars?'Varieties':'Variety',b.variety?varsName(b):''],['Roast',b.roast?b.roast[0].toUpperCase()+b.roast.slice(1):''],['Roasted',fmt(b.roastDate)],['Tried',b.tried?fmt(b.tried):'Not yet'],...(cal?[['Advent','Door '+b.cal.d,calName(cal)]]:[]),['Brewed',ls?ls.n+' time'+(ls.n===1?'':'s'):'']].filter(x=>x[1]);
  const st={mom:'note',ph:null};const g=gramsLeft(b),dose=Math.round(beanDose(b));

  const from=BFROM&&BFROM===b.origin?BFROM:null,calBack=cal&&ADVFROM===cal.id,roBack=!from&&!calBack&&RFROM&&roKey(RFROM.name)===roKey(b.roaster)?RFROM:null;
  // The status in the pinned header and as the eyebrow on the photo's card.
  const status=rk?placeShort(rk,beanYear(b)):beanMention(b)?'Mentioned in '+beanYear(b):b.shelf?'Drinking now':'Your coffees';
  const bb=typeof bestBrewFor==='function'?bestBrewFor(b.id):null,nBrews=beanBrews(b).length,cl=cupsLeft(b);
  // Two of its facts as icon tiles on the photo's card, as on a café's menu board: how it was processed and its variety.
  const capTiles=[['Process',P?shortName(P.name.replace(/\s*\(.*\)$/,'')):''],['Variety',b.variety?(b.vars?varsName(b):VBY&&VBY[b.variety]?shortName(VBY[b.variety].name):''):'']].filter(x=>x[1]).map(([k,v])=>{const m=tileKey(k,v);
    return '<span class="bd-ct"><i aria-hidden="true">'+tileSV(m)+'</i><small>'+esc(v.length>11?v.slice(0,10)+'…':v)+'</small></span>'}).join('');
  $('vd-in').innerHTML='<div class="vd-head has-photo bd-full" style="--rc:'+regCol(b.origin)+';--c:'+(rk?MEDAL[rk]:'var(--cherry)')+'"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button>'+(calBack?'<button type="button" class="vd-back adv-back" id="bd-advback">‹ Calendar</button>':from?'<button type="button" class="vd-back" id="vd-back">‹ '+esc(originName(from))+'</button>':roBack?'<button type="button" class="vd-back" id="bd-roback">‹ '+esc(roBack.name)+'</button>':'')+'<span class="vd-tools"><button type="button" class="vd-tool" id="bd-share" aria-label="Share this coffee" title="Share">'+SXI.share+'</button><button type="button" class="vd-tool" id="bd-edit" aria-label="Edit this coffee" title="Edit">'+SXI.pencil+'</button>'+(BEANS.length>1?'<button type="button" class="vd-tool" id="bd-cmp" aria-label="Compare with another coffee" title="Compare">'+bIc('cmp').replace('<svg ','<svg class="sxi" ')+'</button>':'')+'</span><span class="pill"><i style="background:'+(rk?MEDAL[rk]:'var(--cherry)')+'"></i>'+status+'</span><h2 id="vd-title">'+esc(beanTitle(b))+'</h2>'+
    // Once the big photo has scrolled away, a small one shows in the pinned header (driven by the scroll itself).
    '<span class="bd-mini" aria-hidden="true">'+beanPic(b,'card')+'</span><b class="bd-mtitle" aria-hidden="true">'+esc(beanTitle(b))+'</b></div>'+
    // The photo, full width, with a frosted card at its foot: what it is, who roasted it, how you rate it, and two of
    // its facts as icon tiles.
    // With a photo of the bag, the photo itself is the top of the page, full width (the plate steps aside).
    '<div class="vd-body"><div class="bd-hero full bp-hero'+(bnMode(bnBeanCtx(b)).m==='photo'?' has-ph':'')+'" style="--rc:'+regCol(b.origin)+'">'+bnBand(bnBeanCtx(b))+'<span class="bp-plate">'+beanPic(b,'hero')+'</span>'+
      // Around the plate: its place in the year as a medal with ribbon tails on the left, your rating as a gold seal on the
      // right, each tilted a touch, like stickers on a bag.
      '<div class="bd-cap"><span class="bd-capt"><em class="bd-eye">'+status+'</em><b aria-hidden="true">'+esc(beanTitle(b))+'</b><small>'+(b.roaster?'<button type="button" class="bd-caprl" id="bd-ro"><span class="bd-romk" aria-hidden="true">'+roPlate(b.roaster)+'</span>'+esc(b.roaster)+'<span aria-hidden="true"> ›</span></button>':'')+'</small>'+
      (b.rating?'<span class="bd-caprate">'+beanSVG+'<b>'+String(b.rating).replace('.5','½')+'</b><small>'+(nBrews?'from '+nBrews+' brew'+(nBrews===1?'':'s'):rateWord(b.rating))+'</small></span>':'')+'</span>'+
      (capTiles?'<span class="bd-cts">'+capTiles+'</span>':'')+'</div>'+bpHonours(b,rk,nBrews)+'</div>'+
    // The bag in three ring tiles, as on the Brew and recipe pages: days off roast (its ring how far through its window),
    // grams left and cups left (their rings how much of the bag is left).
    (b.shelf?(()=>{const ic=d=>'<i aria-hidden="true">'+d+'</i>',fr=x=>Math.max(0,Math.min(1,x)),full=b.bag>0?Math.floor(b.bag/beanDose(b)):null,
      t=[f?[SXI.clock,String(f.d)+'\u2009'+(f.d===1?'day':'days'),'Off roast',fr(f.d/(f.w[2]||35)),'','']:null,g!=null?[SXI.cup,String(g)+'\u2009g','Left',b.bag>0?fr(g/b.bag):1,b.bag>0?'of '+b.bag+' g':'','']:null,
].filter(Boolean);
      return t.length?'<div class="rps-grid bp-rings n'+t.length+'" role="group" aria-label="The bag">'+t.map(([d,v,k,q,sub,c])=>'<div class="rps '+(c||'')+'"><span class="rps-g" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" class="gt"/><circle cx="20" cy="20" r="17" class="ga" pathLength="100" stroke-dasharray="'+Math.round(q*100)+' 100" transform="rotate(-90 20 20)"/></svg>'+ic(d)+'</span><b>'+esc(v).replace(/\u2009(\S+)$/,'<em>$1</em>')+'</b><small>'+esc(k)+'</small>'+(sub?'<em class="rps-sub">'+esc(sub)+'</em>':'')+'</div>').join('')+'</div>':''})():'')+
    // How fresh it is: a dial with the stages round it and the day in the middle, the stage and what to do beside it.
    // How fresh it is: its stage as a coloured pill (and the freezer as a round button), its window drawn as a line
    // from roast to tired with today marked on it, what to do in a tip row, and when it was roasted.
    (b.shelf?(f?(()=>{const [w0,w1,w2]=f.w,end=Math.max(w2+15,f.d+3),pc=x=>(Math.min(x,end)/end*100).toFixed(1),
        ic=d=>'<i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+d+'"/></svg></i>';
      return '<div class="bd-fresh bd-f fr2 f-'+f.k+(f.fz?' frz':'')+'"><div class="bd-fh"><span class="fr2-st"><i aria-hidden="true">'+(f.fz?SXI.flake:SXI.bean)+'</i><b>'+esc(f.label)+'</b></span><span class="fr2-day">Day '+f.d+'</span>'+
        '<button type="button" class="ib sm bd-frz" id="bd-frz" aria-pressed="'+f.fz+'" aria-label="'+(f.fz?'Take it out of the freezer':'Put it in the freezer')+'" title="'+(f.fz?'Take it out of the freezer':'Put it in the freezer')+'">'+SXI.flake+'</button></div>'+
        '<div class="fr2-line" role="img" aria-label="Best from day '+w0+' to '+w1+', still lovely to day '+w2+'; today is day '+f.d+'"><span class="fr2-bar">'+
          '<i class="s-rest" style="width:'+pc(w0)+'%"></i><i class="s-peak" style="width:'+(pc(w1)-pc(w0)).toFixed(1)+'%"></i><i class="s-good" style="width:'+(pc(w2)-pc(w1)).toFixed(1)+'%"></i><i class="s-fade"></i></span>'+
          (()=>{const x=Math.min(97,Math.max(3,+pc(f.d)));return '<b class="fr2-now" style="left:'+x+'%"></b><span class="fr2-today" aria-hidden="true" style="left:'+x+'%;transform:translateX('+(x<14?'-14px':x>86?'calc(-100% + 14px)':'-50%')+')">Today</span>'})()+'<span class="fr2-tk"><em style="left:'+((+pc(w0)+ +pc(w1))/2).toFixed(1)+'%">Peak</em><em style="left:'+((+pc(w1)+ +pc(w2))/2).toFixed(1)+'%">Lovely</em></span></div>'+
        // How long it has been frozen sits with the other facts, as a chip (a row of its own pushed the page down when
        // you froze the bag).
        '<div class="bd-fw fr2-chips">'+(b.frz?(n=>'<span class="fr2-chip fr2-fz"><i aria-hidden="true">'+SXI.flake+'</i>'+(n<1?'Frozen today':'Frozen '+n+' day'+(n===1?'':'s'))+'</span>')(frozenDays(b)):'')+freshChips(f)+'</div></div>'})()
      :'<label class="bd-addrd"><span><b>When was it roasted?</b><small>Add the date on the bag to see how fresh it is.</small></span><input type="date" id="bd-rd" class="dateinp" max="'+todayISO()+'" aria-label="Roast date"></label>')+
      // The bag, in the bold panel: what's left and about how many cups.
      // The bag drawn, filled to what's left; beside it the grams, a row of cups (one bean per cup left, the cups
      // already brewed faint) and a pill to set what's left.
      '<div class="bd-bagp pop">'+(g!=null?(()=>{const full=b.bag>0?Math.max(1,Math.round(b.bag/beanDose(b))):Math.max(cl||0,1),lv=b.bag>0?Math.max(0,Math.min(1,g/b.bag)):1,n=Math.min(full,24),on=Math.round(n*(b.bag>0?g/b.bag:1));
        // The tiles above say what's left; this card is the bag itself: drawn filled to its level (the beans in it), how
        // full it is, what you've brewed from it, and a cup for each brew it holds (the ones brewed already hollow).
        const used=b.bag>0?Math.max(0,b.bag-g):null,pct=Math.round(lv*100),bx=[];
        // The bag as a stand-up pouch: its sealed top, the round degassing valve, and a window showing the beans at the
        // level left (a few beans drawn in it, each with its crease).
        const wy=36,wh=34,top=wy+wh-lv*wh;
        for(let k=0;k<10;k++){const x=19+(k%4)*7.4+((k/4|0)%2)*3.4,y=top+5+(k/4|0)*8.2;if(y<wy+wh+2&&lv>0)bx.push('<g transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+(k*41%70-35)+')"><ellipse rx="3.4" ry="4.6"/><path d="M0.2 -4.4C-1.4 -1.8 1.4 0.4 -0.2 4.4"/></g>')}
        return '<div class="bd-bagt bag2"><span class="bg2-art bg3" aria-hidden="true"><svg viewBox="0 0 60 80"><defs><clipPath id="bg3w"><rect x="15" y="'+wy+'" width="30" height="'+wh+'" rx="9"/></clipPath></defs>'+
          '<path class="bg3-b" d="M11 16h38c2.2 0 3.6 1.6 3.7 3.8L55 71a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5l2.3-51.2C7.4 17.6 8.8 16 11 16z"/>'+
          '<rect class="bg3-s" x="8" y="6" width="44" height="13" rx="4"/><path class="bg3-n" d="M12 12.5h36"/>'+
          '<circle class="bg3-v" cx="30" cy="27.5" r="3.6"/><circle class="bg3-vi" cx="30" cy="27.5" r="1.4"/>'+
          '<rect class="bg3-w" x="15" y="'+wy+'" width="30" height="'+wh+'" rx="9"/><g clip-path="url(#bg3w)"><rect class="bg3-f" x="10" y="'+top.toFixed(1)+'" width="40" height="40"/><g class="bg3-bn">'+bx.join('')+'</g></g>'+
          '<path class="bg3-g" d="M9 71.5c7 2.6 35 2.6 42 0"/></svg></span>'+
          '<span class="bg2-tx"><small>The bag</small><b>'+pct+'<em>%</em></b><span class="bg2-of">'+(used?'left of '+b.bag+' g':'full · not opened yet')+'</span></span>'+
          // Under it, the bag's level as a bar, then what's gone into your cups and its size side by side, and the way to set
          // what's left as a full-width pill.
          '<span class="bg2-bar" aria-hidden="true"><i style="width:'+pct+'%"></i></span>'+
          // The numbers as the app's fact tiles (each its icon on a disc), and the way to set what's left as the app's main
          // button: its icon on an accent disc, what it does and how, and an arrow.
          '<span class="bg2-st"><span><i aria-hidden="true">'+SXI.cup+'</i><span><small>Brewed</small><b>'+(used!=null?gfmt(used)+' g':'–')+'</b></span></span><span><i aria-hidden="true">'+SXI.bag+'</i><span><small>Bag</small><b>'+(b.bag?b.bag+' g':'–')+'</b></span></span></span>'+
          '<button type="button" class="bg2-set" id="bd-left" aria-label="Set what’s left"><i aria-hidden="true">'+SXI.pencil+'</i><span class="bg2-sx"><b>Set what’s left</b></span><span class="bg2-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span></button></div>'})()
        :'<p class="bd-bagt0">Add the bag size in Edit to see what’s left as you brew.</p>')+'</div>'
     :'')+
    // The coffee: its facts as tiles, two to a row.
    (kv.length?'<h3 class="bd-sh">The coffee</h3>'+factCard(((f=>f.length%2&&kv.find(x=>x[0]==='Roasted')?[...f,kv.find(x=>x[0]==='Roasted')]:f.length%2&&kv.find(x=>x[0]==='Brewed')?[...f,kv.find(x=>x[0]==='Brewed')]:f)(kv.filter(([k])=>/^(Origin|Blend of|Process|Variet|Roast$|Advent)/.test(k)).map((x,i)=>[x,i]).sort((p,q)=>XORD(p[0][0])-XORD(q[0][0])||p[1]-q[1]).map(x=>x[0]))).map(([k,v,sub])=>{const m=tileKey(k,v);return [k==='Origin'&&b.origin&&flagOf(b.origin)?flagIc(b.origin):tileSV(m),k,esc(v)+(sub?'<span class="bf-sub">'+esc(sub)+'</span>':''),m&&m[1]]}),{cls:'bd-tiles',pat:1}):'')+
    // Your best brew of it, in the bold panel: the grind, heat and ratio to go back to.
    (bb&&GRINDERS[bb.g]?(()=>{const gl=gLabel(bb.g,bb.set),gn=GRINDERS[bb.g].name,num=gl.replace(gn,'').trim()||gl;
      // A card like the page's others: a trophy and the stars at the top, the three settings as icon tiles, and the
      // recipe and brewer as chips at the foot.
      const ch=(ic,t)=>'<span class="bb2-chip"><i aria-hidden="true">'+ic+'</i>'+esc(t)+'</span>',br=BREWERS[bb.brewer];
      const tile=(ic,v,k)=>'<span class="bb2-t"><i aria-hidden="true">'+ic+'</i><b>'+v+'</b><small>'+esc(k)+'</small></span>';
      return '<div class="bd-best bb2" role="group" aria-label="Your best brew"><div class="bb2-h"><span class="bb2-ic" aria-hidden="true">'+SXI.trophy+'</span><span class="bb2-ht"><b>Your best brew</b>'+(bb.at?'<small>'+esc(dshort(bb.at))+'</small>':'')+'</span>'+
        '<span class="bb2-st" aria-label="'+bb.stars+' stars">'+SXI.star+'<b>'+bb.stars+'</b></span></div>'+
        '<div class="bb2-g">'+tile(SXI.gauge,esc(num),shortName(gn))+(bb.temp?tile(SXI.thermo,bb.temp+'°','Heat'):'')+(bb.ra?tile(SXI.drop,'1:'+(+bb.ra.toFixed(1)),'Ratio'):'')+'</div>'+
        ((bb.rec||br)?'<div class="bb2-f">'+(bb.rec?ch(SXI.bookmark,bb.rec):'')+(br?ch(SXI.cup,br.name):'')+'</div>':'')+'</div>'})():'')+
    (cupsVsBag(b)||(b.flavours?'<h3 class="bd-sh">Tasting notes</h3><div class="vx-nc og-nc bd-nc">'+tnSplit(b.flavours).map(oiNote).join('')+'</div>':''))+
    (b.notes?'<h3 class="bd-sh">Your notes</h3><p class="bd-notes">'+esc(b.notes)+'</p>':'')+
    // The rest, quietly at the foot: times bought (and buying it again), a recipe from it, the widget, removing it.
    // The rest, as one list: each row an icon on its own tile, what it is, and its control on the right.
    // The rest: the bag's two counters as frosted tiles (cups brewed off it, times bought), then what you can do with it
    // as small tiles two to a row, its earlier bags, and Remove quietly at the end.
    '<h3 class="bd-sh">More</h3><div class="bd-more bm2">'+
    // Each as the app's dock: an espresso capsule holding a cream pill (icon on a caramel disc, what it is, the figure),
    // with its round buttons on the dark part (less, more in honey, and the tick in caramel).
    (b.shelf&&g!=null?'<div class="bm-dock bd-cupr"><button type="button" class="bm-r" id="bd-cm" aria-label="Less coffee">−</button><span class="bm-p"><i class="bm-i" aria-hidden="true">'+SXI.cup+'</i><span class="bm-tx"><b>Brewed<span class="bm-x"> a cup</span></b><small><b id="bd-cg">'+dose+' g</b><span class="bm-x"> off the bag</span></small></span></span>'+
      '<button type="button" class="bm-r bm-hy" id="bd-cp" aria-label="More coffee">+</button>'+ib('ok','id="bd-cup"','Take it off the bag','main sm bm-ok')+'</div>':'')+
    '<div class="bm-dock bd-buys"><button type="button" class="bm-r" id="bd-bm" aria-label="One less time bought"'+(b.prior?'':' disabled')+'>−</button><span class="bm-p"><i class="bm-i" aria-hidden="true">'+SXI.bag+'</i><span class="bm-tx bd-bt"><b>Bought '+(buys(b)===1?'once':buys(b)+' times')+'</b></span></span>'+
      '<output id="bd-bn" class="bm-sr" aria-live="polite">'+buys(b)+'</output><button type="button" class="bm-r bm-hy" id="bd-bp" aria-label="One more time bought">+</button></div>'+
    '<div class="bm-acts">'+
      (b.shelf?'<button type="button" class="bm-a" id="bd-done"><i aria-hidden="true">'+SXI.flag+'</i><span>Finish the bag</span></button>':'<button type="button" class="bm-a" id="bd-rbopen" aria-expanded="false"><i aria-hidden="true">'+SXI.bag+'</i><span>Bought again</span></button>'+'<button type="button" class="bm-a" id="bd-shelf"><i aria-hidden="true">'+SXI.repeat+'</i><span>Back on the shelf</span></button>')+
      '<button type="button" class="bm-a" id="bd-mkrec"><i aria-hidden="true">'+SXI.bookmark+'</i><span>New recipe</span></button>'+
      (grindMem(b.id)?'<button type="button" class="bm-a" id="bd-greset"><i aria-hidden="true">'+SXI.gauge+'</i><span>Reset grind</span></button>':'')+
      (plugin('Widget')&&b.shelf?'<button type="button" class="bm-a bd-wpin" id="bd-wpin" aria-pressed="'+(wPinned()===b.id)+'" title="Keep this coffee on the Drinking now widget"><i aria-hidden="true">'+SXI.phone+'</i><span>'+(wPinned()===b.id?'Unpin from widget':'Pin to widget')+'</span></button>':'')+
    '</div>'+
    (b.shelf?'':'<div class="bd-rbform" id="bd-rbform" hidden><div class="two"><div class="field"><label for="bd-rb-rd">New roast date</label><input type="date" id="bd-rb-rd" max="'+todayISO()+'"></div>'+
      '<div class="field"><label for="bd-rb-g">Bag size (g)</label><input type="number" id="bd-rb-g" inputmode="numeric" min="50" max="5000" step="10" value="'+(b.bag||'')+'" placeholder="250"></div></div>'+
      pbtn('plus','id="bd-rebuy"','Add the new bag','main')+'</div>')+
    // Earlier bags as small cards in one swiped row, newest first: which bag, its size, when it was roasted, how long it
    // lasted and when it was finished.
    (b.bags&&b.bags.length?'<div class="bm-bags2"><h3 class="bd-sh bmb-h">Earlier bags <small>'+b.bags.length+'</small></h3><div class="bmb-row" tabindex="0" aria-label="Earlier bags">'+b.bags.slice().reverse().map((x,i)=>{const n=b.bags.length-i,o=ordinal(n),d=x.on&&x.off?Math.max(0,Math.round((Date.parse(x.off)-Date.parse(x.on))/864e5)):null;
      return '<article class="bmb-c"><i class="bmb-i" aria-hidden="true">'+SXI.bag+'</i><b class="bmb-n">'+esc(o.replace(/\D+$/,''))+'<sup>'+esc(o.replace(/^\d+/,''))+'</sup></b><span class="bmb-l">bag'+(x.g?' · '+x.g+' g':'')+'</span>'+
        '<dl>'+(x.rd?'<div><dt>Roasted</dt><dd>'+esc(fmtD(x.rd))+'</dd></div>':'')+(d!=null?'<div><dt>Lasted</dt><dd>'+d+(d===1?' day':' days')+'</dd></div>':'')+(x.off?'<div><dt>Finished</dt><dd>'+esc(fmtD(x.off))+'</dd></div>':'')+'</dl></article>'}).join('')+'</div></div>':'')+
    '<button type="button" class="bm-del bd-rdel" id="bd-del" aria-label="Remove from the gallery">'+SXI.trash+'<span>Remove this coffee</span></button></div>'+
    // Pinned to the foot: its diary, how many cups, and Brew it.
    '<div class="bd-dock"><button type="button" class="bd-dk-d" id="bd-diary" aria-label="Its diary" title="Diary">'+SXI.book+'</button>'+
      '<button type="button" class="bd-dk-b" id="bd-brew"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8.5 5.8v12.4L18.5 12z"/></svg></i><span class="dk-tx"><b>Brew it</b><small>'+esc((BREWERS[S.brewer]||{}).name||'Your brewer')+(bestBrewFor(b.id,S.brewer)?' · your best brew':'')+'</small></span><span class="dk-art" aria-hidden="true">'+brewArt(S.brewer)+'</span></button></div></div>';
  // The Origin tile carries its region's scene, as the Brew page's region tile does.
  {const t=[...$('vd-in').querySelectorAll('.bfacts .bf')].find(x=>/^\s*(Origin|Blend of)/.test(x.textContent)&&!x.closest('.bp-rings'));if(t&&b.origin){t.removeAttribute('data-pat');t.classList.add('bf-reg');t.style.setProperty('--rc',regCol(b.origin));t.insertAdjacentHTML('beforeend','<span class="bf-ground" aria-hidden="true"><svg viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 60V40c70-12 140-6 210-14s130-8 190-2v36z" fill="currentColor" opacity=".35"/><path d="M0 60V50c90-8 190-4 280-10s90-2 120-4v24z" fill="currentColor" opacity=".6"/></svg></span>'+bpScene(b.origin,'bf-scene'))}}
  // With Seasons the dark top carries the season's scene too.
  try{if(typeof seasonDeck==='function')seasonDeck($('vd'))}catch(e){}
  hydrateImgs($('vd-in'));
  if($('bd-wpin'))$('bd-wpin').onclick=()=>{const on=wPinned()!==b.id;try{on?localStorage.setItem('bb-wbean',b.id):localStorage.removeItem('bb-wbean')}catch(e){}updWidget();
    $('bd-wpin').lastChild.textContent=on?'Unpin from widget':'Pin to widget';$('bd-wpin').setAttribute('aria-pressed',on);toast(on?'Drinking now shows '+beanTitle(b):'Drinking now shows the coffee you brewed last')};
  // A change made on the page (freeze, a cup off the bag, the roast date…) redraws it where you were, not at the top.
  const refresh=(msg)=>{const d=$('vd'),y=d.scrollTop;saveBeans();checkTrophies();renderBeans();openBean(b.id);d.scrollTop=y;requestAnimationFrame(()=>{d.scrollTop=y});if(msg)toast(msg)};
  if($('bd-rd'))$('bd-rd').onchange=e=>{const v=e.target.value;if(!/^\d{4}-\d\d-\d\d$/.test(v)||v>todayISO())return;b.roastDate=v;refresh('Roast date added')};
  $('bd-edit').onclick=()=>{if(calBack)ADVRET=cal.id;openBeanEditor(b)};
  $('bd-mkrec').onclick=()=>openMakeRecipe(b.id);if($('bd-cmp'))$('bd-cmp').onclick=()=>openBeanCmpPick(b.id);
  $('bd-share').onclick=()=>openShare(beanDoc(b));
  // Forget what the Brew page remembers for this coffee (the saved suggestion and its last brew's grind): the next brew
  // starts from the recipe again, and brews after this one are remembered as before.
  if($('bd-greset'))$('bd-greset').onclick=()=>{const prev=DIALNEXT[b.id];DIALNEXT[b.id]={reset:Date.now()};save('bb-dialnext',DIALNEXT);$('bd-greset').remove();
    undoToast('Grind reset for this coffee',()=>{if(prev)DIALNEXT[b.id]=prev;else delete DIALNEXT[b.id];save('bb-dialnext',DIALNEXT);if($('vd').open&&$('vd').dataset.bean===b.id)openBean(b.id)})};
  $('bd-brew').onclick=()=>{useBean(b);d.close();showTab('dial');
    if(!dialRec()){const t=techList(S.brewer)[0];if(t)S.rec=t[1]}if(dialRec())tune('Tuned for '+beanTitle(b));else{render();toast('Set up for '+beanTitle(b))}};
  // Tapping the chosen answer again clears it.
  // A cup brewed without logging it: you set the grams (it starts at your usual dose) and it comes off the bag.
  let cupG=dose;const cupShow=()=>{$('bd-cg').textContent=gfmt(cupG)+' g'};
  if($('bd-cm')){$('bd-cm').onclick=()=>{cupG=Math.max(1,cupG-1);cupShow()};$('bd-cp').onclick=()=>{cupG=Math.min(100,cupG+1);cupShow()}}
  if($('bd-cup'))$('bd-cup').onclick=()=>{setLeft(b,Math.max(0,(gramsLeft(b)||0)-cupG));refresh('Took '+gfmt(cupG)+' g off the bag')};
  bnFX($('vd').querySelector('.bp-hero>.bp-band'));
  if($('bd-left'))$('bd-left').onclick=()=>askSheet({title:'What’s left in the bag?',text:'Weigh the bag, or a good guess. Brews from here on come off this.',ok:'Save',input:{value:gramsLeft(b)??'',unit:'g',step:5,min:0,max:5000,label:'Grams left'}}).then(n=>{if(n==null)return;setLeft(b,n);refresh('Updated')});
  if($('bd-frz'))$('bd-frz').onclick=()=>{const f=b.frz=(b.frz||[]).slice(-11);if(isFrozen(b))f[f.length-1]=[f[f.length-1][0],todayISO()];else f.push([todayISO(),'']);refresh(isFrozen(b)?'In the freezer: its freshness is on hold':'Out of the freezer: its freshness counts again')};
  if($('bd-done'))$('bd-done').onclick=()=>{b.shelf=false;okBuzz();const ol=b.diary.find(e=>e.k==='opened'||e.k==='last');if(!ol||ol.k!=='last')b.diary.unshift(okEntry({k:'last',d:todayISO(),t:''}));refresh('Finished: it’s in the cabinet now. Add how it ended in its diary')};
  if($('bd-shelf'))$('bd-shelf').onclick=()=>{b.shelf=true;refresh('Back on the shelf')};
  if($('bd-rbopen'))$('bd-rbopen').onclick=e=>{const f=$('bd-rbform'),o=f.hidden;f.hidden=!o;e.currentTarget.setAttribute('aria-expanded',o);if(o)f.scrollIntoView({block:'nearest',behavior:RM()?'auto':'smooth'})};
  const setPrior=v=>{b.prior=Math.max(0,Math.min(99,v));saveBeans();checkTrophies();renderBeans();const n=buys(b);$('bd-bn').textContent=n;$('bd-bm').disabled=!b.prior;
    document.querySelector('.bd-bt b').textContent='Bought '+(n===1?'once':n+' times');};
  $('bd-bm').onclick=()=>setPrior((b.prior||0)-1);$('bd-bp').onclick=()=>setPrior((b.prior||0)+1);
  if($('bd-rebuy'))$('bd-rebuy').onclick=()=>{const rd=$('bd-rb-rd').value,g=+$('bd-rb-g').value;
    if(rd&&(!/^\d{4}-\d\d-\d\d$/.test(rd)||rd>todayISO())){toast('Pick a roast date that isn’t in the future');return}
    rebuyBean(b,rd,g>=50&&g<=5000?Math.round(g):0);refresh('New bag on the shelf: it’s in Drinking now')};
  $('bd-del').onclick=()=>{const inTop=inAnyTop(b.id);
    const i=BEANS.findIndex(x=>x.id===b.id);if(i<0)return;BEANS=BEANS.filter(x=>x.id!==b.id);saveBeans();d.close();renderBeans();
    undoToast('Removed “'+beanTitle(b)+'”',()=>{if(BEANS.some(x=>x.id===b.id))return;BEANS.splice(Math.min(i,BEANS.length),0,b);saveBeans();renderBeans()},
      ()=>{if(BEANS.some(x=>x.id===b.id))return;if(!inTop)BIMG.del(b.id);dropDiaryPhotos(b.diary||[])})};
  showDlg(d);$('vd-x').onclick=()=>d.close();if($('vd-back'))$('vd-back').onclick=()=>vdBack(()=>openOrigin(from));if($('bd-advback'))$('bd-advback').onclick=()=>vdBack(()=>openCal(cal.id,{back:b.cal.d}));if($('bd-roback'))$('bd-roback').onclick=()=>vdBack(()=>openRoaster(roBack.name,roBack.list));if($('bd-ro'))$('bd-ro').onclick=()=>openRoaster(b.roaster);
  // How many cups Brew it sets the Brew page up for (its dose times that), and the diary on its own page.
  // No cup count on the dock: the dial on Brew scales the recipe.
  $('bd-diary').onclick=()=>openBeanDiary(b.id)}

// A coffee's diary, a page of its own (back goes to the coffee): a moment, a few words and the day, then everything so far.
function openBeanDiary(id,focus){const b=beanById(id);if(!b)return;const d=$('vd'),st={mom:'note',ph:null};$('vd').dataset.bean=b.id;if(d.scrollTop)d.scrollTop=0;
  $('vd-in').innerHTML='<div class="vd-head"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><button type="button" class="vd-back" id="bd-dback">‹ '+esc(beanTitle(b))+'</button>'+
    '<span class="pill"><i style="background:var(--cherry)"></i>Diary</span><h2 id="vd-title">'+esc(beanTitle(b))+'</h2></div>'+
    '<div class="vd-body bd-diaryp"><h3 id="bd-dh" class="vh">Diary</h3>'+dwriteHTML('bd',st)+'<h3 class="bd-sh">This bag so far</h3><div id="bd-tl">'+timelineHTML(beanTimeline(b),false)+'</div></div>';
  hydrateImgs($('vd-in'));
  const refresh=msg=>{const d=$('vd'),y=d.scrollTop;saveBeans();checkTrophies();renderBeans();openBeanDiary(b.id);d.scrollTop=y;requestAnimationFrame(()=>{d.scrollTop=y});if(msg)toast(msg)};
  wireDwrite('bd',st,()=>b,(_,msg)=>refresh(msg));
  $('bd-tl').onclick=e=>{const x=e.target.closest('[data-deldiary]');if(!x)return;const id=x.dataset.deldiary;const was=b.diary,gone=was.filter(en=>en.id===id);b.diary=was.filter(en=>en.id!==id);refresh();
    undoToast('Diary entry deleted',()=>{const cur=BEANS.find(x=>x.id===b.id);if(!cur)return;cur.diary=was;saveBeans();checkTrophies();renderBeans();if($('vd').open&&$('bd-tl')&&$('vd').dataset.bean===b.id)openBeanDiary(b.id)},()=>dropDiaryPhotos(gone))};
  showDlg(d);$('vd-x').onclick=()=>d.close();$('bd-dback').onclick=()=>vdBack(()=>openBean(b.id));
  if(focus)setTimeout(()=>{const t=$('bd-dt');if(t)t.focus({preventScroll:true})},80)}
function beanDoc(b){const P=b.process&&PROCESSES[b.process];
  return{title:beanTitle(b),sub:(b.roaster?b.roaster+' | ':'')+'Rated '+(b.rating||'–')+' of 5',file:'coffee-'+beanTitle(b),
    card:()=>beanCardImg(b),cardTheme:()=>originTheme(b.origin),cardName:'coffee-card',cardTitle:'Coffee card',cardSub:'This coffee as one image: the bag, your rating in beans, where it’s from and what you tasted.',
    blocks:[{kv:[isBlend(b)?['Blend of',beanOrigin(b,true)||'Several origins']:['Origin',b.origin?originName(b.origin):'-'],['Process',P?P.name:'-'],[b.vars?'Varieties':'Variety',b.variety?varsName(b):'-'],['Roast',b.roast||'-']]},...(b.flavours?[{h:'Tasting notes',p:b.flavours}]:[]),...(b.notes?[{h:'Notes',p:b.notes}]:[])]}}

// The year's favourites, shared: the five in order (a coffee since removed from the gallery keeps its snapshot), then
// the honourable mentions.
function t5Items(y){const t=TOP3[y];if(!t)return[];return t.ids.map((id,i)=>{if(!id)return null;const b=beanById(id),s=(t.snap||[]).find(x=>x.id===id)||{};
  return{rk:i+1,id,b,name:t3name(t,id),roaster:(b?b.roaster:s.roaster)||'',origin:(b?b.origin:s.origin)||'',rating:+(b?b.rating:s.rating)||0}}).filter(Boolean)}
const t5Hm=y=>{const t=TOP3[y];return t?hmOf(t).map(id=>t3name(t,id)):[]};
function top5Doc(y){const it=t5Items(y),hm=t5Hm(y),line=x=>'#'+x.rk+' '+x.name+([x.roaster,x.origin?originName(x.origin):''].filter(Boolean).length?' ('+[x.roaster,x.origin?originName(x.origin):''].filter(Boolean).join(', ')+')':'')+(x.rating?' · '+x.rating+' of 5':'');
  return{heavy:true,title:'My top 5 of '+y,sub:it.length+' favourite coffee'+(it.length===1?'':'s')+(hm.length?' and '+hm.length+' honourable mention'+(hm.length===1?'':'s'):''),file:'top-5-'+y,
    card:()=>top5CardImg(y),cardTheme:()=>originTheme(it[0]&&it[0].origin),cardName:'top-5-'+y,cardTitle:'Top 5 card',cardSub:'Your favourite coffees of '+y+' as one image: in order, with your ratings and your honourable mentions.',
    blocks:[{h:'Top 5 of '+y,list:it.map(line)},...(hm.length?[{h:'Honourable mentions',list:hm}]:[])]}}
// A year in coffee, shared: the year card as one image, and its figures as text.
function yearDoc(y){const D=yicFor(y)||{},fmtG=g=>g>=1000?(g/1000).toFixed(1)+' kg':g+' g',S=D.best||D.reg;
  return{heavy:true,title:y+' in coffee',sub:(D.cups||0)+' cup'+(D.cups===1?'':'s')+' brewed · '+(D.n||0)+' coffee'+(D.n===1?'':'s'),file:'year-in-coffee-'+y,
    card:()=>yearCardImg(y),cardTheme:()=>originTheme(S&&S.origin),cardName:'year-in-coffee-'+y,cardTitle:'Year card',cardSub:'Your '+y+' in coffee as one image: your season, your coffee of the year, month by month and your highlights.',
    blocks:[{kv:[['Cups brewed',String(D.cups||0)],['Coffees',String(D.n||0)],['Coffee used',D.g?fmtG(D.g):'-'],['Origins',String(D.or||0)]]},...(S?[{h:D.best?'Coffee of the year':'Your regular',p:S.name+(S.roaster?' ('+S.roaster+')':'')}]:[]),...(D.line?[{h:'Your taste',p:D.line}]:[])]}}
// What's on the shelf, shared: every bag you're drinking, in the shelf's order, with how fresh it is and what's left.
function shelfLine(b){const f=fresh(b),g=gramsLeft(b);return[b.roaster,b.origin?originName(b.origin):'',f?'Day '+f.d+', '+f.label.toLowerCase():'',g!=null?(g?g+' g left':'bag empty'):''].filter(Boolean).join(' · ')}
function shelfDoc(){const sh=shelfOrder();
  return{heavy:true,title:'What I’m drinking now',sub:sh.length+' open bag'+(sh.length===1?'':'s'),file:'drinking-now',
    card:()=>shelfCardImg(),cardTheme:()=>originTheme(sh[0]&&sh[0].origin),cardName:'drinking-now',cardTitle:'Shelf card',cardSub:'The bags you’re drinking as one image: each coffee, how fresh it is, what’s left and your rating.',
    blocks:[{h:'Drinking now',list:sh.map(b=>beanTitle(b)+(shelfLine(b)?' ('+shelfLine(b)+')':'')+(b.rating?' · '+b.rating+' of 5':''))}]}}

// The whole gallery, shared: every coffee you've collected, grouped by roastery.
// By roastery, A to Z (coffees without one last); within a roastery, the newest first.
// Each coffee's sort keys are worked out once (not on every comparison), roasteries compared by one shared collator,
// and the order kept until the gallery changes: sorting 500 coffees with a fresh text comparison each time took 180 ms
// on a mid-range phone, twice for every gallery card.
const GO_COLL=window.Intl&&Intl.Collator?new Intl.Collator(undefined,{sensitivity:'base'}):null;let GO_MEMO={ref:null,n:-1,v:-1,out:null};
function galleryOrder(){if(GO_MEMO.ref===BEANS&&GO_MEMO.n===BEANS.length&&GO_MEMO.sig===goSig())return GO_MEMO.out.slice();
  const cmp=GO_COLL?GO_COLL.compare:(a,b)=>a.localeCompare(b,undefined,{sensitivity:'base'});
  const k=BEANS.map(b=>{const r=(b.roaster||'').trim();return{b,r,none:r?0:1,d:String(beanDay(b)||''),ts:b.ts||0}});
  k.sort((a,c)=>a.none-c.none||cmp(a.r,c.r)||(c.d<a.d?-1:c.d>a.d?1:0)||c.ts-a.ts);
  const out=k.map(x=>x.b);GO_MEMO={ref:BEANS,n:BEANS.length,sig:goSig(),out};return out.slice()}
// What the order depends on, cheaply: each coffee's roastery, day and time (a coffee edited in place changes this).
function goSig(){let h=0;for(const b of BEANS){const s=(b.roaster||'')+(b.tried||'')+(b.ts||0);for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0}return h}
function galleryDoc(){const all=galleryOrder();
  return{title:'My coffee gallery',sub:all.length+' coffee'+(all.length===1?'':'s'),file:'coffee-gallery',heavy:all.length>16,
    card:()=>galleryCardImg(),pdfCard:all.length>120?()=>galleryCardImg(true):null,cardTheme:()=>originTheme(all[0]&&all[0].origin),cardName:'coffee-gallery',cardTitle:'Gallery card',cardSub:'Every coffee you’ve collected, by roastery, hung like prints on a wall: each with its photo, origin and your rating, the top 5s marked.',
    blocks:[{h:'My coffees',list:all.map(b=>beanTitle(b)+([b.roaster,b.origin?originName(b.origin):''].filter(Boolean).length?' ('+[b.roaster,b.origin?originName(b.origin):''].filter(Boolean).join(', ')+')':'')+(b.rating?' · '+b.rating+' of 5':''))}]}}

// Brewing a gallery coffee: the dial-in takes its process, variety, roast and age, and remembers which coffee it is.
// Picking a coffee you've brewed before starts from your best brew of it, or one change from the last cup (memApply);
// a short note says which (once for each), as the line under the coffee does.
function useBean(b){S.bean=okSBean({name:beanTitle(b),roaster:b.roaster,origin:b.origin,id:b.id});S.bsig='';S.bday='';beanSync();if(memApply(b.id)){fitRanges();
  // Once for each change: picking the coffee again later says nothing new.
  const m=S.memFrom,k=m&&m.src+':'+m.at+':'+m.set+':'+m.temp;if(m&&m.src!=='last'&&(DIALNEXT[b.id]||{}).toldK!==k){DIALNEXT[b.id]=Object.assign({},DIALNEXT[b.id]||{},{toldK:k});save('bb-dialnext',DIALNEXT);toast(startLine(m))}}}
// Pick the beans for the dial-in from the gallery: the bags you're drinking now first, then the rest, most recent first.
// pick: what to do with the chosen coffee (the brew log uses it); without it, the dial-in brews it.
function openBeanPick(pick){const d=$('vd'),list=[...BEANS].sort((a,c)=>beanDay(c).localeCompare(beanDay(a))||c.ts-a.ts);
  // A bag you're drinking shows how fresh it is and what's left, which matter more than its rating when you pick one.
  const pkMeta=b=>{const f=fresh(b),g=gramsLeft(b),m=[f?freshPill(f):'',g!=null?'<span class="pk-left">'+(g?g+' g left':'Bag empty')+'</span>':''].join('');return m?'<span class="pk-meta">'+m+'</span>':''};
  const opt=b=>'<button type="button" class="t3opt'+(S.bean&&S.bean.id===b.id?' lit':'')+'" data-usebean="'+b.id+'" style="--m:var(--cherry)">'+beanPic(b,'xs')+'<span class="t3o-tx"><b>'+esc(beanTitle(b))+'</b><small>'+esc([b.roaster,b.origin?originName(b.origin):''].filter(Boolean).join(' · '))+'</small>'+(b.shelf&&pkMeta(b)||beanRow(b.rating,'sm'))+'</span></button>';
  // A bag you're drinking is a tall card to swipe: its cover in the origin's colour, the bean or its photo large, and a
  // glass caption with the name, a ring of how far into its life it is, and what's left.
  const card=b=>{const f=fresh(b),g=gramsLeft(b),pc=f?Math.max(.04,Math.min(1,f.d/((f.w&&f.w[2])||30))):0;
    return '<button type="button" class="t3opt bp-card'+(S.bean&&S.bean.id===b.id?' lit':'')+'" data-usebean="'+b.id+'" style="--rc:'+regCol(b.origin)+'">'+beanPic(b,'xs')+
      '<span class="bp-gl">'+(b.origin&&flagOf(b.origin)?'<span class="bp-fl" aria-hidden="true">'+flagOf(b.origin)+'</span>':'')+'<b>'+esc(beanTitle(b))+'</b><small>'+esc([b.roaster,b.origin?originName(b.origin):''].filter(Boolean).join(' · '))+'</small>'+
      '<span class="pk-meta">'+(f?'<span class="bp-ring"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" class="gt"/><circle cx="20" cy="20" r="16" class="ga" pathLength="100" stroke-dasharray="'+Math.round(pc*100)+' 100" transform="rotate(-90 20 20)"/></svg><i>'+f.d+'</i></span><span class="bp-st"><em>'+esc(f.label)+'</em><small>days off roast</small></span>':'')+
      (g!=null?'<span class="bp-g"><em>'+(g?g:'Empty')+'</em><small>'+(g?'g left':'bag')+'</small></span>':'')+'</span></span></button>'};
  const now=list.filter(b=>b.shelf),rest=list.filter(b=>!b.shelf);
  // With both kinds of coffee, each gets a heading; with only one kind, the list stands on its own.
  const grp=(h,l,deck)=>l.length?(now.length&&rest.length?'<div class="bg-gh bp-gh"><b>'+h+'</b></div>':'')+'<div class="t3list'+(deck?' bp-deck':'')+'">'+l.map(deck?card:opt).join('')+'</div>':'';
  $('vd-in').innerHTML='<div class="vd-head" style="--c:var(--cherry)"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:var(--cherry)"></i>Your beans</span><h2 id="vd-title">'+(pick?'Which coffee did you brew?':'Which coffee are you brewing?')+'</h2></div>'+
    '<div class="vd-body" id="bp-body">'+grp('Drinking now',now,1)+grp('Your other coffees',rest)+'</div>';
  hydrateImgs($('vd-in'));$('bp-body').onclick=e=>{const o=e.target.closest('[data-usebean]');if(!o)return;const b=beanById(o.dataset.usebean);if(!b)return;if(pick){d.close();pick(b);return}useBean(b);d.close();
    if(dialRec())tune('Brewing '+beanTitle(b));else{render();toast('Brewing '+beanTitle(b))}};
  showDlg(d);d.scrollTop=0;$('vd-x').onclick=()=>d.close()}
document.addEventListener('click',e=>{if(e.target.closest('#d-bean [data-dbpick]')){openBeanPick();return}if(e.target.closest('#d-bean [data-dbclear]')){S.bean=null;render()}});

/* ---------- Adding and editing ---------- */
// pre: details to start from (a scan); its photo comes as a data URL in pre.photo.
// A tap shows as pressed first; the sheet opens in the next frame (see fromTap).
function openBeanEditor(b,pre){if(b&&$('vd').open){openBeanEdit(b,pre);return}if(fromTap(()=>openBeanEditorNow(b,pre)))return;openBeanEditorNow(b,pre)}
// Editing a coffee from its page is a step of its own: back (or Cancel, or Save) returns to the coffee's page.
function openBeanEdit(b,pre){if(fromTap(()=>openBeanEditorNow(b,pre)))return;openBeanEditorNow(b,pre)}
function openBeanEditorNow(b,pre){const isNew=!b;const B=Object.assign({name:'',roaster:'',origin:'',blend:[],process:'',variety:'',vars:[],roast:'',roastDate:'',tried:'',rating:0,flavours:'',notes:'',img:false,shelf:true,bag:0},b||{},pre||{});
  let photo=null,photoChanged=false,rating=B.rating;const d=$('vd');
  $('vd-in').onclick=null;
  const opt=(h,none)=>'<option value="">'+none+'</option>'+h;

  // The form in the app's own pieces: the coffee page's band with the cup on its plate breaking out of it (tap it for a
  // photo), the name beneath and the roastery with its mark; then the details on a roastery ticket, each row a mark
  // and its name with the value or slider at the right; the flavour families as a wheel of petals; the dock to add it.
  const I=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>',MK={
    roast:'M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z',bag:'M7 7.5h10l1.5 12.5h-13z M9.5 7.5V6a2.5 2.5 0 0 1 5 0v1.5',
    shelf:'M6 9h10v5a5 5 0 0 1-5 5h0a5 5 0 0 1-5-5z M16 10h1.5a2.5 2.5 0 0 1 0 5H16',pin:'M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z M12 7.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
    drop:'M12 3c3 4 5 7 5 10a5 5 0 0 1-10 0c0-3 2-6 5-10z',leaf:'M5 19c0-8 5-13 14-14-1 9-6 14-14 14z M5 19l8-8',cal:'M5 6.5h14v13H5z M5 10.5h14 M9 4v4 M15 4v4',
    tried:'M6 9h10v5a5 5 0 0 1-5 5h0a5 5 0 0 1-5-5z M16 10h1.5a2.5 2.5 0 0 1 0 5H16 M8.5 4.5v2 M11 3.5v3 M13.5 4.5v2',rate:'M12 3.5c4 0 6.5 3.8 6.5 8.5S16 20.5 12 20.5 5.5 16.7 5.5 12 8 3.5 12 3.5z M12 4c-2 4 2 12 0 16',
    cam:'M4 8h3l2-2.5h6L17 8h3v11H4z M12 10.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z',pic:'M4 5h16v14H4z M4 16l5-5 4 4 2-2 5 5 M15.5 8.5h.01',
    store:'M4 10h16 M5 10l1.5-5h11L19 10 M6 10v9h12v-9 M10 19v-5h4v5',wheel:'M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z M12 3.5v17 M3.5 12h17',pen:'M5 19l1-4L16 5l3 3L9 18z M14 7l3 3'};
  const lab=(k,txt)=>'<i class="bf4-i">'+I(MK[k])+'</i><span>'+txt+'</span>';
  const row=(k,txt,ctl,cls,id)=>'<div class="field bf3-row'+(cls?' '+cls:'')+'"><span class="lbl bf3-l"><i class="bf3-mk">'+I(MK[k])+'</i><span'+(id?' id="'+id+'"':'')+'>'+txt+'</span></span>'+ctl+'</div>';
  // Each tile as the coffee page's: the app's own mark for it (as on "The coffee" tiles), its name small, then the value.
  const TK={roast:'Roast',rate:'Rating',bag:'Bag',shelf:'Brewed',drop:'Process',leaf:'Variety',cal:'Roasted',tried:'Tried',pin:'Origin'};
  const tk=k=>{if(k==='bag'&&typeof LI!=='undefined')return I(LI.bag);const m=tileKey(TK[k]||k);return m?I(m[2]):I(MK[k])};
  const th=(k,txt,id)=>'<span class="lbl bf4-h"><i class="bf4-i">'+tk(k)+'</i><small'+(id?' id="'+id+'"':'')+'>'+txt+'</small></span>';
  const tile=(k,txt,ctl,cls)=>'<div class="field bf4-t '+cls+'">'+th(k,txt)+ctl+'</div>';
  const plus=(id,lab)=>'<button type="button" class="bv-plus bf3-add" id="'+id+'" aria-label="'+lab+'" title="'+lab+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Add</span></button>';
  $('vd-in').innerHTML='<div class="vd-head bf3-head"><button class="vd-close" id="be-cancel" aria-label="Cancel" title="Cancel">'+XI+'</button></div>'+
   '<div class="vd-body beform bf3">'+
   '<div class="bf3-hero">'+bnBand({origin:'',base:'bf3-band',id:'bf3-band'})+''+
     '<div class="be-photo" id="be-photo" role="button" tabindex="0" aria-label="Add a photo of the bag"><span class="bph">'+LATTE_SVG+'</span></div>'+
     // One pencil on the plate, as on a roastery's logo: it offers the camera or your photos (and to remove one).
     '<button type="button" class="ro-logo-ed bf5-ed" id="be-phed" aria-label="Photo of the bag" aria-haspopup="menu" aria-expanded="false" title="Photo">'+I('M4 20h4L19 9l-4-4L4 16z')+'</button>'+
     '<div class="ro-logo-menu bf5-menu" id="be-phmenu" role="menu" hidden><button type="button" role="menuitem" id="be-cam">'+I(MK.cam)+'Take a photo</button><button type="button" role="menuitem" id="be-pick">'+I(MK.pic)+'Choose a photo</button><button type="button" role="menuitem" class="danger" id="bf5-rm" hidden>'+I('M5 7h14 M10 7V5h4v2 M7 7l1 12h8l1-12')+'Remove the photo</button></div></div>'+
   '<input type="file" id="be-camf" accept="image/*" capture="environment" hidden><input type="file" id="be-file" accept="image/*" hidden>'+
   '<div class="bf3-lab"><h2 class="bf3-k'+(isNew&&B.cal?' bf3-door':'')+'" id="vd-title">'+(isNew?(B.cal?'<span class="bf3-dn">'+advBoxSVG+'Door '+B.cal.d+'</span>'+(bbReady(()=>calById)&&calById(B.cal.id)?'<span class="bf3-dc">'+esc(calName(calById(B.cal.id)))+'</span>':'')+'<span class="vh">: add its coffee</span>':'Add a coffee'):'Edit<span class="vh"> '+esc(beanTitle(B))+'</span>')+'</h2>'+
     '<label class="vh" for="be-name">Coffee name</label><textarea id="be-name" class="bf3-name" rows="1" maxlength="60" autocomplete="off" placeholder="Coffee name">'+esc(B.name)+'</textarea>'+
     '<div class="bf3-ro"><span class="bf3-romk" id="bf3-romk" aria-hidden="true"></span><div class="acw"><label class="vh" for="be-roaster">Roastery</label><input id="be-roaster" maxlength="50" value="'+esc(B.roaster)+'" autocomplete="off" placeholder="Roastery" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="be-rsug"><div class="acl" id="be-rsug" role="listbox" aria-label="Roasteries you’ve had" hidden></div></div></div>'+
     '<div class="seg bf5-shelf" id="be-shelf" role="group" aria-label="On the shelf"></div></div>'+
   '<div class="bf3-sheet">'+
     // Your rating alone at the top, as the coffee page's honours card: the score large over its beans.
     '<div class="bf5-hon bf6-rate"><div class="bf5-hs field"><div class="beanrate bf5-rate" id="be-rate"></div><small>Your rating</small></div></div>'+
     // Then where it's from and how it's roasted, side by side.
     '<div class="bf6-pair">'+
       '<div class="field bf4-t t-orig bf5-orig bf6-orig" id="bf4-orig"><span class="bf4-sc" id="bf4-osc" aria-hidden="true"></span><span class="bf4-fl" id="bf4-ofl" aria-hidden="true"></span>'+
         '<div class="bf4-ob">'+th('pin','Origin','be-olbl')+'<div class="bf4-vrow"><div class="bvars" id="be-origins" role="group" aria-labelledby="be-olbl"></div></div><p class="hint bpct-note" id="be-opct" hidden></p></div>'+plus('be-addo','Add another origin')+'</div>'+
       '<div class="bf5-hon bf6-roast"><div class="bf5-hs field"><small>Roast</small><b class="bf5-big" id="bf3-roastv" aria-hidden="true"></b><div class="seg bf4-roast" id="be-roast" aria-label="Roast"></div></div></div>'+
     '</div>'+
     // Its process and varieties as pills.
     '<div class="bf5-chips bf6-chips"><span class="bf5-chip"><i class="bf4-i">'+tk('drop')+'</i><label class="vh" for="be-process">Process</label><select id="be-process" data-ph="Process">'+opt(processOptions(),'Not sure')+'</select></span>'+
       '<span class="vh" id="be-vlbl">Variety</span><div class="bvars bf5-vars" id="be-vars" role="group" aria-labelledby="be-vlbl"></div>'+plus('be-addv','Add another variety')+'</div>'+
     // Its dates and the bag, as the recipe page's ring tiles: the mark in a ring that fills, the value, its name.
     '<div class="rps-grid bf5-rps">'+
       ['rd','td'].map((k,i)=>'<div class="rps field bf5-rt"><span class="rps-g" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" class="gt"/><circle cx="20" cy="20" r="17" class="ga" id="bf5-'+k+'g" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 20 20)"/></svg><i>'+tk(i?'tried':'cal')+'</i></span>'+
         '<b id="bf5-'+k+'v"></b><small><label for="'+(i?'be-tried':'be-rdate')+'">'+(i?'Tried':'Roasted')+'</label></small><input type="date" id="'+(i?'be-tried':'be-rdate')+'" class="dateinp" value="'+(i?B.tried:B.roastDate)+'" max="'+todayISO()+'"></div>').join('')+
       '<div class="rps field bf5-rt bf5-bag"><span class="rps-g" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" class="gt"/><circle cx="20" cy="20" r="17" class="ga" id="bf5-bgg" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 20 20)"/></svg><i>'+tk('bag')+'</i></span>'+
         '<b class="bf4-unit"><input id="be-bag" type="number" inputmode="numeric" min="0" max="5000" step="1" value="'+(B.bag||'')+'" placeholder="0" aria-label="Bag size in grams"><i aria-hidden="true">g</i></b><small><label for="be-bag">Bag</label></small></div>'+
     '</div>'+
     '<div class="bf3-card field tn"><div class="bf3-hd"><span class="bf3-h">'+lab('wheel','<label for="tn-q">Tasting notes</label>')+'</span><span class="hint" id="tn-n"></span></div><div id="be-fl"></div></div>'+
     '<div class="bf3-card field"><div class="bf3-hd"><span class="bf3-h">'+lab('pen','<label for="be-notes">Your notes</label>')+'</span></div><div class="bf3-lines"><textarea id="be-notes" rows="4" maxlength="600" placeholder="How you brewed it, what you loved, would you buy it again?">'+esc(B.notes)+'</textarea></div></div>'+
     '<div class="actions ib-row bf5-acts">'+pbtn(isNew?'plus':'ok','id="be-save"',isNew?'Add to the gallery':'Save changes','main')+'</div>'+
   '</div></div>';
  // The roastery's mark beside its name (a shop until one is typed).
  const romk=()=>{const v=$('be-roaster').value.trim();$('bf3-romk').innerHTML=v?roPlate(v):'<span class="bf3-shop">'+I(MK.store)+'</span>'};romk();
  $('be-roaster').addEventListener('input',romk);$('be-roaster').addEventListener('change',romk);
  {const vd=$('vd'),f=()=>{const x=$('be-cancel');if(!x||!x.closest('.bf3-head')){vd.removeEventListener('scroll',f);return}x.closest('.bf3-head').classList.toggle('solid',vd.scrollTop>150)};vd.addEventListener('scroll',f,{passive:true})}
  // The name grows onto more lines as you type (never cut); Enter finishes it.
  {const n=$('be-name'),fit=()=>{n.style.height='auto';n.style.height=n.scrollHeight+'px'};n.addEventListener('input',()=>{if(/\n/.test(n.value))n.value=n.value.replace(/\n+/g,' ');fit()});
    n.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('be-roaster').focus()}});requestAnimationFrame(fit)}
  // The ring tiles: a date's ring fills with the weeks since it (eight to the full ring), the bag's with its grams.
  const ring=(id,p)=>{const g=$(id);if(g)g.setAttribute('stroke-dasharray',Math.max(0,Math.min(100,Math.round(p)))+' 100')};
  const dtile=(inp,k)=>{const v=$(inp).value,d=v&&new Date(v+'T12:00'),el=$('bf5-'+k+'v');el.textContent=d?d.getDate()+' '+d.toLocaleDateString(undefined,{month:'short'}):'Add';el.classList.toggle('none',!d);
    ring('bf5-'+k+'g',d?Math.max(6,(Date.now()-d)/864e5/56*100):0)};
  [['be-rdate','rd'],['be-tried','td']].forEach(([i,k])=>{dtile(i,k);['change','input'].forEach(e=>$(i).addEventListener(e,()=>dtile(i,k)))});
  // The bag's grams sit snug against their g; its ring fills to a kilo.
  const gw=()=>{const x=$('be-bag');x.style.width=(String(x.value||x.placeholder).length+.1)+'ch';ring('bf5-bgg',(+x.value||0)/10)};gw();$('be-bag').addEventListener('input',gw);
  $('be-process').value=B.process;$('be-process').addEventListener('change',()=>mirror&&mirror());
  {const rows=roasterRows();autoList($('be-roaster'),$('be-rsug'),q=>rows(q))}
  // Origins: one picker to start; adding a second makes the coffee a blend (up to four), each removable.
  const oOpts=opt(originOptions(),'Not sure');let OL=isBlend(B)?blendParts(B).map(x=>x.o):[B.origin==='blend'?'':B.origin||''],PL=isBlend(B)?blendParts(B).map(x=>x.p?String(x.p):''):[''];if(!OL.length){OL=[''];PL=['']}
  const RL=isBlend(B)?blendParts(B):[];
  const readOrigins=()=>{OL=[...$('be-origins').querySelectorAll('select')].map(x=>x.value);PL=OL.map((x,i)=>{const n=$('be-origins').querySelector('[data-op="'+i+'"]');return n?n.value:(PL[i]||'')})};
  // A blend's share of each origin: optional, and only once there are two. The total is shown when it isn't 100.
  const pctSum=()=>{const v=PL.slice(0,OL.length).map(x=>+x||0);return v.some(Boolean)?v.reduce((a,b)=>a+b,0):0};
  const pctNote=()=>{const n=$('be-opct');if(!n)return;const t=pctSum();n.hidden=OL.length<2||!t||t===100;n.textContent='The shares add up to '+t+'%, not 100%.'};
  // A blend: a bar showing the split in each origin's colour, then a row per origin (its flag, the country, its share
  // stepped in 5s with no keyboard, and remove), and Split evenly. Two origins always add up to 100.
  const SHI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>',SHP='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg>';
  const blendBar=()=>{const b=$('be-oblbar');if(!b)return;const v=OL.map((o,i)=>+PL[i]||0),t=v.reduce((a,c)=>a+c,0);
    b.innerHTML=OL.map((o,i)=>'<i style="flex:'+(t?v[i]||0:1)+' 1 0;--c:'+(o?regCol(o):'var(--muted)')+'"></i>').join('');
    $('be-origins').querySelectorAll('.bl-row').forEach((r,i)=>{const o=r.querySelector('select').value;r.style.setProperty('--rc',o?regCol(o):'var(--muted)');r.querySelector('.bl-fl').innerHTML=o?flagOf(o):SXI.globe;
      const n=+PL[i]||0;r.querySelector('.bl-v').textContent=n?n+'%':'–';r.querySelector('[data-pm="-1"]').disabled=n<=0;r.querySelector('[data-pm="1"]').disabled=n>=100})};
  const drawOrigins=()=>{const many=OL.length>1;
    $('be-origins').innerHTML=(many?'<div class="bl-bar" id="be-oblbar" aria-hidden="true"></div>':'')+OL.map((o,i)=>many
      ?'<div class="bvar bl-row"><span class="bl-fl" aria-hidden="true"></span><span class="bl-sel"><select data-oi="'+i+'" aria-label="Origin '+(i+1)+'">'+oOpts+'</select></span>'+
        '<span class="bl-st" role="group" aria-label="Share of origin '+(i+1)+'"><button type="button" data-pm="-1" data-pi="'+i+'" aria-label="Less">'+SHI+'</button><input type="hidden" data-op="'+i+'" value="'+esc(PL[i]||'')+'"><b class="bl-v" aria-live="polite"></b><button type="button" data-pm="1" data-pi="'+i+'" aria-label="More">'+SHP+'</button></span>'+
        '<button type="button" class="bvar-x" data-ox="'+i+'" aria-label="Remove origin '+(i+1)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'
      :'<div class="bvar"><select data-oi="'+i+'" aria-label="Origin">'+oOpts+'</select></div>').join('')+
      (many?'<div class="bl-foot"><button type="button" class="bl-even" data-even="1">Split evenly</button><small>Shares are optional</small></div>':'');
    $('be-origins').querySelectorAll('select').forEach((x,i)=>x.value=OL[i]);$('be-olbl').textContent=many?'A blend of '+OL.length:'Origin';$('be-addo').hidden=OL.length>=4;pctNote();blendBar()};
  // Each picked value shown as text in its tile (names wrap, never cut), the picker laid over it to tap.
  const mirror=()=>document.querySelectorAll('#vd .bf3 :is(.bf5-orig,.bf5-hon,.bf6-chips) select').forEach(s=>{const w=s.parentElement;(s.closest('.bvar,.bf5-chip')||w).querySelectorAll('.bf4-sv').forEach(x=>{if(x.parentElement!==w)x.remove()});let v=w.querySelector(':scope>.bf4-sv');if(!v){v=document.createElement('b');v.className='bf4-sv';v.setAttribute('aria-hidden','true');w.appendChild(v)}
    const o=s.selectedOptions[0],tx=s.value&&o?o.textContent.replace(/\s*\(.*\)$/,'').trim():s.dataset.ph||(s.closest('#be-vars')?'Variety':'Not sure');if(v.textContent!==tx)v.textContent=tx;if(v.classList.contains('none')===!!s.value)v.classList.toggle('none',!s.value)});
  // Whenever the tiles change (an origin or variety added, removed, or a picker wrapped), their text follows.
  {let q=0;new MutationObserver(()=>{if(!q)q=requestAnimationFrame(()=>{q=0;if(document.querySelector('#vd .bf5-orig'))mirror()})}).observe(document.querySelector('#vd .bf3'),{childList:true,subtree:true})}
  // Under the name, as on a bag: where it's from, how it was processed, its roast.
  const band=()=>{readOrigins();const os=OL.filter(Boolean),bd=$('bf3-band');
    {const o=os[0]||'';if(bd){bd.parentNode.style.setProperty('--rc',o?regCol(o):'var(--cherry)');if(bd.dataset.bo!==o){bd.dataset.bo=o;bnRedraw(bd,true)}}
      const ot=$('bf4-orig');if(ot){ot.style.setProperty('--rc',o?regCol(o):'var(--accent)');$('bf4-osc').innerHTML=o?bpScene(o,'bf4-scene'):'';$('bf4-ofl').innerHTML=os.length?os.slice(0,2).map(x=>'<span>'+flagOf(x)+'</span>').join(''):'<i class="bf4-i">'+tk('pin')+'</i>'}}};
  drawOrigins();band();mirror();['change','click'].forEach(k=>$('be-origins').addEventListener(k,()=>setTimeout(()=>{band();mirror();readOrigins();blendBar()})));$('be-process').addEventListener('change',band);
  $('be-addo').onclick=()=>{readOrigins();OL.push('');PL.push('');drawOrigins();pickAdd($('be-origins'),()=>{readOrigins();OL.pop();PL.pop();if(!OL.length){OL=[''];PL=['']}},()=>{drawOrigins();band();mirror()})};
  $('be-origins').onclick=e=>{
    const pm=e.target.closest('[data-pm]');if(pm){readOrigins();const i=+pm.dataset.pi,n=Math.max(0,Math.min(100,(+PL[i]||0)+5*pm.dataset.pm));PL[i]=n?String(n):'';
      if(OL.length===2){const o=1-i;PL[o]=n?String(100-n):''}
      $('be-origins').querySelectorAll('[data-op]').forEach((x,k)=>x.value=PL[k]||'');pctNote();blendBar();if(navigator.vibrate)try{navigator.vibrate(6)}catch(_){}return}
    if(e.target.closest('[data-even]')){readOrigins();const n=OL.length,b=Math.floor(100/n);PL=OL.map((_,k)=>String(b+(k<100-b*n?1:0)));
      $('be-origins').querySelectorAll('[data-op]').forEach((x,k)=>x.value=PL[k]);pctNote();blendBar();return}
    const x=e.target.closest('[data-ox]');if(!x)return;readOrigins();OL.splice(+x.dataset.ox,1);PL.splice(+x.dataset.ox,1);if(!OL.length){OL=[''];PL=['']}drawOrigins();TN.suggest()};
  $('be-origins').addEventListener('input',e=>{if(e.target.matches('[data-op]')){readOrigins();pctNote()}});
  // What the form says now: one origin, or a blend of the different origins picked.
  const pickedOrigins=()=>{readOrigins();return[...new Set(OL.filter(Boolean))]};
  const TN=tasteInput($('be-fl'),B.flavours,()=>({origin:pickedOrigins()[0]||'',origins:pickedOrigins(),process:$('be-process').value,vars:[...$('be-vars').querySelectorAll('select')].map(x=>x.value).filter(Boolean)}));
  ['be-origins','be-process','be-vars'].forEach(id=>$(id).addEventListener('change',()=>TN.suggest()));
  // Varieties: one picker to start; a blend or mixed lot adds more, up to four, each removable.
  // The pickers list each variety once; a regional Geisha (geisha:panama) shows as Geisha and keeps its region when saved.
  const vOpts=opt(varietyOptions(),'Not sure'),ORIG=beanVars(B),base=v=>String(v||'').split(':')[0];let VL=[...ORIG];if(!VL.length)VL=[''];
  const readVars=()=>{VL=[...$('be-vars').querySelectorAll('select')].map(x=>x.value&&(ORIG.find(o=>base(o)===x.value)||x.value))};
  const drawVars=()=>{const many=VL.length>1;$('be-vars').innerHTML=VL.map((v,i)=>'<div class="bvar"><select data-vi="'+i+'" aria-label="'+(many?'Variety '+(i+1):'Variety')+'">'+vOpts+'</select>'+(many?'<button type="button" class="bvar-x" data-vx="'+i+'" aria-label="Remove variety '+(i+1)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>':'')+'</div>').join('');
    $('be-vars').querySelectorAll('select').forEach((x,i)=>x.value=base(VL[i]));$('be-vlbl').textContent=many?'Varieties':'Variety';$('be-addv').hidden=VL.length>=4};
  drawVars();mirror();['change','click'].forEach(k=>$('be-vars').addEventListener(k,()=>setTimeout(mirror)));
  // + opens the list straight away; the row appears (with a small pop) only once something is picked, and nothing is
  // left behind if the list is closed without a choice.
  const pickAdd=(box,undo,redraw)=>{const l=box.querySelectorAll('select'),s=l[l.length-1];if(!s)return;const row=s.closest('.bvar');row.classList.add('b-pending');
    const d=$('selsheet');d.addEventListener('close',()=>setTimeout(()=>{if(!s.isConnected)return;if(!s.value){undo();redraw();return}row.classList.remove('b-pending');replay(row,'b-new');if(typeof TN!=='undefined')TN.suggest()},0),{once:true});
    if(typeof openSelectNow==='function')openSelectNow(s);else s.focus()};
  $('be-addv').onclick=()=>{readVars();VL.push('');drawVars();pickAdd($('be-vars'),()=>{readVars();VL.pop();if(!VL.length)VL=['']},drawVars)};
  $('be-vars').onclick=e=>{const x=e.target.closest('[data-vx]');if(!x)return;readVars();VL.splice(+x.dataset.vx,1);if(!VL.length)VL=[''];drawVars()};
  // Tapping the chosen roast again clears it: not every bag says.
  const roastSeg=()=>{seg('be-roast',[['light','Light'],['medium','Medium'],['dark','Dark']],()=>B.roast,v=>{B.roast=B.roast===v?'':v;roastSeg();band()});const rv=$('bf3-roastv');if(rv){rv.textContent=({light:'Light',medium:'Medium',dark:'Dark'}[B.roast]||'Not set');rv.classList.toggle('none',!B.roast)}$('be-roast').dataset.v=B.roast||''};roastSeg();
  beanRateInput('be-rate',()=>rating,v=>rating=v);
  // On the shelf: a bag you're drinking now. Off it, the coffee is finished and lives in the cabinet.
  const shelfSeg=()=>seg('be-shelf',[['1','Drinking now'],['0','Finished']],()=>B.shelf?'1':'0',v=>{B.shelf=v==='1';shelfSeg()});shelfSeg();
  const showPhoto=u=>{const p=$('be-photo');p.classList.toggle('has',!!u);p.querySelector('img')?.remove();if(u){const i=new Image();i.alt='Photo of the coffee';i.src=u;p.prepend(i)}
    let rm=$('be-rm');if(u&&!rm){p.insertAdjacentHTML('beforeend','<button type="button" class="be-rm" id="be-rm" aria-label="Remove the photo" title="Remove the photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14 M10 7V5h4v2 M7 7l1 12h8l1-12 M10.5 11v5 M13.5 11v5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></button>');$('be-rm').onclick=e=>{e.stopPropagation();photo=null;photoChanged=true;showPhoto(null)}}else if(!u&&rm)rm.remove()};
  if(pre&&pre.photo){photo=pre.photo;photoChanged=true;showPhoto(photo);
    // Scans from before photos were kept only have a small thumbnail.
    if(pre.lowres)$('be-photo').insertAdjacentHTML('afterend','<p class="hint be-low">This older scan kept only a small photo. Take or choose a new one for a sharper card.</p>')}else if(B.img&&b)BIMG.get(b.id).then(u=>{if(u&&!photoChanged){photo=u;showPhoto(u)}});
  const take=async f=>{if(!f)return;try{photo=await shrinkPhoto(await fileURL(f),900);photoChanged=true;showPhoto(photo);document.querySelector('.be-low')?.remove()}catch(e){toast('Couldn’t open that photo')}};
  {const m=$('be-phmenu'),ed=$('be-phed'),shut=()=>{m.hidden=true;ed.setAttribute('aria-expanded','false')};
    ed.onclick=e=>{e.stopPropagation();const o=m.hidden;m.hidden=!o;ed.setAttribute('aria-expanded',o);$('bf5-rm').hidden=!$('be-rm')};
    $('vd-in').addEventListener('click',e=>{if(!m.hidden&&!e.target.closest('#be-phmenu,#be-phed'))shut()});
    $('be-cam').onclick=()=>{shut();$('be-camf').click()};$('be-pick').onclick=()=>{shut();$('be-file').click()};$('bf5-rm').onclick=()=>{shut();const r=$('be-rm');if(r)r.click()};
    $('be-photo').onclick=e=>{if(e.target.closest('#be-rm'))return;$('be-file').click()}}
  $('be-camf').onchange=$('be-file').onchange=e=>{const f=e.target.files[0];e.target.value='';take(f)};
  $('be-cancel').onclick=()=>{if(ADVRET&&B.cal&&calById(B.cal.id)){const c=ADVRET;ADVRET=null;if(isNew)openCal(c,{back:B.cal.d});else vdBack(()=>calBackTo(b))}else if(b)vdBack(()=>d.close());else d.close()};
  $('be-save').onclick=async()=>{const n=okBean({id:b?b.id:uid().replace(/[^a-z0-9]/g,'').slice(0,20),name:$('be-name').value,roaster:$('be-roaster').value,...(o=>o.length>1?{origin:'blend',blend:o.map(x=>{const i=OL.indexOf(x),old=RL.find(q=>q.o===x),pc=Math.round(+PL[i]||0);return Object.assign({o:x},old&&old.r?{r:old.r}:{},pc>=1&&pc<=99?{p:pc}:{})})}:{origin:o[0]||''})(pickedOrigins()),process:$('be-process').value,...(readVars(),{variety:VL.filter(Boolean)[0]||'',vars:VL.filter(Boolean).slice(1)}),
      roast:B.roast,roastDate:$('be-rdate').value,tried:$('be-tried').value,rating,flavours:TN.val(),notes:$('be-notes').value,img:photoChanged?!!photo:B.img,scan:B.scan||'',ts:b?b.ts:Date.now(),
      shelf:B.shelf,bag:$('be-bag').value,left:b?b.left:null,leftAt:b?b.leftAt:0,again:b?b.again:'',diary:b?b.diary:[],cups:b?b.cups:[],bags:b?b.bags:[],prior:b?b.prior:0,cal:B.cal});
    if(!n.name&&!n.origin&&!photo){toast('Add a name, an origin or a photo first');$('be-name').focus();return}
    let note='';if(photoChanged){roForget(n.id);if(photo){if(!await BIMG.put(n.id,photo)){n.img=false;note=', but the photo couldn’t be saved on this device'}}else if(!inAnyTop(n.id))BIMG.del(n.id)}
    if(photoChanged)photoRefresh(n.id);
    // Moved to another year: it leaves the old year's top 3, where it no longer belongs.
    if(b&&beanYear(b)!==beanYear(n)){const t=TOP3[beanYear(b)],k=t?t.ids.indexOf(n.id):-1,h=t?(t.hm||[]).indexOf(n.id):-1;if(k>=0||h>=0){if(k>=0)t.ids[k]='';else (t.hm||[]).splice(h,1);t.snap=(t.snap||[]).filter(x=>x.id!==n.id);if(!t3has(t))delete TOP3[beanYear(b)];note+='. It left your favourites of '+beanYear(b)}}
    const i=BEANS.findIndex(x=>x.id===n.id);if(i>=0)BEANS[i]=n;else BEANS.unshift(n);if(!saveBeans())return;
    // Renamed (or its roastery or origin changed): its brews in the log say so too.
    if(b)logFollowBean(n,beanTitle(b));
    // A crowned coffee keeps its podium snapshot up to date.
    for(const t of Object.values(TOP3)){const s=(t.snap||[]).find(x=>x.id===n.id);if(s)Object.assign(s,{name:beanTitle(n),roaster:n.roaster,origin:n.origin,rating:n.rating})}saveTop3();
    // Added from an advent calendar's door: back to the calendar.
    if(n.cal&&ADVRET===n.cal.id&&calById(n.cal.id)){ADVRET=null;checkTrophies();renderBeans();if(isNew){openCal(n.cal.id,{back:n.cal.d});toast('Door '+n.cal.d+' added'+note)}else{vdBack(()=>calBackTo(n));toast('Saved'+note)}return}
    // Edited from its page: back to the page, showing the changes.
    if(b){vdBack(()=>d.close());checkTrophies();renderBeans();toast('Saved'+note);return}
    d.close();if(isNew)BVIEW='coffees';if(!$('beans').classList.contains('pgon'))showTab('beans');checkTrophies();renderBeans();toast((isNew?'Added to your gallery':'Saved')+note)};
  showDlg(d);d.scrollTop=0;requestAnimationFrame(()=>setTimeout(mirror,0))}

// A coffee's brews follow it when it changes: the name they show (where it was the coffee's own name, not one typed
// for that brew), and the coffee kept with each brew from the dial-in. Yours only, in a shared log.
// (batch: the coffee's brews already found, [brew, index] pairs; nothing is written or drawn, [changed, shown] returned.)
function logFollowBean(b,old,batch){if(typeof LOG==='undefined'||!b)return batch?[0,0]:0;const t=beanTitle(b);if(!t)return batch?[0,0]:0;
  const mine=l=>!(typeof GROUP!=='undefined'&&GROUP&&l.by&&typeof ME!=='undefined'&&l.by!==ME),sbOf=l=>l&&l.snap&&typeof l.snap==='object'&&l.snap.bean;
  const linked=(batch?batch.map(([,i])=>[LOG[i],i]):LOG.map((l,i)=>[l,i])).filter(([l])=>l&&mine(l)&&((sbOf(l)&&sbOf(l).id===b.id)||l.beanId===b.id));
  // The names it went by: the one it just had, and those kept with its brews from the dial-in.
  const was=new Set([old,...linked.map(([l])=>sbOf(l)&&sbOf(l).name)].filter(x=>x&&x!==t));let n=0,shown=0;
  for(const [l,i] of linked){const sb=sbOf(l),u=Object.assign({},l);let ch=false;
    if(!l.coffee||was.has(l.coffee)){if(l.coffee!==t){u.coffee=t;ch=true;shown++}}
    if(sb&&sb.name!==t&&(was.has(sb.name)||!sb.name)){u.snap=Object.assign({},l.snap,{bean:Object.assign({},sb,{name:t})});ch=true}
    if(ch){LOG[i]=u;n++;if(typeof queue==='function'&&typeof GROUP!=='undefined'&&GROUP)try{queue('put',u.id,u)}catch(e){}}}
  if(batch)return [n,shown];
  // Pages are drawn again only when a name you'd see changed (the coffee kept inside a brew isn't shown on them): drawing
  // the log and Recipes again for nothing, as the app settles, moved the page you were on.
  // Only what's kept inside brews changed: written quietly, without marking the log changed (which has every page
  // that reads the log drawn again, and moved the one you were on).
  if(n&&!shown)try{localStorage.setItem('bb-log',JSON.stringify(LOG))}catch(e){}
  if(n&&shown){save('bb-log',LOG);{try{if(typeof renderLog==='function')renderLog()}catch(e){}try{if(typeof renderRHome==='function')renderRHome()}catch(e){}}}return n}
// Once: brews named after a coffee that has since been renamed take its name now.
// One pass over the log (each brew filed under its coffee), then one write: coffee by coffee over the whole log, with a
// write for each, froze the screen for over a second on a big collection.
addEventListener('load',()=>setTimeout(()=>{try{if(localStorage.getItem('bb-logname')==='1'||!window.BEANS_OK)return;
  const by=new Map(),add=(id,e)=>{if(!id)return;let a=by.get(id);if(!a)by.set(id,a=[]);if(a[a.length-1]!==e)a.push(e)};
  LOG.forEach((l,i)=>{if(!l)return;const sb=l.snap&&typeof l.snap==='object'&&l.snap.bean,e=[l,i];add(sb&&sb.id,e);if(l.beanId!==(sb&&sb.id))add(l.beanId,e)});
  let n=0,shown=0;for(const b of BEANS){const a=by.get(b.id);if(!a)continue;const r=logFollowBean(b,null,a);n+=r[0];shown+=r[1]}
  if(n&&!shown)localStorage.setItem('bb-log',JSON.stringify(LOG));
  if(n&&shown){save('bb-log',LOG);try{if(typeof renderLog==='function')renderLog()}catch(e){}try{if(typeof renderRHome==='function')renderRHome()}catch(e){}}
  localStorage.setItem('bb-logname','1')}catch(e){}},3000));

/* ---------- Your favourites of the year: a top 5 and honourable mentions ---------- */
// Five places across the top: pick a place, then the coffee for it (a coffee already placed swaps places). The second
// tab marks honourable mentions: tap coffees to add or remove them. start: a place (0 to 4) or 'hm'.
function openTop3(y,start){const d=$('vd'),pool=BEANS.filter(b=>beanYear(b)===y).sort((a,b)=>b.rating-a.rating||beanDay(b).localeCompare(beanDay(a)));
  const T=TOP3[y]||{ids:[],hm:[]};let slots=[0,1,2,3,4].map(i=>pool.some(b=>b.id===T.ids[i])?T.ids[i]:''),hm=(T.hm||[]).filter(id=>pool.some(b=>b.id===id));
  let mode=start==='hm'?'hm':'places',act=typeof start==='number'&&start>=0&&start<5?start:0;
  const nextOpen=from=>{for(let k=1;k<=5;k++){const j=(from+k)%5;if(!slots[j])return j}return from};
  const draw=()=>{seg('t3-mode',[['places','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20.5h18 M3.5 20.5v-6h5.5v6 M9 20.5V10h6v10.5 M15 20.5v-4.5h5.5v4.5 M12 3.5l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z"/></svg><span>Places</span>'],['hm','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z"/></svg><span>Mentions</span>']],()=>mode,v=>{mode=v;draw()});
    $('t3-slots').hidden=mode!=='places';
    $('t3-slots').innerHTML=[0,1,2,3,4].map(i=>{const b=slots[i]&&beanById(slots[i]);return '<div class="t3slot'+(i>2?' sm':'')+(i===act?' act':'')+(b?' full':'')+'" style="--m:'+MEDAL[i+1]+'"><button type="button" class="t3s-main" data-sl="'+i+'" aria-pressed="'+(i===act)+'">'+
      '<span class="t3s-pic">'+(b?beanPic(b,'xs'):'<span class="t3s-n">'+(i+1)+'</span>')+'</span><span class="t3s-tx"><small>'+MEDALN[i+1]+'</small><b>'+(b?esc(beanTitle(b)):'Open')+'</b></span></button>'+(b?'<button type="button" class="t3s-x" data-unset="'+i+'" aria-label="Clear '+MEDALN[i+1]+'">'+XI+'</button>':'')+'</div>'}).join('');
    // The coffees: built once for each mode, then only the rows a pick changes are updated (each pick used to build all
    // of them again, photos and all: a tenth of a second on a phone with a big gallery).
    const optState=b=>{const r=slots.indexOf(b.id)+1,m=hm.includes(b.id),on=mode==='places'?!!r:m;
      return{r,m,on,col:mode==='places'?(MEDAL[r]||'var(--line)'):(m?'var(--honey)':'var(--line)'),sub:esc([b.roaster,mode==='places'&&m?'Honourable mention':''].filter(Boolean).join(' · ')),end:mode==='places'?(r?String(r):''):(m?HM_SVG:'')}};
    const listKey=mode+'|'+(mode==='hm'?slots.join(','):'');
    if($('t3-list')._k!==listKey){$('t3-list')._k=listKey;
      const L=$('t3-list'),opts=(mode==='hm'?pool.filter(b=>!slots.includes(b.id)):pool),row=(b,cv)=>{const o=optState(b);
        return '<button type="button" class="t3opt'+(cv?' cv':'')+(o.on?' lit':'')+'" data-t3="'+b.id+'" aria-pressed="'+o.on+'" style="--m:'+o.col+'">'+beanPic(b,'xs')+
        '<span class="t3o-tx"><b>'+esc(beanTitle(b))+'</b><small>'+o.sub+'</small>'+beanRow(b.rating,'sm')+'</span><span class="t3o-r">'+o.end+'</span></button>'};
      // The first screen of rows (four: the five places above leave room for about that many) comes with the tap; the rest (out of sight below) just after the sheet is drawn, so a
      // year of 80 coffees doesn't hold the sheet back. Their photos come in as the list is scrolled to them.
      L.innerHTML=opts.slice(0,4).map(b=>row(b)).join('');L.querySelectorAll('[data-bimg]').forEach(loadImg);
      // The rest in quiet moments, six at a time (ten made a frame long enough to feel on a phone), once the sheet has slid in (added in one go, they held up its slide).
      let at=4;const more=()=>{if(!L.isConnected||L._k!==listKey||at>=opts.length)return;const n=L.children.length;
        L.insertAdjacentHTML('beforeend',opts.slice(at,at+6).map(b=>row(b,1)).join(''));at+=6;
        [...L.children].slice(n).forEach(el=>{const im=el.querySelector('[data-bimg]');if(im){if(BIO)BIO.observe(im);else loadImg(im)}});
        if(at<opts.length)(window.requestIdleCallback||setTimeout)(more,{timeout:300})};
      if(opts.length>4)setTimeout(()=>(window.requestIdleCallback||setTimeout)(more,{timeout:400}),380)}
    else $('t3-list').querySelectorAll('[data-t3]').forEach(el=>{const b=beanById(el.dataset.t3);if(!b)return;const o=optState(b),on=String(o.on);
      if(el.getAttribute('aria-pressed')!==on){el.setAttribute('aria-pressed',on);el.classList.toggle('lit',o.on)}if(el.style.getPropertyValue('--m')!==o.col)el.style.setProperty('--m',o.col);
      const sm=el.querySelector('.t3o-tx small');if(sm&&sm.innerHTML!==o.sub)sm.innerHTML=o.sub;const e=el.querySelector('.t3o-r');if(e&&e.innerHTML!==o.end)e.innerHTML=o.end});
    $('t3-msg').innerHTML=mode==='places'?'Choose your <b style="color:color-mix(in srgb,'+MEDAL[act+1]+' 55%,var(--ink))">'+(act<3?MEDALN[act+1].toLowerCase():MEDALN[act+1]+' place')+'</b> coffee'+(slots[act]?', or tap it again to clear the place.':'.')
      :'Tap the coffees that nearly made it. Up to three'+(hm.length?': '+Math.min(hm.length,HM_MAX)+' of 3 chosen'+(hm.length>HM_MAX?'. Remove '+(hm.length-HM_MAX)+' to keep it to three.':'.'):'.');
    hydrateImgs($('t3-slots'))};
  $('vd-in').innerHTML='<div class="vd-head" style="--c:'+MEDAL[1]+'"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:'+MEDAL[1]+'"></i>Favourites of '+y+'</span><h2 id="vd-title">Crown your favourites</h2>'+
    '<div class="seg scrollrow ntab" id="t3-mode" role="group" aria-label="Places or honourable mentions"></div><div class="t3slots five" id="t3-slots"></div><p class="vd-sub" id="t3-msg"></p></div>'+
    '<div class="vd-body"><div class="t3list" id="t3-list"></div><div class="actions"><button class="btn" id="t3-save">Save my favourites</button>'+ib('reset','id="t3-clear"','Clear all')+'</div></div>';
  $('t3-slots').onclick=e=>{const x=e.target.closest('[data-unset]');if(x){slots[+x.dataset.unset]='';act=+x.dataset.unset;draw();return}const s=e.target.closest('[data-sl]');if(s){act=+s.dataset.sl;draw()}};
  $('t3-list').onclick=e=>{const o=e.target.closest('[data-t3]');if(!o)return;const id=o.dataset.t3;
    if(mode==='hm'){const k=hm.indexOf(id);if(k>=0)hm.splice(k,1);else if(slots.includes(id)){toast('It already has a place in your top 5');return}else if(hm.length>=HM_MAX){toast('Up to three honourable mentions: remove one to add another');return}else hm.push(id);draw();return}
    const at=slots.indexOf(id);if(at===act)slots[act]='';else{if(at>=0)slots[at]=slots[act];slots[act]=id;hm=hm.filter(x=>x!==id);act=nextOpen(act)}draw()};
  $('t3-clear').onclick=()=>{slots=['','','','',''];hm=[];act=0;draw()};
  $('t3-save').onclick=()=>{const any=slots.some(Boolean)||hm.length;
    if(any)TOP3[y]={ids:slots.slice(),hm:hm.slice(),snap:[...slots.filter(Boolean),...hm].map(id=>{const b=beanById(id);return{id,name:beanTitle(b),roaster:b.roaster,origin:b.origin,rating:b.rating}}),at:Date.now()};else delete TOP3[y];
    saveTop3();d.close();BPOD=y;BVIEW='top3';checkTrophies();renderBeans();toast(any?'Favourites of '+y+' saved':'Favourites of '+y+' cleared')};
  draw();showDlg(d);d.scrollTop=0;$('vd-x').onclick=()=>d.close()}
// The app may have opened on the Beans page before this part loaded.
// Brews logged from the timer once kept the coffee only as a link to its bag, so they read "Untitled": give them its name.
function nameLogBeans(){let n=0;for(const l of LOG){if(l.coffee||(l.by&&l.by!==ME))continue;const id=(l.snap&&l.snap.bean&&l.snap.bean.id)||l.beanId,b=id&&beanById(id);if(b){l.coffee=beanTitle(b);queue('put',l.id,l);n++}}if(n){save('bb-log',LOG);renderLog()}}
window.BEANS_OK=1;nameLogBeans();
// The log may have been drawn before the gallery was read (its photos then fell back to letters): drawn again now.
if($('log').classList.contains('pgon'))renderLogList();else LOGL_STALE=true;renderPatterns();
if(beanSync())retuneIfAuto();paintCup();if(GROUP)soonCabinet();checkTrophies();renderDBean();if($('beans').classList.contains('pgon'))renderBeans();if($('settings').classList.contains('pgon'))renderSettings();
