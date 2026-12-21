// How to view: load the app, then inject this file (for example as a <script> after start-up) and share any card.
// It patches the card drawing in the page only; the real change belongs in src/brewcard.js (see the GitHub issues).
// Share-card polish mock: patches the live card renderer in the page (design proposal only, not app code).
(()=>{const P=(n,reps)=>{let s=window[n].toString();for(const [a,b] of reps){const k=s.split(a).length-1;if(k!==1)throw new Error(n+' x'+k+': '+a.slice(0,50));s=s.replace(a,b)}(0,eval)(s)};
// C1 The season's sun or moon leaves the scene band (it landed behind titles and stat tiles) and sits in the hero's top corner.
// C7 Hero lines break between their parts ("Archers · Natural"), never inside one.
window.bcWrapSeg=(x,t,w,max)=>{const seg=String(t).split(/\s+·\s+/),out=[];let cur='';for(const g of seg){const tr=cur?cur+'  ·  '+g:g;if(x.measureText(tr).width<=w)cur=tr;else{if(cur)out.push(cur);cur=g}}if(cur)out.push(cur);
  if(out.length>max||out.some(l=>x.measureText(l).width>w))return bcWrap(x,t,w,max);return out};
{let s=bcHeroCard.toString().split('bcWrap(x,o.sub,HW-100,2)').join('bcWrapSeg(x,o.sub,HW-100,2)');(0,eval)(s)}
const DISC={};for(const k of Object.keys(SSN_WIDE)){SSN_WIDE[k]=SSN_WIDE[k].replace(/<circle cx="(\d+)" cy="(\d+)" r="(1[5-9]|2\d)"[^>]*\/>(<g stroke="currentColor"[^>]*>(?:<path[^>]*\/>)+<\/g>)?/,(m0,a,b,r,rays)=>{DISC[k]={r:+r,rays:!!rays};return ''})}window.BC_DISC=DISC;
P('bcHeroCard',[
 ["if(SS.dustD){","if(window.BC_DISC&&BC_DISC[SS.k]){x.globalAlpha=.2;x.fillStyle='#FFF8EE';x.beginPath();const dk=BC_DISC[SS.k],dx=HX+HW-118,dy=HYt+112,dr=dk.r*2.6;x.arc(dx,dy,dr,0,TAU);x.fill();if(dk.rays){x.strokeStyle='#FFF8EE';x.lineWidth=9;x.lineCap='round';for(let i=0;i<8;i++){const a=i*Math.PI/4;x.beginPath();x.moveTo(dx+Math.cos(a)*(dr+16),dy+Math.sin(a)*(dr+16));x.lineTo(dx+Math.cos(a)*(dr+38),dy+Math.sin(a)*(dr+38));x.stroke()}}x.globalAlpha=1}if(SS.dustD){"],
 // C2 A badge on the plate: the brewer beside a bag photo, the flag beside an origin's stamp.
 ["else bcLatte(x,cx,pcy,PR,o.origin||'')","else bcLatte(x,cx,pcy,PR,o.origin||'');if(pic.badge){const b=pic.badge,bx=cx+PR*.78,by=pcy+PR*.72;x.save();x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=18;x.shadowOffsetY=6;if(b.flag){const fh=78,fw=Math.round(fh*b.flag.width/b.flag.height);bcRound(x,bx-fw/2-7,by-fh/2-7,fw+14,fh+14,18);x.fillStyle=CR;x.fill();x.restore();x.save();bcRound(x,bx-fw/2,by-fh/2,fw,fh,10);x.clip();x.drawImage(b.flag,bx-fw/2,by-fh/2,fw,fh);x.restore()}else{x.beginPath();x.arc(bx,by,52,0,TAU);x.fillStyle=CR;x.fill();x.restore();x.beginPath();x.arc(bx,by,44,0,TAU);x.fillStyle='#F1E2CE';x.fill();x.drawImage(b.img,bx-36,by-36,72,72)}}"]]);
P('bcBody',[["ratio:['scale','#C9823F']}","ratio:['scale','#C9823F'],origin:['globe','#A8D98F'],variety:['leaf','#8FCB9B'],process:['cherry','#D9705A'],roast:['flame','#C9823F']}"],["pic:m.photo?{img:m.photo}:","pic:m.photo?{img:m.photo,badge:BC.BREWIMG?{img:BC.BREWIMG}:null}:"],["(T.key&&!m.origin?{stamp:T}:null)","(T.key&&!m.origin?{stamp:T,badge:m.hflag?{flag:m.hflag}:null}:null)"],
 // C3 Latest cups show the bag when the coffee has a photo, the rating on a honey badge.
 ["x.save();x.beginPath();x.arc(cx,cy,86,0,TAU)","if(it.img){bcPlate(x,cx,cy,80,it.img,'');if(it.s){x.beginPath();x.arc(cx+64,cy+60,27,0,TAU);x.fillStyle='#E2B866';x.fill();x.lineWidth=5;x.strokeStyle='#FFF8EE';x.stroke();x.font='800 28px '+D;x.fillStyle='#24160E';x.textAlign='center';x.fillText(String(it.s),cx+64,cy+70);x.textAlign='left'}}else{x.save();x.beginPath();x.arc(cx,cy,86,0,TAU)"],
 ["x.textAlign='center';if(it.s){x.font='800 40px '+D;x.fillStyle='#FFF8EE';x.fillText(String(it.s).replace('.5','½'),cx,cy+14)}","x.textAlign='center';if(it.s){x.font='800 40px '+D;x.fillStyle='#FFF8EE';x.fillText(String(it.s).replace('.5','½'),cx,cy+14)}}x.textAlign='center';"]]);
const th=id=>{const b=id&&window.BEANS_OK&&beanById(id);return b&&b.img?BIMG.thumb(b.id).then(bcLoad).catch(()=>null):Promise.resolve(null)};window.bcThumbOf=th;
// C4 The brew card and the log card lead with the bag photo (the brewer moves to the badge).
P('brewCard',[["return bcBlob({","return bcThumbOf(S.bean&&S.bean.id).then(ph=>bcBlob({photo:ph,"],["map(bcNote)}})}","map(bcNote)}}))}"]]);
P('logCard',[["return bcBlob(logModel(l))","const m=logModel(l),s=okSnap(l.snap),id=(s&&s.bean&&s.bean.id)||l.beanId||((BEANS.find(b=>beanTitle(b)===l.coffee)||{}).id);if(m.tiles)m.tiles=m.tiles.filter(t=>t[1]!=='–');if(m.tiles&&m.tiles.length<3&&m.coffee){m.tiles=[...m.tiles,...m.coffee].slice(0,4);m.coffee=null}return bcThumbOf(id).then(ph=>{if(ph)m.photo=ph;return bcBlob(m)})"]]);
P('logSumCard',[["s:clamp(Math.round(+l.stars||0),0,5)}))}","s:clamp(Math.round(+l.stars||0),0,5),id:l.beanId||((BEANS.find(b=>beanTitle(b)===l.coffee)||{}).id)}))}"],
 ["footer:'Logged with The Brew Bench'})}","footer:'Logged with The Brew Bench'};return Promise.all(m.list.items.map(it=>bcThumbOf(it.id).then(i=>{it.img=i}))).then(()=>bcBlob(m))}"],["return bcBlob({kicker:'My brew log'","const m={kicker:'My brew log'"]]);
// C5 The origin card shows its flag, whole, beside the stamp.
P('originCard',[["return bcBlob(m)}","return bcLoadPx(bcFlagSrc(k),180,120).catch(()=>null).then(f=>{m.hflag=f;return bcBlob(m)})}"]]);
// C6 Coffee tiles on the shelf and roastery cards follow the season: no per-origin wash over the pane.
P('bcCoffeeCards',[["x.fillStyle=hexA(tint,L?.12:.16);x.fillRect(X,top,cw,CH);",""]]);
})();
// C8 The flavour wheel image joins the card family: the season's background and hero, the wheel on a paper pane, the card footer.
window.fwCard=async o=>{const st=Object.assign({},CARD_STYLE),T=cardStyle(OT.house,st);if(document.fonts&&document.fonts.ready)await document.fonts.ready;BC.SS=await bcSeason();
  const wb=await fwCanvas(o),wi=await bcLoad(URL.createObjectURL(wb)),W=BC.W,P=BC.PAD,IW=W-2*P,S=1620/920,sy=290,sh=wi.height-sy-150;
  const hero={pic:{draw:(x,cx,cy,R)=>bcLatte(x,cx,cy,R,'')},tag:o.tag||'The Brew Bench',title:o.ht||'Flavour',hl:o.hl||'wheel',sub:o.sub};
  const ph=(IW-40)*sh/1600+40,m=document.createElement('canvas').getContext('2d');const hH=bcHeroCard(m,Object.assign({measure:true},hero)),H=hH+40+ph+250;
  const c=document.createElement('canvas');c.width=Math.round(W*S);c.height=Math.round(H*S);const x=c.getContext('2d');x.scale(S,S);
  x.fillStyle=BC.BG1;x.fillRect(0,0,W,H);if(BC.SS.dustD){x.globalAlpha=.5;x.fillStyle=x.createPattern(BC.SS.dustD,'repeat');x.fillRect(0,0,W,H);x.globalAlpha=1}const F=BC.F||getComputedStyle(document.body).fontFamily;
  let y=bcHeroCard(x,hero)+40;x.save();x.shadowColor='rgba(0,0,0,.25)';x.shadowBlur=30;x.shadowOffsetY=10;bcRound(x,P,y,IW,ph,40);x.fillStyle='#F7F1E6';x.fill();x.restore();
  x.drawImage(wi,0,sy,1600,sh,P+20,y+20,IW-40,(IW-40)*sh/1600);y+=ph+46;
  x.textAlign='center';x.font='500 20px '+F;x.fillStyle=BC.MUTED;bcWrap(x,FW_CREDIT,IW-60,2).forEach((l,i)=>x.fillText(l,W/2,y+i*28));y+=28;x.textAlign='left';
  const ft=bcSsn('Made with The Brew Bench');y+=60;x.fillStyle=BC.LIGHT?'rgba(60,36,20,.12)':'rgba(255,248,238,.14)';x.fillRect(P,y,IW,2);y+=64;x.font='700 26px '+BC.D;const fw=x.measureText(ft).width;bcBean(x,W/2-fw/2-22,y-9,28,BC.HONEY);x.fillStyle=BC.INK;x.fillText(ft,W/2-fw/2+6,y);
  y+=40;x.textAlign='center';x.font='500 22px '+F;x.fillStyle=BC.MUTED;x.fillText(SITE_URL.replace(/^https?:\/\//,'').replace(/\/$/,''),W/2,y);
  return new Promise(r=>c.toBlob(r,'image/jpeg',.9))};
