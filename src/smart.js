/* ================= SMARTER BREWS AND BREW LOG =================
   (Built in before app.js: the Brew log is drawn while app.js starts, and it reads LBEST and the summaries here. So
   nothing at the top level of this file may call into the rest of the app; it only declares.)
   What your own brews say about a coffee: the best you've made it, what changed since the last cup, the next thing to
   try when a cup tastes off. Everything here reads the log as it is; nothing runs until a page asks for it, and the
   per-coffee summaries are worked out once for each change to the log (SM_SIG), so the Brew log's stacks cost nothing
   extra on a tap. */

// A logged brew's snapshot, read without the full check (okSnap) for speed: only plain fields, each checked.
const smNum=(v,a,b)=>typeof v==='number'&&isFinite(v)&&v>=a&&v<=b?v:null;
function smSnap(l){const s=l&&l.snap;if(!s||typeof s!=='object'||!BREWERS[s.b])return null;
  return{b:s.b,g:GRINDERS[s.g]?s.g:null,c:smNum(s.c,0,400),t:smNum(s.t,50,100),ra:smNum(s.ra,1,30),dose:smNum(s.dose,1,200),water:smNum(s.water,1,3000),
    st:smNum(s.st,0,1200),secs:smNum(l.secs,1,7200),rec:typeof s.rec==='string'?s.rec.slice(0,80):'',bean:s.bean&&typeof s.bean.id==='string'?s.bean.id:''}}
const smStars=l=>clamp(Math.round(+l.stars||0),0,5);

// Your brews of one coffee on one brewer (its family: a Switch and a Switch Mini count as one), newest first.
function brewsOf(id,brewer){if(!id)return[];const cb=brewer&&CANONB(brewer),x=DIALNEXT[id],r=x&&x.reset||0;
  return MYLOG().filter(l=>{const s=l&&l.snap;return s&&s.bean&&s.bean.id===id&&(+l.ts||0)>r&&(!cb||CANONB(s.b)===cb)})}
// The best you've brewed it: the most beans (four or more), the newest of those on a tie, with a grind to go back to.
function bestBrewFor(id,brewer){let best=null,bs=0;
  for(const l of brewsOf(id,brewer)){const st=smStars(l),s=smSnap(l);if(st<4||!s||!s.g||s.c==null)continue;if(st>bs){best={l,s};bs=st}}
  return best?{g:best.s.g,set:best.s.c,temp:best.s.t,ra:best.s.ra,st:best.s.st,brewer:best.s.b,rec:best.s.rec||'',at:best.l.ts,stars:bs,src:'best'}:null}
/* Where the Brew page starts for a coffee you've brewed before, on the brewer you've chosen:
   - your best brew of it, when the last one was worse (go back to what worked);
   - else what the last cup's taste suggested (one change from it, see tasteNext);
   - else what you last brewed it at. */
function smartStart(id,brewer){const all=brewsOf(id,brewer),last=all[0],best=bestBrewFor(id,brewer),nx=dialNextFor(id,brewer),lb=lastBrewFor(id,brewer);
  if(best&&last&&last.ts!==best.at&&smStars(last)<best.stars&&!(nx&&nx.at&&nx.ts>best.at&&nx.taste==='good'))return best;
  if(nx)return Object.assign({},nx,{src:'next'});
  return lb?Object.assign({},lb,{src:'last',stars:last?smStars(last):0}):null}
// No brew of this coffee on this brewer yet: start from what worked on the brewer itself, your best cup on it (four
// beans or more, the newest on a tie) whatever the coffee, so a switch to the Switch starts from your Switch settings.
function brewerStart(brewer){if(!brewer)return null;const cb=CANONB(brewer);let best=null,bs=3;
  for(const l of MYLOG()){const s=smSnap(l),st=smStars(l);if(!s||!s.g||s.c==null||CANONB(s.b)!==cb||st<4)continue;if(st>bs||(st===bs&&best&&(+l.ts||0)>(+best.l.ts||0))){best={l,s};bs=st}}
  return best?{g:best.s.g,set:best.s.c,temp:best.s.t,ra:best.s.ra,brewer:best.s.b,at:best.l.ts,stars:bs,src:'brewer',coffee:best.l.coffee||''}:null}
// The line under your coffee on the Brew page: where its grind, water and ratio came from.
const esc0=x=>String(x);
function startLine(m){if(!m||!m.g||!GRINDERS[m.g])return'';const set=[gLabel(m.g,m.set),m.temp?m.temp+'°C':'',m.ra?'1:'+(+m.ra.toFixed(1)):''].filter(Boolean).join(' · ');
  if(m.src==='best')return'From your '+m.stars+'★ brew '+smWhen(m.at)+': '+set;
  if(m.src==='next')return(['sour','bitter','weak','strong'].includes(m.taste)?'Last cup tasted '+m.taste:'Changed after your last cup')+(m.what?': '+m.what+' this time':'')+' · '+set;
  if(m.src==='brewer')return'New on this brewer: from your best '+(BREWERS[m.b]?esc0(famName(m.b)):'')+' cup'+(m.coffee?' ('+m.coffee+')':'')+': '+set;
  return'As you last brewed it'+(m.at?' '+smWhen(m.at):'')+': '+set}
// "on Tuesday" this week, else the date.
function smWhen(t){if(!t)return'';const d=new Date(+t),days=(Date.now()-d)/864e5;if(isNaN(d))return'';
  if(days<1&&new Date().getDate()===d.getDate())return'today';if(days<6.5)return'on '+d.toLocaleDateString(undefined,{weekday:'long'});return'on '+dfmt(+t)}

/* ---------- After a cup: one change at a time ----------
   Sour is under-extracted, bitter over-extracted, weak or strong is the ratio. Each answer suggests one change, so you
   can taste what it did: the grind first, then the water's temperature, then (for a brew with a steep) the steep's
   length. When the same problem comes back after a change, the next lever is tried; when the cup comes out balanced
   after one, the change is kept and called out. */
const LEVERS={sour:['grind','temp','steep'],bitter:['grind','temp','steep'],weak:['ratio'],strong:['ratio']};
// What each change does to the cup, one line under it on the timer's card.
const TIP={finer:'Finer pulls more from the coffee: sweeter, less sour.',coarser:'Coarser pulls less: softer, less bitter.',hotter:'Hotter water draws out more sweetness and depth.',cooler:'Cooler water is gentler: less harsh, less bitter.',longer:'A longer steep takes more from the coffee.',shorter:'A shorter steep keeps it lighter and cleaner.',stronger:'Less water for each gram: a fuller, stronger cup.',lighter:'More water for each gram: a lighter, cleaner cup.'};
// The same reasons, short, for the line under the changes on the timer's card.
const TASTE_SHORT={sour:'Sour: too little extracted',bitter:'Bitter: too much extracted',weak:'Weak: too much water',strong:'Strong: too little water'};
const TASTE_WHY={sour:'Sour usually means the water took too little from the coffee.',bitter:'Bitter usually means it took too much.',weak:'Thin or watery means too much water for the coffee.',strong:'Heavy or harsh means too little water for the coffee.'};
// ctx: {taste (sour / good / bitter, or weak / strong on its own), body (weak / ok / strong), g, v (grind now), t (°C now),
// ra (ratio now), st (steep now, s, or 0), prev (the suggestion before this cup), dd (drawdown answer, s)}
// Both answers count: sour or bitter moves the extraction (the grind, else the water's heat, else the steep), weak or
// strong moves the ratio, and a cup that was both gets both, in one line ("grind a little finer and use a little less
// water"). The two don't pull on each other: the ratio sets how strong the cup is, the extraction how it tastes. With a
// drawdown answer, the drawdown sets the grind and a sour or bitter cup moves the water's heat instead.
function tasteNext(c){const out={g:c.g,set:c.v,temp:c.t,ra:c.ra,st:c.st||0,ch:'',why:'',note:''};const prev=c.prev;
  const ext=c.taste==='sour'||c.taste==='bitter'?c.taste:null,bod=c.body==='weak'||c.body==='strong'?c.body:c.taste==='weak'||c.taste==='strong'?c.taste:null;
  const acts=[],whats=[],whys=[],items=[],why2=[];let ch='',ch2='';
  const lever=(L,dir,why)=>{
    if(L==='grind'&&c.g&&c.v!=null){const nv=roundG(c.g,shift(c.g,c.v,dir*TASTE_DS));if(nv!==c.v){out.set=nv;acts.push(smAct(L,c.g,c.v,nv));whats.push(nv<c.v?'a finer grind':'a coarser grind');whys.push(why);items.push({k:'grind',lab:'Grind',v:dial(c.g,c.v)+' → '+dial(c.g,nv),note:nv<c.v?'finer':'coarser',tip:TIP[nv<c.v?'finer':'coarser']});return true}}
    if(L==='temp'&&c.t){const nt=clamp(c.t-dir*2,85,99);if(nt!==c.t){out.temp=nt;acts.push((nt>c.t?'Use hotter water':'Use cooler water')+' ('+c.t+' → '+nt+'°C)');whats.push((nt>c.t?'hotter':'cooler')+' water');whys.push(why);items.push({k:'temp',lab:'Heat',v:c.t+' → '+nt+'°C',note:nt>c.t?'hotter':'cooler',tip:TIP[nt>c.t?'hotter':'cooler']});return true}}
    if(L==='steep'&&c.st){const ns=Math.max(30,c.st-dir*30);if(ns!==c.st){out.st=ns;acts.push((ns>c.st?'Steep a little longer':'Steep a little shorter')+' ('+mmss(c.st)+' → '+mmss(ns)+')');whats.push((ns>c.st?'a longer':'a shorter')+' steep');whys.push(why);items.push({k:'steep',lab:'Steep',v:mmss(c.st)+' → '+mmss(ns),note:ns>c.st?'longer':'shorter',tip:TIP[ns>c.st?'longer':'shorter']});return true}}
    if(L==='ratio'&&c.ra){const r2=+clamp(c.ra+dir,8,20).toFixed(1);if(r2!==c.ra){out.ra=r2;acts.push((r2<c.ra?'Use a little less water':'Use a little more water')+' (1:'+c.ra+' → 1:'+r2+')');whats.push((r2<c.ra?'a stronger':'a lighter')+' ratio');whys.push(why);items.push({k:'ratio',lab:'Ratio',v:'1:'+c.ra+' → 1:'+r2,note:r2<c.ra?'stronger':'lighter',tip:TIP[r2<c.ra?'stronger':'lighter']});return true}}
    return false};
  // The drawdown is the surest grind signal: when it ran early or late, that's the grind change.
  let ddGrind=false;
  if(c.dd&&c.g&&c.v!=null){const nv=roundG(c.g,shift(c.g,c.v,c.dd/DRAW_S*160));if(nv!==c.v){out.set=nv;ddGrind=true;ch='grind';why2.push('Drawdown '+Math.abs(c.dd)+' s '+(c.dd<0?'early':'late'));items.push({k:'grind',lab:'Grind',v:dial(c.g,c.v)+' → '+dial(c.g,nv),note:nv<c.v?'finer':'coarser',tip:c.dd<0?'The water ran through too fast: finer slows it down.':'The water ran through too slowly: coarser lets it flow.'});acts.push(smAct('grind',c.g,c.v,nv));whats.push(nv<c.v?'a finer grind':'a coarser grind');whys.push('The drawdown finished '+Math.abs(c.dd)+' s '+(c.dd<0?'early':'late')+'.')}}
  if(ext){const lv=LEVERS[ext].filter(L=>!(ddGrind&&L==='grind')),dir=ext==='sour'?-1:1;
    // The next lever after the one that didn't fix this same problem last time.
    let k0=prev&&prev.taste===ext&&prev.ch?lv.indexOf(prev.ch)+1:0;if(k0<0)k0=0;
    for(let k=0;k<lv.length;k++){const L=lv[(k0+k)%lv.length];if(lever(L,dir,TASTE_WHY[ext])){if(ch)ch2=L;else ch=L;why2.push(TASTE_SHORT[ext]);break}}}
  if(bod&&lever('ratio',bod==='weak'?-1:1,TASTE_WHY[bod])){why2.push(TASTE_SHORT[bod]);if(ch)ch2=ch2||'ratio';else ch='ratio'}
  if(!acts.length){const good=(c.taste==='good'||!ext)&&!bod;
    if(good&&prev&&prev.ch&&prev.taste&&prev.taste!=='good')out.note='That worked: '+prev.what+' fixed it. Kept.';
    out.why=c.taste==='good'?'Balanced'+(c.body==='ok'?' and just right':'')+': the same again next time':c.body==='ok'?'Just right: the same strength again next time':'';return out}
  out.ch=ch;out.ch2=ch2;out.what=whats.join(' and ');
  {const L=acts.map((a,i)=>i?a.charAt(0).toLowerCase()+a.slice(1):a);out.act=L.length<3?L.join(' and '):L.slice(0,-1).join(', ')+' and '+L[L.length-1]}
  out.why=[...new Set(whys)].map(w=>w.replace(/\.$/,'')).join('. ')+'.';
  out.taste=ext||bod;out.items=items;out.why2=why2;
  return smNote(out,Object.assign({},c,{taste:ext||bod}))}
// What to do, with the numbers: "Grind a little finer (5.6 → 5.4)".
function smAct(L,g,v,nv){return(nv<v?'Grind a little finer':'Grind a little coarser')+' ('+dial(g,v)+' → '+dial(g,nv)+')'}
function smNote(out,c){const prev=c.prev;if(prev&&prev.taste===c.taste&&prev.what&&out.what&&prev.ch!==out.ch&&!out.ch2)out.note='Still '+({sour:'sour',bitter:'bitter',weak:'weak',strong:'strong'}[c.taste])+' after '+prev.what+', so now '+out.what+'.';
  if(out.ch==='grind'&&c.g&&!out.what)out.what=out.set<c.v?'a finer grind':'a coarser grind';return out}

/* ---------- Per coffee, for the Brew log's stacks ----------
   The ratings in order (for the small trend line on each stack) and each brew's previous one of the same coffee. Worked out once
   per change of the log. */
let SM_SIG='',SM_BY=null;
function coffeeSummaries(){
  // Not before the gallery code has run (MYLOG is in it): the log drawn while the app starts redraws once it has.
  if(!window.BEANS_OK){SM_PREV=new WeakMap();return new Map()}
  let sig=LOG.length;for(const l of LOG)if(l)sig=(sig*31+((+l.ts||0)%1000003)+(+l.stars||0)*7+String(l.coffee||'').length*13+(l.snap?1:0))|0;if(SM_BY&&sig===SM_SIG)return SM_BY;
  const by=new Map();for(const l of MYLOG()){const k=lbNorm(l.coffee||'');if(!k)continue;let o=by.get(k);if(!o)by.set(k,o={best:null,bs:0,stars:[]});const st=smStars(l);
    if(st)o.stars.push([+l.ts||0,st]);const s=smSnap(l);if(st>=4&&s&&st>o.bs){o.best={l,s};o.bs=st}}
  for(const o of by.values())o.stars.sort((a,b)=>a[0]-b[0]);
  // Each brew's previous brew of the same coffee by the same person (the log is newest first).
  const seen=new Map();SM_PREV=new WeakMap();for(let j=LOG.length-1;j>=0;j--){const l=LOG[j];if(!l)continue;const k=lbNorm(l.coffee||'');if(!k)continue;const kk=k+'|'+(l.by||'');const p=seen.get(kk);if(p)SM_PREV.set(l,p);seen.set(kk,l)}
  SM_SIG=sig;SM_BY=by;return by}
let SM_PREV=new WeakMap();
// The ratings over time as a small line (the last twelve), drawn only with two or more.
function trendSVG(o){const p=o&&o.stars.slice(-12);if(!p||p.length<2)return'';const W=56,H=18,n=p.length,x=i=>(i/(n-1)*(W-4)+2).toFixed(1),y=v=>(H-2-(v-1)/4*(H-4)).toFixed(1);
  const d=p.map(([,v],i)=>(i?'L':'M')+x(i)+' '+y(v)).join(' '),last=p[n-1][1],first=p[0][1];
  return'<svg class="lst-trend'+(last>first?' up':last<first?' down':'')+'" viewBox="0 0 '+W+' '+H+'" aria-hidden="true"><path d="'+d+'"/><circle cx="'+x(n-1)+'" cy="'+y(last)+'" r="2"/></svg>'}

/* ---------- What changed since the last cup ----------
   When a brew of a coffee is rated a bean or more apart from the one before it (of the same coffee), its card says what
   was different between them: the grind, the water, the ratio, the recipe, the brewer. */
function prevOfSame(l){coffeeSummaries();return SM_PREV.get(l)||null}
function whatChanged(l){const p=prevOfSame(l);if(!p)return null;const a=smStars(l),b=smStars(p);if(!a||!b||Math.abs(a-b)<1)return null;
  const s=smSnap(l),q=smSnap(p);if(!s||!q)return null;const d=[];
  if(s.b!==q.b&&CANONB(s.b)!==CANONB(q.b))d.push(famName(q.b)+' → '+famName(s.b));
  else if(s.rec&&q.rec&&s.rec!==q.rec)d.push(q.rec+' → '+s.rec);
  if(s.g&&q.g===s.g&&s.c!=null&&q.c!=null&&s.c!==q.c)d.push((s.c<q.c?'finer':'coarser')+' ('+dial(s.g,q.c)+' → '+dial(s.g,s.c)+')');
  else if(s.g&&q.g&&s.g!==q.g)d.push(GRINDERS[q.g].name+' → '+GRINDERS[s.g].name);
  if(s.t&&q.t&&s.t!==q.t)d.push(q.t+' → '+s.t+'°C');
  const ra=x=>x.ra||(x.dose&&x.water?x.water/x.dose:null),r1=ra(s),r0=ra(q);if(r1&&r0&&Math.abs(r1-r0)>=0.3)d.push('1:'+(+r0.toFixed(1))+' → 1:'+(+r1.toFixed(1)));
  if(s.dose&&q.dose&&Math.abs(s.dose-q.dose)>=0.5)d.push(q.dose+' → '+s.dose+' g');
  if(!d.length)return null;return{up:a>b,from:b,to:a,d}}
// The line on a brew's card: rated better or worse than the last cup of it, and what was different.
function chgLine(l){const c=whatChanged(l);if(!c)return'';const n=Math.abs(c.to-c.from);
  return'<p class="le-chg '+(c.up?'up':'down')+'"><b>'+(c.up?'▲ ':'▼ ')+n+' bean'+(n>1?'s':'')+' '+(c.up?'better':'lower')+' than last time</b> '+c.d.map(x=>'<span class="nw">'+esc(x)+'</span>').join(' · ')+'</p>'}
// The best brew in an opened stack.
let LBEST=null;
const TROPHY_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z M8 6H5a3 3 0 0 0 3 4 M16 6h3a3 3 0 0 1-3 4 M12 13v4 M9 20h6"/></svg>';
function bestBrewCard(l,k){const s=smSnap(l),st=clamp(Math.round(+l.stars||0),0,5);
  const set=s?[s.g&&s.c!=null?gLabel(s.g,s.c):'',s.t?s.t+'°C':'',s.ra?'1:'+(+s.ra.toFixed(1)):s.dose&&s.water?'1:'+(+(s.water/s.dose).toFixed(1)):'',s.secs?mmss(s.secs):''].filter(Boolean):[];
  // The settings to go back to as cells (as on the finished brew card), the recipe under the heading.
  const cells=s?[s.g&&s.c!=null&&GRINDERS[s.g]?['Grind',dial(s.g,s.c)]:null,s.t?['Heat',s.t+'°C']:null,s.ra?['Ratio','1:'+(+s.ra.toFixed(1))]:s.dose&&s.water?['Ratio','1:'+(+(s.water/s.dose).toFixed(1))]:null,s.secs?['Time',mmss(s.secs)]:null].filter(Boolean):[];
  return'<button type="button" class="lst-bestc" data-lbest="'+k+'"><span class="lbc-top"><span class="lbc-ic">'+TROPHY_SVG+'</span><span class="lbc-tx"><small>Your best brew · '+esc(fmtDate(l))+'</small><b>'+esc((s&&s.rec)||(set.length?set.join(' · '):'Open it'))+'</b></span><span class="lbc-st">'+beanRate(st)+'</span></span>'+(cells.length>=2&&typeof glanceHTML==='function'?glanceHTML(cells,'lbc-gl'):'')+'</button>'}

/* ---------- Your best, in a recipe's timer ----------
   A recipe's timer opened from its page, with a coffee picked on the Brew page that you've brewed well on this brewer:
   it offers your settings for it ("Use your best for Guji: ZP6 5.0 · 92°C · 1:16"), one tap to brew with them: your best
   brew (also when it was the last one), or the change suggested after the last cup. */
function tmBestOffer(r,p){TM_BEST=null;if(p||!S.bean||!S.bean.id||!window.BEANS_OK)return'';const y=smartStart(S.bean.id,r.b);
  if(!y||!y.g||!GRINDERS[y.g]||!MYG.includes(y.g)||y.set==null||!canGrind(y.g,r.b)||y.src==='last'&&!(y.stars>=4))return'';TM_BEST=y;
  const set=[gLabel(y.g,y.set),y.temp?y.temp+'°C':'',y.ra?'1:'+(+(+y.ra).toFixed(1)):''].filter(Boolean);
  return'<button type="button" class="tm-usebest" id="tm-usebest"><span class="tub-ic">'+TROPHY_SVG+'</span><span><small>'+(y.src==='next'?'Next time for ':'Your best for ')+esc(S.bean.name||'this coffee')+'</small><b>'+set.map(x=>'<span class="nw">'+esc(x)+'</span>').join(' · ')+'</b></span><em>Use</em></button>'}
let TM_BEST=null;

/* ---------- How a coffee's brews went ----------
   In an opened stack, under your best brew: the rating, the grind and the water's temperature brew by brew (oldest on
   the left), each on its own scale, so you can see what moved the score. Shown with three brews or more. */
function dialHistory(ls){const pts=ls.filter(l=>l&&l.snap).slice().sort((a,b)=>(+a.ts||0)-(+b.ts||0)).slice(-12).map(l=>({l,s:smSnap(l),st:smStars(l)})).filter(x=>x.s);
  if(pts.length<3)return'';
  // The grinder most of them used (another grinder's numbers don't line up with it).
  const gc={};pts.forEach(x=>{if(x.s.g&&x.s.c!=null)gc[x.s.g]=(gc[x.s.g]||0)+1});const g=Object.keys(gc).sort((a,b)=>gc[b]-gc[a])[0];
  const W=300,H=96,L=8,R=8,T=10,B=12,n=pts.length,X=i=>(L+i/(n-1)*(W-L-R)).toFixed(1);
  const line=(vals,cls)=>{const v=vals.filter(x=>x!=null);if(v.length<2)return'';const lo=Math.min(...v),hi=Math.max(...v),span=hi-lo||1;
    let d='';vals.forEach((x,i)=>{if(x==null)return;const y=(T+(hi===lo?.5:1-(x-lo)/span)*(H-T-B)).toFixed(1);d+=(d?'L':'M')+X(i)+' '+y});return'<path class="dh-'+cls+'" d="'+d+'"/>'};
  const rate=pts.map(x=>x.st||null),grind=pts.map(x=>x.s.g===g?x.s.c:null),temp=pts.map(x=>x.s.t);
  const rng=a=>{const v=a.filter(x=>x!=null);if(!v.length)return null;return[Math.min(...v),Math.max(...v)]},gr=rng(grind),tr=rng(temp);
  const dots=rate.map((v,i)=>v?'<circle cx="'+X(i)+'" cy="'+(T+(1-(v-1)/4)*(H-T-B)).toFixed(1)+'" r="3"/>':'').join('');
  return'<div class="dhist" role="img" aria-label="Your last '+n+' brews of it: rating, grind and temperature"><div class="dh-h"><b>How your brews went</b><small>Last '+n+'</small></div>'+
    '<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true">'+line(grind,'g')+line(temp,'t')+'<path class="dh-r" d="'+rate.map((v,i)=>v?(i&&rate.slice(0,i).some(Boolean)?'L':'M')+X(i)+' '+(T+(1-(v-1)/4)*(H-T-B)).toFixed(1):'').join('')+'"/><g class="dh-rd">'+dots+'</g></svg>'+
    '<div class="dh-k"><span class="k-r">Rating</span>'+(gr&&g?'<span class="k-g">Grind '+esc(dial(g,gr[0]))+(gr[1]!==gr[0]?'–'+esc(dial(g,gr[1])):'')+'</span>':'')+(tr?'<span class="k-t">'+tr[0]+(tr[1]!==tr[0]?'–'+tr[1]:'')+'°C</span>':'')+'</div></div>'}

/* ---------- Patterns across your coffees ----------
   What your ratings say across coffees, once there are enough brews to back it (three or more on each side, and a
   clear gap): a brewer that suits a kind of coffee better than another, the water temperature a process does best at,
   your best recipe. At most three, the clearest first. */
let PAT_SIG=null,PAT=[];
function brewPatterns(){if(!window.BEANS_OK)return[];coffeeSummaries();if(PAT_SIG===SM_SIG)return PAT;PAT_SIG=SM_SIG;const out=[];
  const rows=[];for(const l of MYLOG()){const st=smStars(l),s=smSnap(l);if(!st||!s)continue;const b=logBean(l);rows.push({st,b:CANONB(s.b),t:s.t,rec:s.rec,proc:b&&b.process||'',orig:b&&b.origin||''})}
  if(rows.length<6)return PAT=out;
  const avg=a=>a.reduce((x,r)=>x+r.st,0)/a.length,f1=x=>(Math.round(x*10)/10).toFixed(1);
  const kinds=[['proc',k=>PROCESSES[k]?PROCESSES[k].name.toLowerCase():k,'coffees'],['orig',k=>originName(k),'coffees']];
  for(const [key,nm] of kinds){const by={};rows.forEach(r=>{if(r[key])(by[r[key]]=by[r[key]]||[]).push(r)});
    for(const [k,rs] of Object.entries(by)){if(rs.length<6)continue;const bb={};rs.forEach(r=>(bb[r.b]=bb[r.b]||[]).push(r));
      const ok=Object.entries(bb).filter(([,a])=>a.length>=3).map(([b,a])=>[b,avg(a),a.length]).sort((x,y)=>y[1]-x[1]);
      if(ok.length>=2&&ok[0][1]-ok[ok.length-1][1]>=0.6){const [hb,ha]=ok[0],[lb,la]=ok[ok.length-1];
        out.push({gap:ha-la,ic:'brewer',k:(key==='proc'?capS(nm(k))+' coffees':'Coffees from '+nm(k))+': best brewer',t:famName(hb),g:'+'+f1(ha-la)+'★',s:'over the '+famName(lb)+' ('+f1(ha)+'★ vs '+f1(la)+'★)'})}
      if(key==='proc'){const tb={};rs.forEach(r=>{if(!r.t)return;const k2=r.t<=90?'90°C or cooler':r.t<=93?'91–93°C':'94°C or hotter';(tb[k2]=tb[k2]||[]).push(r)});
        const tk=Object.entries(tb).filter(([,a])=>a.length>=3).map(([b,a])=>[b,avg(a),a.length]).sort((x,y)=>y[1]-x[1]);
        if(tk.length>=2&&tk[0][1]-tk[tk.length-1][1]>=0.6)out.push({gap:tk[0][1]-tk[tk.length-1][1],ic:'temp',k:capS(nm(k))+' coffees: best water',t:tk[0][0],g:'+'+f1(tk[0][1]-tk[tk.length-1][1])+'★',s:'over '+tk[tk.length-1][0]+' ('+f1(tk[0][1])+'★ vs '+f1(tk[tk.length-1][1])+'★)'})}}}
  {const br={};rows.forEach(r=>{if(r.rec)(br[r.rec]=br[r.rec]||[]).push(r)});const all=avg(rows);
    const top=Object.entries(br).filter(([,a])=>a.length>=4).map(([k,a])=>[k,avg(a),a.length]).sort((x,y)=>y[1]-x[1])[0];
    if(top&&top[1]-all>=0.4)out.push({gap:top[1]-all,ic:'recipe',k:'Your best recipe',t:top[0],g:'+'+f1(top[1]-all)+'★',s:'over your average ('+f1(top[1])+'★ in '+top[2]+' brews)'})}
  return PAT=out.sort((a,b)=>b.gap-a.gap).slice(0,3)}
const PAT_IC={brewer:['M6 4h12l-2 7H8z M8 11v9h8v-9 M6 20h12','#5B8DEF'],temp:['M10 14.5V5a2 2 0 1 1 4 0v9.5a4 4 0 1 1-4 0z M12 11v5.5','#E8833A'],recipe:['M6 3.5h9l3 3v14H6z M9 10h6 M9 14h6 M9 18h3','#A86BD9']};
function renderPatterns(){const el=$('l-patterns');if(!el)return;const P=brewPatterns();el.hidden=!P.length;if(!P.length){el.innerHTML='';return}
  const n=MYLOG().filter(l=>smStars(l)).length;
  const h='<div class="shelf-h"><b>What works for you</b><span>From '+n+' rated brews</span></div>'+
    factCard(P.map(x=>[svgI(PAT_IC[x.ic][0]),esc(x.k),esc(x.t)+'<em class="bf-sub"><span class="gain">'+esc(x.g)+'</span> '+esc(x.s)+'</em>',PAT_IC[x.ic][1]]),{cols:1,label:'What works for you'});
  if(el.innerHTML!==h)el.innerHTML=h}

// A brew just saved settles into place the first time its card is drawn (once: a redraw later doesn't replay it).
let JUST_SAVED=null;
function justSaved(id){JUST_SAVED=id;clearTimeout(justSaved.t);justSaved.t=setTimeout(()=>{JUST_SAVED=null},2500)}
