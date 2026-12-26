// Is a name from further down ready yet? Every app file shares one script, so `typeof X` on a const declared further down
// throws while start-up code is still running (opening the app straight on a page did this). This asks safely.
function bbReady(f){try{return f()!==undefined}catch(e){if(e instanceof ReferenceError)return false;throw e}}
// The close and tick marks, drawn (the ✕ and ✓ characters came out in the phone's own font, heavier or lighter than
// the app's icons).
var BKI='<svg class="bki" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',XI='<svg class="xi" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',TI='<svg class="ti" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2L18.5 7.8"/></svg>';
/* ================= FLAVOUR WHEEL ================= */
// Every word on the wheel becomes a node with an id ("fruity.berry.blueberry"), a depth, a colour and its share of the
// circle (each note gets the same slice, so a group is as wide as its notes). One layout function places the slices and
// their labels for any zoom; the SVG on screen and the canvas for downloads both draw from it.
const FW=(()=>{const all=[],byId={},slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),toHex=a=>'#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
  const tint=(c,to,t)=>{const A=hex(c),B=hex(to);return toHex(A.map((v,i)=>v+(B[i]-v)*t))};
  const count=x=>Array.isArray(x)?1:x.k.reduce((s,k)=>s+count(k),0),total=FWHEEL.reduce((s,c)=>s+count(c),0);let at=0;
  function walk(x,parent,i){const arr=Array.isArray(x),n={n:arr?x[0]:x.n,d:arr?x[1]:x.d,l:arr?(x[2]||[]):[],parent,depth:parent?parent.depth+1:0,kids:[],leaf:arr};
    n.id=(parent?parent.id+'.':'')+slug(n.n);n.cat=parent?parent.cat:n;
    // A group can carry its own colour (Tropical fruit, Candy): its notes are shades of that, not of the family's.
    n.hue=!parent?x.c:!arr&&x.c?x.c:parent.hue;n.own=!!(parent&&!arr&&x.c);
    n.c=!parent?x.c:arr?tint(parent.hue,'#FFFFFF',[0.2,0.34,0.1,0.42][i%4]):x.c||tint(n.cat.c,i%2?'#000000':'#FFFFFF',i%2?0.12:0.14);
    n.a0=at/total;if(!arr)x.k.forEach((k,j)=>n.kids.push(walk(k,n,j)));else at++;n.a1=at/total;all.push(n);byId[n.id]=n;return n}
  const roots=FWHEEL.map((c,i)=>walk(c,null,i));
  const lum=c=>{const [r,g,b]=hex(c).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
  // Every label on the wheel is in the same cream ink. A slice too pale for it to read is deepened within its own hue
  // (same colour, less light) until the ink reaches 3.6:1, so the wheel keeps its colours and every word is legible.
  const cr=c=>1.05/(lum(c)+.05);
  const deepen=c=>{let [r,g,b]=hex(c).map(v=>v/255);const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,sa=0,l=(mx+mn)/2;
    if(mx!==mn){const d=mx-mn;sa=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h/=6}
    const f=(p,q,t)=>{t=(t+1)%1;return t<1/6?p+(q-p)*6*t:t<1/2?q:t<2/3?p+(q-p)*(2/3-t)*6:p};
    const rgb=L=>{if(!sa)return toHex([L,L,L].map(v=>v*255));const q=L<.5?L*(1+sa):L+sa-L*sa,p=2*L-q;return toHex([f(p,q,h+1/3),f(p,q,h),f(p,q,h-1/3)].map(v=>v*255))};
    let out=c;for(let i=0;i<60&&cr(out)<3.6;i++){l-=.01;out=rgb(l)}return out};
  all.forEach(n=>{n.c=deepen(n.c);n.ink='#FFFDF9';n.path=[];for(let p=n;p;p=p.parent)n.path.unshift(p)});
  const cnt=n=>n.leaf?1:n.kids.reduce((t,k)=>t+cnt(k),0);
  return {all,byId,roots,leaves:all.filter(n=>n.leaf),tint,count:cnt}})();
const TAU=Math.PI*2,FW_HOLE=0.2,FW_CREDIT='Built on the Coffee Taster\u2019s Flavor Wheel by the SCA and World Coffee Research, with more speciality notes.';
// Ring radii for a zoom depth z (0 at the top, 1 inside a family, 2 inside a group): the opened part folds into the
// middle and what is inside it shares the rest of the wheel. lw is how much room the notes ring gets (0 to 1): on a
// phone, the top level shows families and groups only, each with room for its name, and the notes grow in as you open one.
function fwRing(n,z,R,lw){const W=[1,1,1.25*(lw==null?1:lw)],C=x=>W.reduce((t,w,l)=>t+w*Math.max(0,Math.min(1,x-l)),0),c0=C(z),span=C(3)-c0;
  const r=x=>R*(FW_HOLE+(1-FW_HOLE)*(x<=z||span<=0?0:Math.min(1,(C(x)-c0)/span)));return[r(n.depth),n.leaf?r(3):r(n.depth+1)]}
// Where a slice sits for a zoom (the view is the part of the circle, 0 to 1, that fills the wheel).
function fwSector(s0,s1,ri,ro){const p=(a,r)=>(r*Math.sin(a)).toFixed(2)+','+(-r*Math.cos(a)).toFixed(2);if(s1-s0<1e-4)return'';
  if(s1-s0>=TAU-1e-6)return'M0,'+(-ro)+'A'+ro+','+ro+' 0 1 1 0,'+ro+'A'+ro+','+ro+' 0 1 1 0,'+(-ro)+'ZM0,'+(-ri)+'A'+ri+','+ri+' 0 1 0 0,'+ri+'A'+ri+','+ri+' 0 1 0 0,'+(-ri)+'Z';
  const L=s1-s0>Math.PI?1:0;return'M'+p(s0,ro)+'A'+ro+','+ro+' 0 '+L+' 1 '+p(s1,ro)+'L'+p(s1,ri)+'A'+ri+','+ri+' 0 '+L+' 0 '+p(s0,ri)+'Z'}
// A label inside a slice: along the radius when the slice is narrow, across it when wide; never upside down.
// Names with a slash ("Sour/Fermented") may break onto two lines when that lets them be larger.
function fwLabel(text,s0,s1,ri,ro,base,minFs,bold){const span=s1-s0,rm=(ri+ro)/2,cw=bold?.6:.56;if(span<1e-3)return null;
  // One line, or two: split after a slash ("Sour/ Fermented") or at the space nearest the middle ("Raw and / beany").
  const opts=[[text]];const k=text.indexOf('/');if(k>0)opts.push([text.slice(0,k+1),text.slice(k+1)]);
  else if(text.includes(' ')){let at=-1;for(let i=0;i<text.length;i++)if(text[i]===' '&&(at<0||Math.abs(i-text.length/2)<Math.abs(at-text.length/2)))at=i;opts.push([text.slice(0,at),text.slice(at+1)])}let best=null;
  for(const lines of opts){const len=Math.max(...lines.map(l=>l.length)),h=lines.length*1.12;
    if(span>=TAU-1e-6){const fs=Math.min(base,(ro-ri)*.5/h,(TAU*rm*.3)/(len*cw));if(!best||fs>best.fs)best={x:0,y:-rm,rot:0,fs,lines};continue}
    const fsR=Math.min(base,(ro-ri-8)/(len*cw),span*rm*.8/h),fsT=span<Math.PI*.9?Math.min(base,(span*rm-6)/(len*cw),(ro-ri)*.55/h):0;
    const tang=fsT>=fsR*1.05,fs=(tang?fsT:fsR)*(lines.length>1?.97:1);if(best&&fs<=best.fs)continue;
    const m=(s0+s1)/2,deg=m*180/Math.PI;best={x:rm*Math.sin(m),y:-rm*Math.cos(m),rot:tang?(deg>90&&deg<270?deg+180:deg):(deg>180?deg+90:deg-90),fs,lines}}
  return best&&best.fs>=minFs?best:null}
// In a profile, the notes you tasted take more of the circle (more for stronger ones), so the cup reads at a glance.
function fwAngles(sel){const w=n=>n.leaf?(sel.has(n.id)?4+3*sel.get(n.id):1):n.kids.reduce((t,k)=>t+w(k),0),out={},tot=FW.roots.reduce((t,c)=>t+w(c),0);let at=0;
  const walk=n=>{const a0=at/tot;if(n.leaf)at+=w(n);else n.kids.forEach(walk);out[n.id]=[a0,at/tot]};FW.roots.forEach(walk);return out}
// Every slice, label and (for profiles) intensity fill, for a view, radius and mode.
// mode 'explore' and 'pick' colour everything; 'profile' fades notes you did not taste and fills the ones you did by intensity.
function fwLayout(view,R,o){const out=[],w=view.a1-view.a0,ang=x=>Math.max(0,Math.min(1,(x-view.a0)/w))*TAU,sel=o.sel||new Map(),has=sel.size>0;
  const hot=new Set();sel.forEach((v,id)=>{const n=FW.byId[id];if(n)n.path.forEach(p=>hot.add(p.id))});const A=o.mode==='profile'&&has?fwAngles(sel):null;
  const lw=o.narrow&&o.mode!=='profile'?Math.max(0,Math.min(1,view.z||0)):1;
  for(const n of FW.all){const s0=ang(A?A[n.id][0]:n.a0),s1=ang(A?A[n.id][1]:n.a1);if(s1-s0<1e-4)continue;
    const [ri,ro]=fwRing(n,view.z||0,R,lw);if(ro-ri<.5)continue;let op=1,fill=null;
    if(o.mode==='profile'){op=hot.has(n.id)?(n.leaf?.2:1):.13;if(n.leaf&&sel.has(n.id))fill=fwSector(s0,s1,ri,ri+(ro-ri)*Math.min(3,sel.get(n.id))/3)}
    else if(o.mode==='pick'&&has)op=sel.has(n.id)?1:hot.has(n.id)?.92:.42;
    const base=R*(n.depth===0?.075:n.depth===1?.064:.058)*(1+.35*(view.z||0));
    let lab=o.labels===false?null:fwLabel(n.n,s0,s1,ri,ro,base,o.minFs||0,n.depth===0);
    if(lab&&o.mode==='profile'&&!hot.has(n.id))lab=n.depth<2&&!n.leaf?lab:null;
    out.push({n,d:fwSector(s0,s1,ri,ro),fill,op,lab,on:sel.has(n.id),hot:hot.has(n.id)})}
  // One type size per ring: each ring's labels are set at the size most of them fit (the smallest fifth may be smaller
  // still), so a roomy slice doesn't shout next to a narrow one.
  const rings={};for(const it of out)if(it.lab)(rings[it.n.depth]=rings[it.n.depth]||[]).push(it.lab);
  // The families in the middle stay the largest words on the wheel: their ring takes the size half of them fit.
  for(const [d,ls] of Object.entries(rings)){const fs=ls.map(l=>l.fs).sort((a,b)=>a-b),cap=fs[Math.floor(fs.length*(+d===0?.5:.2))];for(const l of ls)l.fs=Math.min(l.fs,cap)}
  return out}
// Label colour and strength: in a profile, notes you tasted are read on their fill (or in ink when the fill is short).
function fwInk(it,o,INK){if(o.mode!=='profile')return[it.n.ink,1];const v=o.sel&&o.sel.get(it.n.id);if(v)return[v>=2?it.n.ink:INK,1];
  return[it.op<1&&!it.n.leaf?INK:it.n.ink,it.op<.5?.55:1]}
const FW_EASE=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
// An interactive wheel in a container. Explore: tap a group to open it, a note to read about it. Pick: tap notes to add
// or remove them. Profile: shows what you tasted. Tap the middle to step back out.
function makeWheel(box,o){const R=300,NS='http://www.w3.org/2000/svg',api={view:{a0:0,a1:1,z:0},focus:null,selected:null,sel:o.sel||new Map()};let raf=0;
  box.innerHTML='<svg class="fwheel" viewBox="-306 -306 612 612" role="group" aria-label="'+esc(o.label||'Coffee flavour wheel')+'"><g class="fw-seg"></g><g class="fw-fill"></g><g class="fw-lab" aria-hidden="true"></g>'+
    '<g class="fw-mid" role="button" tabindex="0" aria-label="Step back out"><circle r="'+(R*FW_HOLE-3)+'"></circle><text class="fw-mt" y="-4"></text><text class="fw-ms" y="16"></text></g></svg>';
  const svg=box.firstChild,gS=svg.children[0],gF=svg.children[1],gL=svg.children[2],mid=svg.children[3],els={};
  const minFs=()=>{const w=svg.getBoundingClientRect().width||600;return Math.min(13,7.6*612/w)};
  function draw(){const w=svg.getBoundingClientRect().width||600,items=fwLayout(api.view,R,{mode:o.mode,sel:api.sel,labels:o.labels,minFs:minFs(),narrow:w<560});const seen=new Set();
    for(const it of items){const id=it.n.id;seen.add(id);let e=els[id];
      if(!e){e=els[id]={p:document.createElementNS(NS,'path'),t:document.createElementNS(NS,'text'),f:document.createElementNS(NS,'path')};
        e.p.dataset.id=id;e.p.setAttribute('fill',it.n.c);if(o.mode!=='profile'){e.p.setAttribute('tabindex','0');e.p.setAttribute('role','button')}e.p.setAttribute('aria-label',it.n.path.map(x=>x.n).join(', '));
        e.f.setAttribute('fill',it.n.c);e.f.dataset.id=id;e.t.setAttribute('fill',it.n.ink);if(it.n.depth===0)e.t.setAttribute('font-weight','700');gS.appendChild(e.p);gF.appendChild(e.f);gL.appendChild(e.t)}
      e.p.setAttribute('d',it.d);e.p.style.display='';e.p.setAttribute('fill-opacity',it.op);e.p.classList.toggle('on',o.mode==='pick'&&it.on||api.selected===id);
      if(it.fill){e.f.setAttribute('d',it.fill);e.f.style.display=''}else e.f.style.display='none';
      if(it.lab){const L=it.lab,key=L.lines.join('|');if(e.t.dataset.k!==key){e.t.dataset.k=key;e.t.textContent='';L.lines.forEach((ln,j)=>{const ts=document.createElementNS(NS,'tspan');ts.setAttribute('x',0);ts.setAttribute('dy',j?'1.12em':((1-L.lines.length)*.56)+'em');ts.textContent=ln;e.t.appendChild(ts)})}e.t.style.display='';e.t.setAttribute('font-size',L.fs.toFixed(1));e.t.setAttribute('transform','translate('+L.x.toFixed(1)+' '+L.y.toFixed(1)+') rotate('+L.rot.toFixed(1)+')');
        const [ic,io]=fwInk(it,{mode:o.mode,sel:api.sel},'var(--ink)');e.t.setAttribute('fill',ic);e.t.setAttribute('fill-opacity',io);e.t.setAttribute('font-weight',it.n.depth===0||(o.mode==='profile'&&it.on)?'700':'500')}else e.t.style.display='none'}
    for(const id in els)if(!seen.has(id)){els[id].p.style.display='none';els[id].t.style.display='none';els[id].f.style.display='none'}
    const f=api.focus&&FW.byId[api.focus];mid.querySelector('circle').setAttribute('fill',f?f.c:'var(--surface2)');
    const mt=mid.querySelector('.fw-mt'),ms=mid.querySelector('.fw-ms');mt.setAttribute('fill',f?f.ink:'var(--ink)');ms.setAttribute('fill',f?f.ink:'var(--muted)');
    const title=f?f.n:(o.center||'Flavour wheel'),k=title.indexOf('/'),lines=k>0?[title.slice(0,k+1),title.slice(k+1)]:[title];if(mt.dataset.t!==title){mt.dataset.t=title;mt.textContent='';lines.forEach((ln,j)=>{const ts=document.createElementNS(NS,'tspan');ts.setAttribute('x',0);ts.setAttribute('dy',j?'1.1em':((1-lines.length)*.55)+'em');ts.textContent=ln;mt.appendChild(ts)})}mt.setAttribute('font-size',Math.min(17,100/Math.max(6,...lines.map(l=>l.length))*1.7).toFixed(1));ms.setAttribute('y',lines.length>1?24:16);
    ms.textContent=f?FW.count(f)+' notes · back':(o.hint||FW.leaves.length+' notes');mid.classList.toggle('back',!!f)}
  api.zoom=(id,instant)=>{const n=id&&FW.byId[id];api.focus=n&&!n.leaf?id:null;const rg=api.focus?(o.mode==='profile'&&api.sel.size?fwAngles(api.sel)[id]:[n.a0,n.a1]):null,t=rg?{a0:rg[0],a1:rg[1],z:n.depth+1}:{a0:0,a1:1,z:0},f={...api.view};
    cancelAnimationFrame(raf);if(instant||RM()){api.view=t;draw();return}const t0=performance.now(),D=520;
    const step=now=>{const k=FW_EASE(Math.min(1,(now-t0)/D));api.view={a0:f.a0+(t.a0-f.a0)*k,a1:f.a1+(t.a1-f.a1)*k,z:f.z+(t.z-f.z)*k};draw();if(k<1)raf=requestAnimationFrame(step)};raf=requestAnimationFrame(step)};
  api.back=()=>{const f=api.focus&&FW.byId[api.focus];api.zoom(f&&f.parent?f.parent.id:null)};
  api.redraw=draw;
  const hit=id=>{const n=FW.byId[id];if(!n)return;
    if(o.mode==='pick'){if(!n.leaf){api.zoom(api.focus===id?(n.parent&&n.parent.id):id);return}
      if(api.sel.has(id))api.sel.delete(id);else api.sel.set(id,2);draw();o.onChange&&o.onChange(api.sel,id);return}
    if(o.mode==='profile'){if(!n.leaf)api.zoom(api.focus===id?(n.parent&&n.parent.id):id);return}
    if(!n.leaf&&api.focus!==id)api.zoom(id);else if(!n.leaf)api.zoom(n.parent&&n.parent.id);
    api.selected=id;draw();o.onSelect&&o.onSelect(n)};
  svg.addEventListener('click',e=>{if(e.target.closest('.fw-mid')){if(api.focus)api.back();return}const p=e.target.closest('[data-id]');if(p)hit(p.dataset.id)});
  svg.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const p=e.target.closest('[data-id],.fw-mid');if(!p)return;e.preventDefault();p.dispatchEvent(new MouseEvent('click',{bubbles:true}))});
  draw();new ResizeObserver(()=>draw()).observe(box);return api}

/* Downloads: the wheel as a poster image in the app's design. */
function fwCanvas(o){const W=1600,H=2600,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const font=getComputedStyle(document.body).fontFamily,PAPER='#F7F1E6',INK='#2A1D14',MUTED='#7A6656',CHERRY='#8A5A3B';
  x.fillStyle=PAPER;x.fillRect(0,0,W,H);
  // Header (not on a bare wheel: the share card around it has its own, see fwCardImg)
  if(!o.bare){x.fillStyle=CHERRY;x.font='600 30px '+font;x.textBaseline='alphabetic';x.fillText('THE BREW BENCH',96,118);
    x.fillStyle=INK;x.font='800 76px '+font;x.fillText(o.title,96,200);
    if(o.sub){x.fillStyle=MUTED;x.font='400 34px '+font;x.fillText(o.sub,96,252)}}
  // Wheel
  const R=640,cx=W/2,cy=300+R+10;x.save();x.translate(cx,cy);
  const items=fwLayout({a0:0,a1:1,z:0},R,{mode:o.mode||'explore',sel:o.sel,minFs:13});
  for(const it of items){const p=new Path2D(it.d);x.globalAlpha=it.op;x.fillStyle=it.n.c;x.fill(p);x.globalAlpha=1;x.lineWidth=3;x.strokeStyle=PAPER;x.stroke(p);
    if(it.fill){x.fillStyle=it.n.c;x.fill(new Path2D(it.fill));x.stroke(new Path2D(it.fill))}}
  x.textAlign='center';x.textBaseline='middle';
  for(const it of items){const L=it.lab;if(!L)continue;x.save();x.translate(L.x,L.y);x.rotate(L.rot*Math.PI/180);
    x.font=(it.n.depth===0||o.mode==='profile'&&it.on?'700 ':'500 ')+L.fs.toFixed(1)+'px '+font;const [ic,io]=fwInk(it,o,INK);x.fillStyle=ic;x.globalAlpha=io;L.lines.forEach((ln,j)=>x.fillText(ln,0,1+(j-(L.lines.length-1)/2)*L.fs*1.12));x.restore()}
  x.globalAlpha=1;x.beginPath();x.arc(0,0,R*FW_HOLE-4,0,TAU);x.fillStyle='#FFFDF9';x.fill();
  x.fillStyle=INK;x.font='700 34px '+font;x.fillText(o.center||'Flavour',0,-14);x.fillStyle=MUTED;x.font='400 26px '+font;x.fillText(o.centerSub||'wheel',0,24);x.restore();
  // Notes you tasted, with intensity dots
  let y=cy+R+(o.notes&&o.notes.length?90:10);x.textAlign='left';x.textBaseline='middle';
  if(o.notes&&o.notes.length){let px=96;x.font='600 30px '+font;
    for(const [id,v] of o.notes){const n=FW.byId[id];if(!n)continue;const label=n.n+' '+'●'.repeat(v)+'○'.repeat(3-v),w=x.measureText(label).width+76;
      if(px+w>W-96){px=96;y+=66;if(y>H-260)break}
      x.fillStyle=FW.tint(n.c,'#FFFFFF',.78);x.beginPath();x.roundRect(px,y-26,w,52,26);x.fill();x.fillStyle=n.c;x.beginPath();x.arc(px+28,y,11,0,TAU);x.fill();
      x.fillStyle=INK;x.fillText(label,px+50,y+1);px+=w+14}y+=70;
    const f=flFamilies(o.notes);let bx=96;const bw=W-192;f.forEach(([c,p])=>{x.fillStyle=c.c;x.fillRect(bx,y,bw*p,22);bx+=bw*p});y+=56;x.font='500 26px '+font;let kx=96;
    f.slice(0,5).forEach(([c,p])=>{const t=c.n+' '+Math.round(p*100)+'%';x.fillStyle=c.c;x.beginPath();x.arc(kx+9,y,9,0,TAU);x.fill();x.fillStyle=MUTED;x.fillText(t,kx+26,y+1);kx+=x.measureText(t).width+60});y+=20}
  // A bare wheel: just the wheel and its notes, trimmed.
  if(o.bare){const t=300,out=document.createElement('canvas');out.width=W;out.height=Math.min(H,y+30)-t;out.getContext('2d').drawImage(c,0,-t);return new Promise(res=>out.toBlob(res,'image/png'))}
  // Footer, then trim the page to what was drawn.
  const end=y+80;x.fillStyle=MUTED;x.font='400 24px '+font;x.textAlign='center';
  x.fillText(FW_CREDIT,W/2,end);
  x.fillText('Designed in The Brew Bench · '+SITE_URL.replace(/^https?:\/\//,'').replace(/\/$/,''),W/2,end+38);
  const out=document.createElement('canvas');out.width=W;out.height=end+96;out.getContext('2d').drawImage(c,0,0);
  return new Promise(res=>out.toBlob(res,'image/png'))}
// Share the image where the phone can (WhatsApp, Photos and so on), otherwise download it.
async function fwExport(o,file){if(document.fonts&&document.fonts.ready)await document.fonts.ready;
  // As a share card of the family (fwCardImg); the plain sheet only if the card can't be made.
  let blob=null;try{if(typeof fwCardImg==='function')blob=await fwCardImg(o)}catch(e){}if(!blob)blob=await fwCanvas(o);if(!blob){toast('Could not make the image');return}
  const ext=blob.type==='image/jpeg'?'.jpg':'.png',f=new File([blob],file+ext,{type:blob.type||'image/png'});
  if(!NATIVE&&navigator.canShare&&matchMedia('(pointer:coarse)').matches){try{if(navigator.canShare({files:[f]})){await navigator.share({files:[f],title:o.title});return}}catch(e){if(e&&e.name==='AbortError')return}}
  saveFile(file+ext,blob)}

/* The Flavour wheel page in Explore. */
function fwInfo(n){const el=$('fw-info');el.hidden=false;if(!n){el.innerHTML='<h3 class="fw-ht"><i class="fw-hti" aria-hidden="true">'+SXI.wheel+'</i>How to taste with the wheel</h3><div class="fw-how fw-sw" tabindex="0">'+[['target','Start in the middle','Is it fruity, sweet, nutty, roasted? Pick the broad family first.'],['outward','Work outwards','Tap the colour to open it, then look for the closer match: berry, then blueberry.'],['check','Trust your first word','If you can’t name it exactly, the group is a good answer.']].map(([ic,t,d],i)=>'<div class="fw-st"><span class="fw-sn">'+(i+1)+' / 3</span><i aria-hidden="true">'+SXI[ic]+'</i><b>'+t+'</b><p>'+d+'</p></div>').join('')+'</div>';return}
  // A note (or a group): a band in its colour with where it sits on the wheel as one line, its name and what it tastes
  // like; then what is inside it, where to read more, how often it is in your brews and a button to add it to your next.
  const crumbs=n.path.slice(0,-1).map(p=>'<button type="button" class="fwi-cr" data-fz="'+p.id+'">'+esc(p.n)+'</button>').join('<span aria-hidden="true">›</span>');
  const kids=n.kids.length?'<p class="fwi-h">Inside '+esc(n.n)+'</p><div class="fwi-kids">'+n.kids.map(k=>'<button type="button" class="fwi-k" data-fz="'+k.id+'" style="--nc:'+k.c+'"><i></i>'+esc(k.n)+'</button>').join('')+'</div>':'';
  // Where to read more, as rows: an icon on a disc in the note's colour, what kind of page it is, its name and an arrow.
  const LI={p:'M12 3.5c3.2 4.2 5.5 7.3 5.5 10.3a5.5 5.5 0 0 1-11 0c0-3 2.3-6.1 5.5-10.3z',v:'M6 18C6 10 11 5.5 19 5c-.4 8-5 13-13 13z M6 18l7-7',k:'M5 5.5A1.5 1.5 0 0 1 6.5 4H18v14H6.5A1.5 1.5 0 0 0 5 19.5z M5 19.5A1.5 1.5 0 0 0 6.5 21H18 M9 8h5',tab:'M5 12h13 M13 7l5 5-5 5'};
  const row=l=>{const i=l.indexOf(':'),k=l.slice(0,i),v=l.slice(i+1);let kind,name,at;
    if(k==='p'&&PROCESSES[v]){kind='Process';name=PROCESSES[v].name.replace(/\s*\(.*$/,'');at='data-go-p="'+v+'"'}
    else if(k==='v'&&VBY[v]){kind='Variety';name=VBY[v].name;at='data-go-v="'+v+'"'}
    else if(k==='k'&&GBY[v]){kind='Coffee word';name=v;at='data-go-k="'+esc(v)+'"'}
    else if(k==='tab'&&TABNAMES[v]){kind='In the app';name=TABNAMES[v];at='data-go-t="'+v+'"'}
    else return '';
    return '<button type="button" class="fwi-row" '+at+'><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+LI[k]+'"/></svg></i><span><small>'+kind+'</small><b>'+esc(name)+'</b></span><em aria-hidden="true"></em></button>'};
  const links=(n.l||[]).map(row).filter(Boolean).join('');
  el.innerHTML='<div class="fwi'+(fwLt(n.c)?' lt':'')+'" style="--nc:'+n.c+'"><div class="fwi-top">'+(crumbs?'<div class="fwi-path">'+crumbs+'</div>':'')+'<h3>'+esc(n.n)+'</h3><p>'+esc(n.d)+'</p></div><div class="fwi-body">'+kids+(links?'<p class="fwi-h">Read more</p><div class="fwi-rows">'+links+'</div>':'')+'</div></div>';
  document.querySelectorAll('#wheel .fwf-n').forEach(b=>b.classList.toggle('on',b.dataset.fz===n.id));
  requestAnimationFrame(()=>{const r=el.getBoundingClientRect();if(r.top>innerHeight-160||r.top<60||r.bottom>innerHeight-110)el.scrollIntoView({block:r.height>innerHeight-200?'start':'center',behavior:RM()?'auto':'smooth'})})}
const fwLt=c=>{const v=parseInt(c.slice(1),16);return(.299*(v>>16)+.587*(v>>8&255)+.114*(v&255))/255>.6};
// The page's wheel is the petal wheel of the Add a coffee and Log a brew forms: each family a petal in its colour round
// a cup, its name on it. Tap a petal and it lifts out in full colour, and its groups and notes open under the wheel;
// tap a note (or a group) for what it is and where it sits. Tap the open petal or the middle to fold it away.
let FWF=null,FWG=null;
function fwPetals(intro){const FAMS=FW.roots,N=FAMS.length,C=160,r0=38,r1=124,P=(a,r)=>[C+r*Math.sin(a*Math.PI/180),C-r*Math.cos(a*Math.PI/180)],f=x=>x.toFixed(1);
  const sec=(a0,a1,ra,rb)=>{const [x0,y0]=P(a0,rb),[x1,y1]=P(a1,rb),[x2,y2]=P(a1,ra),[x3,y3]=P(a0,ra);return 'M'+f(x0)+' '+f(y0)+'A'+rb+' '+rb+' 0 0 1 '+f(x1)+' '+f(y1)+'L'+f(x2)+' '+f(y2)+'A'+ra+' '+ra+' 0 0 0 '+f(x3)+' '+f(y3)+'Z'};
  const SHORT={'Sour/Fermented':'Sour','Green/Vegetative':'Green','Nutty/Cocoa':'Nutty','Spices':'Spice'};
  // An orbit round the outside with a jewel in each family's colour (the open one larger), and a honey ring round the hub.
  const orb='<g class="tn-orbit" aria-hidden="true"><circle cx="'+C+'" cy="'+C+'" r="159" class="tn-orb"/>'+FAMS.map((r,i)=>{const am=(i+.5)*360/N,[x,y]=P(am,159);return '<circle cx="'+f(x)+'" cy="'+f(y)+'" r="'+(FWF===r.id?6:4.2)+'" class="tn-jw" style="--fc:'+r.c+'"/>'}).join('')+'</g>';
  // Each petal gets a texture: fine diagonal hatching like linen paper, and a dashed seam stitched inside its outer edge.
  // A rounded wedge: soft corners and an outer edge domed a little more than the circle.
  const rsec=(a0,a1,ra,rb)=>{const ro=9,ri=5,dO=ro/rb*180/Math.PI,dI=ri/ra*180/Math.PI,pt=(a,r)=>{const [x,y]=P(a,r);return f(x)+' '+f(y)},D=f(rb*.8);
    return 'M'+pt(a0,rb-ro)+'Q'+pt(a0,rb)+' '+pt(a0+dO,rb)+'A'+D+' '+D+' 0 0 1 '+pt(a1-dO,rb)+'Q'+pt(a1,rb)+' '+pt(a1,rb-ro)+'L'+pt(a1,ra+ri)+'Q'+pt(a1,ra)+' '+pt(a1-dI,ra)+
      'A'+ra+' '+ra+' 0 0 0 '+pt(a0+dI,ra)+'Q'+pt(a0,ra)+' '+pt(a0,ra+ri)+'Z'};
  const arc=(a0,a1,r)=>{const [x0,y0]=P(a0,r),[x1,y1]=P(a1,r);return 'M'+f(x0)+' '+f(y0)+'A'+r+' '+r+' 0 0 1 '+f(x1)+' '+f(y1)};
  const defs='<defs><pattern id="tn-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><line x1="0" y1="0" x2="0" y2="5" class="tn-hl"/></pattern></defs>';
  $('fw-box').innerHTML='<svg viewBox="-8 -8 336 336" class="tn-wsvg fw-pw" role="group" aria-label="The flavour wheel">'+defs+orb+FAMS.map((r,i)=>{const a0=i*360/N,a1=(i+1)*360/N,am=(a0+a1)/2,on=FWF===r.id,
      [tx,ty]=P(am,r0+(r1-r0)*.66),[ox,oy]=P(am,on?26:14).map(v=>v-C),name=SHORT[r.n]||r.n;
    const lt=(v=>(.299*(v>>16)+.587*(v>>8&255)+.114*(v&255))/255)(parseInt(r.c.slice(1),16))>.62;
    return '<g class="tn-pet'+(on?' on':'')+(lt?' lt':'')+'" data-fz="'+r.id+'" role="button" tabindex="0" aria-expanded="'+on+'" aria-label="'+esc(r.n.split('/')[0]===name?r.n:name)+'" style="--fc:'+r.c+'" transform="translate('+f(ox)+' '+f(oy)+')"><path class="tn-po" d="'+rsec(a0,a1,r0,r1)+'"/><path class="tn-tx" d="'+rsec(a0,a1,r0,r1)+'" fill="url(#tn-hatch)"/>'+
      '<text x="'+f(tx)+'" y="'+f(ty+4)+'" class="tn-pl">'+esc(name)+'</text></g>'}).join('')+
    '<g class="fw-hub" data-fz="" role="button" tabindex="0" aria-label="How to taste with the wheel"><circle cx="'+C+'" cy="'+C+'" r="47" class="tn-hr"/><circle cx="'+C+'" cy="'+C+'" r="40" class="tn-hub"/><g class="fw-bean" transform="translate('+C+' '+C+') rotate(-35)"><ellipse rx="17" ry="12.5"/><path d="M-13.5 1.6Q0 -4.4 13.5 1.6"/></g></g></svg>';
  // The first time, the wheel spins in as it opens.
  if(intro&&!RM()&&false){const v=$('fw-box').firstChild;v.style.transformOrigin='50% 50%';v.animate([{opacity:0,transform:'scale(.9) rotate(-18deg)'},{opacity:1,transform:'none'}],{duration:650,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
    // and the petals bloom out one after another from the middle
    v.querySelectorAll('.tn-pet').forEach((g,i)=>{const m=/translate\(([-\d.]+) ([-\d.]+)\)/.exec(g.getAttribute('transform'))||[0,0,0],t='translate('+m[1]+'px,'+m[2]+'px)';g.style.transformBox='view-box';g.style.transformOrigin='50% 50%';
      g.animate([{opacity:0,transform:t+' scale(.55)'},{opacity:1,transform:t+' scale(1.04)',offset:.7},{opacity:1,transform:t+' scale(1)'}],{duration:520,delay:120+i*55,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'})})}}
function fwFam(){const box=$('fw-cats'),r=FWF&&FW.byId[FWF];box.hidden=!r;if(!r){box.innerHTML='';return}box.style.setProperty('--fc',r.c);
  const leaves=g=>g.leaf?[g]:g.kids.flatMap(leaves);
  // A hero in the family's colour (its name, what it is, a petal drawn faint). Under it the family's groups as a row of
  // square tiles to swipe (a petal on a plate in the group's colour, its name); the one picked lifts, and its notes
  // sit below on one frosted panel in two even columns, each with a dot in its colour. A note opens what it is.
  const PET='<svg class="fwf-pet" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 4c14 10 22 22 22 32a22 22 0 0 1-44 0C8 26 16 14 30 4z"/></svg>';
  const gs=r.kids.filter(g=>!g.leaf),loose=r.kids.filter(g=>g.leaf);if(loose.length)gs.push({id:r.id+'~',n:'More',c:r.c,kids:loose,more:1});
  if(!gs.some(g=>g.id===FWG))FWG=gs[0]&&gs[0].id;const cur=gs.find(g=>g.id===FWG);
  // The family's groups as a frosted strip of buttons (a disc in the group's colour and its name; the picked one
  // espresso), at the top of one frosted panel with the group's name and its notes.
  const tile=g=>'<button type="button" class="fwf-t'+(g.id===FWG?' on':'')+'" data-fg="'+g.id+'" aria-pressed="'+(g.id===FWG)+'" style="--gc:'+g.c+'"><span class="fwf-tp"><svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 6c13 9 20 20 20 29a20 20 0 0 1-40 0c0-9 7-20 20-29z"/></svg></span><b>'+esc(g.n).replace(/\//g,'/<wbr>')+'</b></button>';
  box.innerHTML='<div class="fwf-hero">'+PET+'<b>'+esc(r.n)+'</b>'+(r.d?'<p>'+esc(r.d)+'</p>':'')+'</div>'+
    (gs.length>1?'<div class="fwf-row" role="group" aria-label="Groups in '+esc(r.n)+'">'+gs.map(tile).join('')+'</div>':'')+
    (cur?'<div class="fwf-ns" style="--gc:'+cur.c+'"><div class="fwf-nh"><b>'+esc(cur.more?r.n:cur.n)+'</b>'+(cur.more?'':'<button type="button" class="fwf-ab" data-fz="'+cur.id+'">About</button>')+'</div><div class="fwf-grid">'+leaves(cur).map(n=>'<button type="button" class="fwf-n'+(fwLt(n.c)?' lt':'')+'" data-fz="'+n.id+'" style="--nc:'+n.c+'"><i aria-hidden="true"><svg viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="6.6" ry="4.8" transform="rotate(-35 12 12)"/><path d="M7.4 14.6Q12 10.6 16.6 9.2"/></svg></i><span>'+esc(n.n)+'</span></button>').join('')+'</div></div>':'')}
// Open a note or group from a chip, the search or a link: open its family and show it.
// A tap on the wheel: the petal you picked pops out, and the family panel and the note card under it ease in (they
// were swapped in place before, which read as a jump).
function fwMotion(){if(RM())return;const pet=document.querySelector('#fw-box .tn-pet.on');
  if(pet){const m=/translate\(([-\d.]+) ([-\d.]+)\)/.exec(pet.getAttribute('transform'))||[0,0,0],t='translate('+m[1]+'px,'+m[2]+'px)';pet.style.transformBox='view-box';pet.style.transformOrigin='50% 50%';
    pet.animate([{transform:t+' scale(.92)'},{transform:t+' scale(1.05)',offset:.6},{transform:t+' scale(1)'}],{duration:360,easing:'cubic-bezier(.22,1,.36,1)'})}
  let i=0;for(const id of ['fw-cats','fw-info']){const el=$(id);if(el&&!el.hidden&&el.getClientRects().length)onDrawn(el.animate([{transform:'translateY(12px) scale(.985)'},{transform:'none'}],{duration:240,delay:60*i++,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}))}}
function fwGo(id){if(!$('fw-box'))return;requestAnimationFrame(fwMotion);const n=id&&FW.byId[id];
  if(!n||(n.depth===0&&FWF===id)){FWF=null;fwPetals();fwFam();fwInfo(null);return}
  const root=n.path[0];FWF=root.id;if(n.depth>0){const g=n.path[1];FWG=g.leaf?root.id+'~':g.id}fwPetals();fwFam();if(n===root){$('fw-info').hidden=true}else{fwInfo(n);(MQ('(max-width:759px)')?$('fw-info'):$('fw-box')).scrollIntoView({block:'nearest',behavior:RM()?'auto':'smooth'})}}
function renderWheelTab(){
  FWF=null;fwPetals(1);fwFam();fwInfo(null);
  {const l=document.querySelector('#wheel .lede');if(l)l.textContent=''}
  $('fw-cats').onclick=e=>{const g=e.target.closest('[data-fg]');if(!g)return;FWG=g.dataset.fg;const x=$('fw-cats').querySelector('.fwf-row'),sl=x&&x.scrollLeft;fwFam();const y=$('fw-cats').querySelector('.fwf-row');if(y)y.scrollLeft=sl;$('fw-info').hidden=true};
  $('fw-box').onkeydown=e=>{if(e.key!=='Enter'&&e.key!==' ')return;const g=e.target.closest('[data-fz]');if(g){e.preventDefault();fwGo(g.dataset.fz)}};
  const res=$('fw-res'),find=()=>{const q=fold($('fw-q').value.trim());if(!q){res.innerHTML='';return}
    const hits=FW.all.filter(n=>fold(n.n).includes(q)).sort((a,b)=>(fold(a.n).startsWith(q)?0:1)-(fold(b.n).startsWith(q)?0:1)||b.depth-a.depth).slice(0,8);
    res.innerHTML=hits.length?hits.map(n=>'<button type="button" class="chip npill" data-fz="'+n.id+'">'+npD(n.c)+esc(n.n)+(n.parent?' <small>'+esc(n.parent.n)+'</small>':'')+'</button>').join(''):'<p class="hint" style="margin:0">No note by that name. Try a shorter word.</p>'};
  $('fw-q').oninput=()=>soon(find);$('fw-q').onkeydown=e=>{if(e.key==='Enter'){const b=res.querySelector('[data-fz]');if(b){b.click();$('fw-q').blur()}}};
  $('wheel').addEventListener('click',e=>{if(goLink(e))return;const a=e.target.closest('[data-fadd]');
    if(a){const id=a.dataset.fadd;if(!LFL.some(([x])=>x===id)){LFL.push([id,2]);renderFlForm()}a.textContent='\u2713 In your next brew';a.classList.add('on');toast(FW.byId[id].n+' added to your next brew');return}
    const z=e.target.closest('[data-fz]');if(z)fwGo(z.dataset.fz)});
  $('fw-dl').onclick=()=>fwExport({title:'Flavour wheel',sub:FW.leaves.length+' tasting notes in '+FW.roots.length+' families'},'brew-bench-flavour-wheel');
  $('fw-log').onclick=()=>tapThen(()=>{openLogForm(false);openNotesPicker()})}
function wheelDoc(){return withCard({link:SITE_URL+'#wheel',title:'Coffee flavour wheel',sub:FW.leaves.length+' tasting notes',file:'flavour-wheel',cardTitle:'Flavour wheel card',cardSub:'Every flavour family and its notes, in one image.',
  blocks:FW.roots.map(c=>({h:c.n,p:c.d,defs:c.kids.map(k=>[k.n,k.kids.map(x=>x.n).join(', '),k.c||c.c]),list:c.kids.map(k=>k.n+(k.kids.length?': '+k.kids.map(x=>x.n).join(', '):''))})).concat([{p:FW_CREDIT}])})}

/* Tasting notes on brews. A brew keeps fl: [[note id, 1 light | 2 medium | 3 strong], ...]. */
const FL_LV=['','Light','Medium','Strong'];
// Notes can arrive from friends' phones, so keep only real notes with a sensible strength.
function flOf(l){if(!Array.isArray(l&&l.fl))return[];const seen=new Set();
  return l.fl.filter(x=>Array.isArray(x)).map(([id,v])=>[FW_ALIAS[id]||id,v]).filter(([id])=>FW.byId[id]&&FW.byId[id].leaf&&!seen.has(id)&&seen.add(id)).map(([id,v])=>[id,Math.max(1,Math.min(3,Math.round(+v)||2))]).slice(0,40)}
const flMap=fl=>new Map(fl);
const flChips=fl=>fl.map(([id,v])=>{const n=FW.byId[id];return'<span class="flchip" title="'+FL_LV[v]+'"><i style="background:'+n.c+'"></i><b>'+esc(n.n)+'</b><span class="lv" aria-label="'+FL_LV[v]+'">'+'●'.repeat(v)+'○'.repeat(3-v)+'</span></span>'}).join('');
const flText=fl=>fl.map(([id,v])=>FW.byId[id].n+(v!==2?' ('+FL_LV[v].toLowerCase()+')':'')).join(', ');
// A small, still wheel for lists: what you tasted is filled in, the rest stays faint.
// The little profile wheels are the same drawing for the same notes, and a log draws one per brew. Each is drawn once
// into a picture (an <img> of the same SVG, the page's colours written in) and reused: as 300 shapes in the page, a
// wheel was styled, laid out and painted again with everything around it, the biggest cost of opening the Brew log.
// The pictures are redrawn in the new colours when the theme or the look changes (fwRecolour).
const FW_MEMO=new Map(),FW_FL=new Map();let FW_COL='',FW_N=0;
function fwCols(){if(!FW_COL){const cs=getComputedStyle(document.documentElement);FW_COL=(cs.getPropertyValue('--paper').trim()||'#FBF7F0')+'|'+(cs.getPropertyValue('--surface2').trim()||'#F3EADC')+'|'+(cs.getPropertyValue('--ink').trim()||'#1C130D')}return FW_COL}
function fwUrl(k){const fl=FW_FL.get(k).fl,ck=k+'|'+fwCols();let u=FW_MEMO.get(ck);
  if(u==null){u='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(fwStatic0(fl,FW_COL.split('|')));if(FW_MEMO.size>300)FW_MEMO.clear();FW_MEMO.set(ck,u)}return u}
// Then, in a quiet moment, each picture is drawn once more into a bitmap at the screen's sharpness: an SVG picture is
// still drawn shape by shape the first time it shows (about 30 ms for a Brew log's wheels on a phone); a bitmap is not.
// Only on a recent Chrome or WebView (110 and up): Android 12's own WebView (91) crashed the whole app drawing an SVG
// picture into a canvas and reading it back. Older ones keep the SVG picture.
const FW_BITMAP=(()=>{const m=/Chrom(?:e|ium)\/(\d+)/.exec(navigator.userAgent||'');return !!(m&&+m[1]>=110&&HTMLCanvasElement.prototype.toDataURL)})();
const FW_PNG=new Map(),FW_RQ=new Map();let FW_RT=0;
const fwIdle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:3000}):setTimeout(f,200);
function fwPngRun(){FW_RT=0;const [ck,job]=FW_RQ.entries().next().value||[];if(!ck)return;FW_RQ.delete(ck);const next=()=>{if(FW_RQ.size&&!FW_RT)FW_RT=fwIdle(fwPngRun)};
  const svg=FW_MEMO.get(ck);if(!svg){next();return}const im=new Image();
  im.onload=()=>{try{const S=Math.round(136*Math.min(3,window.devicePixelRatio||1)),cv=document.createElement('canvas');cv.width=cv.height=S;
      cv.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0,S,S);const u=cv.toDataURL('image/png');if(FW_PNG.size>300)FW_PNG.clear();FW_PNG.set(ck,u);
      document.querySelectorAll('img.fw-img[data-fwk="'+job.id+'"]').forEach(x=>{if(x.dataset.fwc===job.col&&x.getAttribute('src')!==u)x.src=u})}catch(e){FW_PNG.set(ck,null)}next()};
  im.onerror=()=>{FW_PNG.set(ck,null);next()};im.src=svg}
// The picture for these notes in the current colours: the bitmap once it's made, the SVG until then.
function fwSrc(k){const e=FW_FL.get(k),u=fwUrl(k),ck=k+'|'+FW_COL,p=FW_PNG.get(ck);if(p)return p;
  if(FW_BITMAP&&p===undefined&&!FW_RQ.has(ck)){FW_RQ.set(ck,{id:e.id,col:FW_COL});if(!FW_RT)FW_RT=fwIdle(fwPngRun)}return u}
function fwStatic(fl){const k=JSON.stringify(fl);let e=FW_FL.get(k);if(!e){e={id:++FW_N,fl};FW_FL.set(k,e)}
  const u=fwSrc(k);return'<img class="fwheel fw-img" alt="" draggable="false" data-fwk="'+e.id+'" data-fwc="'+FW_COL+'" src="'+u+'">'}
// A new theme or look redraws the pictures in quiet moments, a little at a time: the wheels are on pages you can't
// see while you change it in Settings, and redrawing them all at the switch made it twice as slow on a phone.
let FW_RC=0;
function fwRecolour(){FW_RC=0;const was=FW_COL;FW_COL='';if(fwCols()===was)return;const byId=new Map([...FW_FL].map(([k,e])=>[String(e.id),k]));
  const q=[...document.querySelectorAll('img.fw-img')].filter(im=>im.dataset.fwc!==FW_COL);
  const step=d=>{while(q.length&&(!d||d.timeRemaining()>6)){const im=q.shift(),k=byId.get(im.dataset.fwk);if(!k||!im.isConnected)continue;const u=fwSrc(k);im.dataset.fwc=FW_COL;if(im.getAttribute('src')!==u)im.src=u;if(!d)break}
    if(q.length)fwIdle(step)};fwIdle(step)}
function fwRecolourSoon(){if(FW_FL.size&&!FW_RC)FW_RC=fwIdle(fwRecolour)}
{const mo=new MutationObserver(fwRecolourSoon);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-vibe','data-accent']});
  if(window.matchMedia){const mq=matchMedia('(prefers-color-scheme: dark)');mq.addEventListener?mq.addEventListener('change',fwRecolourSoon):mq.addListener(fwRecolourSoon)}}
function fwStatic0(fl,col){const [paper,mid,ink]=col||['var(--paper)','var(--surface2)','var(--ink)'];const items=fwLayout({a0:0,a1:1,z:0},300,{mode:'profile',sel:flMap(fl),labels:false});
  return'<svg xmlns="http://www.w3.org/2000/svg" class="fwheel" viewBox="-306 -306 612 612" aria-hidden="true"><g stroke="'+paper+'" stroke-width="2">'+items.map(it=>'<path d="'+it.d+'" fill="'+(it.hot||!ink?it.n.c:ink)+'" fill-opacity="'+(it.hot||!ink?it.op:.04)+'"/>'+(it.fill?'<path d="'+it.fill+'" fill="'+it.n.c+'"/>':'')).join('')+'</g><circle r="57" fill="'+mid+'" stroke="'+paper+'" stroke-width="2"/></svg>'}
// The notes picker: tap families to open them and notes to add them; set how strong each one was.
// opts.pre and opts.done: picking for someone else (the timer's quick log), who gets the notes when the sheet closes.
function openNotesPicker(entry,opts){const d=$('vd'),sel=flMap(opts?opts.pre||[]:entry?flOf(entry):LFL.slice());
  $('vd-in').innerHTML='<div class="vd-head" style="--c:#C4473F"><button class="vd-close" id="vd-x" aria-label="Done">'+XI+'</button><span class="pill"><i style="background:#C4473F"></i>Tasting notes</span>'+
    '<h2 id="vd-title">'+(entry&&entry.coffee?esc(entry.coffee):'What did you taste?')+'</h2></div>'+
    '<div class="vd-body fl-pick"><section class="fl-card fl-find"><input type="search" id="fl-q" placeholder="Find a note" aria-label="Find a flavour note"><div class="chips fw-res" id="fl-res"></div><div class="fw-box" id="fl-box"></div></section>'+
    '<section class="fl-card"><div class="fl-mh"><h3 class="fl-mt">Your notes</h3><span class="fl-n" id="fl-n" aria-hidden="true"></span><button type="button" class="chip fl-clr" id="fl-clear">Clear all</button></div><div class="fl-sel" id="fl-sel"></div></section>'+
    '<div class="actions"><button type="button" class="btn" id="fl-done"><i class="bbi" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i><span>Done</span></button></div></div>';
  const list=()=>{$('fl-n').textContent=sel.size||'';$('fl-clear').hidden=!sel.size;$('fl-sel').innerHTML=sel.size?[...sel].map(([id,v])=>{const n=FW.byId[id];return'<div class="fl-selrow"><i style="background:'+n.c+'"></i><span><b>'+esc(n.n)+'</b><small>'+esc(n.parent?n.parent.n:'')+'</small></span>'+
      '<div class="fl-lv seg" role="group" aria-label="How strong">'+[1,2,3].map(k=>'<button type="button" data-lv="'+k+'" data-id="'+id+'" aria-pressed="'+(v===k)+'">'+FL_LV[k]+'</button>').join('')+'</div><button type="button" class="x" data-rm="'+id+'" aria-label="Remove '+esc(n.n)+'">'+XI+'</button></div>'}).join(''):'<p class="fl-none"><b>No notes yet</b><span>Tap a colour on the wheel, or find a note above.</span></p>'};
  const W=makeWheel($('fl-box'),{mode:'pick',sel,center:'Your cup',hint:sel.size?'tap to add':'tap a colour',label:'Flavour wheel: tap the notes you taste',onChange:()=>list()});list();
  const res=$('fl-res');$('fl-q').oninput=()=>{const q=fold($('fl-q').value.trim());res.innerHTML=q?FW.all.filter(n=>fold(n.n).includes(q)).slice(0,8).map(n=>'<button type="button" class="chip npill" data-fa="'+n.id+'">'+npD(n.c)+esc(n.n)+(n.parent?' <small>'+esc(n.parent.n)+'</small>':'')+'</button>').join(''):''};
  d.querySelector('.vd-body').onclick=e=>{const a=e.target.closest('[data-fa]'),lv=e.target.closest('[data-lv]'),rm=e.target.closest('[data-rm]');
    if(a){const n=FW.byId[a.dataset.fa];if(n.leaf){if(!sel.has(n.id))sel.set(n.id,2);W.zoom(n.parent&&n.parent.id)}else W.zoom(n.id);W.redraw();list();$('fl-q').value='';res.innerHTML='';return}
    if(lv){sel.set(lv.dataset.id,+lv.dataset.lv);list();W.redraw();return}
    if(rm){sel.delete(rm.dataset.rm);list();W.redraw();return}
    if(e.target.closest('#fl-clear')){if(!sel.size)return;const was=[...sel];sel.clear();list();W.redraw();undoToast('Notes cleared',()=>{was.forEach(([k,v])=>sel.set(k,v));list();W.redraw()});return}
    if(e.target.closest('#fl-done'))d.close()};
  $('vd-x').onclick=()=>d.close();
  // Whatever you leave the sheet with (Done, the cross or back) is kept.
  d.addEventListener('close',()=>{const fl=[...sel];if(opts){opts.done(fl);return}if(entry){entry.fl=fl;save('bb-log',LOG);queue('put',entry.id,entry);renderLog();toast(fl.length?'Flavour notes saved':'Flavour notes removed')}else{LFL=fl;renderFlForm()}},{once:true});
  showDlg(d);d.scrollTop=0}
// A brew's flavour profile, large: zoom into a family to read it, download it as an image.
function openProfile(title,sub,fl,entry){const d=$('vd');
  $('vd-in').innerHTML='<div class="vd-head" style="--c:#C4473F"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:#C4473F"></i>Flavour profile</span>'+
    '<h2 id="vd-title">'+esc(title)+'</h2>'+(sub?'<p class="hint" style="margin:0">'+esc(sub)+'</p>':'')+'</div><div class="vd-body"><div class="fw-box" id="fp-box" style="max-width:460px"></div>'+
    flBar(fl)+'<div class="chips" style="margin-top:12px">'+flChips(fl)+'</div><div class="actions ib-row">'+ib('dl','id="fp-dl"','Download the image','main')+(entry?ib('edit','id="fp-edit"','Edit the flavour notes'):'')+'</div></div>';
  makeWheel($('fp-box'),{mode:'profile',sel:flMap(fl),center:'Profile',hint:'tap a family',label:'Flavour profile of '+title});
  $('vd-x').onclick=()=>d.close();
  $('fp-dl').onclick=()=>fwExport({title,sub,mode:'profile',sel:flMap(fl),notes:fl,center:'Flavour',centerSub:'profile'},fname(title)+'-flavour-profile');
  if(entry)$('fp-edit').onclick=()=>{d.close();setTimeout(()=>openNotesPicker(entry),320)};
  showDlg(d);d.scrollTop=0}
// How a set of notes splits across the families, by strength: [[family, share 0-1], ...], largest first.
function flFamilies(fl){const t=new Map();let all=0;for(const [id,v] of fl){const c=FW.byId[id].cat;t.set(c,(t.get(c)||0)+v);all+=v}return[...t].sort((a,b)=>b[1]-a[1]).map(([c,v])=>[c,v/all])}
function flBar(fl){const f=flFamilies(fl);if(!f.length)return'';
  return'<div class="fwbar" role="img" aria-label="'+esc(f.map(([c,p])=>Math.round(p*100)+'% '+c.n.toLowerCase()).join(', '))+'">'+f.map(([c,p])=>'<span style="flex:'+p+';background:'+c.c+'" title="'+esc(c.n)+' '+Math.round(p*100)+'%"></span>').join('')+'</div>'+
    '<div class="fwbar-key">'+f.slice(0,4).map(([c,p])=>'<span><i style="background:'+c.c+'"></i>'+esc(c.n)+' '+Math.round(p*100)+'%</span>').join('')+'</div>'}
// Your palate: every note across your brews, the strength adding up.
function palate(){const sc=new Map();let n=0;for(const l of LOG){const fl=flOf(l);if(!fl.length)continue;n++;fl.forEach(([id,v])=>sc.set(id,(sc.get(id)||0)+v))}
  if(!n)return null;const max=Math.max(...sc.values()),fl=[...sc].sort((a,b)=>b[1]-a[1]).map(([id,v])=>[id,Math.max(1,Math.ceil(3*v/max))]);
  const cats=new Map();sc.forEach((v,id)=>{const c=FW.byId[id].cat.n;cats.set(c,(cats.get(c)||0)+v)});
  // And by the wheel's groups (Tropical, Candy, Citrus…), one step finer than the families, with their colours.
  const grp=new Map();sc.forEach((v,id)=>{const g=FW.byId[id].path[1]||FW.byId[id].cat,e=grp.get(g.id)||{n:g.n,c:g.hue||g.c,v:0};e.v+=v;grp.set(g.id,e)});
  return{n,fl,top:[...cats].sort((a,b)=>b[1]-a[1]).slice(0,2).map(c=>c[0].toLowerCase()),groups:[...grp.values()].sort((a,b)=>b.v-a.v).slice(0,2)}}
