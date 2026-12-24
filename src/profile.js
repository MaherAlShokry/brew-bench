/* ================= YOUR PROFILE ================= */
// Who's brewing: a nickname, a few words, a face and the coffee you love. It is saved on this device and, once you
// sign in with email or Google (Firebase Authentication, over REST like the shared log), it follows you to your other
// phones and the website; sync.js carries everything else you save.

// Firebase settings for signing in (see README). Without an apiKey accounts are off and the profile stays on this device.
// googleClientId is the Web client ID Firebase creates when Google sign-in is switched on. A 'bb-fbcfg' value in
// localStorage overrides these, for testing.
const FB_AUTH={apiKey:'AIzaSyATeoG104Y_UEEsBK03z8Nq2qMBgKyI5Dk',googleClientId:'82914335375-jvcdl4lpjg916s2qu5k4bilsqmmhhf5g.apps.googleusercontent.com'};
const AUTHCFG=(()=>{try{return Object.assign({},FB_AUTH,JSON.parse(localStorage.getItem('bb-fbcfg')||'{}'))}catch(e){return FB_AUTH}})();
const AUTH_ON=!!AUTHCFG.apiKey;
// Google's sign-in window doesn't open inside an app's web view, so the Android app signs in with email.
// On the website, Google's own button; in the Android app, Android's Google account sheet (the web button can't run in
// an app's web view: Google blocks it there).
const GOOGLE_ON=()=>AUTH_ON&&!!AUTHCFG.googleClientId&&(!NATIVE||!!plugin('SocialLogin'));

const STYLES=[['bright','Light and bright'],['sweet','Sweet and balanced'],['choc','Chocolate and nuts'],['wild','Wild ferments'],['espresso','Espresso first'],['milk','Milk drinks']];
const AV_EMOJI=['☕','🫘','🌱','🍒','🌸','🍋','🍫','🔥','⛰️','🫖','🐦','🌙'];
const AV_COL=['#8A5A3B','#A8432F','#C9964A','#4F8A74','#6E8FA8','#9A7390','#5B5F66','#2F2622'];
const PHOTO_RE=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
// Banners behind your face on the profile: drawn ones in the app's coffee colours, or a photo of your own.
const svgBg=(w,h,body)=>"url('data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>').replace(/'/g,'%27')+"')";
const BEAN=(x,y,r)=>'<g transform="translate('+x+' '+y+') rotate('+r+')"><ellipse rx="7" ry="10"/><path d="M0-9c-3.5 5 3.5 13 0 18"/></g>';
const BANNERS={
  crema:{name:'Crema',bg:'#8A5030'},
  beans:{name:'Beans',bg:svgBg(72,72,'<g fill="none" stroke="#F3E3C8" stroke-opacity=".2" stroke-width="1.8">'+BEAN(18,20,-30)+BEAN(54,54,28)+BEAN(52,14,70)+BEAN(16,58,-80)+'</g>')+' 0 0/72px 72px,#2E1C14'},
  farm:{name:'Farm',bg:'#3E5C33'},
  sunrise:{name:'Harvest sun',bg:'#C2643A'},
  cherry:{name:'Cherries',bg:svgBg(80,80,'<g fill="#E0473B" fill-opacity=".55"><circle cx="20" cy="22" r="7"/><circle cx="31" cy="27" r="6"/><circle cx="60" cy="58" r="7"/><circle cx="50" cy="63" r="6"/></g><g fill="none" stroke="#9FC27A" stroke-opacity=".6" stroke-width="1.6"><path d="M20 15c2-6 8-9 14-8M31 21c1-5 2-9 3-14M60 51c2-6 8-9 14-8M50 57c0-5 2-9 4-14"/></g>')+' 0 0/80px 80px,#5A1613'},
  night:{name:'Late night',bg:'radial-gradient(1.2px 1.2px at 12% 22%,#FFF8EE 98%,transparent),radial-gradient(1px 1px at 72% 14%,#FFF8EE 98%,transparent),radial-gradient(1.4px 1.4px at 38% 60%,#FFF8EE 98%,transparent),radial-gradient(1px 1px at 88% 66%,#FFF8EE 98%,transparent),radial-gradient(1.2px 1.2px at 58% 36%,#FFF8EE 98%,transparent),#1E2338'},
  latte:{name:'Latte',bg:'radial-gradient(circle at 102% 50%,rgba(243,227,200,.5) 0 22px,transparent 23px 31px,rgba(243,227,200,.4) 32px 42px,transparent 43px 52px,rgba(243,227,200,.3) 53px 64px,transparent 65px 75px,rgba(243,227,200,.2) 76px 88px,transparent 89px),#7A4A2A'}};
const okBanner=v=>typeof v==='string'&&(BANNERS.hasOwnProperty(v)||(v.length<300000&&PHOTO_RE.test(v)))?v:'';
// The banner as a CSS background, darkened at the foot so your name stays readable on any picture. '' is the
// standard roast, tinted with your colour.
function bannerBg(p){const b=p&&p.banner;if(!b)return '';const shade='linear-gradient(rgba(18,10,6,.3),rgba(18,10,6,.3))';
  return shade+','+(BANNERS[b]?BANNERS[b].bg:"url('"+b+"') 50% "+(p.bpos??50)+'%/cover no-repeat')}
// Anything read back (from storage, a backup or the server) is checked field by field.
function okProfile(p){if(!p||typeof p!=='object')return null;const s=(v,n)=>str(v,n).replace(/[\u0000-\u001f\u007f]/g,'');const nick=s(p.nick,30);if(!nick)return null;const av=p.av&&typeof p.av==='object'?p.av:{};
  return{nick,name:s(p.name,40),brief:s(p.brief,160),city:s(p.city,40),style:STYLES.some(x=>x[0]===p.style)?p.style:'',brewer:BREWERS[p.brewer]?CANONB(BREWERS[p.brewer].of||p.brewer):'',
    origin:typeof p.origin==='string'&&oInfo(p.origin)?p.origin:'',av:{e:AV_EMOJI.includes(av.e)?av.e:'',c:AV_COL.includes(av.c)?av.c:AV_COL[0]},
    photo:typeof p.photo==='string'&&p.photo.length<120000&&PHOTO_RE.test(p.photo)?p.photo:'',banner:okBanner(p.banner),bpos:Math.max(0,Math.min(100,Math.round(+p.bpos)))||(+p.bpos===0?0:50),since:+p.since||Date.now(),updated:+p.updated||0}}
let PROFILE=okProfile(load('bb-profile',null));
let ACCT=load('bb-account',null);if(!(ACCT&&typeof ACCT.uid==='string'&&typeof ACCT.refresh==='string'))ACCT=null;
// The shared log signs your entries with your nickname unless you gave it another name.
if(PROFILE&&!ME)ME=PROFILE.nick;
function saveProfile(p){p.updated=Date.now();PROFILE=p;save('bb-profile',p);if(!ME||ME===p.nick)ME=p.nick;pushProfile();profileChanged()}
function profileChanged(){renderMe();if(typeof renderShare==='function')renderShare();if(typeof renderWelcome==='function')renderWelcome();const d=$('vd');if(d.open&&d.dataset.me&&!d.classList.contains('closing'))openMe(true);if(window.BEANS_OK&&$('bg-hero'))renderBeanHero();if($('settings').classList.contains('pgon'))renderSettings()}
// The profile stays live: a brew logged or a coffee changed while it is open (here, on the timer over it, or synced
// from another phone) redraws it in place, once per burst of saves, keeping where you had scrolled to.
var ME_T=0;function meSoon(){clearTimeout(ME_T);ME_T=setTimeout(()=>{const d=$('vd');if(!d.open||!d.dataset.me||d.classList.contains('closing'))return;const y=d.scrollTop;openMe(true);d.scrollTop=y},120)}
// Your face in the top bar (phones) and at the end of the tab bar (larger screens). It opens your profile.
// The top bar's profile pill: your picture, the time of day's greeting and your name (a way to make a profile until
// there is one). The greeting is kept current as the day goes on (meGreet, from the Brew page's welcome).
function meGreetText(){const h=new Date().getHours();return h<5?'Late-night brew':h<12?'Good morning':h<17?'Good afternoon':h<22?'Good evening':'Late-night brew'}
function meGreet(){const s=document.querySelector('#ab-me .me-tx small');if(s&&s.textContent!==meGreetText())s.textContent=meGreetText()}
function renderMe(){for(const id of ['ab-me','tab-me']){const b=$(id);if(!b)continue;b.innerHTML=avatarHTML(PROFILE,id==='ab-me'?42:30)+(id==='ab-me'?'<span class="me-tx"><small>'+meGreetText()+'</small> <b>'+(PROFILE?esc(PROFILE.nick):'Make your profile')+'</b></span><span class="vh">'+(PROFILE?': your profile':'')+'</span>':'');
  // The top bar's pill is named by the words on it (greeting and name, #449); the tab bar's is a picture only.
  if(id==='ab-me')b.removeAttribute('aria-label');else b.setAttribute('aria-label',PROFILE?'Your profile: '+PROFILE.nick:'Create your profile')}}
// Your profile answers the tap first, then builds (as Trophies and the coffee pages do); a redraw is at once.
function openMe(again){if(!again&&!$('vd').open&&fromTap(()=>openMeNow()))return;openMeNow(again)}
function openMeNow(again){const d=$('vd');$('vd-in').innerHTML=meHTML();d.dataset.me=1;$('vd-x').onclick=()=>d.close();
  if(!again){showDlg(d);d.scrollTop=0;d.addEventListener('close',()=>{delete d.dataset.me},{once:true})}
  // Your name on one line: the type steps down until it fits, and wraps only if it still can't at 18 px.
  const h=d.querySelector('.mx-nc h2');if(h){let f=parseFloat(getComputedStyle(h).fontSize);while(h.scrollWidth>h.clientWidth&&f>18){f-=1;h.style.setProperty('font-size',f+'px','important')}if(h.scrollWidth>h.clientWidth)h.style.whiteSpace='normal'}}
for(const id of ['ab-me','tab-me'])if($(id))$(id).onclick=()=>openMe();

/* ---------- The face ---------- */
const PERSON_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 19.5c.9-3.6 3.8-5.6 7.2-5.6s6.3 2 7.2 5.6"/></svg>';
const initials=p=>p.nick.split(/\s+/).filter(Boolean).map(w=>[...w][0]).join('').slice(0,2).toUpperCase();
function avatarHTML(p,size){if(!p)return '<span class="pav none" style="--s:'+size+'px">'+PERSON_SVG+'</span>';
  return '<span class="pav" style="--s:'+size+'px;--c:'+p.av.c+'">'+(p.photo?'<img src="'+p.photo+'" alt="">':p.av.e?'<i aria-hidden="true">'+p.av.e+'</i>':'<b aria-hidden="true">'+esc(initials(p))+'</b>')+'</span>'}
// A square, centred copy of a photo, small enough to keep with the profile.
// A banner photo: up to 1000 px wide and no taller than 3:4 of its width (cropped around the middle); the slider
// then picks which part shows. Made smaller again if it would be too big to sync.
function widePhoto(src){return new Promise((ok,no)=>{const img=new Image();img.onload=()=>{try{let out='';
    for(const [W,q] of [[1000,.74],[800,.66],[640,.6]]){const w=Math.min(W,img.width),k=w/img.width,h=Math.min(Math.round(img.height*k),Math.round(w*.75)),c=document.createElement('canvas');c.width=w;c.height=h;
      const sh=h/k;c.getContext('2d').drawImage(img,0,(img.height-sh)/2,img.width,sh,0,0,w,h);out=c.toDataURL('image/jpeg',q);if(out.length<290000)break}
    out.length<300000?ok(out):no(new Error('big'))}catch(e){no(e)}};img.onerror=()=>no(new Error('image'));img.src=src})}
function squarePhoto(src,n){return new Promise((ok,no)=>{const img=new Image();img.onload=()=>{const s=Math.min(img.width,img.height),c=document.createElement('canvas');c.width=c.height=n;
  c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,n,n);try{ok(c.toDataURL('image/jpeg',.82))}catch(e){no(e)}};img.onerror=()=>no(new Error('image'));img.src=src})}

/* ---------- The profile sheet ---------- */
// A steaming cup, drawn in the app's cream and roast colours; the steam drifts unless motion is reduced.
const CUP_SVG='<svg class="me-cup" viewBox="0 0 120 92" aria-hidden="true"><g class="me-steam" fill="none" stroke="#F3E3C8" stroke-width="3.2" stroke-linecap="round"><path class="ms" d="M47 30c-6-8 6-12 0-21"/><path class="ms" d="M60 27c-6-8 6-12 0-21"/><path class="ms" d="M73 30c-6-8 6-12 0-21"/></g>'+
  '<path d="M28 40h62v14a25 25 0 0 1-25 25h-12a25 25 0 0 1-25-25z" fill="#F3E3C8"/><path d="M89 46h6a9.5 9.5 0 0 1 0 19h-6" fill="none" stroke="#F3E3C8" stroke-width="5.5"/><ellipse cx="59" cy="41" rx="29" ry="4.2" fill="#5A3420"/><path d="M18 86h82" stroke="#F3E3C8" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/></svg>';
const PEN_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z M13.5 6.5l4 4"/></svg>';
const ACCT_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/></svg>';
const FP_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10a5 5 0 0 1 10 0v2a9 9 0 0 1-1.5 5 M12 10v3a10 10 0 0 1-2.5 7 M9.5 10a2.5 2.5 0 0 1 5 0v2.5 M4.5 13.5V10a7.5 7.5 0 0 1 13-5.1 M20 10v1.5"/></svg>';
const CAM_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z"/><circle cx="12" cy="13.4" r="3.4"/></svg>';
const SYNC_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 0 1-14 5.3 M4 12a8 8 0 0 1 14-5.3 M18 3v4h-4 M6 21v-4h4"/></svg>';
// Your coffee style, as a title under your name.
const ROLE={bright:'Florals chaser',sweet:'Sweet-cup seeker',choc:'Comfort-cup brewer',wild:'Ferment explorer',espresso:'Espresso devotee',milk:'Milk-drink maker'};
// All-time counts: every coffee, every cup made (logged brews and unlogged timer cups), origins and trophies.
function profileStats(){const mine=window.BEANS_OK?myCups().length:LOG.filter(l=>l&&ownLog(l)).length,b=window.BEANS_OK?BEANS:[],o=new Set(b.map(realO).filter(Boolean)).size,t=window.BEANS_OK&&TGOT?TROPHIES.filter(x=>TGOT[x[0]]).length:0;
  return [[b.length,b.length===1?'Coffee':'Coffees'],[mine,mine===1?'Cup brewed':'Cups brewed'],[o,o===1?'Origin':'Origins'],[t,t===1?'Trophy':'Trophies']]}
// Your taste, read from your coffees and brews (not typed in): where you buy from, the variety, process and roast you
// come back to, the flavours you like most and how you brew. It fills in as the gallery and the log grow.
function tasteHTML(){if(!window.BEANS_OK||BEANS.length<2)return '';const t=tasteOf(BEANS,LOG.filter(isMine));
  const o=t.origin&&oInfo(t.origin.k),R=t.region&&REG[t.region.k],v=t.variety&&VBY[t.variety.k],pr=t.process&&PROCESSES[t.process.k],B=t.brewer&&BREWERS[t.brewer.k],lo=t.likedOrigin&&oInfo(t.likedOrigin.k);
  const ro=t.regionOrigin&&oInfo(t.regionOrigin.k);
  const fl=flagIc;
  // Up to six tiles, two to a row.
  // Each tile's icon matches its own value: the flag sits with the country, the map with the region.
  const rows=[o&&[fl(t.origin.k),'Origin',o.name],R&&['🗺️','Region',R.name],
    v&&['🌱','Variety',shortName(v.name)],pr&&['🧪','Process',pr.name.replace(/\s*\(.*\)$/,'')],
    t.roast&&['🔥','Roast',t.roast.k.charAt(0).toUpperCase()+t.roast.k.slice(1)],
    lo&&lo!==o&&[fl(t.likedOrigin.k),'Rated best',lo.name],B&&[tileIc('Brewer'),'Brewer',shortBrewer(B.name)],
    t.roaster&&['🏷','Roastery',t.roaster.k],t.recipe&&['🎯','Recipe',t.recipe.k]].filter(Boolean).slice(0,6);
  if(!rows.length&&!t.families.length)return '';
  // A bold panel: what your taste comes to in one sentence, big; then each part of it as its own tile (an icon, what
  // it is, your answer); then the flavours you come back to.
  // The statement big and plain; then a bento: your origin's flag filling a wide tile, your variety's plant on its
  // family's colour, the process on a cream plate, the brewer and the roastery as two small tiles; the flavours you
  // return to as chips.
  const mini=(k,lab,val,ic)=>'<div class="tb-t tb-'+k+(k==='r'?' tb-rst':'')+'"><span class="tb-pl"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+ic+'"/></svg></span><small>'+lab+'</small><b>'+esc(val)+'</b></div>';
  const tiles=(o?'<div class="tb-t tb-o"><span class="tb-fl">'+wideFlag(o.flag)+'</span><span class="tb-sh"><small>Origin</small><b>'+esc(o.name)+'</b>'+'</span></div>':'')+
    (v?'<div class="tb-t tb-v" style="--c:'+(FAM[v.fam]?FAM[v.fam].color:'#8A5A3B')+'">'+vPlant(v)+'<span class="tb-sh"><small>Variety</small><b>'+esc(shortName(v.name))+'</b></span></div>':'')+
    // Process and brewer: their drawing large across the tile, in the process's colour or espresso; the roastery: its
    // logo (or its mark) large on a cream plate.
    (pr?'<div class="tb-t tb-art tb-p" style="--ac:'+(typeof PCOL!=='undefined'&&PCOL[pr.cat]||'#4F8A74')+'"><span class="tb-dr">'+(typeof procArt==='function'?procArt(t.process.k):'')+'</span><span class="tb-sh"><small>Process</small><b>'+esc(pr.name.replace(/\s*\(.*\)$/,''))+'</b></span></div>':'')+
    (B?'<div class="tb-t tb-art tb-b" style="--ac:#7B4F32"><span class="tb-dr">'+(typeof brewArt==='function'?brewArt(t.brewer.k):'')+'</span><span class="tb-sh"><small>Brewer</small><b>'+esc(shortBrewer(B.name))+'</b></span></div>':'')+
    (t.roaster?'<div class="tb-t tb-r"><span class="tb-logo">'+(typeof roMark==='function'?roMark(t.roaster.k,true):'')+'</span><span class="tb-rt"><small>Roastery</small><b>'+esc(t.roaster.k)+'</b></span></div>':'')+
    (t.roast&&!t.roaster?mini('r','Roast',t.roast.k.charAt(0).toUpperCase()+t.roast.k.slice(1),FICO.flame):'');
  return '<section class="me-taste tb" aria-label="Your coffee taste">'+(tasteLine(t)?'<p class="tb-line">'+esc(tasteLine(t))+'</p>':'')+
(tiles?'<div class="tb-grid">'+tiles+'</div>':'')+
    // The flavours you return to as the note tiles the variety pages use: the note, its family and the family's scene.
    (t.notes.length?'<div class="ntrow tb-nrow" tabindex="0" role="list" aria-label="Your flavours">'+t.notes.slice(0,8).map(n=>oiNote(n.n).replace('<span ','<span role="listitem" ')).join('')+'</div>':'')+'</section>'}
/* Your coffee journey: how your cups taste (a five-point graph of sweetness, acidity, body, clarity and bitterness,
   averaged over your brews), the flavours you noted (the wheel and its families), four highlights and the milestones
   along the way, in the order they happened. */
const JR_TR=[['sweet','Sweet','#D9894A'],['acid','Bright','#D4A72C'],['body','Body','#B07A56'],['clarity','Clear','#4E9C97'],['bitter','Bitter','#B5533C']];
function cupRadar(avg){const W=180,c=W/2,R=58,pt=(i,f)=>{const a=-Math.PI/2+i*2*Math.PI/5;return[c+Math.cos(a)*R*f,c+Math.sin(a)*R*f]},P=a=>a.map(x=>x.map(v=>v.toFixed(1)).join(',')).join(' ');
  let g='';for(const f of [.33,.66,1])g+='<polygon points="'+P(JR_TR.map((_,i)=>pt(i,f)))+'" class="jr-grid"/>';
  JR_TR.forEach((_,i)=>{const [x,y]=pt(i,1);g+='<line x1="'+c+'" y1="'+c+'" x2="'+x.toFixed(1)+'" y2="'+y.toFixed(1)+'" class="jr-grid"/>'});
  const v=JR_TR.map(([k],i)=>pt(i,Math.max(.06,Math.min(1,avg[k]/10))));
  g+='<polygon points="'+P(v)+'" class="jr-shape"/>'+v.map(([x,y],i)=>'<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="3.2" fill="'+JR_TR[i][2]+'"/>').join('');
  g+=JR_TR.map(([k,n],i)=>{const [x,y]=pt(i,1.32);return '<text x="'+x.toFixed(1)+'" y="'+(y+3.5).toFixed(1)+'" text-anchor="middle">'+n+'</text>'}).join('');
  return '<svg class="jr-radar" viewBox="0 0 '+W+' '+W+'" role="img" aria-label="'+JR_TR.map(([k,n])=>n+' '+avg[k].toFixed(1)+' of 10').join(', ')+'">'+g+'</svg>'}
function journeyHTML(){const ml=LOG.filter(l=>l&&isMine(l)&&+l.ts>0).sort((a,b)=>a.ts-b.ts),bs=window.BEANS_OK?BEANS.slice().sort((a,b)=>beanDay(a)<beanDay(b)?-1:1):[];
  if(!ml.length&&bs.length<2)return '';
  // How your cups taste.
  const rs=ml.map(l=>l.snap&&l.snap.r).filter(Boolean),avg={};JR_TR.forEach(([k])=>{avg[k]=rs.length?rs.reduce((a,r)=>a+(+r[k]||0),0)/rs.length:0});
  const lead=rs.length?JR_TR.slice().sort((a,b)=>avg[b[0]]-avg[a[0]]).slice(0,2).map(x=>x[1].toLowerCase()):[];
  // The flavours you noted in your brews.
  const sc=new Map();ml.forEach(l=>flOf(l).forEach(([id,v])=>sc.set(id,(sc.get(id)||0)+v)));const mx=sc.size?Math.max(...sc.values()):1,fl=[...sc].sort((a,b)=>b[1]-a[1]).map(([id,v])=>[id,Math.max(1,Math.ceil(3*v/mx))]);
  // Each graph has its numbers beside it: the five traits as bars out of ten, the flavour families as shares.
  const bars=rows=>'<ul class="jr-bars">'+rows.map(([n,c,f,v])=>'<li style="--tc:'+c+'"><span>'+esc(n)+'</span><em>'+v+'</em><i><b style="width:'+Math.round(Math.max(.04,Math.min(1,f))*100)+'%"></b></i></li>').join('')+'</ul>';
  const fams=fl.length?flFamilies(fl).slice(0,5):[];
  const graphs=(rs.length?'<figure class="jr-g"><figcaption>Your cup<small>Mostly '+lead.join(' and ')+'</small></figcaption><div class="jr-row">'+cupRadar(avg)+bars(JR_TR.map(([k,n,c])=>[n,c,avg[k]/10,avg[k].toFixed(1)]))+'</div></figure>':'')+
    (fl.length?'<figure class="jr-g"><figcaption>Your flavours<small>Mostly '+fams.slice(0,2).map(([c])=>c.n.toLowerCase()).join(' and ')+'</small></figcaption><div class="jr-row"><button type="button" class="fl-mini jr-wheel" id="jr-wheel" aria-label="Open your flavours">'+fwStatic(fl)+'</button>'+
      bars(fams.map(([c,p])=>[c.n,c.c,p/fams[0][1],Math.round(p*100)+'%']))+'</div></figure>':'');
  // Highlights.
  // Every cup made, logged or not and with the dose however it was written, as the profile's Cups count has it (#347).
  const cups=window.BEANS_OK?myCups():ml.map(l=>({g:l.snap&&+l.snap.dose||0})),g=cups.reduce((a,c)=>a+(+c.g||0),0),st=ml.length?brewStreak(ml):0,rated=ml.filter(l=>+l.stars>0),avgR=rated.length?rated.reduce((a,l)=>a+ +l.stars,0)/rated.length:0;
  const rc=new Map();ml.forEach(l=>{const n=l.snap&&l.snap.rec;if(n)rc.set(n,(rc.get(n)||0)+1)});const fav=[...rc].sort((a,b)=>b[1]-a[1])[0];
  const best=bs.filter(b=>b.rating).sort((a,b)=>b.rating-a.rating)[0];
  const sub=t=>'<span class="jr-sub">'+esc(t)+'</span>',nC=n=>n+(n===1?' cup':' cups');
  const hl=[g>0&&['☕','Coffee brewed',esc(g>=1000?(g/1000).toFixed(g>=10000?0:1)+' kg':Math.round(g)+' g')+sub('over '+nC(cups.length)),'#D2793A'],
    st>1&&['🔥','Longest streak',esc(st+' days')+sub('in a row'),'#F43F5E'],
    avgR>0&&['✨','Average cup',esc(avgR.toFixed(1)+' of 5')+sub('from '+nC(rated.length)+' rated'),'#F59E0B'],
    fav&&['🎯','Go-to recipe',esc(fav[0])+sub(nC(fav[1])),'#8B5CF6'],
    best&&['🏆','Best rated',esc(beanTitle(best))+sub([best.rating+' of 5',best.roaster].filter(Boolean).join(' · ')),'#14B8A6']].filter(Boolean).slice(0,4);
  // Milestones, oldest first.
  const ms=[];if(bs.length)ms.push([Date.parse(beanDay(bs[0])+'T12:00'),'First coffee',beanTitle(bs[0]),'🛍','#D2793A']);
  if(ml.length)ms.push([ml[0].ts,'First cup brewed',(ml[0].snap&&ml[0].snap.rec)||ml[0].coffee||'','☕','#B07A56']);
  for(const n of [10,25,50,100,250,500])if(ml.length>=n)ms.push([ml[n-1].ts,n+' cups brewed',(ml[n-1].snap&&ml[n-1].snap.rec)||'','🏁','#8B5CF6']);
  {const seen=new Set();for(const b of bs){const o=realO(b);if(!o||seen.has(o))continue;seen.add(o);if([5,10,15,20].includes(seen.size))ms.push([Date.parse(beanDay(b)+'T12:00'),seen.size+' origins',originName(o),'🌍','#14B8A6'])}}
  const mss=ms.filter(m=>isFinite(m[0])).sort((a,b)=>a[0]-b[0]).slice(-6);
  return '<section class="me-sec me-jr" aria-label="Your coffee journey"><h3 class="me-sh">Your coffee journey</h3>'+
    (graphs?'<div class="jr-gs">'+graphs+'</div>':'')+
    (hl.length?factCard(hl.map(([i,k,v,c])=>[i,k,v,c]),{cols:hl.length===1?1:2,cls:'jr-hl'}):'')+
    (mss.length?'<ol class="jr-tl" aria-label="Milestones">'+mss.map(([t,k,v,ic,c])=>{const d=new Date(t);return '<li style="--tc:'+c+'"><i class="jr-ic" aria-hidden="true">'+emoIc(ic)+'</i><span class="jr-tx"><b>'+esc(k)+'</b>'+(v?'<small>'+esc(v)+'</small>':'')+'</span>'+
      '<time datetime="'+d.toISOString().slice(0,10)+'"><b>'+d.toLocaleDateString(undefined,{day:'numeric',month:'short'})+'</b><small>'+d.getFullYear()+'</small></time></li>'}).join('')+'</ol>':'')+'</section>'}
// Your picks stay on one line: when they don't fit, their text steps down a little at a time; only if they still
// don't fit at the smallest size do they go onto a second line, so no name is ever cut.
function fitPills(){const u=document.querySelector('#vd-in .me-pills');if(!u)return;u.classList.remove('wrap');u.style.fontSize='';let f=1;
  while(u.scrollWidth>u.clientWidth+1&&f>.72){f-=.04;u.style.fontSize=f+'em'}if(u.scrollWidth>u.clientWidth+1){u.style.fontSize='';u.classList.add('wrap')}}
new MutationObserver(()=>requestAnimationFrame(fitPills)).observe($('vd-in'),{childList:true});addEventListener('resize',()=>requestAnimationFrame(fitPills));
$('vd').addEventListener('click',e=>{if(e.target.closest('#jr-wheel')){const ml=LOG.filter(isMine),sc=new Map();let n=0;ml.forEach(l=>{const f=flOf(l);if(f.length)n++;f.forEach(([id,v])=>sc.set(id,(sc.get(id)||0)+v))});
  const mx=Math.max(...sc.values()),fl=[...sc].sort((a,b)=>b[1]-a[1]).map(([id,v])=>[id,Math.max(1,Math.ceil(3*v/mx))]);openProfile('Your flavours','From '+n+(n===1?' brew':' brews'),fl)}});
/* Taste over time: the last six months you brewed in, a bar each for how you rated your cups (beans out of five), the
   flavour group you tasted most that month as its colour under the bar, and one line on how it's moving. */
/* Taste over time: your brews grouped by month (by week while you've brewed for under three months), up to eight at
   a time, in four charts that share one time axis: how your cups taste (five lines, sweet to bitter), how you rated
   them and how many you brewed, the roasts you brewed, and the flavour families you noted. Each chart says in a line
   how it moved from the first group to the last. */
const MT_ROAST=[['light','Light','#E3B27A'],['medium','Medium','#B07A56'],['dark','Dark','#5E3A26']];
function trendsHTML(){if(typeof flOf!=='function')return '';const mine=LOG.filter(l=>l&&isMine(l)&&+l.ts>0).sort((a,b)=>a.ts-b.ts);if(mine.length<2)return '';
  const span=(mine[mine.length-1].ts-mine[0].ts)/864e5,byMonth=new Set(mine.map(l=>{const d=new Date(+l.ts);return d.getFullYear()*12+d.getMonth()})).size>=3&&span>=60;
  const keyOf=t=>{const d=new Date(+t);if(byMonth)return d.getFullYear()*12+d.getMonth();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime()};
  const M=new Map();
  for(const l of mine){const k=keyOf(l.ts);let m=M.get(k);if(!m)M.set(k,m={k,n:0,r:0,rn:0,tr:{},tn:0,ro:{},fam:new Map()});m.n++;
    if(+l.stars>0){m.r+=+l.stars;m.rn++}
    const r=l.snap&&l.snap.r;if(r){m.tn++;JR_TR.forEach(([k])=>{m.tr[k]=(m.tr[k]||0)+(+r[k]||0)})}
    const ro=l.snap&&(l.snap.ro||(l.snap.bean&&l.snap.bean.roast));if(MT_ROAST.some(x=>x[0]===ro))m.ro[ro]=(m.ro[ro]||0)+1;
    for(const [id,v] of flOf(l)){const c=FW.byId[id]&&FW.byId[id].cat;if(!c)continue;const e=m.fam.get(c.n)||{n:c.n,c:c.c,v:0};e.v+=v;m.fam.set(c.n,e)}}
  const ms=[...M.values()].sort((a,b)=>a.k-b.k).slice(-8);if(ms.length<2)return '';
  const lab=k=>{if(byMonth){const d=new Date(Math.floor(k/12),k%12,1);return '<b>'+d.toLocaleDateString(undefined,{month:'short'})+'</b>'+(k%12===0||k===ms[0].k?'<small>'+d.getFullYear()+'</small>':'')}
    const d=new Date(k);return '<b>'+d.getDate()+'</b><small>'+d.toLocaleDateString(undefined,{month:'short'})+'</small>'};
  const since=byMonth?new Date(Math.floor(ms[0].k/12),ms[0].k%12,1).toLocaleDateString(undefined,{month:'long'}):'the week of '+new Date(ms[0].k).toLocaleDateString(undefined,{day:'numeric',month:'short'});
  const axis='<div class="mt-axis" style="--n:'+ms.length+'">'+ms.map(m=>'<span>'+lab(m.k)+'</span>').join('')+'</div>';
  const panel=(t,line,body,sub)=>'<div class="mt-panel"><div class="mt-ph"><b>'+t+'</b>'+(sub?'<small class="mt-sub">'+sub+'</small>':'')+'</div>'+body+axis+(line?'<p class="mt-line">'+line+'</p>':'')+'</div>';
  const n=ms.length,X=i=>((i+.5)/n*300).toFixed(1),out=[];
  // 1. How your cups taste: a line per trait.
  const tm=ms.filter(m=>m.tn);
  if(tm.length>=2){const av=m=>k=>m.tn?m.tr[k]/m.tn:null;let lo=10,hi=0;ms.forEach(m=>{if(m.tn)JR_TR.forEach(([k])=>{const v=av(m)(k);lo=Math.min(lo,v);hi=Math.max(hi,v)})});
    lo=Math.max(0,Math.floor(lo-.5));hi=Math.min(10,Math.ceil(hi+.5));if(hi-lo<2)hi=Math.min(10,lo+2);const H=120,Y=v=>(8+(1-(v-lo)/(hi-lo))*(H-16)).toFixed(1);
    let g='';for(let j=0;j<=2;j++){const y=(8+j*(H-16)/2).toFixed(1),v=hi-j*(hi-lo)/2;g+='<line x1="0" x2="300" y1="'+y+'" y2="'+y+'" class="mt-gl"/><text x="0" y="'+(y-3).toFixed(1)+'" class="mt-yl">'+(v%1?v.toFixed(1):v)+'</text>'}
    JR_TR.forEach(([k,,c])=>{const pts=ms.map((m,i)=>m.tn?[X(i),Y(av(m)(k))]:null).filter(Boolean);
      g+='<polyline points="'+pts.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>'+pts.map(p=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3" fill="'+c+'"/>').join('')});
    const f=tm[0],l=tm[tm.length-1],d=JR_TR.map(([k,nm,c])=>[k,nm,c,av(l)(k),av(l)(k)-av(f)(k)]);
    const key='<div class="mt-key">'+d.map(([k,nm,c,v,dv])=>'<span style="--tc:'+c+'"><i></i>'+nm+' <b>'+v.toFixed(1)+'</b>'+(Math.abs(dv)>=.1?'<em class="'+(dv>0?'up':'dn')+'">'+(dv>0?'▲':'▼')+Math.abs(dv).toFixed(1)+'</em>':'')+'</span>').join('')+'</div>';
    const WORD={sweet:['sweeter','less sweet'],acid:['brighter','softer'],body:['fuller','lighter'],clarity:['clearer','muddier'],bitter:['more bitter','less bitter']};
    const big=d.filter(x=>Math.abs(x[4])>=.3).sort((a,b)=>Math.abs(b[4])-Math.abs(a[4])).slice(0,2);
    out.push(panel('How your cups taste',big.length?'Since '+since+', your cups got '+big.map(x=>WORD[x[0]][x[4]>0?0:1]).join(' and ')+'.':'Your cups taste much the same as in '+since+'.',
      key+'<svg class="mt-svg" viewBox="0 0 300 '+H+'" role="img" aria-label="How your cups taste over time">'+g+'</svg>'))}
  // 2. Ratings (bars) and how many cups (under each bar).
  if(ms.some(m=>m.rn)){const rated=ms.filter(m=>m.rn),dr=rated.length>1?rated[rated.length-1].r/rated[rated.length-1].rn-rated[0].r/rated[0].rn:0,busiest=ms.slice().sort((a,b)=>b.n-a.n)[0];
    out.push(panel('Ratings and cups',(Math.abs(dr)>=.3?'Your ratings are '+(dr>0?'up':'down')+' '+Math.abs(dr).toFixed(1)+' since '+since+'.':'Your ratings are steady.')+' Busiest: '+busiest.n+' cups.',
      '<div class="mt-bars" style="--n:'+n+'">'+ms.map(m=>{const a=m.rn?m.r/m.rn:0;return '<div class="mt-col"><span class="mt-v">'+(a?a.toFixed(1):'–')+'</span><span class="mt-bar"><i style="height:'+Math.round(a/5*100)+'%"></i></span><small class="mt-n"><b>'+m.n+'</b></small></div>'}).join('')+'</div>','Bar: average rating · number: cups'))}
  // 3 and 4. Share charts: a full-height bar per group, split by roast or by flavour family.
  const stack=(parts,lbl)=>'<div class="mt-stk" style="--n:'+n+'">'+ms.map((m,i)=>{const p=parts(m),t=p.reduce((a,x)=>a+x[1],0);return '<span class="mt-sb" aria-label="'+lbl(i)+'">'+(t?p.filter(x=>x[1]).map(([nm,v,c])=>'<i style="flex:'+v+';background:'+c+'" title="'+esc(nm)+' '+Math.round(v/t*100)+'%"></i>').join(''):'<i class="none"></i>')+'</span>'}).join('')+'</div>';
  const keyOfParts=ps=>'<div class="mt-key">'+ps.map(([nm,c])=>'<span style="--tc:'+c+'"><i></i>'+esc(nm)+'</span>').join('')+'</div>';
  const rlv=MT_ROAST.filter(([k])=>ms.some(m=>m.ro[k]));
  if(rlv.length===1&&ms.some(m=>Object.keys(m.ro).length))out.push('<div class="mt-panel mt-one"><div class="mt-ph"><b>Roasts you brewed</b></div><p class="mt-line">All '+rlv[0][1].toLowerCase()+' roasts so far.</p></div>');
  else if(ms.filter(m=>Object.keys(m.ro).length).length>=2){const sh=m=>{const t=MT_ROAST.reduce((a,[k])=>a+(m.ro[k]||0),0);return t?(m.ro.light||0)/t:null},f=ms.find(m=>sh(m)!=null),l=[...ms].reverse().find(m=>sh(m)!=null),dl=sh(l)-sh(f);
    out.push(panel('Roasts you brewed',Math.abs(dl)>=.15?'You brew '+(dl>0?'lighter':'darker')+' roasts than in '+since+'.':'Your roasts are steady.',
      keyOfParts(MT_ROAST.filter(([k])=>ms.some(m=>m.ro[k])).map(([,nm,c])=>[nm,c]))+stack(m=>MT_ROAST.map(([k,nm,c])=>[nm,m.ro[k]||0,c]),i=>'Roasts')))}
  if(ms.filter(m=>m.fam.size).length>=2){const all=new Map();ms.forEach(m=>m.fam.forEach(e=>{const a=all.get(e.n)||{n:e.n,c:e.c,v:0};a.v+=e.v;all.set(e.n,a)}));const fams=[...all.values()].sort((a,b)=>b.v-a.v);
    const topOf=m=>[...m.fam.values()].sort((a,b)=>b.v-a.v)[0],f=ms.find(m=>m.fam.size),l=[...ms].reverse().find(m=>m.fam.size),tf=topOf(f),tl=topOf(l);
    out.push(panel('Flavours you noted',tf.n===tl.n?'Mostly '+tl.n.toLowerCase()+', all along.':'From '+tf.n.toLowerCase()+' to '+tl.n.toLowerCase()+'.',
      keyOfParts(fams.slice(0,6).map(x=>[x.n,x.c]))+stack(m=>fams.map(x=>[x.n,(m.fam.get(x.n)||{v:0}).v,x.c]),i=>'Flavours')))}
  if(!out.length)return '';
  return '<section class="me-sec" aria-label="Taste over time"><h3 class="me-sh">Taste over time</h3><div class="mt-wrap">'+out.join('')+'</div></section>'}
// Each taste tile has its own colour, the same family as the stat tiles elsewhere.
// A modern, bright palette shared by every tile in the app.
const TASTE_C={Origin:'#14B8A6',Region:'#3B82F6',Variety:'#22C55E',Process:'#F59E0B',Roast:'#F43F5E','Rated best':'#EC4899',Brewer:'#6366F1',Roastery:'#D2793A',Recipe:'#8B5CF6'};
function shortBrewer(n){return n.replace(/^Hario\s+|^Kalita\s+|^Origami\s+/,'')}
// Who you're signed in as, and the sync; or, signed out, what an account brings.
function accountHTML(){
  if(ACCT)return '<div class="me-acct"><div class="me-row"><span class="me-ic me-tile g" aria-hidden="true">'+(ACCT.provider==='google.com'?G_SVG:ACCT_SVG)+'<i class="me-on"></i></span><span class="me-rt"><b>Signed in</b><small class="me-mail" title="'+esc(ACCT.email)+'">'+esc(ACCT.email)+'</small>'+
      (ACCT.provider==='password'&&!ACCT.verified?'<button type="button" class="linkbtn" id="pf-verify">Confirm your email</button>':'')+'</span><button type="button" class="linkbtn" id="pf-out">Sign out</button></div>'+
      (BIOM?'<div class="me-row"><span class="me-ic me-tile" aria-hidden="true">'+FP_SVG+'</span><span class="me-rt"><b>Quick sign-in</b><small>'+(bioWord()==='fingerprint or face'?'Fingerprint or face':bioWord()==='face'?'Face':'Fingerprint')+' · '+(BIOM.saved&&BIOM.email===ACCT.email?'On':'Off')+'</small></span><button type="button" class="linkbtn" id="pf-bio">'+(BIOM.saved&&BIOM.email===ACCT.email?'Turn off':'Turn on')+'</button></div>':'')+syncLine()+'</div>';
  if(!AUTH_ON)return '<p class="me-fine">Saved on this device.</p>';
  return '<div class="me-cta"><button type="button" class="btn" id="pf-signin"><i class="bbi" aria-hidden="true">'+SXI.person+'</i>Sign in or create an account</button></div>'}
// No profile yet: under the header, your coffee so far (the numbers and your taste) when there is any. With nothing
// yet, the header fills the page.
const blankAny=()=>profileStats().some(([n])=>+n>0);
function blankBody(){if(!blankAny())return ACCT?'<div class="me-body">'+accountHTML()+'</div>':'';
  return '<div class="me-body"><section class="me-sec" aria-label="Your coffee so far"><h3 class="me-sh">Your coffee so far</h3>'+figsHTML('me-stats f2',profileStats().map(([n,l],i)=>[['bag','cup','globe','trophy'][i],n,l]))+'</section>'+tasteHTML()+
    (ACCT?accountHTML():'')+'</div>'}
// Inside the profile's card: your latest coffees as a row of rounded pictures (a tap opens one), and your most recent
// tasting note as a quote with the coffee it was about.
// Each coffee fills its tile: its photo, or else its origin's flag edge to edge; its name on a shade at the foot.
// Your milestones: the trophies you've earned as seals, newest first, then one card with how many are left. Each one
// opens your trophies.
function mxShelf(){if(typeof TROPHIES==='undefined'||typeof trBadge!=='function')return '';const T=(typeof TGOT==='object'&&TGOT)||{},N=TROPHIES.length;
  // How many are earned, all of them (the shelf shows the 12 newest): what the tile shows and a screen reader hears.
  const nGot=Object.keys(T).filter(k=>TROPHIES.some(t=>t[0]===k)).length;
  const got=TROPHIES.filter(t=>T[t[0]]).sort((a,b)=>String(T[b[0]]).localeCompare(String(T[a[0]]))||TROPHIES.indexOf(b)-TROPHIES.indexOf(a)).slice(0,12);
  const day=iso=>{const d=new Date(iso+'T12:00');return isNaN(d)?'':d.toLocaleDateString(undefined,{day:'numeric',month:'short'})};
  return '<h3 class="mx-msh">Milestones</h3><div class="mx-ms" role="list" aria-label="Your milestones">'+got.map(([id,n,desc,ic])=>'<button type="button" role="listitem" class="mx-m" data-mxtro="1" style="--kc:'+trCol(id)+'" aria-label="'+esc(n)+': '+esc(desc)+'">'+trBadge(ic)+'<b>'+esc(n)+'</b><small>'+day(T[id])+'</small></button>').join('')+
    '<button type="button" role="listitem" class="mx-m mx-mall" data-mxtro="1" aria-label="All trophies: '+nGot+' of '+N+' earned"><span class="mx-mn"><b>'+nGot+'</b><small>of '+N+'</small></span><b>'+(got.length?'All trophies':'Your first trophy')+'</b><small>'+(got.length?'See what’s next':'Comes with your first coffee')+'</small></button></div>'}
function mxQuote(){const l=LOG.filter(x=>x&&isMine(x)&&x.notes&&String(x.notes).trim()).sort((a,b)=>(+b.ts||0)-(+a.ts||0))[0];if(!l)return '';
  const when=+l.ts?new Date(+l.ts).toLocaleDateString(undefined,{day:'numeric',month:'short'}):'';
  return '<figure class="mx-q"><span class="mx-qm" aria-hidden="true">“</span><blockquote>'+esc(String(l.notes).trim().slice(0,180))+'</blockquote><figcaption><b>'+esc(l.coffee||'A brew')+'</b>'+(when?'<small>'+when+'</small>':'')+'</figcaption></figure>'}
function meHTML(){const p=PROFILE,x='<button class="vd-close me-x" id="vd-x" aria-label="Close">'+XI+'</button>';
  if(!p)return '<div class="me-hero blank'+(blankAny()?'':' full')+'">'+x+CUP_SVG+'<span class="me-k">The Brew Bench</span><h2 id="vd-title">Who’s brewing?</h2>'+
      '<p>A nickname, a face and a few words about the cups you love.</p><div class="me-acts"><button type="button" class="btn me-main" id="pf-new">Create your profile</button>'+
      (AUTH_ON&&!ACCT?'<button type="button" class="btn me-ghost" id="pf-signin">I have an account</button>':'')+'</div></div>'+blankBody();
  // What you told us about yourself sits with who you are (under your words), as one line of plain facts. The numbers
  // and "Your coffee taste" below are what your coffees and cups show.
  // Your picks, in short names (one line at any text size) and the same colours as Your coffee taste.
  const dna=[p.city&&['📍','Based in',/^[^a-z]{4,}$/.test(p.city)?p.city.toLowerCase().replace(/(^|[\s-])\S/g,m=>m.toUpperCase()):p.city,'#0EA5E9'],p.brewer&&[tileIc('Brewer'),'Brewer',shortBrewer(BREWERS[p.brewer].name),TASTE_C.Brewer],
    p.origin&&[flagIc(p.origin),'Origin',originName(p.origin),TASTE_C.Origin]].filter(Boolean);
  const since=new Date(p.since).toLocaleDateString(undefined,{month:'long',year:'numeric'});
  // A cover strip (your banner), your picture overlapping its edge, and who you are on the page under it.
  // As a coffee's page: your cover full width at the top, the close and edit buttons frosted over it, and who you are
  // on a frosted card at its foot (your picture, your role as the eyebrow, your name, since when, your picks as tiles).
  // Who you are, as a magazine cover: your profile photo fills the top (never the banner: that's for elsewhere); a dark
  // frosted panel rises over its foot with your role, your name in big type, your name and since when, your words,
  // your numbers in a row and your picks as frosted chips. Edit sits over the cover as a cream pill.
  // Without a photo, your symbol (or initials) is drawn huge across the whole cover in your colour, running behind the
  // card so the glass shows it blurred, as a portrait would.
  const face=p.photo?'':'<span class="mx-art" aria-hidden="true">'+(p.av.e?'<i>'+p.av.e+'</i>':'<b>'+esc(initials(p))+'</b>')+'</span>';
  // With a photo: a short strip of it, softly blurred, at the top (a small profile photo stretched across the whole page
  // looked coarse and took the page), and the photo itself sharp in a round frame on the card.
  return '<div class="me-hero me-cover mx'+(p.photo?' photo':'')+'" style="--c:'+p.av.c+'">'+(p.photo?'<span class="mx-ph" aria-hidden="true" style="background-image:url(\''+p.photo+'\')"></span>':'')+x+
    '<button type="button" class="me-edit mx-edit" id="pf-edit" title="Edit your profile">'+SXI.pencil+'<span class="vh">Edit profile</span></button>'+face+
    '<div class="me-id mx-card" style="--c:'+p.av.c+'">'+(p.photo?'<img class="mx-face" src="'+p.photo+'" alt="" decoding="async">':'')+'<div class="mx-nc"><em class="me-eye">'+esc(ROLE[p.style]||'Home brewer')+'</em><h2 id="vd-title">'+esc(p.nick)+'</h2>'+
      '<small class="me-name">'+(p.name?esc(p.name)+' · ':'')+'Since '+since+'</small></div>'+
      (p.brief?'<p class="me-brief">'+esc(p.brief)+'</p>':'<button type="button" class="me-add" id="pf-edit2">Add a few words about how you take your coffee</button>')+
      '<div class="me-nums" role="group" aria-label="Your numbers">'+profileStats().map(([n,l],i)=>'<span><i aria-hidden="true">'+[SXI.bag,SXI.cup,SXI.globe,SXI.trophy][i]+'</i><b>'+n+'</b><small>'+esc(l.replace(' brewed',''))+'</small></span>').join('')+'</div>'+
      (dna.length?'<ul class="me-pills" aria-label="About you">'+dna.map(([i,k,v,c])=>'<li style="--tc:'+c+'"><i aria-hidden="true">'+emoIc(i)+'</i><span class="vh">'+k+': </span><span class="mp-v">'+esc(v)+'</span></li>').join('')+'</ul>'
        :'<button type="button" class="me-add" id="pf-edit3">Add where you brew, your brewer and your favourite origin</button>')+mxShelf()+mxQuote()+'</div></div>'+
    '<div class="me-body mx-body" style="--c:'+p.av.c+'">'+
      mxParts()+accountHTML()+'</div>'}
// Under the cover, your coffee in three parts behind the app's tab strip (Taste, Journey, Over time): one shows at a
// time, so the profile stays short. A part with nothing to show yet is left out.
let MXT='taste';
function mxParts(){const P=[['taste','Taste',ICO.wheel,tasteHTML()],['jr','Journey','M5 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M19 8.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M7 17.5h6a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h6',journeyHTML()],['time','Over time',ICO.hourglass,trendsHTML()]].filter(x=>x[3]);
  if(!P.length)return '';if(!P.some(x=>x[0]===MXT))MXT=P[0][0];
  return '<div class="seg scrollrow ntab jumpnav mx-tabs" role="group" aria-label="Your coffee">'+P.map(([k,n,ic])=>'<button type="button" data-mxt="'+k+'" aria-pressed="'+(k===MXT)+'" aria-label="'+n+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+ic+'"/></svg><span>'+n+'</span></button>').join('')+'</div>'+
    P.map(([k,,,h])=>'<div class="mx-part" data-mxp="'+k+'"'+(k===MXT?'':' hidden')+'>'+h+'</div>').join('')}
$('vd').addEventListener('click',e=>{const mt=e.target.closest('[data-mxt]');if(mt){MXT=mt.dataset.mxt;const d=$('vd');d.querySelectorAll('[data-mxt]').forEach(b=>{const on=b===mt;b.setAttribute('aria-pressed',on)});d.querySelectorAll('[data-mxp]').forEach(p=>p.hidden=p.dataset.mxp!==MXT);return}if(e.target.closest('[data-mxtro]')&&typeof openTrophies==='function'){delete $('vd').dataset.me;openTrophies();return}const mb=e.target.closest('[data-mxbean]');if(mb&&typeof openBean==='function'){delete $('vd').dataset.me;openBean(mb.dataset.mxbean);return}if(e.target.closest('#pf-new,#pf-edit,#pf-edit2,#pf-edit3')){tapThen(()=>{delete $('vd').dataset.me;openProfileEditor()});return}if(e.target.closest('#pf-signin')){delete $('vd').dataset.me;openSignIn();return}
  if(e.target.closest('#pf-out')){askConfirm('Your profile stays on this phone.','Sign out',false,'Sign out?').then(y=>{if(y)signOut()});return}
  if(e.target.closest('#pf-bio')){const on=BIOM&&BIOM.saved&&BIOM.email===(ACCT&&ACCT.email),w=bioWord();(on?bioOff():bioOn()).then(()=>toast(on?w[0].toUpperCase()+w.slice(1)+' sign-in is off':'Next time, sign in with your '+bioWord()),err=>{if(err&&err.message&&!/cancel/i.test(err.message))toast(err.message)});return}
  if(e.target.closest('#pf-verify')){sendVerify().then(()=>toast('We sent a link to '+ACCT.email+'. Open it to confirm your email.'),err=>toast(err.message));return}});

/* ---------- Editing the profile ---------- */
// opts.join {email,pw,known}: a new account, made together with the profile in one go.
// opts.welcome: a first Google sign-in, with the profile Google's name and photo started.
// The editor, regrouped: the cover large with your name on it as you type; then glass cards. Your look (photo, then
// symbol, colour and banner behind a glass switch), about you, and your coffee; a dock with Save.
function edShape(J){const b=document.querySelector('#vd-in .pform');if(!b)return;const $$=id=>document.getElementById(id),fieldOf=el=>el&&el.closest('.field');
  $('vd-in').insertAdjacentHTML('afterbegin',glScene(false));$('vd-in').classList.add('ed-on');
  // The editor's look goes when its form does: left on, every sheet opened after editing your profile (a recipe, a
  // coffee, the coffee picker) took the editor's cream background, whatever the season.
  if(!edShape.mo){const vi=$('vd-in');edShape.mo=new MutationObserver(()=>{if(!vi.querySelector('.pform'))vi.classList.remove('ed-on')});edShape.mo.observe(vi,{childList:true})}
  const cov=$$('pf-cover');cov.insertAdjacentHTML('beforeend','<span class="ed-live"><small>'+(J?'Your new account':'Your profile')+'</small><b id="pf-live"></b></span>');
  const card=(k,title,els)=>{const c=document.createElement('div');c.className='ed-card ed-'+k;c.innerHTML='<h3>'+title+'</h3>';els.filter(Boolean).forEach(e=>c.appendChild(e));return c};
  const look=card('look','Your look',[]);const sw=document.createElement('div');sw.className='ed-sw';sw.setAttribute('role','tablist');
  [['sym','Symbol'],['col','Colour'],['ban','Banner']].forEach(([k,n],i)=>{const x=document.createElement('button');x.type='button';x.dataset.edt=k;x.textContent=n;x.setAttribute('aria-pressed',i===0);sw.appendChild(x)});
  look.appendChild(sw);const panes={sym:fieldOf($$('pf-emoji')),col:fieldOf($$('pf-cols')),ban:fieldOf($$('pf-banners'))};
  for(const [k,f] of Object.entries(panes)){if(!f)continue;f.dataset.edp=k;f.hidden=k!=='sym';look.appendChild(f)}
  sw.onclick=e=>{const t=e.target.closest('[data-edt]');if(!t)return;sw.querySelectorAll('[data-edt]').forEach(x=>x.setAttribute('aria-pressed',x===t));for(const [k,f] of Object.entries(panes))if(f)f.hidden=k!==t.dataset.edt};
  const nick=$$('pf-nick').closest('.two'),brief=fieldOf($$('pf-brief')),city=fieldOf($$('pf-city')),style=fieldOf($$('pf-style')),fav=$$('pf-brewer').closest('.two');
  const about=card('about','About you',[nick,brief,city]),coffee=card('coffee','Your coffee',[style,fav]);
  const photo=b.querySelector('.pf-photo');if(photo)cov.after(photo);
  const acc=J?card('acct','Your account',[b.querySelector('.au-who'),fieldOf($$('au-pw')),b.querySelector('.au-hint'),$$('au-err')]):null;
  const anchor=b.querySelector('.actions');[acc,look,about,coffee].filter(Boolean).forEach(c=>anchor.before(c));anchor.classList.add('ed-dock')}
function edLive(P){const l=document.getElementById('pf-live');if(l)l.textContent=(document.getElementById('pf-nick')||{}).value||'Your name';const v=document.getElementById('vd-in');if(v)v.style.setProperty('--ec',P.av.c)}
function openProfileEditor(opts){opts=opts||{};const J=opts.join,d=$('vd'),isNew=!PROFILE||!!J||!!opts.welcome,P=Object.assign({nick:'',name:'',brief:'',city:'',style:'',brewer:'',origin:'',av:{e:'',c:AV_COL[0]},photo:'',since:Date.now()},PROFILE||{});delete d.dataset.me;P.av=Object.assign({},P.av);
  const brewerOpts=Object.entries(BREWERS).filter(([k])=>LISTED(k)).sort((a,b)=>a[1].name.localeCompare(b[1].name)).map(([k,b])=>'<option value="'+k+'">'+esc(b.name)+'</option>').join('');
  $('vd-in').innerHTML='<div class="vd-head" style="--c:var(--cherry)"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:var(--cherry)"></i>'+(J?'Join the bench':'Your profile')+'</span><h2 id="vd-title">'+(J?'Set up your account':opts.welcome?'Welcome! Set up your profile':isNew?'Create your profile':'Edit your profile')+'</h2>'+
     '</div>'+
   '<div class="vd-body beform pform auth">'+(J?'<div class="au-who"><span>'+esc(J.email)+'</span>'+ib('edit','id="au-change"','Change the email','sm')+'</div>'+
     '<div class="field"><label for="au-pw">Password <span class="hint">at least 6 characters</span></label><div class="au-pw"><input id="au-pw" type="password" autocomplete="new-password" maxlength="100"><button type="button" class="linkbtn" id="au-show" aria-pressed="false">Show</button></div></div>'+
     (J.known===null?'<p class="au-hint">Already have an account? <button type="button" class="linkbtn" id="au-again">Try your password again</button></p>':'')+'<p class="au-err" id="au-err" role="alert" hidden></p>':'')+
   '<div class="pf-cover" id="pf-cover"><div id="pf-av"></div></div>'+
   '<div class="pf-photo"><button type="button" class="btn ghost" id="pf-pick">Use a photo</button>'+ib('del','id="pf-nophoto"','Remove the photo','danger sm')+'<input type="file" id="pf-file" accept="image/*" hidden></div>'+
   '<div class="field"><div class="lbl">Or a symbol</div><div class="pf-emoji" id="pf-emoji" role="group" aria-label="Symbol">'+['',...AV_EMOJI].map(e=>'<button type="button" data-e="'+e+'" aria-label="'+(e||'Your initials')+'">'+(e||'Aa')+'</button>').join('')+'</div></div>'+
   '<div class="field"><div class="lbl">Colour</div><div class="pf-cols" id="pf-cols" role="group" aria-label="Colour">'+AV_COL.map(c=>'<button type="button" data-c="'+c+'" style="--c:'+c+'" aria-label="Colour '+c+'"></button>').join('')+'</div></div>'+
   '<div class="field"><div class="lbl">Banner</div><div class="pf-banners" id="pf-banners" role="group" aria-label="Banner">'+
     [['','Roast'],...Object.entries(BANNERS).map(([k,b])=>[k,b.name])].map(([k,n])=>'<button type="button" data-b="'+k+'" aria-label="'+n+'"><i style="'+(k?'background:'+BANNERS[k].bg:'')+'"></i><span>'+n+'</span></button>').join('')+
     '<button type="button" data-b="photo" aria-label="Your own photo"><i class="pf-bphoto">'+CAM_SVG+'</i><span>Your photo</span></button></div>'+
     '<div class="pf-bpos" id="pf-bposrow" hidden><label for="pf-bpos">Move the photo up or down</label><input type="range" id="pf-bpos" min="0" max="100" step="1"></div><input type="file" id="pf-bfile" accept="image/*" hidden></div>'+
   '<div class="two stackm"><div class="field"><label for="pf-nick">Nickname</label><input id="pf-nick" maxlength="30" autocomplete="nickname" value="'+esc(P.nick)+'"></div>'+
   '<div class="field"><label for="pf-name">Name <span class="hint">optional</span></label><input id="pf-name" maxlength="40" autocomplete="name" value="'+esc(P.name)+'"></div></div>'+
   '<div class="field"><label for="pf-brief">A few words about you <span class="hint" id="pf-count"></span></label><textarea id="pf-brief" rows="3" maxlength="160">'+esc(P.brief)+'</textarea></div>'+
   '<div class="field"><div class="lbl">How you like your coffee</div><div class="seg filters wrap" id="pf-style"></div></div>'+
   '<div class="two stackm"><div class="field"><label for="pf-brewer">Favourite brewer</label><select id="pf-brewer"><option value="">None yet</option>'+brewerOpts+'</select></div>'+
   '<div class="field"><label for="pf-origin">Favourite origin</label><select id="pf-origin"><option value="">None yet</option>'+originOptions()+'</select></div></div>'+
   '<div class="field"><label for="pf-city">Where you brew <span class="hint">optional</span></label><input id="pf-city" maxlength="40" autocomplete="address-level2" value="'+esc(P.city)+'"></div>'+
   '<div class="actions"><button class="btn" id="pf-save"><i class="bbi" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i><span>'+(J?'Create my account':opts.welcome?'Done':isNew?'Create my profile':'Save')+'</span></button><button class="btn ghost" id="pf-cancel">'+(J?'Back':opts.welcome?'Later':'Cancel')+'</button></div>'+
   (J?'<p class="au-fine">We keep only what you save, and you can delete your account at any time. <a href="'+SITE_URL+'privacy.html" target="_blank" rel="noopener">Privacy policy</a></p>':'')+
   (isNew?'':'<button type="button" class="linkbtn danger" id="pf-del">'+(ACCT?'Delete my account and profile':'Delete my profile')+'</button>')+'</div>';
  edShape(J);  $('pf-brewer').value=P.brewer;$('pf-origin').value=P.origin;
  const face=()=>{edLive(P);$('pf-av').innerHTML=avatarHTML(okProfile(Object.assign({},P,{nick:$('pf-nick').value.trim()||'?'})),96);$('pf-nophoto').hidden=!P.photo;
    const cv=$('pf-cover'),own=!!P.banner&&!BANNERS[P.banner];cv.style.setProperty('--c',P.av.c);{const g=bannerBg(P);if(g)cv.style.setProperty('background',g,'important');else cv.style.removeProperty('background')}
    $('pf-banners').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.b==='photo'?own:b.dataset.b===P.banner));
    $('pf-bposrow').hidden=!own;if(own)$('pf-bpos').value=P.bpos;
    $('pf-emoji').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',!P.photo&&b.dataset.e===P.av.e));$('pf-cols').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===P.av.c))};
  const count=()=>{$('pf-count').textContent=$('pf-brief').value.length+'/160'};
  const style=()=>seg('pf-style',STYLES,()=>P.style,v=>{P.style=P.style===v?'':v;style()});style();face();count();
  $('pf-nick').oninput=face;$('pf-brief').oninput=count;
  $('pf-emoji').onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;P.av.e=b.dataset.e;P.photo='';face()};
  $('pf-cols').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;P.av.c=b.dataset.c;face()};
  $('pf-banners').onclick=e=>{const b=e.target.closest('[data-b]');if(!b)return;if(b.dataset.b==='photo'){$('pf-bfile').click();return}P.banner=b.dataset.b;face()};
  $('pf-bfile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{P.banner=await widePhoto(await fileURL(f));P.bpos=50;face()}catch(_){toast('That photo couldn’t be read')}};
  $('pf-bpos').oninput=e=>{P.bpos=+e.target.value;$('pf-cover').style.setProperty('background',bannerBg(P),'important')};
  $('pf-pick').onclick=()=>$('pf-file').click();$('pf-nophoto').onclick=()=>{P.photo='';face()};
  $('pf-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{P.photo=await squarePhoto(await fileURL(f),384);face()}catch(_){toast('That photo couldn’t be read')}};
  const back=()=>openSignIn({M:'pw',email:J.email,known:J.known,pw:$('au-pw').value});
  if(J){$('au-pw').value=J.pw||'';$('au-show').onclick=e=>{const on=$('au-pw').type==='password';$('au-pw').type=on?'text':'password';e.target.textContent=on?'Hide':'Show';e.target.setAttribute('aria-pressed',on)};
    $('au-change').onclick=()=>openSignIn({email:J.email});if($('au-again'))$('au-again').onclick=back}
  const err=m=>{const e=$('au-err');if(e){e.textContent=m;e.hidden=!m;if(m)e.scrollIntoView({block:'center',behavior:RM()?'auto':'smooth'})}else if(m)toast(m)};
  $('pf-save').onclick=async()=>{const nick=$('pf-nick').value.trim(),pw=J?$('au-pw').value:'';err('');
    if(J&&pw.length<6){err(AUTH_ERR.WEAK_PASSWORD);$('au-pw').focus();return}
    if(!nick){err('Choose a nickname');$('pf-nick').focus();return}
    const p=okProfile(Object.assign({},P,{nick,name:$('pf-name').value,brief:$('pf-brief').value,city:$('pf-city').value,brewer:$('pf-brewer').value,origin:$('pf-origin').value}));
    if(!J){saveProfile(p);d.close();toast(opts.welcome?'Welcome to the bench, '+p.nick:isNew?'Welcome, '+p.nick+'!':'Profile saved');return}
    // The account first, then the profile goes up with it. An email that already has an account goes back to its password.
    const b=$('pf-save'),bt=b.querySelector('span')||b;b.disabled=true;bt.textContent='Creating…';let j;
    try{j=await idt('signUp',{email:J.email,password:pw,returnSecureToken:true})}
    catch(x){b.disabled=false;bt.textContent='Create my account';
      if(/already an account/i.test(x.message)){openSignIn({M:'pw',email:J.email,known:true,note:'That password doesn’t match the account for this email. Try again, or reset it.'});return}err(x.message);return}
    setAcct(j,'password');sendVerify().catch(()=>{});PROFILE=p;save('bb-profile',p);await afterSignIn();if(PROFILE)saveProfile(PROFILE);d.close();
    toast('Welcome to the bench, '+nick+'. We sent a link to '+J.email+' to confirm it.')};
  $('pf-cancel').onclick=()=>J?back():d.close();$('vd-x').onclick=()=>d.close();
  if($('pf-del'))$('pf-del').onclick=async()=>{if(!await askConfirm(ACCT?'Your profile and everything synced to it are removed from the server, and this can’t be undone. This phone keeps its own copy of your coffees, brews and recipes.':'Your profile is removed from this phone. Your coffees, brews and recipes stay.','Delete',true,ACCT?'Delete your account?':'Delete your profile?'))return;
    const had=!!ACCT;if(had){try{await deleteAccount()}catch(err){toast(err.message);return}}PROFILE=null;try{localStorage.removeItem('bb-profile')}catch(_){}d.close();profileChanged();toast(had?'Your account and profile are deleted':'Profile deleted')};
  showDlg(d);d.scrollTop=0}

/* ---------- Signing in (Firebase Authentication REST API) ---------- */
const IDT='https://identitytoolkit.googleapis.com/v1/accounts:';
const AUTH_ERR={EMAIL_EXISTS:'There’s already an account with that email. Sign in instead.',EMAIL_NOT_FOUND:'There’s no account with that email yet. Create one instead.',
  INVALID_PASSWORD:'That password doesn’t match.',INVALID_LOGIN_CREDENTIALS:'That email and password don’t match.',INVALID_EMAIL:'That doesn’t look like an email address.',
  WEAK_PASSWORD:'Use a password of at least 6 characters.',MISSING_PASSWORD:'Enter your password.',TOO_MANY_ATTEMPTS_TRY_LATER:'Too many tries. Wait a few minutes and try again.',
  USER_DISABLED:'This account has been switched off.',OPERATION_NOT_ALLOWED:'That way of signing in isn’t switched on for this app yet.',CREDENTIAL_TOO_OLD_LOGIN_AGAIN:'For your safety, sign out and in again, then try once more.',
  TOKEN_EXPIRED:'For your safety, sign out and in again, then try once more.',INVALID_ID_TOKEN:'Your sign-in has expired. Sign in again.',USER_NOT_FOUND:'That account no longer exists.'};
async function idt(op,body){let r;try{r=await fetch(IDT+op+'?key='+encodeURIComponent(AUTHCFG.apiKey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}
  catch(e){throw new Error('You’re offline. Connect and try again.')}
  const j=await r.json().catch(()=>({}));if(!r.ok){const code=String(j.error&&j.error.message||'').split(/[ :]/)[0];throw new Error(AUTH_ERR[code]||'Couldn’t do that ('+(code||r.status)+'). Try again.')}return j}
function setAcct(j,provider){ACCT={uid:j.localId,email:j.email||'',provider,idToken:j.idToken,refresh:j.refreshToken,exp:Date.now()+(+j.expiresIn||3600)*1000-60000,verified:!!j.emailVerified||provider!=='password'};save('bb-account',ACCT)}
// A fresh ID token, renewed with the refresh token when the old one has run out (they last an hour).
async function idToken(){if(!ACCT)return null;if(ACCT.idToken&&Date.now()<ACCT.exp)return ACCT.idToken;let r;
  try{r=await fetch('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(AUTHCFG.apiKey),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(ACCT.refresh)})}catch(e){return null}
  if(!r.ok){if(r.status===400){signOut();toast('Your sign-in has expired. Sign in again.')}return null}
  const j=await r.json();Object.assign(ACCT,{idToken:j.id_token,refresh:j.refresh_token,exp:Date.now()+(+j.expires_in||3600)*1000-60000});save('bb-account',ACCT);return ACCT.idToken}
async function sendVerify(){const t=await idToken();if(!t)throw new Error('Sign in again first.');await idt('sendOobCode',{requestType:'VERIFY_EMAIL',idToken:t})}
function signOut(){if(NATIVE&&ACCT&&ACCT.provider==='google.com'&&plugin('SocialLogin'))plugin('SocialLogin').logout({provider:'google'}).catch(()=>{});syncForget();ACCT=null;try{localStorage.removeItem('bb-account')}catch(e){}profileChanged()}
async function deleteAccount(){const t=await idToken();if(!t)throw new Error('Sign in again first.');
  // A sync already under way stops before it writes anything (it would put the data back after the wipe, #208).
  SYNC_GEN++;if(SYNC_DB)await syncWipe(t);await idt('delete',{idToken:t});if(BIOM&&BIOM.email===ACCT.email)await bioOff();signOut()}
/* ---------- Fingerprint or face sign-in (the Android app) ---------- */
// Turned on after a sign-in, it keeps the account's sign-in key (never the password) in the phone's keystore, and
// hands it back only after a fingerprint or face check. Signing out keeps it, so the next sign-in is one touch;
// turning it off or deleting the account removes it. bb-bio only notes which email it's for (it isn't backed up).
const BIO_SRV='brew-bench.account';let BIOM=null;
const bioPlug=()=>plugin('NativeBiometric');
const bioWord=()=>BIOM&&BIOM.kind==='face'?'face':BIOM&&BIOM.kind==='fingerprint'?'fingerprint':'fingerprint or face';
async function bioCheck(){const P=bioPlug();BIOM=null;if(!P||!AUTH_ON)return;
  try{const a=await P.isAvailable();if(!a||!a.isAvailable)return;let saved=false;try{saved=!!(await P.isCredentialsSaved({server:BIO_SRV})).isSaved}catch(e){}
    const mark=load('bb-bio',null);if(!saved&&mark)try{localStorage.removeItem('bb-bio')}catch(e){}
    BIOM={kind:a.biometryType===3?'fingerprint':a.biometryType===4?'face':'any',email:saved&&mark&&mark.email||'',saved:saved&&!!mark}}catch(e){}}
async function bioOn(){const P=bioPlug();if(!P||!ACCT)throw new Error('Sign in first.');
  await P.verifyIdentity({title:'Turn on '+bioWord()+' sign-in',subtitle:ACCT.email,negativeButtonText:'Cancel',maxAttempts:3});
  if(!(await idToken()))throw new Error('Sign in again first.');
  await P.setCredentials({username:ACCT.email,password:ACCT.refresh,server:BIO_SRV});save('bb-bio',{email:ACCT.email});await bioCheck();profileChanged()}
async function bioOff(){const P=bioPlug();if(P)try{await P.deleteCredentials({server:BIO_SRV})}catch(e){}try{localStorage.removeItem('bb-bio')}catch(e){}await bioCheck();profileChanged()}
// The check, then the kept key is swapped for a fresh session, just as the app renews one every hour.
async function bioSignIn(){const P=bioPlug();
  try{await P.verifyIdentity({title:'Sign in to The Brew Bench',subtitle:BIOM.email,negativeButtonText:'Use my password',maxAttempts:3})}catch(e){return false}
  const c=await P.getCredentials({server:BIO_SRV});let r;
  try{r=await fetch('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(AUTHCFG.apiKey),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(c.password)})}
  catch(e){throw new Error('You’re offline. Connect and try again.')}
  if(!r.ok){await bioOff();throw new Error('That saved sign-in has run out (the password may have changed). Sign in with your password, then turn '+bioWord()+' sign-in on again.')}
  const j=await r.json();let u={};try{u=((await idt('lookup',{idToken:j.id_token})).users||[])[0]||{}}catch(e){}
  const provs=(u.providerUserInfo||[]).map(x=>x.providerId);
  setAcct({localId:j.user_id,email:u.email||c.username,idToken:j.id_token,refreshToken:j.refresh_token,expiresIn:j.expires_in,emailVerified:u.emailVerified},provs.includes('google.com')&&!provs.includes('password')?'google.com':'password');
  if(ACCT.refresh!==c.password)try{await P.setCredentials({username:ACCT.email,password:ACCT.refresh,server:BIO_SRV})}catch(e){}
  await afterSignIn();return true}
bioCheck().then(()=>{if(BIOM)profileChanged()});

// Once signed in: bring down the profile kept with the account, or keep the one made on this phone.
async function afterSignIn(g){g=g||{};
  if(!PROFILE&&(g.name||g.photo)){const nick=str(g.first||String(g.name||'').split(' ')[0],30)||'Coffee lover';let photo='';if(g.photo)try{photo=await squarePhoto(await (await fetch(g.photo)).blob().then(fileURL),192)}catch(e){}
    PROFILE=okProfile({nick,name:g.name||'',photo,since:Date.now(),updated:0});if(PROFILE)save('bb-profile',PROFILE)}
  await pullProfile();profileChanged();syncNow()}

/* ---------- The profile on the server (the shared log's database) ---------- */
// Each account can read and write only its own profile; see the database rules in the README.
const profUrl=t=>SYNC_DB.replace(/\/+$/,'')+'/profiles/'+encodeURIComponent(ACCT.uid)+'.json?auth='+encodeURIComponent(t);
async function pushProfile(){if(!ACCT||!SYNC_DB||!PROFILE)return;const t=await idToken();if(!t)return;
  try{await fetch(profUrl(t),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(PROFILE)})}catch(e){}}
async function pullProfile(){if(!ACCT||!SYNC_DB)return;const t=await idToken();if(!t)return;let rp=null;
  try{const r=await fetch(profUrl(t));if(!r.ok)return;rp=okProfile(await r.json())}catch(e){return}
  if(rp&&(!PROFILE||rp.updated>PROFILE.updated)){PROFILE=rp;save('bb-profile',rp);if(!ME)ME=rp.nick}else if(PROFILE)pushProfile()}
// Keep the profile current on every visit.
if(ACCT)setTimeout(()=>pullProfile().then(profileChanged),1500);

/* ---------- The sign-in sheet ---------- */
// One way in for everyone: Google, or an email first. A known email asks for its password; a new one sets up the
// account (password, nickname, name) on the next screen. Firebase may hide whether an email has an account (its
// email enumeration protection); then the password is tried first and, if nothing matches, the new-account screen
// follows, where an email that does have an account is caught and sent back to try the password again.
// The scene behind the glass on sign-in, joining and the editor: soft orbs of honey, terracotta and your colour, and on
// sign-in a latte seen from above, large, so the frosted cards have something to blur.
function glScene(cup){return '<div class="gl-scene" aria-hidden="true"><i class="o1"></i><i class="o2"></i><i class="o3"></i><i class="o4"></i>'+(cup?'<svg class="gl-cup" viewBox="0 0 200 200"><circle cx="100" cy="100" r="96" fill="#EFE3D0"/><circle cx="100" cy="100" r="84" fill="#F8EFE2"/><circle cx="100" cy="100" r="64" fill="#FFF8EE"/><circle cx="100" cy="100" r="54" fill="#8A5030"/><circle cx="100" cy="100" r="48" fill="#B87A4B"/>'+
  '<path fill="#F6E6CF" d="M100 140c-2-6-16-14-22-24-8-13 0-28 12-28 5 0 8 3 10 6 2-3 5-6 10-6 12 0 20 15 12 28-6 10-20 18-22 24z"/><path fill="none" stroke="#B87A4B" stroke-width="2" d="M100 136V92M90 104c4 3 16 3 20 0M88 116c5 3 19 3 24 0"/><path d="M162 72c18-6 26 4 24 16s-12 18-26 14" fill="none" stroke="#EFE3D0" stroke-width="10" stroke-linecap="round"/></svg>':'')+'</div>'}
function openSignIn(init){if(!AUTH_ON)return;init=init||{};const d=$('vd');delete d.dataset.me;let M=init.M||'start',email=init.email||'',pw=init.pw||'',known=init.known===undefined?null:init.known,note=init.note||'';
  const HEAD={start:['Your bench, your account','Sign in or join',''],
    pw:['Welcome back','Enter your password',''],bio:['One touch next time','Sign in with your fingerprint or face?',''],reset:['It happens','Reset your password','']};
  const pwField=(ac,hint)=>'<div class="field"><label for="au-pw">Password'+(hint?' <span class="hint">'+hint+'</span>':'')+'</label><div class="au-pw"><input id="au-pw" type="password" autocomplete="'+ac+'" maxlength="100"><button type="button" class="linkbtn" id="au-show" aria-pressed="false">Show</button></div></div>';
  const who=()=>'<div class="au-who"><span>'+esc(email)+'</span>'+ib('edit','id="au-change"','Change the email','sm')+'</div>';
  const draw=()=>{const h=HEAD[M];let body='';
    if(M==='start')body=(BIOM&&BIOM.saved&&BIOM.email?'<button type="button" class="btn au-bio" id="au-bio">'+FP_SVG+'<span>Sign in with your '+bioWord()+'<small>'+esc(BIOM.email)+'</small></span></button><div class="au-or"><span>or</span></div>':'')+(GOOGLE_ON()?'<div class="au-google" id="au-google"></div><div class="au-or"><span>or with email</span></div>':'')+
      '<div class="field"><label for="au-email">Email</label><input id="au-email" type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="120" placeholder="you@example.com" value="'+esc(email)+'"></div>';
    else if(M==='pw')body=who()+pwField('current-password')+'<button type="button" class="linkbtn au-forgot" id="au-forgot">Forgot your password?</button>'+
      (known===null?'<p class="au-hint">New here? Enter the password you’d like and we’ll set up your account next.</p>':'');
    else if(M==='reset')body=who();
    else if(M==='bio')body='<p class="au-hint">Your password stays with you: the phone keeps only a sign-in key, unlocked by your '+bioWord()+'. You can turn it off from your profile.</p><div class="actions"><button type="button" class="btn" id="au-yes">Turn it on</button><button type="button" class="btn ghost" id="au-no">Not now</button></div>';
    $('vd-in').innerHTML=glScene(true)+'<div class="me-hero au-hero"><button class="vd-close me-x" id="vd-x" aria-label="Close">'+XI+'</button>'+
       '<span class="me-k">'+h[0]+'</span><h2 id="vd-title">'+h[1]+'</h2>'+(h[2]?'<p>'+h[2]+'</p>':'')+'</div>'+
     (M==='start'?'<div class="au-perks" aria-label="What your account keeps">'+[[SXI.person,'Your profile'],[SXI.bag,'Your coffees'],[SXI.cup,'Your brews']].map(([s,n])=>'<span><i>'+s+'</i>'+n+'</span>').join('')+'</div>':'')+
     '<div class="vd-body beform auth"><form id="au-form" novalidate>'+body+'<p class="au-err" id="au-err" role="alert"'+(note?'':' hidden')+'>'+esc(note)+'</p>'+
      (M==='bio'?'':'<div class="actions"><button class="btn" id="au-go" type="submit">'+{start:'Continue',pw:'Sign in',reset:'Send the link'}[M]+'</button></div>')+'</form>'+
      (M==='reset'?'<p class="au-switch"><button type="button" class="linkbtn" id="au-back">Back</button></p>':'')+
      '<p class="au-fine">We keep only what you save, and you can delete your account at any time. <a href="'+SITE_URL+'privacy.html" target="_blank" rel="noopener">Privacy policy</a></p></div>';
    note='';vdPg();
    if($('au-google'))googleButton($('au-google'),r=>{if(r.isNewUser)openProfileEditor({welcome:true});else d.close()});
    const err=m=>{const e=$('au-err');e.textContent=m;e.hidden=!m};
    const go=m=>{if($('au-pw'))pw=$('au-pw').value;if(m==='new'){openProfileEditor({join:{email,pw,known}});return}vdTurn(m==='start'||(m==='pw'&&M==='reset')?'back':'fwd');M=m;draw()};
    if($('au-change'))$('au-change').onclick=()=>{pw='';known=null;go('start')};
    if($('au-forgot'))$('au-forgot').onclick=()=>go('reset');
    if($('au-bio'))$('au-bio').onclick=async()=>{err('');try{if(await bioSignIn()){d.close();toast('Signed in'+(PROFILE?' as '+PROFILE.nick:''))}}catch(x){await bioCheck();note=x.message;draw()}};
    if($('au-yes'))$('au-yes').onclick=async()=>{try{await bioOn();d.close();toast('Next time, sign in with your '+bioWord())}catch(x){if(!/cancel/i.test(x.message||''))err(x.message)}};
    if($('au-no'))$('au-no').onclick=()=>{save('bb-bio-no',1);d.close()};
    if($('au-back'))$('au-back').onclick=()=>go('pw');
    if($('au-pw')){$('au-pw').value=pw;$('au-show').onclick=e=>{const on=$('au-pw').type==='password';$('au-pw').type=on?'text':'password';e.target.textContent=on?'Hide':'Show';e.target.setAttribute('aria-pressed',on)}}
    const busy=(on,t)=>{const b=$('au-go');b.disabled=on;if(t)b.textContent=t};
    $('au-form').onsubmit=async e=>{e.preventDefault();err('');const label=$('au-go').textContent;
      try{if(M==='start'){email=$('au-email').value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){err(AUTH_ERR.INVALID_EMAIL);$('au-email').focus();return}
          busy(true,'Checking…');known=null;
          // Firebase says whether the email has an account, unless its email enumeration protection hides it.
          try{const j=await idt('createAuthUri',{identifier:email,continueUri:location.origin+'/'});if(typeof j.registered==='boolean')known=j.registered}catch(x){}
          go(known===false?'new':'pw');return}
        if(M==='reset'){busy(true,'Sending…');await idt('sendOobCode',{requestType:'PASSWORD_RESET',email});d.close();toast('Check '+email+' for a link to reset your password');return}
        pw=$('au-pw').value;
        if(M==='pw'){if(!pw){err(AUTH_ERR.MISSING_PASSWORD);$('au-pw').focus();return}busy(true,'Signing in…');
          try{const j=await idt('signInWithPassword',{email,password:pw,returnSecureToken:true});setAcct(j,'password');await afterSignIn();
            // In the app, offer one-touch sign-in once (or again when it's kept for another email).
            if(BIOM&&!(BIOM.saved&&BIOM.email===email)&&!load('bb-bio-no',0)){vdTurn('fwd');M='bio';draw();return}
            d.close();toast('Signed in'+(PROFILE?' as '+PROFILE.nick:''));return}
          catch(x){if(known===null&&/match|no account/i.test(x.message)){if(pw.length>=6){go('new');return}throw new Error('That email and password don’t match. New here? Choose a password of at least 6 characters.')}throw x}}
      }
      catch(x){err(x.message);busy(false,label)}};
    $('vd-x').onclick=()=>d.close();
    const f=$('vd-in').querySelector(M==='start'?'#au-email':M==='bio'?'#au-yes':'#au-pw');if(f&&!matchMedia('(pointer:coarse)').matches)setTimeout(()=>f.focus(),60)};
  draw();showDlg(d);d.scrollTop=0}
// Google's own button (Google Identity Services). Its ID token signs in to Firebase, and the name and photo start the profile.
// Google's ID token signs in to Firebase, and the name and photo start the profile.
async function googleSignedIn(idToken,done){
  const j=await idt('signInWithIdp',{postBody:'id_token='+encodeURIComponent(idToken)+'&providerId=google.com',requestUri:location.origin,returnSecureToken:true,returnIdpCredential:true});
  setAcct(j,'google.com');await afterSignIn({name:j.displayName||j.fullName,first:j.firstName,photo:j.photoUrl});
  // A first sign-in with Google asks once how to be known; the name and photo from Google start it off.
  if(done)done({isNewUser:!!j.isNewUser});else $('vd').close();if(!j.isNewUser)toast('Signed in with Google'+(PROFILE?' as '+PROFILE.nick:''))}
const G_SVG='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.8 6C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 7.1-10 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.8A14.5 14.5 0 0 1 9.5 24c0-1.7.3-3.3.9-4.8l-7.8-6A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6C6.6 42.6 14.6 48 24 48z"/></svg>';
let G_READY=null;
function googleButton(el,done){const err=m=>{const e=$('au-err');if(e){e.textContent=m;e.hidden=!m}};
  if(NATIVE){
    // Android's own Google account sheet, through the app's Google sign-in ID (see the README).
    el.innerHTML='<button type="button" class="au-gbtn" id="au-gnative">'+G_SVG+'<span>Continue with Google</span></button>';
    $('au-gnative').onclick=async()=>{const P=plugin('SocialLogin'),b=$('au-gnative');err('');b.disabled=true;let t=null;
      try{G_READY=G_READY||P.initialize({google:{webClientId:AUTHCFG.googleClientId}}).catch(e=>{G_READY=null;throw e});await G_READY;
        const r=await P.login({provider:'google',options:{}});t=r&&r.result&&r.result.idToken;if(!t)throw new Error('no ID token')}
      catch(x){b.disabled=false;const m=String((x&&x.code||'')+' '+(x&&x.message||x));if(/cancel/i.test(m))return;
        // Most often: this build's signing key isn't registered with Google yet (see the README).
        err(navigator.onLine===false?'You’re offline. Connect and try again.':'Google sign-in isn’t ready in this version of the app yet. Use your email for now.');return}
      try{await googleSignedIn(t,done)}catch(x){err(x.message)}finally{if($('au-gnative'))$('au-gnative').disabled=false}};
    return}
  loadScript('https://accounts.google.com/gsi/client').then(()=>{
    google.accounts.id.initialize({client_id:AUTHCFG.googleClientId,ux_mode:'popup',callback:async r=>{try{await googleSignedIn(r.credential,done)}catch(x){err(x.message)}}});
    google.accounts.id.renderButton(el,{theme:curTheme()==='dark'?'filled_black':'outline',size:'large',shape:'pill',text:'continue_with',width:Math.min(360,el.clientWidth||320)})})
  .catch(()=>{el.innerHTML='<p class="hint">Google sign-in couldn’t load. Check your connection, or use your email.</p>'})}
// Pages drawn before this part of the app loaded pick the profile up now.
window.PROFILE_OK=true;profileChanged();
