/* ================= SYNC ================= */
// Signed in, what you keep follows your account to every phone and the website: your coffees with their diaries,
// brews, recipes, scans and photos (and roastery logos), the scanner's memory of roasteries, your Top 5, trophies and favourites, your gear and calibration, and the app's look.
// Each item is compared three ways: this device, the account, and how both looked at the last sync. So a coffee
// edited on the phone and a brew logged on the website both survive; the same item changed in two places keeps this
// device's version, except when a device joins the account for the first time, where the account's copy wins.
// Changes made here go up a few seconds later. Changes from your other devices come in when the app opens or you
// return to it; the page then reloads once to show them.
// Layout in the database (each account reads and writes only its own, see the README):
//   users/<uid>/data/col/<list>/<id>  {t, d: the item as JSON} or {t, del:1}
//   users/<uid>/data/kv/<key>         {t, d: the stored text} or {t, del:1}
//   users/<uid>/data/img/<key>        {t, s: a fingerprint of the photo} or {t, del:1}
//   userimg/<uid>/<key>               the photo itself
const SYNC_COLS=['bb-beans','bb-log','bb-scans','bb-myrecipes'];
const SYNC_KEYS=['bb-top3','bb-yearly','bb-advent','bb-trophies','bb-favs','bb-custom-grinders','bb-mygrinders','bb-mybrewers','bb-base3','bb-calc','bb-ui','bb-theme','bb-cardstyle','bb-group','bb-name','bb-blends','bb-dialnext','bb-favro','bb-rosort','bb-planlearn','bb-roasteries','bb-rofavbean','bb-rohome'];
const SYNC_ID=/^[A-Za-z0-9_:-]{1,40}$/;
// Photos sync by id; a roastery's logo is kept under its name ("logo:kuf roastery"), so it gets its own rule (anything a
// database key can hold).
const syncImgKey=k=>SYNC_ID.test(k)||/^logo:[^.$#\[\]\/\u0000-\u001f\u007f]{1,60}$/.test(k);
// The scanner's memory (the words on each roastery's bags and the look of its bags) is learnt on each phone from its own
// scans, so two copies are put together rather than one replacing the other: each word keeps the higher count, and
// every bag's look is kept (this device's where both have one).
function romemMerge(a,b){let A,B;try{A=JSON.parse(a)||{};B=JSON.parse(b)||{}}catch(e){return a}const t={},v=Object.assign({},B.v||{},A.v||{});
  for(const src of [B.t||{},A.t||{}])for(const r in src){const o=t[r]||(t[r]={});for(const w in src[r])o[w]=Math.max(o[w]||0,+src[r][w]||0)}
  return JSON.stringify({t,v})}
const fnv=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)}return(h>>>0).toString(36)+'.'+s.length.toString(36)};
// Photos are large: their fingerprint is taken from the length and both ends.
const imgSig=v=>fnv(v.length+v.slice(0,4000)+v.slice(-4000));
// Bumped when the account is deleted: a sync started before stops before its next write.
let SYNC_GEN=0;
let SHADOW=load('bb-syncshadow',null),SYNC_AT=+load('bb-syncat',0)||0,SYNC_ERR='',SYNC_BUSY=false,SYNC_MORE=0,SYNC_T=null;
const syncOn=()=>!!(window.PROFILE_OK&&ACCT&&SYNC_DB);
const syncBase=()=>SYNC_DB.replace(/\/+$/,'');
// The lists as stored, keyed by id. Brews and recipes other people added to a shared log are never copied into your
// account, in the log or after leaving it (#209, #265). (held: what's left out for that reason. It's still here, so it isn't a
// deletion: older versions had put your friends' recipes, and yours from under an earlier name, in the account.)
function localList(k){let a;try{a=JSON.parse(localStorage.getItem(k)||'[]')}catch(e){a=[]}if(!Array.isArray(a))a=[];const m=new Map(),held=new Set();
  for(const x of a)if(x&&typeof x.id==='string'&&SYNC_ID.test(x.id)){if(k==='bb-log'&&!ownLog(x)||k==='bb-myrecipes'&&!ownRec(x))held.add(x.id);else m.set(x.id,JSON.stringify(x))}return{a,m,held}}
// One item, three ways. Returns 'push', 'pull' or '' (nothing to do), and settles the shadow when both already agree.
// The last agreed copy of each coffee and recipe is kept too, so when one was changed in two places the two
// changes can be put together field by field: tasting notes added on the phone and a brew that updated the bag on the
// website both survive, instead of one whole copy replacing the other. Brews and scans aren't kept: brews are rarely
// edited in two places, and the copies would take a lot of room.
const SYNC_BASE_COLS=['bb-beans','bb-myrecipes'];
const jeq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function syncFieldMerge(base,local,remote){const out={},keys=new Set([...Object.keys(base),...Object.keys(local),...Object.keys(remote)]);
  for(const k of keys){const B=base[k],L=local[k],R=remote[k];
    if(jeq(L,B)){if(R!==undefined)out[k]=R;continue}if(jeq(R,B)||jeq(L,R)){if(L!==undefined)out[k]=L;continue}
    // Both changed. Lists of entries with ids (diary, cups) keep every entry; tasting notes keep every note; anything
    // else keeps this device's value.
    if(Array.isArray(L)&&Array.isArray(R)&&L.concat(R).every(x=>x&&typeof x==='object'&&typeof x.id==='string')){const m=new Map();for(const x of R)m.set(x.id,x);for(const x of L)m.set(x.id,x);
      const gone=new Set((Array.isArray(B)?B:[]).map(x=>x&&x.id).filter(id=>!L.some(x=>x.id===id)||!R.some(x=>x.id===id)));out[k]=[...m.values()].filter(x=>!gone.has(x.id));continue}
    if(k==='flavours'&&typeof L==='string'&&typeof R==='string'){const sp=t=>t.split(/\s*[,;·]\s*/).map(x=>x.trim()).filter(Boolean),seen=new Set(),bs=new Set(sp(B||'').map(x=>x.toLowerCase()));
      const lw=sp(L),rw=sp(R),drop=new Set([...bs].filter(x=>!lw.some(w=>w.toLowerCase()===x)||!rw.some(w=>w.toLowerCase()===x)));
      out[k]=[...lw,...rw].filter(w=>{const f=w.toLowerCase();if(seen.has(f)||drop.has(f))return false;seen.add(f);return true}).join(', ');continue}
    if(L!==undefined)out[k]=L}
  return out}
function syncMerge(H,sk,local,remoteText){const s=H[sk],lh=local==null?null:fnv(local),rh=remoteText==null?null:fnv(remoteText);
  if(lh===rh){if(lh===null)delete H[sk];else H[sk]=lh;return ''}
  const lc=lh!==(s===undefined?null:s),rc=rh!==(s===undefined?null:s);
  return lc&&rc?(s===undefined?'pull':'push'):lc?'push':rc?'pull':''}
// apply: also bring in other devices' changes (only when the page can reload safely). Returns true when it did.
async function sync(apply){if(!syncOn())return false;if(SYNC_BUSY){SYNC_MORE=Math.max(SYNC_MORE,apply?2:1);return false}
  SYNC_BUSY=true;let pulled=false;const gen=SYNC_GEN,live=()=>{if(gen!==SYNC_GEN)throw Object.assign(new Error('stopped'),{stopped:1})};
  try{const tok=await idToken();if(!tok)return false;const uid=encodeURIComponent(ACCT.uid),q='.json?auth='+encodeURIComponent(tok);
    if(!SHADOW||SHADOW.uid!==ACCT.uid)SHADOW={uid:ACCT.uid,h:{}};const H=SHADOW.h,now=Date.now();
    const res=await fetch(syncBase()+'/users/'+uid+'/data'+q);if(!res.ok)throw Object.assign(new Error('read'),{status:res.status});const R=(await res.json())||{};
    const up={},done=[],pulls=[];const txt=r=>r&&!r.del&&typeof r.d==='string'?r.d:null;
    // Lists, item by item.
    const RAW={};
    // The phones your brews came from (the account only holds your own): learnt before the log is read, so they count
    // as yours here too.
    {let add=false;for(const r of Object.values((R.col&&R.col['bb-log'])||{})){const t=txt(r);if(!t)continue;try{const b=JSON.parse(t).byId;if(typeof b==='string'&&b&&!OWNDEV.has(b)){OWNDEV.add(b);add=true}}catch(e){}}
      if(add)save('bb-owndev',[...OWNDEV])}
    for(const k of SYNC_COLS){RAW[k]=localStorage.getItem(k);const L=localList(k),RC=(R.col&&R.col[k])||{},pre='c|'+k+'|';
      const ids=new Set([...L.m.keys(),...Object.keys(RC).filter(i=>SYNC_ID.test(i)),...Object.keys(H).filter(x=>x.startsWith(pre)).map(x=>x.slice(pre.length))]);
      const sets=new Map(),dels=new Set();
      for(const id of ids){if(L.held.has(id))continue;const l=L.m.has(id)?L.m.get(id):null,r=txt(RC[id]),bt=SYNC_BASE_COLS.includes(k)&&SHADOW.b?SHADOW.b[pre+id]:null;
        // Changed here and in the account since the last sync: put the two together field by field. This needs the page
        // to reload afterwards, so it waits for a sync that can (until then nothing is sent, and nothing is lost).
        if(l!=null&&r!=null&&bt&&H[pre+id]!==undefined&&fnv(l)!==H[pre+id]&&fnv(r)!==H[pre+id]&&l!==r){if(!apply)continue;
          let mt;try{mt=JSON.stringify(syncFieldMerge(JSON.parse(bt),JSON.parse(l),JSON.parse(r)))}catch(e){mt=l}
          up['col/'+k+'/'+id]={t:now,d:mt};if(mt!==l)sets.set(id,mt);done.push([pre+id,mt]);continue}
        const a=syncMerge(H,pre+id,l,r);
        if(!a&&l!=null&&l===r&&bt!==l&&SYNC_BASE_COLS.includes(k)){SHADOW.b=SHADOW.b||{};SHADOW.b[pre+id]=l}
        if(a==='push'){up['col/'+k+'/'+id]=l==null?{t:now,del:1}:{t:now,d:l};done.push([pre+id,l])}
        else if(a==='pull'&&apply){if(r==null)dels.add(id);else sets.set(id,r);done.push([pre+id,r])}}
      if(sets.size||dels.size){const out=[];for(const x of L.a){const id=x&&x.id;if(dels.has(id))continue;if(sets.has(id)){out.push(JSON.parse(sets.get(id)));sets.delete(id)}else out.push(x)}
        for(const v of sets.values())out.unshift(JSON.parse(v));pulls.push([k,JSON.stringify(out)])}}
    // Settings, each as a whole.
    // The scanner's memory: both copies put together, here and in the account.
    {const k='bb-romem',l=localStorage.getItem(k),r=txt(R.kv&&R.kv[k]);
      if(l!=null&&r!=null&&l!==r){const m=romemMerge(l,r);if(m!==r)up['kv/'+k]={t:now,d:m};// (safe without the page reloading: the memory in use is updated in place)
      if(m!==l){localStorage.setItem(k,m);try{const o=JSON.parse(m);RMEM.t=o.t;RMEM.v=o.v}catch(e){}}done.push(['k|'+k,m])}
      else{const a=syncMerge(H,'k|'+k,l,r);if(a==='push'){up['kv/'+k]=l==null?{t:now,del:1}:{t:now,d:l};done.push(['k|'+k,l])}else if(a==='pull'&&apply){pulls.push([k,r]);done.push(['k|'+k,r])}}}
    for(const k of SYNC_KEYS){const l=localStorage.getItem(k),r=txt(R.kv&&R.kv[k]),a=syncMerge(H,'k|'+k,l,r);
      if(a==='push'){up['kv/'+k]=l==null?{t:now,del:1}:{t:now,d:l};done.push(['k|'+k,l])}else if(a==='pull'&&apply){pulls.push([k,r]);done.push(['k|'+k,r])}}
    // Photos: uploaded and fetched one by one, their fingerprints listed with the rest.
    const imgs=await BIMG.all(),RI=R.img||{},keys=new Set([...Object.keys(imgs).filter(syncImgKey),...Object.keys(RI).filter(syncImgKey),...Object.keys(H).filter(x=>x.startsWith('i|')).map(x=>x.slice(2))]);
    const imgUrl=k=>syncBase()+'/userimg/'+uid+'/'+encodeURIComponent(k)+q;
    for(const k of keys){const l=typeof imgs[k]==='string'?imgSig(imgs[k]):null,r=RI[k]&&!RI[k].del?RI[k].s:null,a=syncMerge(H,'i|'+k,l,r);
      if(a==='push'){live();const w=await fetch(imgUrl(k),l==null?{method:'DELETE'}:{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(imgs[k])});
        if(!w.ok)throw Object.assign(new Error('photo'),{status:w.status});up['img/'+k]=l==null?{t:now,del:1}:{t:now,s:l};done.push(['i|'+k,l])}
      else if(a==='pull'&&apply){if(r==null)await BIMG.del(k);else{const g=await fetch(imgUrl(k));const v=g.ok?await g.json():null;if(typeof v!=='string'||!/^data:image\//.test(v))continue;await BIMG.put(k,v)}
        pulled=true;done.push(['i|'+k,r])}}
    if(Object.keys(up).length){live();const w=await fetch(syncBase()+'/users/'+uid+'/data'+q,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(up)});if(!w.ok)throw Object.assign(new Error('write'),{status:w.status})}
    // A list edited here while the sync was talking to the account isn't overwritten: its changes from the account
    // wait for the next sync, which also sends the new edit.
    live();const busy=new Set(pulls.map(([k])=>k).filter(k=>k in RAW&&localStorage.getItem(k)!==RAW[k]));
    for(const [k,v] of pulls){if(busy.has(k))continue;if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v);pulled=true}
    SHADOW.b=SHADOW.b||{};
    for(const [sk,v] of done){if(busy.has(sk.split('|')[1]))continue;if(v==null){delete H[sk];delete SHADOW.b[sk]}else{H[sk]=fnv(v);if(sk.startsWith('c|')&&SYNC_BASE_COLS.includes(sk.split('|')[1]))SHADOW.b[sk]=v}}
    save('bb-syncshadow',SHADOW);SYNC_AT=Date.now();save('bb-syncat',SYNC_AT);SYNC_ERR=''}
  // A refusal (401/403) means the database's rules don't let accounts keep their data yet (see the README).
  catch(e){if(e.stopped)return false;SYNC_ERR=navigator.onLine===false?'offline':e.status===401||e.status===403?'rules':'error'}
  finally{SYNC_BUSY=false;const more=SYNC_MORE;SYNC_MORE=0;if(more)setTimeout(()=>more===2?syncNow():sync(false),200)}
  return pulled}
// Safe to reload: no sheet open and nothing being typed.
const syncSafe=()=>!document.querySelector('dialog[open]')&&!(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName));
// Bring everything in and show it. A page that has just reloaded for a sync only sends its own changes, so two devices
// can never bounce reloads back and forth.
// Asked for with Sync now, it brings everything in straight away, even with the profile open.
async function syncNow(force){if(!syncOn())return;let last=0;try{last=+sessionStorage.getItem('bb-syncreload')||0}catch(e){}
  const since=Date.now()-last,apply=force===true||syncSafe()&&since>5000;const pulled=await sync(apply);
  if(pulled){try{sessionStorage.setItem('bb-syncreload',String(Date.now()))}catch(e){}location.reload();return}
  if(!apply){if(since<=5000)setTimeout(syncNow,5200-since);else SYNC_WAIT=true}if(window.PROFILE_OK)profileChanged()}
let SYNC_WAIT=false;
// Send this device's changes a few seconds after the last one.
function syncSoon(){if(!syncOn())return;clearTimeout(SYNC_T);SYNC_T=setTimeout(()=>sync(false).then(()=>{if(window.PROFILE_OK)profileChanged()}),4000)}
// Every saved change to a synced list or setting, and every photo saved or removed, sends it up.
{const set=Storage.prototype.setItem,rm=Storage.prototype.removeItem,watch=k=>SYNC_COLS.includes(k)||SYNC_KEYS.includes(k);
  Storage.prototype.setItem=function(k,v){set.call(this,k,v);if(this===window.localStorage&&watch(k))syncSoon()};
  Storage.prototype.removeItem=function(k){rm.call(this,k);if(this===window.localStorage&&watch(k))syncSoon()}}
{const put=BIMG.put,del=BIMG.del;BIMG.put=(k,v)=>put(k,v).then(r=>{syncSoon();return r});BIMG.del=k=>del(k).then(r=>{syncSoon();return r})}
// Another account starts the comparison afresh (see sync); deleting the account removes its data. Signing out keeps the record, so
// what was changed while signed out is known to be newer when you sign back in (#529: the account's old copy won).
function syncForget(){SHADOW=null;SYNC_AT=0;try{localStorage.removeItem('bb-syncshadow');localStorage.removeItem('bb-syncat')}catch(e){}}
// A backup was restored: what it holds counts as changed here and goes up to the account; what it doesn't hold is compared afresh, so
// it comes back from the account instead of being deleted there. Photos lose their record until each is put back (a sync in
// between would take them for deleted): call what this returns with the ones that were.
function syncRestored(keepImgs){if(!SHADOW)return syncForget();SYNC_GEN++;const was=SHADOW.h,L={},h={},b={};for(const k of SYNC_COLS)L[k]=localList(k);
  for(const sk in was){const [t,k]=sk.split('|'),id=sk.slice(t.length+k.length+2);
    if(t==='i'?keepImgs:t==='k'?localStorage.getItem(k)!=null:L[k]&&(L[k].m.has(id)||L[k].held.has(id))){h[sk]=was[sk];if(SHADOW.b&&SHADOW.b[sk])b[sk]=SHADOW.b[sk]}}
  SHADOW={uid:SHADOW.uid,h,b};save('bb-syncshadow',SHADOW);
  return imgs=>{for(const k of imgs)if(was['i|'+k]!==undefined)h['i|'+k]=was['i|'+k];save('bb-syncshadow',SHADOW)}}
// Every delete (profile, data, photos) must go through before the account itself goes; any refusal or failure throws,
// so the account is kept and the data is never left behind with no account to reach it.
async function syncWipe(tok){const uid=encodeURIComponent(ACCT.uid),q='.json?auth='+encodeURIComponent(tok);
  for(const p of ['/profiles/'+uid,'/users/'+uid,'/userimg/'+uid]){let r=null;try{r=await fetch(syncBase()+p+q,{method:'DELETE'})}catch(e){}
    if(!r||!r.ok)throw new Error('Couldn’t delete your saved data just now, so your account is kept. Check your connection and try again.')}syncForget()}
// When to sync: on opening, on coming back to the app, when back online, and when a sheet that held it up closes.
// The first one waits until the app has settled (after the opening scene and the first page), in an idle moment.
if(syncOn())setTimeout(()=>(window.requestIdleCallback||setTimeout)(()=>syncNow(),{timeout:1500}),2400);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&syncOn()&&Date.now()-SYNC_AT>20000)syncNow()});
addEventListener('online',()=>syncSoon());
document.addEventListener('close',()=>{if(SYNC_WAIT){SYNC_WAIT=false;setTimeout(syncNow,500)}},true);
// The line on the profile card.
// Shown only when something is wrong: working sync needs no mention.
function syncLine(){if(!syncOn()||!SYNC_ERR)return '';const ago=SYNC_AT?Math.round((Date.now()-SYNC_AT)/60000):-1;
  const when=SYNC_ERR==='offline'?'Offline: changes go up when you’re back':SYNC_ERR==='rules'?'The database turned sync away':SYNC_ERR?'Couldn’t sync just now':ago<0?'Not synced yet':ago<1?'Synced just now':'Synced '+(ago<60?ago+' min ago':Math.round(ago/60)+' h ago');
  return '<div class="me-row me-syncrow'+(SYNC_ERR?' off':'')+'"><span class="me-ic me-tile" aria-hidden="true">'+SYNC_SVG+'</span><span class="me-rt"><b>'+when+'</b>'+(SYNC_ERR==='rules'?'<small>Its rules don’t allow saving your data yet. Publish the rules from the README in the Firebase console.</small>':'')+'</span><button type="button" class="linkbtn" id="pf-sync">Sync now</button></div>'}
$('vd').addEventListener('click',e=>{const b=e.target.closest('#pf-sync');if(!b||b.disabled)return;b.disabled=true;b.textContent='Syncing…';
  syncNow(true).then(()=>toast(SYNC_ERR==='offline'?'You’re offline. Your changes go up when you’re back':SYNC_ERR==='rules'?'The database turned sync away: its rules need publishing':SYNC_ERR?'Couldn’t sync. Try again in a moment':'Everything’s in sync',SYNC_ERR?'err':''))});
