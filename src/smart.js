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
  return best?{g:best.s.g,set:best.s.c,temp:best.s.t,ra:best.s.ra,st:best.s.st,brewer:best.s.b,at:best.l.ts,stars:bs,src:'best'}:null}
/* Where the Brew page starts for a coffee you've brewed before, on the brewer you've chosen:
   - your best brew of it, when the last one was worse (go back to what worked);
   - else what the last cup's taste suggested (one change from it, see tasteNext);
   - else what you last brewed it at. */
function smartStart(id,brewer){const all=brewsOf(id,brewer),last=all[0],best=bestBrewFor(id,brewer),nx=dialNextFor(id,brewer),lb=lastBrewFor(id,brewer);
  if(best&&last&&last.ts!==best.at&&smStars(last)<best.stars&&!(nx&&nx.at&&nx.ts>best.at&&nx.taste==='good'))return best;
  if(nx)return Object.assign({},nx,{src:'next'});
  return lb?Object.assign({},lb,{src:'last',stars:last?smStars(last):0}):null}
// The line under your coffee on the Brew page: where its grind, water and ratio came from.
function startLine(m){if(!m||!m.g||!GRINDERS[m.g])return'';const set=[gLabel(m.g,m.set),m.temp?m.temp+'°C':'',m.ra?'1:'+(+m.ra.toFixed(1)):''].filter(Boolean).join(' · ');
  if(m.src==='best')return'From your '+m.stars+'★ brew '+smWhen(m.at)+': '+set;
  if(m.src==='next')return(['sour','bitter','weak','strong'].includes(m.taste)?'Last cup tasted '+m.taste:'Changed after your last cup')+(m.what?': '+m.what+' this time':'')+' · '+set;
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
const TASTE_WHY={sour:'Sour usually means the water took too little from the coffee.',bitter:'Bitter usually means it took too much.',weak:'Thin or watery means too much water for the coffee.',strong:'Heavy or harsh means too little water for the coffee.'};
// ctx: {taste, g, v (grind now), t (°C now), ra (ratio now), st (steep now, s, or 0), prev (the suggestion before this cup), dd (drawdown answer, s)}
function tasteNext(c){const out={g:c.g,set:c.v,temp:c.t,ra:c.ra,st:c.st||0,ch:'',why:'',note:''};const prev=c.prev,dir=c.taste==='sour'||c.taste==='weak'?-1:1;
  // The drawdown is the surest grind signal: when it ran early or late, that's the change.
  if(c.dd&&c.g&&c.v!=null){const nv=roundG(c.g,shift(c.g,c.v,c.dd/DRAW_S*160));if(nv!==c.v){out.set=nv;out.ch='grind';out.act=smAct('grind',c.g,c.v,nv);out.why='The drawdown finished '+Math.abs(c.dd)+' s '+(c.dd<0?'early':'late')+'.';return smNote(out,c)}}
  const lv=LEVERS[c.taste];if(!lv){if(c.taste==='good'&&prev&&prev.ch&&prev.taste&&prev.taste!=='good')out.note='That worked: '+prev.what+' fixed it. Kept.';out.why=c.taste==='good'?'Balanced: the same again next time':'';return out}
  // The next lever after the one that didn't fix this same problem last time.
  let i=prev&&prev.taste===c.taste&&prev.ch?lv.indexOf(prev.ch)+1:0;if(i<0)i=0;
  for(let k=0;k<lv.length;k++){const L=lv[(i+k)%lv.length];
    if(L==='grind'&&c.g&&c.v!=null){const nv=roundG(c.g,shift(c.g,c.v,dir*TASTE_DS));if(nv!==c.v){out.set=nv;out.ch=L;out.what=(nv<c.v?'a finer grind':'a coarser grind');out.act=smAct(L,c.g,c.v,nv);out.why=TASTE_WHY[c.taste];break}}
    if(L==='temp'&&c.t){const nt=clamp(c.t-dir*2,85,99);if(nt!==c.t){out.temp=nt;out.ch=L;out.what=(nt>c.t?'hotter':'cooler')+' water';out.act=(nt>c.t?'Use hotter water':'Use cooler water')+' ('+c.t+' → '+nt+'°C)';out.why=TASTE_WHY[c.taste];break}}
    if(L==='steep'&&c.st){const ns=Math.max(30,c.st-dir*30);if(ns!==c.st){out.st=ns;out.ch=L;out.what=(ns>c.st?'a longer':'a shorter')+' steep';out.act=(ns>c.st?'Steep a little longer':'Steep a little shorter')+' ('+mmss(c.st)+' → '+mmss(ns)+')';out.why=TASTE_WHY[c.taste];break}}
    if(L==='ratio'&&c.ra){const r2=+clamp(c.ra+dir,8,20).toFixed(1);if(r2!==c.ra){out.ra=r2;out.ch=L;out.what=(r2<c.ra?'a stronger':'a lighter')+' ratio';out.act=(r2<c.ra?'Use a little less water':'Use a little more water')+' (1:'+c.ra+' → 1:'+r2+')';out.why=TASTE_WHY[c.taste];break}}}
  return smNote(out,c)}
// What to do, with the numbers: "Grind a little finer (5.6 → 5.4)".
function smAct(L,g,v,nv){return(nv<v?'Grind a little finer':'Grind a little coarser')+' ('+dial(g,v)+' → '+dial(g,nv)+')'}
function smNote(out,c){const prev=c.prev;if(prev&&prev.taste===c.taste&&prev.what&&out.what&&prev.ch!==out.ch)out.note='Still '+({sour:'sour',bitter:'bitter',weak:'weak',strong:'strong'}[c.taste])+' after '+prev.what+', so now '+out.what+'.';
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
  return'<button type="button" class="lst-bestc" data-lbest="'+k+'"><span class="lbc-ic">'+TROPHY_SVG+'</span><span class="lbc-tx"><small>Your best brew · '+esc(fmtDate(l))+'</small><b>'+(set.length?set.map(x=>'<span class="nw">'+esc(x)+'</span>').join(' · '):esc((s&&s.rec)||'Open it'))+'</b>'+(s&&s.rec&&set.length?'<span>'+esc(s.rec)+'</span>':'')+'</span><span class="lbc-st">'+beanRate(st)+'</span></button>'}
