/* ================= BREW CARDS ================= */
// A brew, a logged brew or a gallery coffee as one designed image to share. Drawn on a canvas in the app's espresso and
// honey colours, 1080 px wide (a phone story) and as tall as the content needs. One renderer draws every kind of card
// from a plain description (a "model"): the dial-in, the log and the gallery each build their own.
// The colours are set per card by its style (see cardStyle): INK is the text, MUTED the quieter text, PANE and CHIP the
// backings that text sits on. Dark is the default; a light card swaps them all.
const BC={CR:'#FFF8EE',HN:'#E2B866',CR2:'#F6ECDD',W:920,PAD:56,BG1:'#211A16',BG2:'#16110E',INK:'#FFF8EE',MUTED:'rgba(255,248,238,.8)',LINE:'rgba(255,248,238,.16)',HONEY:'#E2B07E',LIGHT:false,PANE:'rgba(22,17,14,.9)',CHIP:'rgba(44,35,30,.86)'};
// Titles, numbers and labels in the app's display face (Albert Sans), loaded ahead so the first card has it.
Object.defineProperty(BC,'D',{get(){return '"Albert Sans",'+(BC.F||'sans-serif')}});
try{document.fonts&&document.fonts.load('800 40px "Albert Sans"').catch(()=>{})}catch(e){}
// No gradients on the cards: any gradient asked for paints as one flat colour (its first stop), here and in the painter.
const BC_FLAT=`(P=>{if(!P||P.__flat)return;P.__flat=1;for(const m of ['createLinearGradient','createRadialGradient','createConicGradient']){const f=P[m];if(!f)continue;P[m]=function(...a){const g=f.apply(this,a),add=g.addColorStop.bind(g);let c=null;g.addColorStop=(o,col)=>{if(c===null)c=col;add(o,c)};return g}}})`;
try{(0,eval)(BC_FLAT)(window.CanvasRenderingContext2D&&CanvasRenderingContext2D.prototype);if(window.OffscreenCanvasRenderingContext2D)(0,eval)(BC_FLAT)(OffscreenCanvasRenderingContext2D.prototype)}catch(e){}
const bcI=a=>hexA(BC.INK,a);
function bcRound(x,X,Y,w,h,r){x.beginPath();x.roundRect(X,Y,w,h,r)}
// Lines of text that fit a width, at most `max` lines (the last one ends with an ellipsis if cut).
// A line of parts ("Archers  ·  Natural (dry)  ·  #4 of 2026") breaks between its parts, never inside one; only a part
// too wide for a line on its own is broken as words. A part with its own dot ("#2 · Silver of 2026") uses no-break
// spaces around it, so it isn't a break point (#445).
function bcWrapSeg(x,t,w,max){const seg=String(t).split(/ +· +/),out=[];let cur='';for(const g of seg){const tr=cur?cur+'  ·  '+g:g;if(x.measureText(tr).width<=w)cur=tr;else{if(cur)out.push(cur);cur=g}}if(cur)out.push(cur);
  return out.length>max||out.some(l=>x.measureText(l).width>w)?bcWrap(x,t,w,max):out}
// Up to max lines of a text that ends at its last whole sentence that fits (cut mid-sentence with "…" only when not
// even the first sentence fits).
function bcSentences(x,t,w,max){const all=bcWrap(x,t,w,max);if(!/…$/.test(all[all.length-1]||''))return all;
  const ss=String(t).match(/[^.!?]+[.!?]+["”’)]*(\s+|$)/g)||[];let keep='';
  for(const z of ss){const n=(keep+z).trim();if(bcWrap(x,n,w,max+1).length>max)break;keep=n+' '}
  return keep.trim()?bcWrap(x,keep.trim(),w,max):all}
function bcWrap(x,t,w,max){const words=String(t).split(/\s+/).filter(Boolean);const out=[];let cur='';
  for(const wd of words){const tryL=cur?cur+' '+wd:wd;if(x.measureText(tryL).width<=w)cur=tryL;else{if(cur)out.push(cur);cur=wd}if(out.length===max)break}
  if(out.length<max&&cur)out.push(cur);
  if(out.length===max&&words.join(' ')!==out.join(' ')){let l=out[max-1];while(l&&x.measureText(l+'…').width>w)l=l.slice(0,-1);out[max-1]=l.replace(/\s+$/,'')+'…'}
  return out}
// A panel: a soft gradient pane, filled, no edge (as the app's cards).
// Frosted glass, as the app's cards: a pale see-through pane with a soft shadow, a tint of its own colour fading down from
// the top, a sheen across the corner and a fine light edge. The tint is what gives each section its character.
const bcHex=c=>{if(!c)return null;if(/^#[0-9a-f]{6}$/i.test(c))return c;const m=/hsla?\(\s*([\d.]+)[\s,]+([\d.]+)%[\s,]+([\d.]+)%/i.exec(c);if(!m)return null;
  const h=+m[1]/360,s=+m[2]/100,l=+m[3]/100,f=n=>{const k=(n+h*12)%12,a=s*Math.min(l,1-l);return l-a*Math.max(-1,Math.min(k-3,9-k,1))};return hexOf([f(0),f(8),f(4)].map(v=>v*255))};
// A panel, as the app's: one flat frosted colour (no sheen, no tint), a soft shadow under it on paper.
function bcGlass(x,X,Y,w,h,r,tint){const L=BC.LIGHT;r=r==null?30:r;
  if(L){x.save();x.shadowColor='rgba(60,36,20,.1)';x.shadowBlur=24;x.shadowOffsetY=8;bcRound(x,X,Y,w,h,r);x.fillStyle='rgba(255,252,246,.92)';x.fill();x.restore()}
  else{bcRound(x,X,Y,w,h,r);x.fillStyle='rgba(255,248,238,.07)';x.fill()}}
// One figure: a label (with an optional coloured dot before it) over its value, centred in a column w wide. Both shrink
// to stay inside the column. y is the label's baseline; the value sits o.gap below it.
function bcFig(x,cx,y,w,lab,val,o){o=o||{};const F=BC.F,D=BC.D,lw=o.lw||'700',dw=o.dot?24:0;let ls=o.ls||22,vs=o.vs||34;x.textAlign='center';
  x.font=lw+' '+ls+'px '+F;while(x.measureText(lab).width+dw>w-14&&ls>14){ls--;x.font=lw+' '+ls+'px '+F}
  x.fillStyle=o.lc||BC.MUTED;const tw=x.measureText(lab).width;x.fillText(lab,cx+(o.dot?9:0),y);if(o.dot){x.beginPath();x.arc(cx-tw/2-3,y-6,6,0,TAU);x.fillStyle=o.dot;x.fill()}
  x.font='800 '+vs+'px '+D;while(x.measureText(val).width>w-(o.pad||16)&&vs>(o.min||18)){vs--;x.font='800 '+vs+'px '+D}x.fillStyle=o.vc||BC.INK;x.fillText(val,cx,y+(o.gap||40));x.textAlign='left'}
function bcPane(x,X,Y,w,h,r,tint){bcGlass(x,X,Y,w,h,r||30,tint)}
// The app's solid icons (SXI), drawn on the card: each shape of the icon in its part's colour (the icon's colour, its lit
// side, or the colour behind it for the cut-outs), from the same drawing the app uses, so the cards and the app match.
const BC_ICP=new Map();
function bcIcParse(k){if(BC_ICP.has(k))return BC_ICP.get(k);const svg=(typeof SXI!=='undefined'&&SXI[k])||'',out=[];let rot=null,m;
  const re=/<g transform="rotate\(([-\d.]+) ([-\d.]+) ([-\d.]+)\)">|<\/g>|<path ([^>]*?)\/>/g;
  while((m=re.exec(svg))){if(m[1]!=null){rot=[+m[1],+m[2],+m[3]];continue}if(m[0]==='</g>'){rot=null;continue}
    const a=m[4],at=n=>{const r=new RegExp('(?:^|\\s)'+n+'="([^"]*)"').exec(a);return r?r[1]:null},st=at('style')||'',o={d:at('d'),rot,op:1};if(!o.d)continue;
    if(/stroke:var\(--icx/.test(st)){o.k='sx';o.w=+at('stroke-width')||2.6;o.op=+(at('stroke-opacity')||1)}
    else if(/fill:var\(--icx/.test(st)){o.k='fx';o.op=+(at('fill-opacity')||1)}
    else if(/fill:var\(--icl/.test(st)){o.k='fl';o.op=+(at('fill-opacity')||.22)}
    else if(at('stroke')==='currentColor'){o.k='s';o.w=+at('stroke-width')||3.2}
    else{o.k='f';o.op=+(at('fill-opacity')||1)}
    out.push(o)}
  BC_ICP.set(k,out);return out}
function bcIcon(x,k,cx,cy,s,fg,cut,lit){const ps=bcIcParse(k);if(!ps.length)return false;x.save();x.translate(cx-s/2,cy-s/2);x.scale(s/24,s/24);x.lineCap='round';x.lineJoin='round';
  for(const p of ps){x.save();if(p.rot){x.translate(p.rot[1],p.rot[2]);x.rotate(p.rot[0]*Math.PI/180);x.translate(-p.rot[1],-p.rot[2])}
    const path=x.bcPath?x.bcPath(p.d):new Path2D(p.d);x.globalAlpha=p.op;
    if(p.k==='s'||p.k==='sx'){x.strokeStyle=p.k==='s'?fg:cut;x.lineWidth=p.w;x.stroke(path)}else{x.fillStyle=p.k==='f'?fg:p.k==='fx'?cut:(lit||'#fff');x.fill(path)}
    x.restore()}
  x.restore();return true}
// An icon on its disc, as the app's figures and fact tiles: a round disc of a colour with the icon in espresso on it.
function bcDisc(x,cx,cy,r,bg,k,fg){x.beginPath();x.arc(cx,cy,r,0,TAU);x.fillStyle=bg;x.fill();bcIcon(x,k,cx,cy,r*1.08,fg||'#1C130D',bg,'#fff')}
// A house cream; in a season's card, white with a share of the season's colour instead.
const bcTint=(house,t)=>BC.CR==='#FFF8EE'?house:mixHex('#FFFFFF',BC.HN,t);
// A coffee with no photo, on its plate as the app shows it: the latte, in the colours of its region, with the heart.
function bcLatte(x,cx,cy,R,origin){const rc=bcHex(typeof regCol==='function'&&origin?regCol(origin):'')||'#C27A45',c=(r,f)=>{x.beginPath();x.arc(cx,cy,R*r,0,TAU);x.fillStyle=f;x.fill()};
  c(1,bcTint('#F3ECE2',.14));c(.83,bcTint('#E6DCCE',.24));c(.7,bcTint('#FBF7F1',.05));c(.585,mixHex(rc,'#4A2A16',.65));c(.52,mixHex(rc,'#B5773F',.8));
  x.save();x.translate(cx-R,cy-R);x.scale(R/50,R/50);x.fillStyle=bcTint('#F6E9D6',.12);x.fill(x.bcPath?x.bcPath('M50 66c-9-6-15-11.5-15-18.2 0-4.6 3.5-8 7.6-8 3.2 0 5.6 1.9 7.4 4.6 1.8-2.7 4.2-4.6 7.4-4.6 4.1 0 7.6 3.4 7.6 8C65 54.5 59 60 50 66z'):new Path2D('M50 66c-9-6-15-11.5-15-18.2 0-4.6 3.5-8 7.6-8 3.2 0 5.6 1.9 7.4 4.6 1.8-2.7 4.2-4.6 7.4-4.6 4.1 0 7.6 3.4 7.6 8C65 54.5 59 60 50 66z'));x.restore()}
// A figure's icon chip, as in the app's fact cards: a soft rounded square of the figure's colour (coffee, water,
// temperature, ratio…) with its icon drawn in that colour, lightened on a dark card so it reads.
function bcChip(x,k,cx,cy){const t=typeof tileKey==='function'?(tileKey(k)||tileKey('rating')):null;if(!t)return;
  const sk=typeof TILE_SX!=='undefined'&&typeof TILE_K!=='undefined'?TILE_SX[TILE_K.indexOf(t)]:null,c=/^#[0-9a-f]{6}$/i.test(t[1])?t[1]:'#C9823F',bg=mixHex(c,'#FFF8EE',.35);
  if(sk&&bcIcParse(sk).length){bcDisc(x,cx,cy,28,bg,sk);return}
  x.beginPath();x.arc(cx,cy,28,0,TAU);x.fillStyle=bg;x.fill();x.save();x.translate(cx-15,cy-15);x.scale(30/24,30/24);x.strokeStyle='#1C130D';x.lineWidth=2.2;x.lineCap='round';x.lineJoin='round';x.stroke(x.bcPath?x.bcPath(t[2]):new Path2D(t[2]));x.restore()}
function bcLabel(x,t,X,Y,col){x.font='800 28px '+BC.D;x.fillStyle=col||BC.HONEY;x.fillText(bcCap(t),X,Y)}
const bcCap=t=>t?t.charAt(0).toUpperCase()+t.slice(1):t;
// The app's bean mark.
function bcBean(x,cx,cy,s,col,crease){x.save();x.translate(cx,cy);x.rotate(-38*Math.PI/180);x.beginPath();x.ellipse(0,0,s*0.36,s*0.5,0,0,TAU);x.fillStyle=col;x.fill();
  x.beginPath();x.moveTo(s*0.02,-s*0.5);x.bezierCurveTo(-s*0.16,-s*0.2,s*0.16,0,s*0.0,s*0.18);x.bezierCurveTo(-s*0.1,s*0.32,s*0.06,s*0.42,s*0.02,s*0.5);x.lineWidth=s*0.07;x.strokeStyle=crease||BC.BG1;x.stroke();x.restore()}
// A rating as stars (the log) or coffee beans (the gallery), halves allowed for beans.
function bcRating(x,kind,v,X,Y,s){for(let i=1;i<=5;i++){const cx=X+(i-1)*s*1.18+s/2,f=v>=i?1:v>=i-0.5?0.5:0;
    if(kind==='beans'){bcBean(x,cx,Y,s,bcI(.16),bcI(.22));if(f){x.save();x.beginPath();x.rect(cx-s/2,Y-s/2,s*f,s);x.clip();bcBean(x,cx,Y,s,BC.HONEY);x.restore()}}
    // A star, filled to the rating: half a star shows as its left half in honey.
    else{x.save();x.translate(cx,Y);x.beginPath();for(let k=0;k<10;k++){const r=k%2?s*0.22:s*0.5,a=-Math.PI/2+k*Math.PI/5;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.closePath();
      x.fillStyle=f===1?BC.HONEY:bcI(.16);x.fill();if(f===0.5){x.save();x.clip();x.fillStyle=BC.HONEY;x.fillRect(-s/2,-s/2,s/2,s);x.restore()}x.restore()}}}
// The cup from above, as the dial-in draws it: a saucer and handle, the rim, the coffee coloured by the extraction,
// faint guide rings, the traits as crema, and one dot per trait in its own colour.
function bcCup2(x,TR,r,cx,cy,R){const n=TR.length,ang=i=>-Math.PI/2+i*TAU/n,pt=(i,v,f)=>{const rr=(f||R*0.9)*(.12+.88*clamp(v,0,10)/10);return[cx+Math.cos(ang(i))*rr,cy+Math.sin(ang(i))*rr]};
  x.save();x.beginPath();x.arc(cx,cy,R*1.3,0,TAU);x.fillStyle=bcI(.06);x.fill();x.lineWidth=1.5;x.strokeStyle=bcI(.12);x.stroke();
  x.beginPath();x.arc(cx+R*1.16,cy-R*.18,R*.26,-Math.PI/2,Math.PI/2);x.lineWidth=R*.12;x.strokeStyle=bcI(.25);x.stroke();
  x.beginPath();x.arc(cx,cy,R*1.12,0,TAU);x.fillStyle=BC.LIGHT?'#FFFFFF':bcTint('#F3EADC',.1);x.fill();
  x.beginPath();x.arc(cx,cy,R,0,TAU);x.fillStyle=liquid(r.D);x.fill();
  const ring=f=>{x.beginPath();TR.forEach((_,i)=>{const a=ang(i),q=[cx+Math.cos(a)*R*.9*f,cy+Math.sin(a)*R*.9*f];i?x.lineTo(...q):x.moveTo(...q)});x.closePath()};
  for(const f of [.5,1]){ring(f);x.strokeStyle='rgba(255,236,210,.16)';x.lineWidth=1.5;x.stroke()}
  x.beginPath();TR.forEach((t,i)=>{const q=pt(i,t[1]);i?x.lineTo(...q):x.moveTo(...q)});x.closePath();x.fillStyle='rgba(226,176,122,.62)';x.fill();x.strokeStyle='#F1CFA2';x.lineWidth=3;x.lineJoin='round';x.stroke();
  TR.forEach((t,i)=>{const q=pt(i,t[1]);x.beginPath();x.arc(q[0],q[1],9,0,TAU);x.fillStyle=t[2];x.fill();x.lineWidth=3;x.strokeStyle='#2A1A10';x.stroke()});
  x.restore()}
// Chips that wrap onto new rows; each can carry its own colour dot (flavour notes keep their wheel colours).
function bcChips(x,items,y){const W=BC.W,P=BC.PAD;let px=P;x.font='500 27px '+BC.F;
  for(const it of items){const t=typeof it==='string'?it:it.t,dot=typeof it==='string'?null:it.c,w=x.measureText(t).width+48+(dot?26:0)+(it&&it.img?34:0);if(px+w>W-P){px=P;y+=70}
    bcRound(x,px,y,w,56,28);x.fillStyle=BC.LIGHT?'#FFFFFF':BC.CR;x.fill();if(BC.LIGHT){x.lineWidth=2;x.strokeStyle='rgba(60,36,20,.1)';x.stroke()}
    if(dot)bcNoteDot(x,px+30,y+28,dot);if(it&&it.img){x.save();bcRound(x,px+14,y+15,36,26,6);x.clip();x.drawImage(it.img,px+14,y+15,36,26);x.restore()}
    x.fillStyle='#1C130D';x.textBaseline='alphabetic';x.fillText(t,px+24+(dot||it&&it.img?26:0)+(it&&it.img?8:0),y+38);px+=w+12}
  return y+56}
const bcLoad=src=>new Promise(ok=>{if(!src){ok(null);return}const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src});
// A drawing (SVG) made into plain pixels at a set size, so the card can still be painted in the background.
const bcLoadPx=async(src,w,h)=>{const i=await bcLoad(src);if(!i)return null;const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(i,0,0,w,h);return c};
/* ---------- Origin identity ---------- */
// A card takes the look of its coffee's origin: a palette and a faint pattern drawn from the place's own craft, a
// woven band along the top and a passport-style stamp. Origins without their own look use their region's.
const OT={
  house:   {bg:['#2B1A11','#1A100A','#0E0805'],glow:'#E2B866',acc:'#E2B866',acc2:'#A8432F',motif:null},
  blend:   {bg:['#16202B','#0E151D','#070B10'],glow:'#D9B35E',acc:'#E6C478',acc2:'#4F8A74',motif:null,note:'Many origins in one bag'},
  yemen:   {bg:['#2B1612','#180B09','#0D0605'],glow:'#E08A3C',acc:'#E9B661',acc2:'#3E6E8E',motif:'arches',note:'Tower houses of Sana’a'},
  ethiopia:{bg:['#17231A','#0D150F','#070B08'],glow:'#E3B23C',acc:'#EBC66B',acc2:'#C4473A',motif:'tibeb',note:'Tibeb weave'},
  kenya:   {bg:['#2A1110','#160909','#0B0505'],glow:'#C8402A',acc:'#EBA93F',acc2:'#3576B8',motif:'beads',note:'Maasai beadwork'},
  tanzania:{bg:['#1D1A2C','#100E19','#08070D'],glow:'#E5893A',acc:'#F2B65C',acc2:'#3FA6AE',motif:'kili',note:'Kilimanjaro'},
  rwanda:  {bg:['#1E1914','#110E0B','#090706'],glow:'#C9A15A',acc:'#E9C47E',acc2:'#F3EADC',motif:'imigongo',note:'Imigongo'},
  burundi: {bg:['#16201A','#0C120E','#060907'],glow:'#5FA36F',acc:'#E6C27A',acc2:'#C24A3A',motif:'imigongo',note:'Imigongo'},
  uganda:  {bg:['#2A1A10','#170E08','#0C0704'],glow:'#C98A3E',acc:'#E2B06A',acc2:'#8C3B22',motif:'bark',note:'Bark cloth'},
  drc:     {bg:['#221A12','#130E09','#0A0705'],glow:'#C68F4E',acc:'#E3BC7A',acc2:'#7A2F1E',motif:'kuba',note:'Kuba cloth'},
  colombia:{bg:['#122017','#09120C','#050906'],glow:'#F2C14E',acc:'#F2C94C',acc2:'#D2553A',motif:'mochila',note:'Wayuu mochila'},
  brazil:  {bg:['#0F2320','#081311','#040A09'],glow:'#3FB68B',acc:'#F2D16B',acc2:'#2BA37A',motif:'waves',note:'Copacabana waves'},
  peru:    {bg:['#2A1220','#160911','#0B0508'],glow:'#C2407A',acc:'#EDB24F',acc2:'#D45087',motif:'chakana',note:'Andean chakana'},
  bolivia: {bg:['#26141C','#140A0F','#0A0507'],glow:'#B0475E',acc:'#EBB352',acc2:'#3D8C7A',motif:'chakana',note:'Andean chakana'},
  panama:  {bg:['#2A1018','#15070C','#0A0406'],glow:'#E0485E',acc:'#F4B860',acc2:'#3BAFA0',motif:'mola',note:'Guna mola'},
  guatemala:{bg:['#151A2D','#0A0D18','#05060C'],glow:'#7B5EA7',acc:'#EAB24E',acc2:'#3FA7A0',motif:'huipil',note:'Huipil weave'},
  elsalvador:{bg:['#141C2A','#0A0F17','#05070C'],glow:'#3E78B8',acc:'#E8B65A',acc2:'#D0573F',motif:'huipil',note:'Woven textiles'},
  mexico:  {bg:['#161A32','#0B0D1B','#05060D'],glow:'#2F6DB5',acc:'#F2C14E',acc2:'#E05A47',motif:'talavera',note:'Talavera tile'},
  indonesia:{bg:['#2A1A0E','#160E07','#0B0703'],glow:'#C98A3E',acc:'#E6BA6E',acc2:'#7A3B1E',motif:'kawung',note:'Kawung batik'},
  timor:   {bg:['#251410','#140A08','#0A0504'],glow:'#B5533C',acc:'#E9B867',acc2:'#3B6E5A',motif:'kawung',note:'Tais weave'},
  china:   {bg:['#142019','#0A120D','#050906'],glow:'#7FB069',acc:'#E3C276',acc2:'#B84A3A',motif:'terraces',note:'Yunnan terraces'},
  vietnam: {bg:['#13201A','#0A120E','#050907'],glow:'#6FAF7A',acc:'#E9C46A',acc2:'#C0392B',motif:'terraces',note:'Rice terraces'},
  thailand:{bg:['#1C1828','#0F0D16','#07060B'],glow:'#B07AC9',acc:'#E9BE5E',acc2:'#4FA38A',motif:'terraces',note:'Northern highlands'},
  myanmar: {bg:['#221A10','#130E08','#0A0704'],glow:'#D4A040',acc:'#EAC265',acc2:'#A8432F',motif:'terraces',note:'Shan highlands'},
  india:   {bg:['#2A1416','#160A0B','#0B0506'],glow:'#E07A3A',acc:'#F0B95A',acc2:'#2E8A7A',motif:'paisley',note:'Paisley'},
  png:     {bg:['#24160E','#140C07','#0A0603'],glow:'#C0703A',acc:'#E6B46A',acc2:'#7A2E1E',motif:'tapa',note:'Tapa cloth'},
  kona:    {bg:['#0F1F26','#081216','#04090B'],glow:'#3E9FC0',acc:'#F0C46A',acc2:'#3FB68B',motif:'waves',note:'Kona coast'},
  reunion: {bg:['#10202A','#081218','#04090C'],glow:'#3FA0C8',acc:'#F2C66B',acc2:'#E0604A',motif:'waves',note:'Île Bourbon'},
  jamaica: {bg:['#11201A','#09120E','#040907'],glow:'#3FA66B',acc:'#F2C94C',acc2:'#2E6FA8',motif:'contour',note:'Blue Mountains'}};
// Volcano and highland origins share contour lines, in their own colours.
for(const [k,glow,acc,acc2,note] of [['costarica','#3FA66B','#E9C46A','#C0503A','Volcanic highlands'],['honduras','#3E78B8','#E8BE60','#5FA36F','Mountain contours'],['nicaragua','#4F8FB0','#E6BF64','#C05A3A','Volcanic highlands'],
  ['ecuador','#D9A440','#EAC060','#3E78B8','Andean volcanoes'],['malawi','#3E8FB0','#E6BA62','#C0503A','Lake Malawi']])OT[k]={bg:['#13201C','#0A120F','#050908'],glow,acc,acc2,motif:'contour',note};
// Origins without a look of their own, including every country off the map, take their region's.
const OT_REG={africa:'kenya',arabia:'yemen',asia:'indonesia',central:'guatemala',south:'colombia'};
// The stamp's region is the short name of the first growing area ("Jazan (Khawlan…)" becomes "Jazan").
function originTheme(k){const o=k&&oInfo(k);if(!o)return null;const sub=String((o.subs||[])[0]||'').replace(/\s*\(.*$/,'').replace(/\s*[,/:].*$/,'').trim();
  return Object.assign({key:k,name:o.name.replace(/ \(.*\)$/,''),sub},OT[k]||OT[OT_REG[o.reg]]||OT.house)}
const hexA=(h,a)=>{const n=parseInt(h.slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')'};
const bcA=a=>hexA(BC.HONEY,a);
/* ---------- Card styles ---------- */
// You choose each card's look when you share it: Dark or Light, in the origin's own colours or one of the app's coffee
// colours. The origin's pattern and stamp stay in every style. Text colours are worked out against the card's own
// backgrounds, so every style keeps at least 4.5:1 contrast (the accent is stepped lighter or darker until it does).
const rgbOf=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255]};
const hexOf=c=>'#'+c.map(v=>Math.round(clamp(v,0,255)).toString(16).padStart(2,'0')).join('');
const mixHex=(a,b,t)=>{const A=rgbOf(a),B=rgbOf(b);return hexOf(A.map((v,i)=>v+(B[i]-v)*t))};
const relLum=h=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};const [r,g,b]=rgbOf(h);return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)};
const cRatio=(a,b)=>{const A=relLum(a),B=relLum(b);return(Math.max(A,B)+0.05)/(Math.min(A,B)+0.05)};
// Step a colour towards `to` (white or black) until it reaches `ratio` against every background in `bgs`.
const ensureC=(c,bgs,ratio,to)=>{for(let i=0;i<40&&bgs.some(bg=>cRatio(c,bg)<ratio);i++)c=mixHex(c,to,0.07);return c};
// What a translucent colour looks like over a background (to measure text on panels and chips).
const over=(fg,a,bg)=>mixHex(bg,fg,a);
// Unless you pick another, a card takes the app's own look (espresso, cream and caramel, or your vibe's colours).
let CARD_STYLE=(v=>({mode:v&&v.mode==='light'?'light':'dark',col:v&&typeof v.col==='string'?v.col:'classic'}))(load('bb-cardstyle',null));
const saveCardStyle=()=>save('bb-cardstyle',CARD_STYLE);
// The colour options: the origin's own, then the app's coffee colours (Settings > Colour).
// The vibe's own option is named after your vibe ("Pure"), so it's clear it follows the app's look.
const cardCols=()=>[['origin','Origin'],...ACCENTS.map(([k,n])=>[k,k==='classic'?vibeOf()[1]:n])];
// Colours by hue, saturation and lightness: a palette keeps one hue clean from the deepest tone to the brightest,
// instead of mixing towards black or cream (which turned every colour muddy brown or beige).
const hslOf=h=>{const [r,g,b]=rgbOf(h).map(v=>v/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;if(!d)return[0,0,l];
  const s=d/(1-Math.abs(2*l-1));let hu=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;return[(hu*60+360)%360,s,l]};
const hsl=(h,s,l)=>{h=((h%360)+360)%360;s=clamp(s,0,1);l=clamp(l,0,1);const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
  const [r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return hexOf([r,g,b].map(v=>(v+m)*255))};
// A palette from one colour. Dark: an inky, clearly tinted ground with a luminous accent of the same hue and a second
// accent a little round the colour wheel. Light: crisp tinted paper with a deep, saturated accent.
function palFrom(base,light){const [h,s0]=hslOf(base),s=clamp(s0,.3,.65);
  return light?{bg:[hsl(h,s*.7,.935),hsl(h,s*.6,.962),hsl(h,s*.5,.982)],glow:hsl(h,.7,.62),acc:hsl(h,.68,.34),acc2:hsl(h+30,.55,.42)}
    :{bg:[hsl(h,s*.62,.145),hsl(h,s*.55,.088),hsl(h,s*.5,.05)],glow:hsl(h,.72,.56),acc:hsl(h,.78,.73),acc2:hsl(h+30,.62,.64)}}
// "Vibe's own": the app's own look, light or dark as the card is: its paper and surfaces as the ground and its colours
// as the accents. A vibe whose main colour has no hue (Pure's black and white) takes its gold as the accent.
function vibePal(light){const v=vibeOf(),P=v[light?3:4],grey=c=>hslOf(c)[1]<.12;
  const acc=grey(P.cherry)?P.honey:P.cherry,acc2=acc===P.honey?P.leaf:P.honey;
  return light?{bg:[mixHex(P.surface2,P.paper,.35),mixHex(P.surface2,P.paper,.7),P.paper],glow:acc,acc:acc,acc2}
    :{bg:[mixHex(P.surface2,P.paper,.35),mixHex(P.surface,P.paper,.6),mixHex(P.paper,'#000000',.45)],glow:acc,acc,acc2}}
// The card's theme in the chosen style. T is the origin's (or the house) theme; its pattern, stamp and names are kept.
function cardStyle(T,st){const light=st&&st.mode==='light',col=st&&st.col,acc=col!=='classic'&&ACCENTS.find(a=>a[0]===col);
  let pal=col==='classic'?vibePal(light):acc?palFrom(acc[2],light):{bg:T.bg.slice(),glow:T.glow,acc:T.acc,acc2:T.acc2};
  // The origin's own colours on paper: its deep tone tints the paper and its accents are deepened.
  if(!acc&&col!=='classic'&&light){const [oh,os]=hslOf(T.bg[0]),ss=clamp(os,.3,.6),bg=[hsl(oh,ss*.62,.935),hsl(oh,ss*.52,.962),hsl(oh,ss*.42,.982)];
    // On paper the origin's gold would turn muddy once deepened, so the accent is whichever of its colours reads best as it
    // is (Kenya's red, Yemen's blue), among the ones with real colour in them.
    const sat=h=>{const c=rgbOf(h);return(Math.max(...c)-Math.min(...c))/255},cands=[T.glow,T.acc2,T.acc].filter(c=>sat(c)>.3);
    const pick=(cands.length?cands:[T.acc]).sort((a,b)=>cRatio(b,bg[0])-cRatio(a,bg[0]))[0];
    pal={bg,glow:T.glow,acc:pick,acc2:pick===T.acc2?T.acc:T.acc2}}
  const ink=light?'#22160E':BC.CR,to=light?'#000000':'#FFFFFF';
  // Text sits on the page, on panels and on chips: the accent must read on all of them.
  const pane=light?over('#FFFFFF',.8,pal.bg[1]):over(pal.bg[1],.9,pal.bg[1]),chip=light?over('#FFFFFF',.86,pal.bg[0]):over(pal.bg[0],.86,pal.bg[0]);
  const bgs=[...pal.bg,pane,chip],accT=ensureC(pal.acc,bgs,light?5:6,light?'#1A0E08':to);
  Object.assign(BC,{LIGHT:light,INK:ink,MUTED:hexA(ink,light?.78:.8),LINE:hexA(ink,.16),HONEY:accT,BG1:pal.bg[0],BG2:pal.bg[1],
    PANE:light?'rgba(255,255,255,.8)':hexA(pal.bg[1],.9),CHIP:light?'rgba(255,255,255,.86)':hexA(pal.bg[0],.86)});
  // The pattern is drawn in the accents: on paper they are deepened so the pattern still shows.
  return Object.assign({},T,{bg:pal.bg,glow:pal.glow,acc:accT,acc2:light?ensureC(pal.acc2,[pal.bg[1]],2.2,to):pal.acc2})}
// Patterns, drawn faint over the whole background and fading down the card. f(x,W,H,T) strokes or fills in T's colours.
const MOTIF={
  // Sana'a tower-house windows: arched frames with a round qamariya above.
  arches(x,W,H,T){x.lineWidth=2;for(let r=0;r*230<H;r++)for(let c=-1;c*190<W+190;c++){const cx=c*190+(r%2?95:0)+40,cy=r*230+40;
      x.strokeStyle=hexA(T.acc,.075*fadeY(cy));x.beginPath();x.moveTo(cx-38,cy+120);x.lineTo(cx-38,cy+38);x.arc(cx,cy+38,38,Math.PI,0);x.lineTo(cx+38,cy+120);x.closePath();x.stroke();
      x.beginPath();x.arc(cx,cy-24,16,0,TAU);x.stroke();x.beginPath();x.moveTo(cx,cy+2);x.lineTo(cx,cy+120);x.moveTo(cx-38,cy+70);x.lineTo(cx+38,cy+70);x.stroke()}},
  // Ethiopian tibeb: woven bands of diamonds and crosses.
  tibeb(x,W,H,T){for(let y=60;y<H;y+=180){x.fillStyle=hexA(T.acc,.06*fadeY(y));for(let c=0;c<W;c+=48){x.beginPath();x.moveTo(c+24,y-16);x.lineTo(c+40,y);x.lineTo(c+24,y+16);x.lineTo(c+8,y);x.closePath();x.fill()}
      x.fillStyle=hexA(T.acc2,.06*fadeY(y));x.fillRect(0,y+26,W,3);x.fillRect(0,y-29,W,3)}},
  // Maasai beadwork: rows of beads curving like a collar.
  beads(x,W,H,T){const cols=[T.acc,T.acc2,'#F3EADC'];for(let r=0;r<16;r++){const R=260+r*70;for(let a=0;a<TAU;a+=10/R){const px=W*0.85+Math.cos(a)*R,py=-80+Math.sin(a)*R;if(py<0||py>H||px<0||px>W)continue;
      x.fillStyle=hexA(cols[(r+Math.floor(a*R/40))%3],.08*fadeY(py));x.beginPath();x.arc(px,py,5,0,TAU);x.fill()}}},
  // Kilimanjaro: ridge lines with a snow cap, then a field of dots.
  kili(x,W,H,T){for(let i=0;i<7;i++){x.strokeStyle=hexA(i?T.acc:'#F3EADC',.08);x.lineWidth=2;x.beginPath();const b=360+i*26;x.moveTo(0,b+120);x.lineTo(W*0.3,b+40);x.lineTo(W*0.5,b-120+i*14);x.lineTo(W*0.58,b-110+i*14);x.lineTo(W*0.75,b+10);x.lineTo(W,b+90);x.stroke()}
    for(let y=700;y<H;y+=46)for(let c=(y/46)%2*23;c<W;c+=46){x.fillStyle=hexA(T.acc2,.05*fadeY(y));x.beginPath();x.arc(c,y,3,0,TAU);x.fill()}},
  // Rwandan imigongo: nested zigzag diamonds.
  imigongo(x,W,H,T){x.lineWidth=3;for(let r=0;r*200<H+200;r++)for(let c=0;c*200<W+200;c++){const cx=c*200+(r%2?100:0),cy=r*200;
      for(let k=1;k<=4;k++){x.strokeStyle=hexA(k%2?T.acc:T.acc2,.06*fadeY(cy));const s=k*22;x.beginPath();x.moveTo(cx,cy-s);x.lineTo(cx+s,cy);x.lineTo(cx,cy+s);x.lineTo(cx-s,cy);x.closePath();x.stroke()}}},
  // Ugandan bark cloth: fine fibrous lines.
  bark(x,W,H,T){x.lineWidth=1.2;for(let y=0;y<H;y+=9){x.strokeStyle=hexA(T.acc,.05*fadeY(y));x.beginPath();x.moveTo(0,y);for(let c=0;c<=W;c+=60)x.lineTo(c,y+Math.sin(c*0.02+y*0.07)*4);x.stroke()}},
  // Kuba cloth: interlocking squares.
  kuba(x,W,H,T){x.lineWidth=3;for(let r=0;r*120<H;r++)for(let c=0;c*120<W+120;c++){const X=c*120+(r%2?60:0),Y=r*120;x.strokeStyle=hexA((r+c)%2?T.acc:T.acc2,.06*fadeY(Y));
      x.save();x.translate(X,Y);x.rotate(Math.PI/4);x.strokeRect(-34,-34,68,68);x.strokeRect(-18,-18,36,36);x.restore()}},
  // Wayuu mochila: rows of stepped diamonds.
  mochila(x,W,H,T){for(let y=80;y<H;y+=150)for(let c=0;c<W+80;c+=80){const step=10,cols=[T.acc,T.acc2];x.fillStyle=hexA(cols[(c/80)%2],.07*fadeY(y));
      for(let i=0;i<4;i++){x.fillRect(c-i*step,y-30+i*step,step*(2*i+1),step);x.fillRect(c-i*step,y+30-i*step,step*(2*i+1),step)}}},
  // Copacabana: long sinuous waves.
  waves(x,W,H,T){x.lineWidth=16;for(let y=0;y<H;y+=64){x.strokeStyle=hexA(y%128?T.acc2:T.acc,.05*fadeY(y));x.beginPath();for(let c=-20;c<=W+20;c+=20){const yy=y+Math.sin(c/90+y/50)*22;c<0?x.moveTo(c,yy):x.lineTo(c,yy)}x.stroke()}},
  // The Andean chakana: stepped crosses.
  chakana(x,W,H,T){for(let r=0;r*200<H;r++)for(let c=0;c*200<W+200;c++){const X=c*200+(r%2?100:0),Y=r*200+60,s=14;x.fillStyle=hexA((r+c)%2?T.acc:T.acc2,.07*fadeY(Y));
      x.fillRect(X-s*3,Y-s,s*6,s*2);x.fillRect(X-s,Y-s*3,s*2,s*6);x.fillRect(X-s*2,Y-s*2,s*4,s*4);x.fillStyle=BC.BG2||'#000';x.fillRect(X-s*0.6,Y-s*0.6,s*1.2,s*1.2)}},
  // The Guna mola: layered, offset outlines.
  mola(x,W,H,T){x.lineWidth=9;for(let k=0;k<9;k++){x.strokeStyle=hexA(k%2?T.acc2:T.acc,.06);x.beginPath();x.ellipse(W*0.82,180,140+k*48,90+k*36,0.3,0,TAU);x.stroke()}
    for(let y=900;y<H;y+=120){x.strokeStyle=hexA(T.acc2,.05*fadeY(y));x.lineWidth=8;x.beginPath();for(let c=0;c<=W;c+=60)x.lineTo(c,y+((c/60)%2?28:-28));x.stroke()}},
  // Huipil: bright zigzag rows.
  huipil(x,W,H,T){x.lineWidth=5;for(let y=60;y<H;y+=90){x.strokeStyle=hexA((y/90)%2?T.acc:T.acc2,.07*fadeY(y));x.beginPath();for(let c=0;c<=W;c+=36)x.lineTo(c,y+((c/36)%2?18:-18));x.stroke()}},
  // Talavera: tiles with four-petal rosettes.
  talavera(x,W,H,T){for(let r=0;r*150<H;r++)for(let c=0;c*150<W+150;c++){const X=c*150+75,Y=r*150+75,a=.07*fadeY(Y);x.strokeStyle=hexA(T.acc2,a);x.lineWidth=2;x.strokeRect(X-75,Y-75,150,150);
      x.fillStyle=hexA(T.acc,a);for(let p=0;p<4;p++){x.beginPath();x.ellipse(X+Math.cos(p*Math.PI/2)*26,Y+Math.sin(p*Math.PI/2)*26,22,11,p*Math.PI/2,0,TAU);x.fill()}x.beginPath();x.arc(X,Y,9,0,TAU);x.fill()}},
  // Kawung batik: four ovals around a point.
  kawung(x,W,H,T){for(let r=0;r*110<H;r++)for(let c=0;c*110<W+110;c++){const X=c*110,Y=r*110;x.fillStyle=hexA((r+c)%2?T.acc:T.acc2,.06*fadeY(Y));
      for(let p=0;p<4;p++){x.beginPath();x.ellipse(X+Math.cos(p*Math.PI/2+Math.PI/4)*30,Y+Math.sin(p*Math.PI/2+Math.PI/4)*30,26,14,p*Math.PI/2+Math.PI/4,0,TAU);x.fill()}}},
  // Rice terraces: stacked curving contours.
  terraces(x,W,H,T){x.lineWidth=3;for(let i=0;i<60;i++){const y=40+i*42;x.strokeStyle=hexA(i%3?T.acc:T.acc2,.07*fadeY(y));x.beginPath();for(let c=0;c<=W;c+=20)x.lineTo(c,y+Math.sin(c/180+i*0.5)*30+Math.sin(c/60)*4);x.stroke()}},
  // Paisley: tear-drop boteh.
  paisley(x,W,H,T){for(let r=0;r*170<H;r++)for(let c=0;c*170<W+170;c++){const X=c*170+(r%2?85:0),Y=r*170+60;x.save();x.translate(X,Y);x.rotate(r%2?0.6:-0.6);x.strokeStyle=hexA((r+c)%2?T.acc:T.acc2,.08*fadeY(Y));x.lineWidth=2.5;
      x.beginPath();x.moveTo(0,-40);x.bezierCurveTo(40,-30,40,30,0,36);x.bezierCurveTo(-30,30,-30,0,0,0);x.bezierCurveTo(10,-10,10,-30,0,-40);x.stroke();x.restore()}},
  // Tapa: rows of triangles.
  tapa(x,W,H,T){for(let y=40;y<H;y+=80){x.fillStyle=hexA((y/80)%2?T.acc:T.acc2,.06*fadeY(y));for(let c=0;c<W;c+=40){x.beginPath();x.moveTo(c,y+20);x.lineTo(c+20,y-14);x.lineTo(c+40,y+20);x.closePath();x.fill()}}},
  // Volcano contours.
  contour(x,W,H,T){x.lineWidth=2;for(let k=0;k<22;k++){x.strokeStyle=hexA(k%4?T.acc:T.acc2,.075);x.beginPath();for(let a=0;a<=TAU+0.01;a+=0.05){const r=40+k*42+Math.sin(a*3+k)*12+Math.cos(a*5)*8;const px=W*0.8+Math.cos(a)*r*1.2,py=140+Math.sin(a)*r*0.8;a?x.lineTo(px,py):x.moveTo(px,py)}x.stroke()}}};
// The rest of the map, each with its own look.
Object.assign(OT,{
  southsudan:{bg:['#22140F','#130B08','#0A0504'],glow:'#C0503A',acc:'#EBB04F',acc2:'#3A7CB8',motif:'beads',note:'Dinka beadwork'},
  saudi:     {bg:['#2A1310','#160A08','#0B0504'],glow:'#C24A30',acc:'#EBB75E',acc2:'#F3EADC',motif:'sadu',note:'Al Sadu weave'},
  oman:      {bg:['#102221','#091514','#050B0B'],glow:'#D9A54A',acc:'#E8C47C',acc2:'#C8423A',motif:'forts',note:'Fort battlements'},
  philippines:{bg:['#1E1A10','#110E08','#090704'],glow:'#C9A040',acc:'#EAC462',acc2:'#3E8F86',motif:'banig',note:'Banig mat'},
  laos:      {bg:['#13201B','#0A120F','#050907'],glow:'#5FA37F',acc:'#E6C06A',acc2:'#B0473A',motif:'contour',note:'Bolaven Plateau'},
  srilanka:  {bg:['#2A1218','#16090D','#0B0507'],glow:'#D8607A',acc:'#EFBE5E',acc2:'#3FA08A',motif:'lotus',note:'Kandyan lotus'},
  nepal:     {bg:['#151B2C','#0B0F18','#05070C'],glow:'#4F7FC0',acc:'#EEC160',acc2:'#D0503F',motif:'flags',note:'Prayer flags'},
  taiwan:    {bg:['#121E20','#0A1213','#05090A'],glow:'#5FA0A8',acc:'#E3C276',acc2:'#B84A4A',motif:'clouds',note:'Alishan mist'},
  cuba:      {bg:['#151C2A','#0B0F17','#05070C'],glow:'#3E78B8',acc:'#EDC266',acc2:'#C0503F',motif:'talavera',note:'Cement tiles'},
  dominican: {bg:['#0F1F26','#081216','#04090B'],glow:'#3FA8C8',acc:'#F2C66B',acc2:'#E0604A',motif:'waves',note:'Caribbean waves'},
  haiti:     {bg:['#13201C','#0A120F','#050908'],glow:'#3E78B8',acc:'#E8BE60',acc2:'#C0503A',motif:'contour',note:'Haitian highlands'},
  puertorico:{bg:['#17192C','#0C0D18','#06060C'],glow:'#5F8FC8',acc:'#F0C46A',acc2:'#E07A8A',motif:'talavera',note:'Old San Juan tiles'},
  venezuela: {bg:['#15201A','#0B120E','#050907'],glow:'#E0A33A',acc:'#F2C94C',acc2:'#C0423A',motif:'mochila',note:'Wayuu weave'},
  zambia:    {bg:['#1C2014','#10120B','#080905'],glow:'#5FA33F',acc:'#EBB64E',acc2:'#C0503A',motif:'waxprint',note:'Chitenge print'},
  zimbabwe:  {bg:['#221B12','#130F0A','#0A0805'],glow:'#C69A4E',acc:'#E6BE74',acc2:'#7A8F4E',motif:'huipil',note:'Great Zimbabwe chevrons'},
  cameroon:  {bg:['#121A2C','#0A0E18','#05070C'],glow:'#3E6EB8',acc:'#E6C27A',acc2:'#F3EADC',motif:'kuba',note:'Ndop cloth'},
  ivorycoast:{bg:['#22170E','#130D08','#0A0704'],glow:'#E08A3A',acc:'#F0B95A',acc2:'#3F8F5A',motif:'kente',note:'Baoulé strip cloth'},
  sierraleone:{bg:['#141A2A','#0A0E17','#05070C'],glow:'#4F6FB8',acc:'#E9C06A',acc2:'#5FA37F',motif:'waxprint',note:'Gara tie-dye'},
  madagascar:{bg:['#1E1410','#110B08','#090604'],glow:'#C9703E',acc:'#EBB863',acc2:'#3F8F7A',motif:'kente',note:'Lamba weave'}});
Object.assign(MOTIF,{
  // Al Sadu: bands of triangles and diamonds between stripes.
  // Omani fort walls (Nizwa, Bahla): rows of pointed battlements with a round tower and its arched window.
  forts(x,W,H,T){x.lineWidth=2;for(let r=0,y=120;y<H;r++,y+=260){const a=.08*fadeY(y);x.strokeStyle=hexA(T.acc,a);
      x.beginPath();x.moveTo(0,y);for(let c=0;c<W;c+=40){x.lineTo(c+8,y);x.lineTo(c+20,y-22);x.lineTo(c+32,y);x.lineTo(c+40,y)}x.stroke();
      for(let c=r%2?210:60;c<W+60;c+=300){x.beginPath();x.moveTo(c-40,y+110);x.lineTo(c-40,y-30);for(let i=-40;i<40;i+=20){x.lineTo(i+c+10,y-52);x.lineTo(i+c+20,y-30)}x.lineTo(c+40,y+110);x.stroke();
        x.fillStyle=hexA(T.acc2,a*1.2);x.beginPath();x.moveTo(c-11,y+40);x.lineTo(c-11,y+6);x.arc(c,y+6,11,Math.PI,0);x.lineTo(c+11,y+40);x.closePath();x.fill()}}},
  sadu(x,W,H,T){for(let y=50;y<H;y+=170){const a=.07*fadeY(y);x.fillStyle=hexA(T.acc,a);x.fillRect(0,y-34,W,4);x.fillRect(0,y+30,W,4);
      for(let c=0;c<W;c+=60){x.fillStyle=hexA(T.acc2,a);x.beginPath();x.moveTo(c,y+26);x.lineTo(c+30,y-26);x.lineTo(c+60,y+26);x.closePath();x.fill();x.fillStyle=hexA(T.acc,a);x.beginPath();x.moveTo(c+30,y-8);x.lineTo(c+40,y+4);x.lineTo(c+30,y+16);x.lineTo(c+20,y+4);x.closePath();x.fill()}}},
  // Banig: a diagonal mat weave.
  banig(x,W,H,T){const s=36;for(let r=0;r*s<H+s;r++)for(let c=0;c*s<W+s;c++){if((r+c)%2)continue;const X=c*s,Y=r*s;x.fillStyle=hexA((Math.floor(r/3)+Math.floor(c/3))%2?T.acc:T.acc2,.055*fadeY(Y));
      x.save();x.translate(X,Y);x.rotate(Math.PI/4);x.fillRect(-s*0.35,-s*0.12,s*0.7,s*0.24);x.restore()}},
  // Kandyan lotus: petal rosettes.
  lotus(x,W,H,T){for(let r=0;r*190<H;r++)for(let c=0;c*190<W+190;c++){const X=c*190+(r%2?95:0),Y=r*190+60,a=.07*fadeY(Y);x.strokeStyle=hexA((r+c)%2?T.acc:T.acc2,a);x.lineWidth=2.5;
      for(let p=0;p<8;p++){x.save();x.translate(X,Y);x.rotate(p*Math.PI/4);x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(16,-28,0,-52);x.quadraticCurveTo(-16,-28,0,0);x.stroke();x.restore()}x.beginPath();x.arc(X,Y,8,0,TAU);x.stroke()}},
  // Prayer flags: strings of five colours swinging across.
  flags(x,W,H,T){const cols=['#3E78B8','#F3EADC','#C0503A','#5FA37F','#E9C06A'];for(let k=0;k<12;k++){const y0=60+k*130,a=.09*fadeY(y0);x.strokeStyle=hexA(T.acc,a);x.lineWidth=1.5;x.beginPath();x.moveTo(0,y0);x.quadraticCurveTo(W/2,y0+70,W,y0);x.stroke();
      for(let i=0;i<14;i++){const t=(i+0.5)/14,px=t*W,py=y0+2*(1-t)*t*70*1;x.fillStyle=hexA(cols[i%5],a*1.3);x.fillRect(px-14,py+2,28,34)}}},
  // Alishan mist: rolling cloud scrolls.
  clouds(x,W,H,T){x.lineWidth=3;for(let r=0;r*170<H;r++)for(let c=0;c*240<W+240;c++){const X=c*240+(r%2?120:0),Y=r*170+50;x.strokeStyle=hexA((r+c)%2?T.acc:T.acc2,.07*fadeY(Y));
      x.beginPath();x.arc(X,Y,30,Math.PI,TAU*0.98);x.stroke();x.beginPath();x.arc(X+46,Y+4,22,Math.PI*1.1,TAU*0.95);x.stroke();x.beginPath();x.arc(X-14,Y+2,12,0,Math.PI*1.6);x.stroke();x.beginPath();x.moveTo(X-60,Y+26);x.lineTo(X+80,Y+26);x.stroke()}},
  // Wax print and tie-dye: concentric rings.
  waxprint(x,W,H,T){x.lineWidth=4;for(let r=0;r*160<H;r++)for(let c=0;c*160<W+160;c++){const X=c*160+(r%2?80:0),Y=r*160+40;for(let k=1;k<=4;k++){x.strokeStyle=hexA(k%2?T.acc:T.acc2,.06*fadeY(Y));x.beginPath();x.arc(X,Y,k*15,0,TAU);x.stroke()}}},
  // Strip cloth: woven blocks in narrow strips.
  kente(x,W,H,T){const sw=90,bh=60;for(let c=0;c*sw<W;c++)for(let r=0;r*bh<H;r++){const X=c*sw,Y=r*bh,a=.06*fadeY(Y),k=(r+c*2)%4;
      if(k===0){x.fillStyle=hexA(T.acc,a);x.fillRect(X+6,Y+6,sw-12,bh-12)}else if(k===1){x.fillStyle=hexA(T.acc2,a);for(let i=0;i<4;i++)x.fillRect(X+6,Y+8+i*12,sw-12,5)}else if(k===2){x.fillStyle=hexA(T.acc,a);for(let i=0;i<5;i++)x.fillRect(X+8+i*16,Y+6,6,bh-12)}}}});
// MK scales every pattern: faint over the page, strong in the hero band at the top.
let MK=1;const fadeY=y=>MK*Math.max(0.35,1-y/2200);
// The band along the top: the pattern's colours as a woven strip.
function bcBand(x,W,T){const cols=[T.acc,T.acc2,T.glow];const h=14;for(let c=0,i=0;c<W;c+=28,i++){x.fillStyle=hexA(cols[i%3],.85);x.fillRect(c,0,28,h)}
  x.fillStyle=hexA('#000000',.25);for(let c=0;c<W;c+=28){x.beginPath();x.moveTo(c,h);x.lineTo(c+14,0);x.lineTo(c+28,h);x.closePath();x.fill()}}
// A passport-style stamp: the country on the arc, a growing region beneath, the bean in the middle.
// Shorter forms for names too long for the stamp's ring, tried after the full name. ':sub' entries are for the region.
const STAMP_SHORT={dominican:'Dominican Rep.',png:'Papua N.G.','jamaica:sub':'Blue Mtns','laos:sub':'Bolaven','cuba:sub':'S. Maestra',
  car:'C. African Rep.',congo:'Rep. of Congo',eqguinea:'Eq. Guinea',saotome:'São Tomé',uae:'UAE',trinidad:'Trinidad',solomon:'Solomon Is.'};
const STAMP_ARC=2.5,STAMP_MIN=15;
// The names to try: the full name, a set short form, then the name with its last words dropped.
// A shortened name never ends on a small word ("São Tomé and").
function stampNames(t,short){const w=t.split(' '),out=[t];if(short)out.push(short);for(let n=w.length-1;n>0;n--)if(!/^(and|of|the|de|da|del)$/i.test(w[n-1]))out.push(w.slice(0,n).join(' '));return out}
// The first name that fits the arc at the largest size and spacing; failing that, the shortest name, squeezed to fit.
function stampFit(x,names,r){let f;
  for(const t0 of names){const t=t0.toUpperCase();for(let sz=19;sz>=STAMP_MIN;sz--)for(const sp of [4,3,2]){
    x.font='800 '+sz+'px '+BC.D;x.letterSpacing='0px';const a=[...t].reduce((s,ch)=>s+x.measureText(ch).width+sp,0)/r;
    f={t,font:x.font,sp,a};if(a<=STAMP_ARC)return f}}
  const n=f.t.length;f.sp-=(f.a-STAMP_ARC)*r/n;f.a=STAMP_ARC;return f}
// A globe: the outline, the equator and two tropics, and three meridians (the blend stamp's centre).
function bcGlobe(x,cx,cy,r,col){x.save();x.translate(cx,cy);x.strokeStyle=col;x.lineWidth=3;x.beginPath();x.arc(0,0,r,0,TAU);x.stroke();x.lineWidth=2;
  for(const y of [-.5,0,.5]){const w=Math.sqrt(1-y*y)*r;x.beginPath();x.moveTo(-w,y*r);x.lineTo(w,y*r);x.stroke()}
  for(const k of [.35,.75]){x.beginPath();x.ellipse(0,0,r*k,r,0,0,TAU);x.stroke()}x.beginPath();x.moveTo(0,-r);x.lineTo(0,r);x.stroke();x.restore()}
function bcStamp(x,cx,cy,T){const R=92;x.save();x.translate(cx,cy);x.rotate(-0.16);
  x.strokeStyle=hexA(T.acc,.85);x.lineWidth=3;x.beginPath();x.arc(0,0,R,0,TAU);x.stroke();x.lineWidth=1.5;x.beginPath();x.arc(0,0,R-12,0,TAU);x.stroke();
  // Letters set along the ring: reading left to right over the top, and left to right along the bottom. Each name is fitted to
  // its half of the ring, clear of the side dots: smaller type and tighter spacing first, then a shorter form of the name.
  const r=R-28,fit=t=>stampFit(x,t,r);
  const arcText=(f,top)=>{x.font=f.font;x.fillStyle=hexA(T.acc,.95);x.textAlign='center';x.textBaseline='middle';
    const ws=[...f.t].map(ch=>x.measureText(ch).width+f.sp);let a=top?-Math.PI/2-f.a/2:Math.PI/2+f.a/2;
    [...f.t].forEach((ch,i)=>{const h=ws[i]/2/r;a+=top?h:-h;x.save();x.rotate(a);x.translate(r,0);x.rotate(top?Math.PI/2:-Math.PI/2);x.fillText(ch,0,0);x.restore();a+=top?h:-h})};
  arcText(fit(stampNames(T.name,STAMP_SHORT[T.key])),true);if(T.sub)arcText(fit(stampNames(T.sub,STAMP_SHORT[T.key+':sub'])),false);
  if(T.key==='blend'||T.key==='passport')bcGlobe(x,0,0,38,hexA(T.acc,.95));else bcBean(x,0,0,40,hexA(T.acc,.95),T.bg[0]);x.fillStyle=hexA(T.acc,.95);for(const s of [-1,1]){x.beginPath();x.arc(s*(R-28),0,3,0,TAU);x.fill()}x.restore();x.textAlign='left';x.textBaseline='alphabetic'}

/* Draw a card. m: {kicker, date, photo (an image), title, by, sub, rating {kind,v,word}, pills [[text,main]], tiles [[label,value]],
   grind {g,c,line}, cup {r,vt,vs}, text [{label,body}], steps [], expect {label,items,bar}, quote {label,text}, footer} */
// One full-height drawing surface, reused for every card: a fresh 1080 × 4400 canvas each time is a lot of memory on a phone.
let BC_CV=null;
function bcDraw(m){const W=BC.W,P=BC.PAD,IW=W-2*P;BC.BRK=[];if(!BC_CV){BC_CV=document.createElement('canvas');BC_CV.width=W;BC_CV.height=4400}
  // A card that needs more room (a large gallery) gets a taller canvas; every other card draws on the usual one.
  // Drawn at one and a half times the size (1620 px wide: sharp on any phone, and about what messaging apps keep), a
  // very tall gallery a little less to keep memory in hand;
  // everything is laid out in the card's own 1080-wide units and scaled once here.
  // A card that knows its height draws on a canvas just that tall (the background is most of the drawing work).
  const H0=m.minH?Math.ceil(m.minH)+700:4400,S=BC.S=Math.min((m.style||CARD_STYLE).pdf?1080/W:1620/W,Math.sqrt(26e6/(W*H0)));
  // Recording (see bcRec): the same drawing, written down to be painted in the background instead of on this canvas.
  let c,x;if(m.rec){c={width:Math.round(W*S),height:Math.round(H0*S),rec:true};x=bcRec(c)}
  else{if(BC_CV.width!==Math.round(W*S)||BC_CV.height!==Math.round(H0*S)){BC_CV.width=Math.round(W*S);BC_CV.height=Math.round(H0*S)}c=BC_CV;x=c.getContext('2d')}
  x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.clearRect(0,0,c.width,c.height);x.setTransform(S,0,0,S,0,0);x.imageSmoothingQuality='high';
  BC.F=getComputedStyle(document.body).fontFamily;
  // The origin's look (or the house espresso and honey): its accent colours are used throughout the card.
  const T=cardStyle(m.theme||OT.house,m.style||CARD_STYLE);
  // A card in the app's flat look (plain) has one flat colour behind it, no pattern or band.
  // Every card in the app's flat look: one flat colour behind it, no pattern or band (the header draws its own band).
  x.fillStyle=T.bg[1];x.fillRect(0,0,W,H0);
  if(BC.SS&&BC.SS.dust){x.save();x.globalAlpha=BC.LIGHT?.5:.35;x.fillStyle=x.createPattern(BC.SS.dust,'repeat');x.fillRect(0,0,W,H0);x.restore()}
  x.textBaseline='alphabetic';x.textAlign='left';
  bcCheck(x,W,T,H0);
  return m.draw?m.draw(x,c,T):bcBody(x,c,m,T)}
// The background: the palette's deep tones, a soft glow, the origin's pattern (bold in the hero band, faint below), a faint
// bean watermark and a very fine grain. Text never sits on it directly where it is busy: see bcBody.
// A layer to paint and then draw into the card (the hero band): recorded with the card when the card is recorded, so
// the worker paints it; for the small copy the card's contrast check reads, painted small (bcK) like the rest of it.
function bcLayer(x,w,h){if(x.bcRecLayer)return x.bcRecLayer(w,h);const k=Math.min(1,x.bcK||1),cv=document.createElement('canvas');cv.width=Math.max(1,Math.ceil(w*k));cv.height=Math.max(1,Math.ceil(h*k));
  return{cv,k,getContext:()=>cv.getContext('2d')}}
function bcBG(x,W,H,T){const c={height:H};
  const bg=x.createLinearGradient(0,0,0,c.height);bg.addColorStop(0,T.bg[0]);bg.addColorStop(0.45,T.bg[1]);bg.addColorStop(1,T.bg[2]);x.fillStyle=bg;x.fillRect(0,0,W,c.height);
  const gl=x.createRadialGradient(W*0.95,-60,10,W*0.95,-60,W*1.05);gl.addColorStop(0,hexA(T.glow,.30));gl.addColorStop(1,hexA(T.glow,0));x.fillStyle=gl;x.fillRect(0,0,W,1300);
  // On paper a pattern needs more ink to show as much as it does on a dark card.
  const MP=BC.LIGHT?1.7:1;
  if(T.motif&&MOTIF[T.motif]){x.save();MK=MP;MOTIF[T.motif](x,W,c.height,T);x.restore();
    // The hero band: the pattern bold across the top, fading into the card.
    // Drawn on its own layer and faded out at the bottom, so it melts into the card below with no edge.
    const HB=520,hb=bcLayer(x,W,HB),hx=hb.getContext('2d');hx.scale(hb.k,hb.k);MK=5.5*MP;MOTIF[T.motif](hx,W,HB,T);MK=1;
    const fd=hx.createLinearGradient(0,0,0,HB),hf=BC.LIGHT?[.94,.9]:[.8,.72];fd.addColorStop(0,hexA(T.bg[0],hf[0]));fd.addColorStop(0.18,hexA(T.bg[0],hf[1]));fd.addColorStop(0.3,hexA(T.bg[0],.18));fd.addColorStop(0.62,hexA(T.bg[0],.55));fd.addColorStop(1,hexA(T.bg[0],.75));hx.fillStyle=fd;hx.fillRect(0,0,W,HB);
    const mk=hx.createLinearGradient(0,0,0,HB);mk.addColorStop(0,'#000');mk.addColorStop(0.62,'#000');mk.addColorStop(1,'rgba(0,0,0,0)');hx.globalCompositeOperation='destination-in';hx.fillStyle=mk;hx.fillRect(0,0,W,HB);
    x.drawImage(hb.cv,0,0,W,HB)}
  const gl2=x.createRadialGradient(-120,1100,10,-120,1100,760);gl2.addColorStop(0,hexA(T.acc2,BC.LIGHT?.08:.16));gl2.addColorStop(1,hexA(T.acc2,0));x.fillStyle=gl2;x.fillRect(0,0,W,2000);
  if(!T.motif){x.save();x.globalAlpha=0.05;bcBean(x,W-150,250,420,BC.HONEY,T.bg[0]);x.restore()}
  // The grain: one 7 × 14 tile of dots, repeated, rather than a hundred thousand single-pixel squares.
  {const g=document.createElement('canvas');g.width=7;g.height=14;const gc=g.getContext('2d');gc.fillStyle=BC.LIGHT?'rgba(60,36,20,.03)':'rgba(255,255,255,.022)';gc.fillRect(0,0,1,1);gc.fillRect(3.5,7,1,1);
   x.fillStyle=x.createPattern(g,'repeat');x.fillRect(0,0,W,c.height)}
  // A soft shade on the left of the hero band, where the title and credit sit.
  // An oval with soft edges all round, so it leaves no line where it ends.
  if(T.motif){x.save();x.translate(W*0.12,300);x.scale(1,0.3);const sc=x.createRadialGradient(0,0,0,0,0,W*0.85);sc.addColorStop(0,hexA(T.bg[0],.66));sc.addColorStop(0.55,hexA(T.bg[0],.4));sc.addColorStop(1,hexA(T.bg[0],0));x.fillStyle=sc;x.fillRect(-W,-W*1.2,W*3,W*2.4);x.restore()}}
// The card checks itself: the accent is measured against the background actually drawn under the header, the title and
// the body (glow and pattern included), and stepped further from it if any of them falls short.
// It reads a small copy of the card (a quarter of the size) rather than the card itself: reading pixels back from a
// full-size canvas is slow on phones, and the background it measures is smooth enough to survive the shrink.
// The background is painted again, small, for this: copying the full-size card down to read it was most of a card's
// drawing time on a phone.
// Each pixel's brightness comes from a table (no colour strings), and the result is kept for each look and height:
// the share sheet draws the same look more than once (the preview, the other look ahead, the PDF's), and this check
// was most of a card's work on the page.
const BC_LIN=(()=>{const t=new Float32Array(256);for(let v=0;v<256;v++){const c=v/255;t[v]=c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4)}return t})();
const BC_CHK=new Map();
function bcCheck(x,W,T,Hbg){const key=JSON.stringify([T.bg,T.glow,T.acc,T.acc2,T.motif||'',BC.LIGHT,BC.HONEY,Hbg,W]);
  if(BC_CHK.has(key)){BC.HONEY=T.acc=BC_CHK.get(key);return}
  const P=BC.PAD,K=6,H0=2400,sm=document.createElement('canvas');sm.width=Math.ceil(W/K);sm.height=Math.ceil(H0/K);
  const sx=sm.getContext('2d',{willReadFrequently:true});sx.scale(1/K,1/K);sx.bcK=1/K;bcBG(sx,W,Hbg,T);if(T.motif)bcBand(sx,W,T);const all=sx.getImageData(0,0,sm.width,sm.height).data;
  const worst=(y0,y1,x0,x1)=>{const ys=Math.floor(y0/K),ye=Math.min(sm.height,Math.ceil(y1/K)),xs=Math.floor(x0/K),xe=Math.min(sm.width,Math.ceil(x1/K)),n=Math.max(0,ye-ys)*Math.max(0,xe-xs);if(!n)return null;
    const lum=new Float32Array(n),at=new Int32Array(n);let k=0;
    for(let yy=ys;yy<ye;yy++)for(let xx=xs;xx<xe;xx++){const i=(yy*sm.width+xx)*4;lum[k]=0.2126*BC_LIN[all[i]]+0.7152*BC_LIN[all[i+1]]+0.0722*BC_LIN[all[i+2]];at[k++]=i}
    const q=Float32Array.from(lum).sort()[Math.floor(n*(BC.LIGHT?0.03:0.97))],j=at[lum.indexOf(q)];return hexOf([all[j],all[j+1],all[j+2]])};
  const zs=[worst(70,112,P,W-P),worst(150,330,P,W-300),worst(330,470,P,W-P),worst(900,Math.min(2400,Hbg),P,W-P)].filter(Boolean);
  BC.HONEY=T.acc=ensureC(BC.HONEY,zs,BC.LIGHT?4.8:5.2,BC.LIGHT?'#1A0E08':'#FFFFFF');
  if(BC_CHK.size>60)BC_CHK.clear();BC_CHK.set(key,BC.HONEY)}
function bcBody(x,c,m,T){const W=BC.W,P=BC.PAD,IW=W-2*P;
  // The top, as every card's: the photo of the bag, the origin's stamp or the bean on its plate, the label and date as a
  // tag, the title, who made it, the rating; then the pills, centred.
  let y=bcHeroCard(x,{pic:m.photo?{img:m.photo,badge:BC.BREWIMG?{img:BC.BREWIMG}:null}:BC.BREWIMG?{draw:(x,cx,cy,R)=>{x.beginPath();x.arc(cx,cy,R,0,TAU);x.fillStyle=bcTint('#F1E2CE',.2);x.fill();x.drawImage(BC.BREWIMG,cx-R*.78,cy-R*.78,R*1.56,R*1.56)}}:(T.key&&!m.origin?{stamp:T,badge:m.hflag?{flag:m.hflag}:null}:null),origin:m.origin,tag:[m.kicker||'The Brew Bench',m.date].filter(Boolean).join('  ·  '),title:m.title,sub:[m.by,m.sub,...(m.pills||[]).map(p=>p[0])].filter(Boolean).join('  ·  '),stats:m.heroStats||null,rating:m.rating&&m.rating.v?m.rating.v:0});
  y+=50;
  // The spec sheet: the coffee on one row, the numbers on the next, in one panel divided by fine lines.
  // A figure that isn't known isn't shown: a bar of dashes reads as broken.
  if(m.tiles)m.tiles=m.tiles.filter(([,v])=>v&&v!=='–');
  const SS=BC.SS||{feat:'#3A2418'},CR=BC.CR,HN=BC.HN,D=BC.D,F=BC.F,PAPER=BC.CR2,INK='#2A1A0E',BG=T.bg[1];
  const tv=k=>{const t=(m.tiles||[]).find(([kk])=>String(kk).toLowerCase()===k);return t&&t[1]&&t[1]!=='–'?t[1]:null};
  const lead=(x0,y0,x1,y1)=>{x.save();x.setLineDash([3,7]);x.lineWidth=2.5;x.lineCap='round';x.strokeStyle='rgba(226,184,102,.7)';x.beginPath();x.moveTo(x0,y0);x.lineTo(x1,y1);x.stroke();x.restore();x.beginPath();x.arc(x1,y1,7,0,TAU);x.fillStyle=HN;x.fill()};
  // ---- Your cup: one deep card, everything on a three-column grid. The numbers large, the coffee under them, the ratio on
  // its scale from strong to light, the grind on its scale from fine to coarse.
  const isBrew=tv('coffee')&&tv('water');
  if(isBrew){const hasG=m.grind&&GRINDERS[m.grind.g],cof=(m.coffee||[]).filter(([k,v])=>v&&v!=='–'&&!/beans/i.test(k)).slice(0,3),rv=parseFloat(String(tv('ratio')||'').replace(/^1:/,''));
    const bn=m.bean&&m.bean.name&&m.bean.name!==m.title?m.bean:null;
    const H=40+(bn?180:0)+196+(cof.length?40+110:0)+(isFinite(rv)?40+200:0)+(hasG?40+200:0)+30;bcStage(x,36,y,W-72,H,48,false);
    const gx=P+12,gw=IW-24,cw=gw/3;let ty=y+40;
    const hair=yy=>{x.fillStyle='rgba(255,248,238,.12)';x.fillRect(gx,yy,gw,2)};
    // Each figure centred in its column; the three big ones with their icon on a disc above (as the app's brew tiles).
    const cell=(i,k,v,big,ic,dc)=>{const X=gx+i*cw+cw/2;if(i){x.fillStyle='rgba(255,248,238,.12)';x.fillRect(gx+i*cw,ty+10,2,big?166:80)}x.textAlign='center';
      if(big){if(ic)bcDisc(x,X,ty+30,30,dc,ic);let fs=62;x.font='800 '+fs+'px '+D;while(x.measureText(v).width>cw-30&&fs>22){fs-=2;x.font='800 '+fs+'px '+D}x.fillStyle=CR;x.fillText(v,X,ty+124);
        x.font='700 24px '+F;x.fillStyle='rgba(255,248,238,.7)';x.fillText(k,X,ty+160)}
      else bcFig(x,X,ty+30,cw,k,v,{lc:'rgba(255,248,238,.65)',vc:CR,gap:46,pad:30,min:22})
      x.textAlign='left'};
    // The coffee the brew used: its photo (or a latte) on a plate, its name, and its roaster and origin with the flag.
    if(bn){const pr=50,cx=gx+pr+8,cy=ty+pr+6;bcPlate(x,cx,cy,pr,BC.BEANPIC,bn.origin);const tx=cx+pr+30,tw=gx+gw-tx;
      x.font='700 22px '+F;x.fillStyle='rgba(255,248,238,.65)';x.fillText('Beans',tx,cy-38);
      let fs=40;x.font='800 '+fs+'px '+D;while(x.measureText(bn.name).width>tw&&fs>26){fs-=2;x.font='800 '+fs+'px '+D}x.fillStyle=CR;x.fillText(bcWrap(x,bn.name,tw,1)[0],tx,cy+8);
      const fl=BC.BEANFLAG,ln=[bn.roaster,bn.origin&&bn.origin!=='blend'?originName(bn.origin):''].filter(Boolean).join('  ·  ');
      if(ln){x.font='600 24px '+F;x.fillStyle=HN;let lx=tx;if(fl){x.save();bcRound(x,tx,cy+24,36,27,5);x.clip();x.drawImage(fl,tx,cy+24,36,27);x.restore();lx+=48}x.fillText(bcWrap(x,ln,tw-(lx-tx),1)[0],lx,cy+46)}
      ty+=140;hair(ty);ty+=40}
    [['Coffee',tv('coffee'),'bean',BC.HN],['Water',tv('water'),'drop','#8EC5E8'],['Temp',tv('temp')||'–','thermo','#E8955A']].forEach(([k,v,ic,dc],i)=>cell(i,k,v,true,ic,dc));ty+=196;
    if(cof.length){hair(ty);ty+=40;cof.forEach(([k,v],i)=>cell(i,bcCap(k),v,false));ty+=110}
    // A scale: a track, its ticks and labels, the value marked with a pill above.
    const scale=(lab,val,sub,fr,ticks,l0,l1,grad)=>{hair(ty);ty+=40;x.font='700 22px '+F;x.fillStyle='rgba(255,248,238,.65)';x.fillText(lab,gx,ty+30);
      x.font='800 52px '+D;x.fillStyle=CR;x.fillText(val,gx,ty+90);const vw=x.measureText(val).width;if(sub){x.font='600 24px '+F;x.fillStyle=HN;x.fillText(sub,gx+vw+18,ty+88)}
      const sy=ty+140,sx=gx,sw=gw;const g=x.createLinearGradient(sx,0,sx+sw,0);g.addColorStop(0,grad[0]);g.addColorStop(1,grad[1]);bcRound(x,sx,sy,sw,10,5);x.fillStyle=g;x.fill();
      ticks.forEach(([t,l])=>{const tx=sx+sw*t;x.fillStyle='rgba(255,248,238,.35)';x.fillRect(tx-1,sy+16,2,10);if(l){x.textAlign=t<=0?'left':t>=1?'right':'center';x.font='600 18px '+F;x.fillStyle='rgba(255,248,238,.55)';x.fillText(l,tx,sy+48);x.textAlign='left'}});
      const mx=sx+sw*clamp(fr,0,1);x.beginPath();x.arc(mx,sy+5,15,0,TAU);x.fillStyle=CR;x.fill();x.lineWidth=5;x.strokeStyle=HN;x.stroke();
      x.font='600 19px '+F;x.fillStyle='rgba(255,248,238,.55)';x.textAlign='right';x.fillText(l1,sx+sw,ty+30);x.textAlign='left';x.fillText(l0,sx+sw-x.measureText(l1).width-x.measureText(l0+'   →   ').width,ty+30);x.fillText('   →   ',sx+sw-x.measureText(l1+'   →   ').width,ty+30);ty+=200};
    if(isFinite(rv))scale('Ratio',tv('ratio'),typeof lsWord==='function'?lsWord(rv):'',(rv-12)/7,[12,13,14,15,16,17,18,19].map(v=>[(v-12)/7,'1:'+v]),'Stronger','Lighter',['#7A4524','#F1CFA2']);
    if(hasG){const G=GRINDERS[m.grind.g],st=m.grind.c,lo=G.min||0,hi=G.max||100,dv=dial(m.grind.g,st);
      scale('Grind',dv,[G.fmt==='rot'?Math.round(st)+' clicks':'',G.name].filter(Boolean).join('  ·  '),(st-lo)/((hi-lo)||1),Array.from({length:11},(_,i)=>[i/10,'']),'Fine','Coarse',['rgba(255,248,238,.14)','rgba(255,248,238,.4)'])}
    y+=H+28;bcBrk(y-14)}
  else if(m.tiles&&m.tiles.length){const r=m.tiles.filter(([,v])=>v&&v!=='–'),hasJ=r.some(([k])=>/roasted|tried/i.test(k));
    if(hasJ){// The bag's journey: where it grew, when it was roasted, when you tried it, the days between on the line.
      const H=250;bcStage(x,36,y,W-72,H,44,false);const ly=y+108,n=r.length,xs=r.map((_,i)=>P+120+i*(IW-240)/Math.max(1,n-1));
      x.fillStyle='rgba(255,248,238,.18)';x.fillRect(xs[0],ly-2,xs[n-1]-xs[0],4);
      const dd=(a,b)=>{const t=Date.parse(a),u=Date.parse(b);return isFinite(t)&&isFinite(u)?Math.round((u-t)/864e5):null},iR=r.findIndex(([k])=>/roasted/i.test(k)),iT=r.findIndex(([k])=>/tried/i.test(k));
      if(iR>=0&&iT>=0){const dn=dd(r[iR][1],r[iT][1]);if(dn!=null&&dn>=0){const mx=(xs[iR]+xs[iT])/2;x.font='700 22px '+F;const t=dn+' days resting',tw=x.measureText(t).width+28;bcRound(x,mx-tw/2,ly-56,tw,36,18);x.fillStyle='rgba(255,248,238,.12)';x.fill();x.fillStyle=CR;x.textAlign='center';x.fillText(t,mx,ly-31);x.textAlign='left'}}
      r.forEach(([k,v],i)=>{const X=xs[i];x.beginPath();x.arc(X,ly,18,0,TAU);x.fillStyle=HN;x.fill();x.beginPath();x.arc(X,ly,8,0,TAU);x.fillStyle=SS.feat;x.fill();
        x.textAlign='center';const ax=X;x.font='700 24px '+F;x.fillStyle='rgba(255,248,238,.7)';x.fillText(bcCap(k),ax,ly+56);x.font='800 32px '+D;x.fillStyle=CR;x.fillText(v,ax,ly+96);x.textAlign='left'});
      y+=H+28}
    else{// The figures there are as the app's tiles: centred on one panel, each with its icon on a disc, the number large
      // and what it is under it; then, when known, the coffee (origin, variety, process, roast) on a row under them.
      const IC={coffee:['bean',BC.HN],water:['drop','#8EC5E8'],temp:['thermo','#E8955A'],ratio:['scale','#C9823F'],origin:['globe','#A8D98F'],variety:['leaf','#8FCB9B'],process:['cherry','#D9705A'],roast:['flame','#C9823F']},cof=(m.coffee||[]).filter(([k,v])=>v&&v!=='–'&&!/beans/i.test(k)).slice(0,3);
      const n=r.length,tw=Math.min(240,(IW-24-16*(n-1))/n),th=210,H=40+th+(cof.length?40+110:0)+30;bcStage(x,36,y,W-72,H,48,false);
      let X0=(W-(tw*n+16*(n-1)))/2;r.forEach(([k,v],i)=>{const X=X0+i*(tw+16),cx=X+tw/2,ty=y+40,ic=IC[String(k).toLowerCase()]||['bean',BC.HN];
        bcRound(x,X,ty,tw,th,28);x.fillStyle='rgba(255,248,238,.08)';x.fill();bcDisc(x,cx,ty+56,32,ic[1],ic[0]);
        x.textAlign='center';let fs=58;x.font='800 '+fs+'px '+D;while(x.measureText(v).width>tw-24&&fs>26){fs-=2;x.font='800 '+fs+'px '+D}x.fillStyle=BC.CR;x.fillText(v,cx,ty+150);
        x.font='700 24px '+F;x.fillStyle='rgba(255,248,238,.7)';x.fillText(bcCap(k),cx,ty+186);x.textAlign='left'});
      if(cof.length){let ty=y+40+th+40;const gx=P+12,gw=IW-24,cw=gw/cof.length;x.fillStyle='rgba(255,248,238,.12)';x.fillRect(gx,ty-20,gw,2);
        cof.forEach(([k,v],i)=>{const cx=gx+i*cw+cw/2;if(i){x.fillStyle='rgba(255,248,238,.12)';x.fillRect(gx+i*cw,ty+4,2,80)}x.textAlign='center';x.font='700 22px '+F;x.fillStyle='rgba(255,248,238,.65)';x.fillText(bcCap(k),cx,ty+30);
          let fs=34;x.font='800 '+fs+'px '+D;while(x.measureText(v).width>cw-24&&fs>22){fs-=2;x.font='800 '+fs+'px '+D}x.fillStyle=BC.CR;x.fillText(v,cx,ty+76);x.textAlign='left'})}
      y+=H+28;bcBrk(y-14)}}
  // ---- The taste, on the brewing compass.
  if(m.taste&&{sour:1,good:1,bitter:1,weak:1,strong:1}[m.taste]){const h=330,cx=W/2,cy=y+h/2;bcPane(x,P,y,IW,h,34,typeof FTASTE_C!=='undefined'?FTASTE_C[m.taste]:null);
    x.save();x.setLineDash([8,8]);x.lineWidth=2;x.strokeStyle=bcI(.2);x.beginPath();x.moveTo(P+60,cy);x.lineTo(W-P-60,cy);x.moveTo(cx,y+40);x.lineTo(cx,y+h-40);x.stroke();x.restore();
    const PT={weak:[cx,y+52,'Weak'],strong:[cx,y+h-52,'Strong'],sour:[P+120,cy,'Sour'],bitter:[W-P-120,cy,'Bitter'],good:[cx,cy,'Balanced']};
    for(const [k,[px,py,l]] of Object.entries(PT)){const on=k===m.taste;x.font='700 '+(on?28:24)+'px '+F;const pw=x.measureText(l).width+(on?66:50),ph=on?56:46;
      bcRound(x,px-pw/2,py-ph/2,pw,ph,ph/2);x.fillStyle=on?(BC.LIGHT?'#2A1A0E':CR):bcI(.08);x.fill();if(on){x.lineWidth=5;x.strokeStyle=HN;x.stroke()}
      x.beginPath();x.arc(px-pw/2+(on?26:20),py,on?9:7,0,TAU);x.fillStyle=on?HN:bcI(.3);x.fill();x.fillStyle=on?(BC.LIGHT?CR:'#2A1A0E'):BC.INK;x.fillText(l,px-pw/2+(on?44:34),py+(on?10:8))}
    y+=h+16;if(typeof LTIP!=='undefined'&&LTIP[m.taste]){x.font='600 27px '+F;x.fillStyle=BC.INK;const ls=bcWrap(x,LTIP[m.taste],IW-20,2);ls.forEach((l,j)=>x.fillText(l,P+10,y+30+j*38));y+=30+ls.length*38}y+=24}
  // ---- The predicted cup on its saucer: its traits written round the rim, the verdict above, how it extracted on an arc below.
  if(m.cup){const r=m.cup.r,TR=[['Sweetness',r.sweet,'#D9894A'],['Acidity',r.acid,'#D4A72C'],['Body',r.body,'#B07A56'],['Clarity',r.clarity,'#4E9C97'],['Bitterness',r.bitter,'#B5533C']];
    y+=50;bcLabel(x,'Predicted cup',P,y);y+=60;x.textAlign='center';x.font='800 56px '+D;x.fillStyle=BC.INK;x.fillText(m.cup.vt,W/2,y);
    x.font='500 27px '+F;x.fillStyle=BC.MUTED;const vl=bcWrap(x,m.cup.vs||'',IW-80,2);vl.forEach((l,j)=>x.fillText(l,W/2,y+44+j*36));y+=44+vl.length*36+20;x.textAlign='left';
    const cx=W/2,SR=330,cy=y+SR+10,CRr=150;x.save();x.beginPath();x.arc(cx,cy,SR,0,TAU);x.fillStyle=PAPER;x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=50;x.shadowOffsetY=20;x.fill();x.restore();
    x.beginPath();x.arc(cx,cy,SR-26,0,TAU);x.lineWidth=2;x.strokeStyle='rgba(122,74,46,.18)';x.stroke();x.beginPath();x.arc(cx,cy,CRr*1.3+14,0,TAU);x.strokeStyle='rgba(122,74,46,.14)';x.stroke();
    bcCup2(x,TR,r,cx,cy,CRr);
    TR.forEach(([n,v,c],i)=>{const a=-Math.PI/2+i*TAU/TR.length,rr=CRr*1.3+70,lx=cx+Math.cos(a)*rr,ly=cy+Math.sin(a)*rr;x.textAlign='center';
      x.font='800 34px '+D;x.fillStyle=c;x.fillText(v.toFixed(1),lx,ly+4);x.font='700 19px '+F;x.fillStyle='rgba(42,26,14,.75)';x.fillText(n,lx,ly+30)});x.textAlign='left';
    // The extraction arc under the saucer.
    const a0=Math.PI*.78,a1=Math.PI*.22,AR=SR+40;x.save();x.lineCap='round';const N=40;for(let i=0;i<N;i++){const t=i/N,aa=a0-(a0-a1)*t,ab=a0-(a0-a1)*(i+1)/N;x.beginPath();x.arc(cx,cy,AR,aa,ab,true);x.lineWidth=12;x.strokeStyle=mixHex(BC.CR==='#FFF8EE'?'#D9B35A':BC.HN,'#1E120B',t);x.stroke()}x.restore();
    const ft=(clamp(r.D,-2.5,2.5)+2.5)/5,am=a0-(a0-a1)*ft;x.beginPath();x.arc(cx+Math.cos(am)*AR,cy+Math.sin(am)*AR,18,0,TAU);x.fillStyle=CR;x.fill();x.lineWidth=5;x.strokeStyle=BC.HONEY;x.stroke();
    x.font='600 21px '+F;x.fillStyle=BC.MUTED;x.textAlign='center';x.fillText('Under',cx+Math.cos(a0)*(AR+44),cy+Math.sin(a0)*(AR+44));x.fillText('Over',cx+Math.cos(a1)*(AR+44),cy+Math.sin(a1)*(AR+44));x.fillText('Sweet spot',cx,cy+AR+52);x.textAlign='left';
    y=cy+AR+80;bcBrk(y)}
  // ---- Words to keep, as a pull quote: a honey bar and the words large.
  for(const tb of m.text||[]){if(!tb.body)continue;y+=40;x.font='600 34px '+D;const lines=bcSentences(x,tb.body,IW-60,8);x.fillStyle=BC.HONEY;bcRound(x,P,y,8,34+lines.length*46,4);x.fill();
    x.font='700 22px '+F;x.fillStyle=BC.HONEY;x.fillText(bcCap(tb.label),P+36,y+22);x.font='600 34px '+D;x.fillStyle=BC.INK;lines.forEach((l,j)=>x.fillText(l,P+36,y+70+j*46));y+=34+lines.length*46+36}
  // ---- The pours: a row each on one card, the time, what to do, and on the right the water in so far with its bar.
  const steps=m.steps||[];
  if(steps.length){const ev=parseSteps(steps),tot=clockTotal(steps,ev);let acc=0;const rows=[];
    steps.forEach((s,i)=>{const mm=/^(\d+:\d\d)\s*(.*)$/.exec(s),e=ev[i],t=mm?mm[1]:e&&e.e?'~'+mmss(e.t):'',d=bcCap(mm?mm[2]:s),to=/to\s+(\d+)\s*g/i.exec(s),g=/(\d+)\s*g\b/i.exec(s);
      const pour=!!(to||(g&&/pour|bloom|add|fill/i.test(s)));if(pour)acc=to?+to[1]:acc+ +g[1];rows.push({t,d,g:pour?acc:null})});
    const gm=Math.max(1,...rows.map(r=>r.g||0)),np=rows.filter(r=>r.g!=null).length;
    y+=50;bcLabel(x,'The pours',P,y);x.font='600 23px '+F;x.fillStyle=BC.MUTED;x.textAlign='right';x.fillText([np?gm+' g in '+np+' pour'+(np===1?'':'s'):'',tot>0?'done by '+mmss(tot):''].filter(Boolean).join('  ·  '),W-P,y);x.textAlign='left';y+=26;
    // Each step in full, on as many lines as it takes (#531); one that pours no water has the whole width.
    const LH=35,show=rows.slice(0,12),lx=P+(show.some(r=>r.t)?122:42),tx=lx+28,bx=W-P-230;x.font='500 27px '+F;let H=12;
    for(const r of show){r.l=bcWrap(x,r.d,(r.g!=null?bx-30:W-P-28)-tx,9);r.h=Math.max(88,r.l.length*LH+34);r.y=H+r.h/2;H+=r.h}H+=12;bcPane(x,P,y,IW,H,34);
    x.fillStyle=bcA(.3);x.fillRect(lx,y+show[0].y,2,show[show.length-1].y-show[0].y);
    show.forEach((r,i)=>{const cy=y+r.y;if(i){x.fillStyle=bcI(.07);x.fillRect(tx,cy-r.h/2,W-P-28-tx,1.5)}
      x.font='800 26px '+D;x.fillStyle=BC.HONEY;x.fillText(r.t||'',P+28,cy+9);
      x.beginPath();x.arc(lx+1,cy,r.g!=null?9:7,0,TAU);x.fillStyle=r.g!=null?BC.HONEY:T.bg[1];x.fill();if(r.g==null){x.lineWidth=3;x.strokeStyle=BC.HONEY;x.stroke()}
      x.font='500 27px '+F;x.fillStyle=BC.INK;r.l.forEach((l,j)=>x.fillText(l,tx,cy+9+(j-(r.l.length-1)/2)*LH));
      if(r.g!=null){x.font='800 26px '+D;x.fillStyle=BC.INK;x.textAlign='right';x.fillText(r.g+' g',W-P-28,cy-4);x.textAlign='left';
        const bw=170,bX=W-P-28-bw;bcRound(x,bX,cy+12,bw,8,4);x.fillStyle=bcI(.1);x.fill();bcRound(x,bX,cy+12,Math.max(8,bw*r.g/gm),8,4);x.fillStyle=BC.HONEY;x.fill()}});
    y+=H;if(rows.length>show.length){y+=40;x.font='500 23px '+F;x.fillStyle=BC.MUTED;x.fillText('+ '+(rows.length-show.length)+' more in the app',P+24,y)}}
  // ---- Notes as bubbles in their family's colours, the stronger ones larger.
  if(m.expect&&m.expect.items.length){y+=50;bcLabel(x,m.expect.label,P,y);y+=36;y=bcBubbles(x,m.expect.items,y);bcBrk(y)}
  // ---- Your latest cups, seen from above: each a cup on its saucer, its rating in the crema, the coffee and day beneath.
  if(m.list&&m.list.items.length){y+=50;bcLabel(x,m.list.label,P,y);y+=30;const cols=3,cw=IW/cols,RH=304;
    m.list.items.slice(0,9).forEach((it,i)=>{const cx=P+cw*(i%cols)+cw/2,ty=y+Math.floor(i/cols)*RH,cy=ty+110;bcGlass(x,P+cw*(i%cols)+7,ty,cw-14,RH-16,34,it.s>=4.5?BC.HN:null);
      if(it.img){bcPlate(x,cx,cy,80,it.img,'');if(it.s){x.beginPath();x.arc(cx+64,cy+60,27,0,TAU);x.fillStyle=BC.HN;x.fill();x.lineWidth=5;x.strokeStyle=BC.CR;x.stroke();x.font='800 28px '+D;x.fillStyle='#24160E';x.textAlign='center';x.fillText(String(it.s),cx+64,cy+70);x.textAlign='left'}}else{x.save();x.beginPath();x.arc(cx,cy,86,0,TAU);x.fillStyle=PAPER;x.shadowColor='rgba(0,0,0,.3)';x.shadowBlur=24;x.shadowOffsetY=10;x.fill();x.restore();
      x.beginPath();x.arc(cx+70,cy-10,20,-Math.PI/2,Math.PI/2);x.lineWidth=9;x.strokeStyle='#E8DCC8';x.stroke();
      x.beginPath();x.arc(cx,cy,62,0,TAU);x.fillStyle=BC.CR2;x.fill();x.beginPath();x.arc(cx,cy,52,0,TAU);x.fillStyle=mixHex('#A0643A','#4A2A18',it.s?(5-it.s)/4:.6);x.fill();
      x.beginPath();x.arc(cx,cy,52,0,TAU);x.lineWidth=5;x.strokeStyle='rgba(241,207,162,.5)';x.stroke();
      x.textAlign='center';if(it.s){x.font='800 40px '+D;x.fillStyle=BC.CR;x.fillText(String(it.s).replace('.5','½'),cx,cy+14)}}x.textAlign='center';
      x.font='800 26px '+D;x.fillStyle=BC.INK;x.fillText(bcWrap(x,it.t,cw-44,1)[0],cx,ty+238);x.font='500 21px '+F;x.fillStyle=BC.MUTED;x.fillText(it.d,cx,ty+266);x.textAlign='left';
      if(i%cols===cols-1)bcBrk(ty+RH)});y+=Math.ceil(Math.min(9,m.list.items.length)/cols)*RH}
  // ---- Your own words: a card with a honey edge, the quote mark large.
  if(m.quote&&m.quote.text){y+=50;x.font='italic 500 33px '+F;const lines=bcWrap(x,m.quote.text,IW-150,6),h=110+lines.length*47;
    bcPane(x,P,y,IW,h,34);x.save();bcRound(x,P,y,IW,h,34);x.clip();x.fillStyle=BC.HONEY;x.fillRect(P,y,8,h);x.restore();
    x.font='800 120px Georgia,serif';x.fillStyle=bcA(.45);x.fillText('“',P+36,y+112);x.font='700 23px '+F;x.fillStyle=BC.HONEY;x.fillText(bcCap(m.quote.label),P+118,y+54);
    x.font='italic 500 33px '+F;x.fillStyle=BC.INK;lines.forEach((l,j)=>x.fillText(l,P+118,y+102+j*47));y+=h+10}
  // Footer: the same as every card's (divider, mark and line, the link beneath), trimmed to what was drawn.
  return bcFoot(x,c,y,m.footer||'Brewed with The Brew Bench')}
// The look is taken when the card is asked for, not when it's drawn after the fonts load, so a card drawn ahead for
// another look (see the share sheet) keeps the one it was asked with.
// A card is drawn in the background: the drawing is recorded here (quick: only the instructions are written down,
// with text measured on a tiny canvas) and painted, trimmed and encoded in a worker on an OffscreenCanvas, so the
// screen doesn't freeze while a card is made. Pictures and small layers drawn into the card go along as bitmaps.
// Where that isn't possible (no OffscreenCanvas or no letter spacing in workers) or the worker fails, the card is drawn
// here as before.
// BC_BG marks a card drawn ahead in the background (preDrawDial): it waits for a quiet moment before its drawing.
let BC_BG=0;
const bcBlob=m=>{const st=m.style||Object.assign({},CARD_STYLE),bg=BC_BG;return (async()=>{if(document.fonts&&document.fonts.ready)await document.fonts.ready;try{BC.SS=await bcSeason()}catch(e){BC.SS=null}
  BC.BREWIMG=null;if(m.brewer&&typeof brewArt==='function'){try{BC.BREWIMG=await bcLoadPx('data:image/svg+xml,'+encodeURIComponent(brewArt(m.brewer).replace('<svg viewBox="0 0 64 64" aria-hidden="true">','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="256" height="256" color="#6B3E26">')),256,256)}catch(e){}}
  BC.BEANPIC=BC.BEANFLAG=null;if(m.bean){try{const b=m.bean;[BC.BEANPIC,BC.BEANFLAG]=await Promise.all([b.id?bcLoad(BIMG.peekThumb(b.id)||await BIMG.thumb(b.id)):null,b.origin&&b.origin!=='blend'?bcLoadPx(bcFlagSrc(b.origin),72,54):null])}catch(e){}}
  const w=await bcWorker();
  // Checked again here, after the fonts and pictures loaded: quiet when it started, the drawing (~60 ms on a slow phone)
  // still landed on the next tab tap.
  if(bg)await new Promise(r=>cvIdle(r));
  if(w){try{const r=bcDraw(Object.assign({},m,{style:st,rec:true})),brk=(BC.BRK||[]).map(y=>Math.round(y*BC.S));
      if(r&&r.recOut){r.q=st.pdf?0.9:0.94;const b=await w.paint(r);if(b){b._brk=brk;BC.BGN=(BC.BGN||0)+1;return b}}}catch(e){}}
  const cv=bcDraw(Object.assign({},m,{style:st})),brk=(BC.BRK||[]).map(y=>Math.round(y*BC.S));return new Promise(res=>cv.toBlob(b=>{if(b)b._brk=brk;res(b)},'image/jpeg',st.pdf?0.9:0.94))})()};
// A card that loads its bag photo or flag first still knows it was drawn ahead (BC_BG): the flag is read when bcBlob
// starts, after the wait, so it's carried across it.
const bcLater=(p,mk)=>{const bg=BC_BG;return p.then(v=>{BC_BG=bg;try{return bcBlob(mk(v))}finally{BC_BG=0}})};
// The drawn part of the card, trimmed: copied here, or (recording) the size to trim to in the worker.
function bcOut(c,w,h){if(c.rec)return{recOut:true,ops:c.ops,bms:c.bms,width:c.width,height:c.height,cw:Math.min(w,c.width),ch:Math.min(h,c.height)};
  const out=document.createElement('canvas');out.width=w;out.height=h;out.getContext('2d').drawImage(c,0,0);return out}
// The recorder: looks like a canvas context to the drawing code. Settings and calls are written down; gradients and
// patterns are numbered; pictures and canvases drawn in become bitmaps (a canvas's is taken at that moment, as
// drawImage would); measureText is answered by a tiny real canvas kept in the same state.
function bcRec(c,sh){sh=sh||{bms:[],imgIx:new Map()};const ops=c.ops=[],bms=c.bms=sh.bms,imgIx=sh.imgIx,meas=document.createElement('canvas').getContext('2d'),st={},stack=[];let gid=0;
  const bm=src=>{if(!(src instanceof HTMLCanvasElement)&&imgIx.has(src))return imgIx.get(src);const i=bms.length;bms.push(createImageBitmap(src));if(!(src instanceof HTMLCanvasElement))imgIx.set(src,i);return i};
  const val=v=>v&&typeof v==='object'&&v.__id!=null?{__ref:v.__id}:v;
  const grad=(kind,a)=>{const id=gid++;ops.push(['g',id,kind,a]);return{__id:id,addColorStop:(o,col)=>ops.push(['gs',id,o,col])}};
  // Methods are told from settings by the prototype's own entries (reading a setting there would throw).
  const P=CanvasRenderingContext2D.prototype,isFn=k=>{const d=Object.getOwnPropertyDescriptor(P,k);return!!(d&&typeof d.value==='function')};
  return new Proxy({},{get(t,k){
      if(k==='canvas')return c;
      // A shape (an icon's outline) travels as its text and is rebuilt where it's painted.
      if(k==='bcPath')return d=>({__path:d});
      if(k==='measureText')return s=>meas.measureText(s);
      if(k==='createLinearGradient')return(...a)=>grad('l',a);
      if(k==='createRadialGradient')return(...a)=>grad('r',a);
      if(k==='createPattern')return(src,rep)=>{const id=gid++;ops.push(['p',id,bm(src),rep]);return{__id:id}};
      if(k==='bcRecLayer')return(w,h)=>{const L={width:w,height:h,layer:true};const lx=bcRec(L,sh);return{cv:L,k:1,getContext:()=>lx}};
      if(k==='drawImage')return(src,...a)=>{if(src&&src.layer)ops.push(['dl',src.ops,src.width,src.height,a]);else ops.push(['d',bm(src),a])};
      if(k==='getImageData'||k==='putImageData'||k==='isPointInPath')return()=>{throw new Error('not recordable')};
      if(k==='save')return()=>{stack.push(Object.assign({},st));meas.save();ops.push(['c','save',[]])};
      if(k==='restore')return()=>{const o=stack.pop();if(o){for(const q in st)delete st[q];Object.assign(st,o)}meas.restore();ops.push(['c','restore',[]])};
      if(typeof k==='string'&&isFn(k))return(...a)=>{ops.push(['c',k,a.map(val)])};
      return k in st?st[k]:meas[k]},
    set(t,k,v){st[k]=v;ops.push(['s',k,val(v)]);if(typeof v!=='object')try{meas[k]=v}catch(e){}return true}})}
// The background painter: a worker with the app's fonts, which plays the recording back on an OffscreenCanvas.
let BCW=null;
function bcWorker(){if(BCW!==null)return BCW;
  BCW=(async()=>{try{if(typeof OffscreenCanvas!=='function'||typeof createImageBitmap!=='function'||!window.Worker||!window.Proxy)return false;
    // The fonts the page uses, from its own style sheets (the bundled Inter), with their addresses made absolute.
    const fonts=[];for(const sh of document.styleSheets){let rs;try{rs=sh.cssRules}catch(e){continue}
      for(const r of rs)if(r instanceof CSSFontFaceRule){const g=p=>r.style.getPropertyValue(p),base=sh.href||location.href;
        const src=g('src').replace(/url\((['"]?)([^'")]+)\1\)/g,(_,q,u)=>'url("'+new URL(u,base).href+'")');
        fonts.push({family:g('font-family').replace(/['"]/g,''),src,d:{style:g('font-style')||'normal',weight:g('font-weight')||'normal',unicodeRange:g('unicode-range')||'U+0-10FFFF'}})}}
    const code=BC_FLAT+'(typeof OffscreenCanvasRenderingContext2D!=="undefined"&&OffscreenCanvasRenderingContext2D.prototype);\n'+`let ready=null;
const load=fonts=>ready||(ready=Promise.all(fonts.map(f=>{try{const ff=new FontFace(f.family,f.src,f.d);self.fonts.add(ff);return ff.load().catch(()=>{})}catch(e){}})));
self.onmessage=async e=>{const q=e.data;if(q.fonts){await load(q.fonts);self.postMessage({ok:'letterSpacing' in OffscreenCanvasRenderingContext2D.prototype});return}
  try{await ready;const c=new OffscreenCanvas(q.width,q.height),B=q.bms;
    const play=(x,ops)=>{const R=[],val=v=>v&&typeof v==='object'?(v.__ref!=null?R[v.__ref]:v.__path!=null?new Path2D(v.__path):v):v;
      for(const o of ops){const k=o[0];
        if(k==='s')x[o[1]]=val(o[2]);else if(k==='c')x[o[1]](...o[2].map(val));else if(k==='d')x.drawImage(B[o[1]],...o[2]);
        else if(k==='dl'){const l=new OffscreenCanvas(o[2],o[3]);play(l.getContext('2d'),o[1]);x.drawImage(l,...o[4])}
        else if(k==='g')R[o[1]]=o[2]==='l'?x.createLinearGradient(...o[3]):x.createRadialGradient(...o[3]);else if(k==='gs')R[o[1]].addColorStop(o[2],o[3]);
        else if(k==='p')R[o[1]]=x.createPattern(B[o[2]],o[3])}};
    play(c.getContext('2d'),typeof q.ops==='string'?JSON.parse(q.ops):q.ops);
    const out=new OffscreenCanvas(q.cw,q.ch);out.getContext('2d').drawImage(c,0,0);
    const blob=await out.convertToBlob({type:'image/jpeg',quality:q.q||0.94});B.forEach(b=>b.close&&b.close());self.postMessage({id:q.id,blob})}
  catch(err){self.postMessage({id:q.id,err:String(err&&err.message||err)})}};`;
    const w=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));const wait=new Map();let seq=0;
    const ok=await new Promise(res=>{const t=setTimeout(()=>res(false),8000);w.onmessage=e=>{clearTimeout(t);res(!!e.data.ok)};w.onerror=()=>{clearTimeout(t);res(false)};w.postMessage({fonts})});
    if(!ok){w.terminate();return false}
    w.onmessage=e=>{const p=wait.get(e.data.id);if(!p)return;wait.delete(e.data.id);e.data.blob?p.ok(e.data.blob):p.no(new Error(e.data.err||'card'))};
    w.onerror=e=>{e.preventDefault&&e.preventDefault();for(const p of wait.values())p.no(new Error('worker'));wait.clear()};
    return{paint:async r=>{const bms=await Promise.all(r.bms);const id=++seq;
      return new Promise((ok,no)=>{wait.set(id,{ok,no});w.postMessage({id,ops:JSON.stringify(r.ops),bms,width:r.width,height:r.height,cw:r.cw,ch:r.ch,q:r.q},bms)})}}}
  catch(e){return false}})();
  return BCW}
// Where a PDF page may end: between rows, never through one (in the card's own units).
const bcBrk=y=>{if(BC.BRK)BC.BRK.push(y)};

/* ---------- What each card shows ---------- */
const AGITW={low:'Gentle',med:'Steady',high:'Lively'};
// The brew on the dial-in now.
// Under the title: the name of the beans you're brewing, or what the coffee is when none is picked.
// The coffee as labelled tiles: the beans' name (when picked) next to the variety, process and roast.
// A recipe's credit, short: the person, not the titles after them ("Tetsu Kasuya, 2016 World Brewers Cup champion").
const bcBy=t=>t?String(t).split(',')[0].trim():t;
const bcShort=t=>String(t||'').replace(/\s*\([^)]*\)\s*$/,'');
const bcCoffee=(bean,v,p,ro)=>[...(bean?[['Beans',bean.name]]:[]),['Variety',v?bcShort(vName(v)):''],['Process',p&&PROCESSES[p]?bcShort(PROCESSES[p].name):''],['Roast',ro?bcCap(ro):'']];
function brewCard(){const r=compute(S),[vt,vs]=verdict(r.D),B=BREWERS[S.brewer],dp=dialPlan(),water=dp?dp.water:+gfmt(S.dose*S.ratio);
  return bcLater(bcThumb(S.bean&&S.bean.id),photo=>({photo,brewer:S.brewer,theme:originTheme(S.bean&&S.bean.origin),title:dp?dp.r.name:'My '+brewName(B.name)+' brew',bean:bcBeanOf(S.bean),by:dp&&bcBy(dp.r.by),coffee:bcCoffee(S.bean,S.variety,S.process,S.roast),
    pills:[...(dp?[[goalLabel(S.goal,S.amt)+' cup',1]]:[]),[B.name],...(S.age?[[realAge()+(realAge()===1?' day':' days')+' off roast']]:[])],
    tiles:[['Coffee',doseFmt(S.dose)+' g'],['Water',gfmt(water)+' g'],['Temp',S.temp+'°C'],['Ratio','1:'+rr1(S.ratio)]],
    grind:{g:S.grinder,c:S.setting,line:(dialSteep()?'Steep '+mmss(dialSteep()):BREWERS[S.brewer].bloom.label+' '+S.bloom+' s')+'  ·  '+AGITW[S.agit]+' pours'},cup:{r,vt,vs},steps:dp?dp.steps:[],expect:{label:'Expect',items:cupNotes(S,r).slice(0,8).map(bcNote)}}))}
// What Log this brew keeps, so the log's card can show the dial, the cup and the pours later.
// A recipe with a steep and no bloom (the dial-in shows Steep, not Bloom) keeps its steep, and no bloom it never had (#269).
const dialSteep=()=>{const si=$('i-steep'),bi=$('i-bloom');return si&&!si.closest('.field').hidden&&(!bi||bi.closest('.field').hidden)?+si.value||0:0};
function brewSnap(){const r=compute(S),dp=dialPlan(),stv=dialSteep();
  return{g:S.grinder,c:S.setting,b:S.brewer,t:S.temp,ra:S.ratio,...(stv?{st:stv}:{bl:S.bloom}),ag:S.agit,dose:S.dose,water:dp?dp.water:+gfmt(S.dose*S.ratio),v:S.variety,p:S.process,ro:S.roast,
    bean:S.bean?Object.assign({},S.bean):null,age:S.ageReal>60&&S.age>=60?S.ageReal:S.age,rec:dp?dp.r.name:'',rk:dp?rkey(dp.r):'',by:dp&&bcBy(dp.r.by)||'',goal:dp?goalLabel(S.goal,S.amt):'',steps:dp?dp.steps.slice(0,14):[],
    r:{D:+r.D.toFixed(3),sweet:+r.sweet.toFixed(2),acid:+r.acid.toFixed(2),body:+r.body.toFixed(2),clarity:+r.clarity.toFixed(2),bitter:+r.bitter.toFixed(2)}}}
// The recipe a logged brew used, as it is now: by its key (your own recipes keep theirs when renamed; renamed
// built-in ones have an alias), else by the name it had then. Null when it's no longer in the app.
function snapRecipe(s){if(!s)return null;let i=s.rk?rByKey(s.rk):-1;if(i<0&&s.rec){i=RECIPES.findIndex(r=>r.name===s.rec);if(i<0)i=rByKey('r:'+slug(s.rec))}return i>=0?RECIPES[i]:null}
// A snapshot can come from another phone in a shared log, so every field is checked before it is drawn.
function okSnap(s){if(!s||typeof s!=='object')return null;const n=(v,a,b)=>typeof v==='number'&&isFinite(v)?clamp(v,a,b):null,r=s.r||{};
  const o={g:GRINDERS[s.g]?s.g:null,c:n(s.c,0,400),b:BREWERS[s.b]?s.b:null,t:n(s.t,0,100),ra:n(s.ra,0.5,30),bl:n(s.bl,0,600),st:n(s.st,0,1800),ag:AGITW[s.ag]?s.ag:'med',dose:n(s.dose,1,200),water:n(s.water,1,3000),
    v:typeof s.v==='string'&&VBY[s.v.split(':')[0]]?s.v:null,p:PROCESSES[s.p]?s.p:null,ro:['light','medium','dark'].includes(s.ro)?s.ro:null,bean:okSBean(s.bean),age:n(s.age,0,400),rec:str(s.rec,80),rk:typeof s.rk==='string'&&/^[cr]:[\w-]{1,64}$/.test(s.rk)?s.rk:'',by:str(s.by,80),goal:str(s.goal,40),
    steps:(Array.isArray(s.steps)?s.steps:[]).filter(t=>typeof t==='string').map(t=>t.slice(0,160)).slice(0,14),
    r:['D','sweet','acid','body','clarity','bitter'].every(k=>typeof r[k]==='number'&&isFinite(r[k]))?{D:clamp(r.D,-5,5),sweet:clamp(r.sweet,0,10),acid:clamp(r.acid,0,10),body:clamp(r.body,0,10),clarity:clamp(r.clarity,0,10),bitter:clamp(r.bitter,0,10)}:null};
  return o.b?o:null}
// A logged brew edited by hand: its snapshot follows what changed in the settings line (dose, water, temperature,
// ratio, grind, brewer) and the coffee picked, so its numbers, its card and what it teaches the next brew read as edited.
// Only what was changed in the line is taken from it; the rest stays as brewed. The predicted cup is worked out again.
function snapEdited(s0,line,beanId,brewer){if(!s0||typeof s0!=='object')return s0;const s=JSON.parse(JSON.stringify(s0));let moved=false;
  const q=parseSettings(line||''),dd=s.dose,ww=s.water,near=(a,b)=>a!=null&&b!=null&&Math.abs(a-b)<0.05;
  // Measured against the snapshot itself (not the line before the edit), so a brew edited before this read its line
  // right is put right too.
  if(q.dose&&!near(q.dose,s.dose)){s.dose=q.dose;moved=true}if(q.water&&!near(q.water,s.water)){s.water=q.water;moved=true}
  if(q.temp&&!near(q.temp,s.t)){s.t=q.temp;moved=true}
  if(!(q.dose&&q.water)&&q.ratio&&!(s.ra&&Math.abs(q.ratio-s.ra)<0.06)){s.ra=+q.ratio.toFixed(2);if(s.dose)s.water=+gfmt(s.dose*s.ra);moved=true}
  else if(s.dose&&s.water&&(s.dose!==dd||s.water!==ww))s.ra=+(s.water/s.dose).toFixed(2);
  if(q.grind){const k=Object.keys(GRINDERS).sort((x,y)=>GRINDERS[y].name.length-GRINDERS[x].name.length).find(k=>q.grind.startsWith(GRINDERS[k].name)),v=q.grind.split(' · ')[1];
    const c=k&&v?parseDial(k,v.replace(/\s*clicks$/,'')):null;if(c!=null&&(k!==s.g||c!==s.c)){s.g=k;s.c=c;moved=true}}
  // The brewer: the one picked in the form, else one named in the line (one only implied by the recipe is left alone).
  const bk=brewer&&BREWERS[brewer]?brewer:q.brewer&&(line||'').includes(q.brewer.name)?Object.keys(BREWERS).find(k=>BREWERS[k]===q.brewer):null;
  if(bk&&bk!==s.b){s.b=bk;moved=true}
  // The pours, at the new dose and water.
  if(s.dose!==dd||s.water!==ww){const rr=snapRecipe(s);if(rr&&rr.kind==='46'&&s.dose&&s.water&&typeof steps46==='function'){const gk=Object.keys(GOALN).find(k=>k!=='balance'&&s.goal&&String(s.goal).indexOf(GOALN[k])===0)||'balance';s.steps=steps46(s.dose,s.water,gk).slice(0,14)}else if(rr&&rr.kind!=='46'&&s.dose&&s.water){const sc=scaleSteps(rr,s.dose,s.water);s.steps=(s.bl&&BREWERS[rr.b]&&BREWERS[rr.b].bloom.label==='Bloom'?bloomShift(sc,s.bl).steps:sc).slice(0,14)}}
  if(beanId&&window.BEANS_OK&&!(s.bean&&s.bean.id===beanId)){const b=beanById(beanId);if(b){s.bean={id:b.id,name:beanTitle(b),roaster:b.roaster||'',origin:b.origin||'',scan:''};
    if(b.variety)s.v=b.variety;if(b.process)s.p=b.process;if(b.roast)s.ro=b.roast;moved=true}}
  if(!moved)return s0;
  try{const rr=snapRecipe(s),r=compute(Object.assign({},S,{grinder:s.g||S.grinder,setting:s.c!=null?s.c:S.setting,brewer:s.b,temp:s.t||S.temp,ratio:s.ra||S.ratio,bloom:s.bl!=null?s.bl:S.bloom,
      agit:s.ag||'med',dose:s.dose||S.dose,variety:s.v||'',process:s.p||'',roast:s.ro||'',age:s.age!=null?s.age:S.age,rec:rr?RECIPES.indexOf(rr):null}));
    if(r&&isFinite(r.D))s.r={D:+r.D.toFixed(3),sweet:+r.sweet.toFixed(2),acid:+r.acid.toFixed(2),body:+r.body.toFixed(2),clarity:+r.clarity.toFixed(2),bitter:+r.bitter.toFixed(2)}}catch(e){}
  return s}
// Brews edited before their snapshot followed the edit: put right once, on this phone (yours only in a shared log).
function snapMend(){let n=0,seen=0;for(let i=0;i<LOG.length;i++){const l=LOG[i];if(!l||!l.edited||!l.snap||l.snapOk||(GROUP&&l.by&&!ownLog(l)))continue;
    const ns=snapEdited(l.snap,l.settings,null,l.brewer);LOG[i]=Object.assign({},l,{snapOk:1},ns!==l.snap?{snap:ns}:{});seen++;if(ns!==l.snap){n++;if(typeof queue==='function'&&GROUP)queue('put',l.id,LOG[i])}}
  // Only checked (nothing to put right): written quietly, so pages that read the log aren't drawn again for nothing.
  if(n)save('bb-log',LOG);else if(seen)try{localStorage.setItem('bb-log',JSON.stringify(LOG))}catch(e){}if(n&&typeof renderLog==='function')try{renderLog()}catch(e){}return n}
addEventListener('load',()=>setTimeout(()=>{try{snapMend()}catch(e){}},2500));
// A brew from the log: what you rated and tasted, with the brew itself when it was logged from the dial-in.
// A coffee's bag photo, small, for a card (null when it has none).
async function bcThumb(id){const b=id&&window.BEANS_OK&&beanById(id);if(!b||!b.img)return null;try{return await bcLoad(BIMG.peekThumb(b.id)||await BIMG.thumb(b.id))}catch(e){return null}}
function logCard(l){const m=logModel(l);return bcLater(bcThumb(m.beanId),ph=>{if(ph)m.photo=ph;return m})}
// What a logged brew's card shows (read by the tests too).
// The coffee a brew was made with, for the bean row on the card: its name, roaster and origin, and its photo when it has one.
function bcBeanOf(b){if(!b)return null;const id=b.id,bn=id&&window.BEANS_OK?beanById(id):null,name=bn?beanTitle(bn):b.name;if(!name)return null;
  return{name,roaster:(bn?bn.roaster:b.roaster)||'',origin:(bn?bn.origin:b.origin)||'',id:bn&&bn.img?bn.id:null}}
function logModel(l){const s=okSnap(l.snap),fl=flOf(l).filter(([id])=>FW.byId[id]),B=s&&BREWERS[s.b],stars=clamp(Math.round(+l.stars||0),0,5);
  const m={brewer:(s&&s.b)||l.brewer||null,taste:l.taste||null,theme:originTheme(s&&s.bean&&s.bean.origin),kicker:'From my brew log',date:fmtDate(l),title:l.coffee||(s&&s.rec)||'A brew',by:s&&s.rec&&l.coffee?s.rec+(s.by?' · '+bcBy(s.by):''):s&&bcBy(s.by),
    coffee:s&&s.v?bcCoffee(s.bean&&s.bean.name!==l.coffee?s.bean:null,s.v,s.p,s.ro):null,
    rating:stars?{kind:'beans',v:stars,word:STARW[stars]}:null,
    pills:[...(s&&s.goal?[[s.goal+' cup',1]]:[]),...(B?[[B.name]]:[]),...(+l.secs>0&&+l.secs<7200?[['Brewed in '+mmss(+l.secs)]]:[]),...(l.by&&GROUP?[['Brewed by '+(ownLog(l)?'me':l.by)]]:[])],
    footer:'Logged with The Brew Bench'};
  if(s&&s.bean)m.bean=bcBeanOf(s.bean);
  if(s){m.tiles=[['Coffee',s.dose!=null?doseFmt(s.dose)+' g':'–'],['Water',s.water!=null?gfmt(s.water)+' g':'–'],['Temp',s.t!=null?s.t+'°C':'–'],['Ratio',s.ra!=null?'1:'+rr1(s.ra):'–']];
    if(s.g&&s.c!=null)m.grind={g:s.g,c:s.c,line:(s.st&&!s.bl?'Steep '+mmss(s.st):(B?B.bloom.label:'Bloom')+' '+(s.bl||0)+' s')+'  ·  '+AGITW[s.ag]+' pours'};
    if(s.r){const [vt,vs]=verdict(s.r.D);m.cup={r:s.r,vt,vs};
      // "Expected" typed over by hand: the card says what you wrote.
      if(l.pred&&l.pred!==vt)m.cup={r:s.r,vt:l.pred,vs:''}}
    // Brews logged before the steps followed the brewing temperature: the recipe's own temperature is put right here.
    const rr=snapRecipe(s);let st=s.steps;
    // Brews logged before a recipe's steps were corrected (Matt Winton's two pours in one step): the card is drawn from
    // the recipe as it is now, at the brew's own dose, water and bloom.
    if(rr&&rr.kind!=='46'&&s.dose&&s.water&&st.length&&st.length!==rr.steps.length){const sc=scaleSteps(rr,s.dose,s.water);st=s.bl&&BREWERS[rr.b]&&BREWERS[rr.b].bloom.label==='Bloom'?bloomShift(sc,s.bl).steps:sc}
    // Brews logged before the pours added up ("pour 30g (to 61g)" after 30g) read right too.
    m.steps=stepsAtTemp(st,rr&&rr.temp,s.t).map(pourSums())}
  else{// Logged by hand: the numbers are read back from the settings line, so the card has the same tiles as a dial-in brew.
    const q=parseSettings(l.settings||''),bean=l.beanId&&window.BEANS_OK?beanById(l.beanId):null;
    if(bean){m.theme=originTheme(bean.origin);if(bean.variety||bean.process||bean.roast)m.coffee=bcCoffee(beanTitle(bean)!==l.coffee?{name:beanTitle(bean)}:null,bean.variety,bean.process,bean.roast).filter(c=>c[1])}
    if(q.rec&&!m.by)m.by=q.rec.name===l.coffee?String(q.rec.by||'').split(',')[0]:q.rec.name+(q.rec.by?' · '+q.rec.by.split(',')[0]:'');
    // The recipe's pours, when the brew was made at the recipe's own dose.
    if(q.rec&&Array.isArray(q.rec.steps)&&(!q.dose||q.dose===q.rec.dose))m.steps=q.rec.steps;
    const QB=BREWERS[l.brewer]||q.brewer;if(QB&&!m.pills.some(p=>p[0]===QB.name))m.pills.push([QB.name]);if(q.grind)m.pills.push([q.grind]);
    if(q.dose||q.water||q.temp)m.tiles=[['Coffee',q.dose?doseFmt(q.dose)+' g':'–'],['Water',q.water?gfmt(q.water)+' g':'–'],['Temp',q.temp?q.temp+'°C':'–'],['Ratio',q.ratio?'1:'+rr1(q.ratio):'–']];
    if(l.pred)m.sub='Expected: '+l.pred;
    if(!m.tiles&&l.settings)m.text=[{label:'Settings',body:l.settings}];
    else if(q.rest)m.text=[{label:'Also',body:q.rest}]}
  // The coffee itself (the bag the brew was made with): where it's from and what it is, when the brew didn't say; and the
  // bag's tasting notes when nothing was tasted, so a brew with little written down still has its coffee on the card.
  {const id=(s&&s.bean&&s.bean.id)||l.beanId,bn=id&&window.BEANS_OK?beanById(id):(window.BEANS_OK?BEANS.find(b=>beanTitle(b)===l.coffee):null);
    if(bn){if(!m.coffee||!m.coffee.some(c=>c[1]&&c[0]!=='Beans'))m.coffee=bcCoffee(null,bn.variety,bn.process,bn.roast).filter(c=>c[1]);
      if(bn.origin&&bn.origin!=='blend')m.coffee=[['Origin',originName(bn.origin)],...(m.coffee||[])].slice(0,3);
      if(!m.theme||!s||!s.bean)m.theme=originTheme(bn.origin);m.origin=bn.origin||'';m.bean=bcBeanOf(bn);m.beanId=bn.id;
      if(!fl.length&&bn.flavours&&bbReady(()=>tnSplit))m.expect={label:'On the bag',items:tnSplit(bn.flavours).slice(0,8).map(t=>({t,c:bbReady(()=>tnColor)?tnColor(t):null}))}}}
  if(fl.length)m.expect={label:'What I tasted',items:fl.map(([id,v])=>({t:FW.byId[id].n+(v>1?' '+'●'.repeat(v):''),c:bcGroupC(id)})),bar:flFamilies(fl)};
  if(l.notes)m.quote={label:'My notes',text:l.notes};
  // A brew logged by hand with only its dose: the coffee joins it as a row of tiles, not one lone "15 g" tile.
  if(m.tiles){m.tiles=m.tiles.filter(t=>t[1]&&t[1]!=='–');if(m.tiles.length<3&&m.coffee){m.tiles=[...m.tiles,...m.coffee.filter(c=>c[1]&&c[0]!=='Beans')].slice(0,4);m.coffee=null}}
  return m}
// The settings line, read back: the recipe, the brewer, the grinder, dose : water, temperature and ratio. What isn't
// recognised is kept as text so nothing typed is lost.
// A brew's settings line read once per text: the log is read for every list, stat and profile, and reading means
// matching each recipe, grinder and brewer name (all the recipes, sorted, for every brew). The answer is kept until
// the recipes, grinders or brewers change; each caller gets its own copy.
var PS_MEMO=null,PS_SIG="";
function parseSettings(t){t=t==null?'':String(t);const sig=RECIPES.length+'|'+(RECIPES.length?RECIPES[RECIPES.length-1].name:'')+'|'+Object.keys(GRINDERS).length+'|'+Object.keys(BREWERS).length;
  if(!PS_MEMO||sig!==PS_SIG){PS_MEMO=new Map();PS_SIG=sig}let o=PS_MEMO.get(t);if(!o){o=parseSettings0(t);if(PS_MEMO.size>4000)PS_MEMO.clear();PS_MEMO.set(t,o)}return Object.assign({},o)}
function parseSettings0(t){const o={};let rest=t;const take=re=>{const m=re.exec(rest);if(m)rest=rest.replace(m[0],' ');return m};
  const rec=[...RECIPES].sort((a,b)=>b.name.length-a.name.length).find(r=>r.name&&rest.toLowerCase().includes(r.name.toLowerCase()));
  if(rec){o.rec=rec;rest=rest.replace(new RegExp(rec.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'),' ');const gl=take(/\s*\(([^)]*)\)/);if(gl)o.goalLbl=gl[1]}
  let m=take(/(\d+(?:[.,]\d+)?)\s*g\s*[:/]\s*(\d+(?:[.,]\d+)?)\s*g/i);if(m){o.dose=+m[1].replace(',','.');o.water=+m[2].replace(',','.')}
  m=take(/(\d{2,3}(?:[.,]\d)?)\s*°\s*C/i);if(m)o.temp=+m[1].replace(',','.');
  m=take(/\b1\s*:\s*(\d+(?:[.,]\d+)?)/);o.ratio=m?+m[1].replace(',','.'):o.dose&&o.water?o.water/o.dose:null;
  const G=Object.values(GRINDERS).sort((a,b)=>b.name.length-a.name.length).find(g=>rest.includes(g.name));
  if(G){m=take(new RegExp(G.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*(\\d+(?:[.,]\\d+)*(?:\\s*clicks)?)?'));o.grind=G.name+(m&&m[1]?' · '+m[1].trim():'')}
  const B=Object.values(BREWERS).sort((a,b)=>b.name.length-a.name.length).find(b=>rest.includes(b.name));if(B){o.brewer=B;rest=rest.replace(B.name,' ')}
  if(!o.brewer&&rec)o.brewer=BREWERS[rec.b];
  o.rest=rest.split(',').map(x=>x.trim()).filter(x=>x&&/[a-z]/i.test(x)).join(', ');return o}
// The whole log as one image: how many brews, the average, your palate and the latest cups.
// A recipe as a card, in the brew card's design: who it's from, the four numbers, the grind on your first grinder that
// can make it (as a dial), why it works, every pour and the tip.
function recipeCard(i){const r=RECIPES[i];if(!r)return Promise.resolve(null);const B=BREWERS[r.b],mt=rmeta(r);
  const g=MYG.find(h=>settingFor(h,r.b,r.off)!=null),c=g?settingFor(g,r.b,r.off):null,ra=r.dose?r.water/r.dose:null;
  const m={brewer:r.b,theme:OT.house,kicker:r.champ?'Champion’s recipe':r.custom?'My recipe':'Recipe',date:famName(r.b),title:r.name,by:r.by||(r.custom&&r.author?'By '+r.author:''),
    pills:[[mt.level,1],[B.type],...(mt.time!=null?[['Done in '+mmss(mt.time)]]:[])],
    tilesLabel:'The recipe',tiles:[['Coffee',r.dose+' g'],['Water',r.water+' g'],['Temp',r.temp?r.temp+'°C':'–'],['Ratio',ra?'1:'+rr1(ra):'–']],
    grind:g&&c!=null?{g,c,line:B.bloom.label+' '+B.bloom.def+' s'+(mt.pours?'  ·  '+mt.pours+' pour'+(mt.pours===1?'':'s'):'')}:null,
    text:r.why?[{label:'Why it works',body:r.why}]:[],steps:r.steps.slice(0,14),quote:r.tip?{label:'Tip',text:r.tip}:null,footer:'Shared from The Brew Bench'};
  if(r.temp2)m.pills.push(['Then '+r.temp2+'°C']);
  return bcBlob(m)}
// An origin as a card: its own colours and stamp, where and how its coffee grows, how it tastes, its story, the varieties
// grown there and a fact.
function originCard(k){const o=ALLO()[k];if(!o)return Promise.resolve(null);
  const m={theme:originTheme(k),kicker:'Coffee origin',date:REG[o.reg]?REG[o.reg].name:'',title:o.name,by:(o.subs||[]).slice(0,3).join(' · '),
    coffee:[['Altitude',o.alt],['Harvest',o.harvest],['Processing',o.process]].filter(([,v])=>v),
    text:[{label:'In the cup',body:o.cup},{label:'Story',body:o.hist}].filter(t=>t.body),
    expect:o.vars&&o.vars.length?{label:'Varieties grown here',items:o.vars.slice(0,10).map(v=>({t:VBY[v]?shortName(VBY[v].name):v,c:VBY[v]&&FAM[VBY[v].fam]?FAM[VBY[v].fam].color:BC.HONEY}))}:null,
    quote:o.fact?{label:'Did you know?',text:o.fact}:null,footer:'Shared from The Brew Bench'};
  return bcLater(bcLoadPx(bcFlagSrc(k),180,120).catch(()=>null),f=>{m.hflag=f;return m})}
function logSumCard(){const L=LOG.filter(l=>l&&!(l.by&&!ownLog(l))),rated=L.filter(l=>+l.stars>0),avg=rated.length?rated.reduce((a,l)=>a+ +l.stars,0)/rated.length:0;
  const coffees=new Set(L.map(l=>(l.coffee||'').trim().toLowerCase()).filter(Boolean)),P=palate(),nick=window.PROFILE_OK&&PROFILE&&PROFILE.nick;
  const brewers=new Map();L.forEach(l=>{const s=okSnap(l.snap),b=s&&s.b||l.brewer||(parseSettings(l.settings||'').brewer||{}).name;const n=BREWERS[b]?BREWERS[b].name:b;if(n)brewers.set(n,(brewers.get(n)||0)+1)});
  const top=[...brewers].sort((a,b)=>b[1]-a[1])[0],best=[...rated].sort((a,b)=>b.stars-a.stars||(b.ts||0)-(a.ts||0))[0];
  const m={kicker:'My brew log',title:nick?nick+'’s brew log':'My brew log',sub:L.length+(L.length===1?' brew':' brews')+'  ·  '+coffees.size+(coffees.size===1?' coffee':' coffees'),
    rating:avg?{kind:'beans',v:Math.round(avg*2)/2,word:'average'}:null,
    pills:[...(best?[['Favourite: '+(best.coffee||'a brew'),1]]:[]),...(top?[['Most brewed on '+top[0]]]:[])],
    heroStats:[[L.length,L.length===1?'brew':'brews'],[coffees.size,coffees.size===1?'coffee':'coffees'],[rated.length,'rated']],
    expect:P?{label:'My palate',items:P.fl.slice(0,8).map(([id,v])=>({t:FW.byId[id].n,c:bcGroupC(id)})),bar:flFamilies(P.fl)}:null,
    list:{label:'Latest cups',items:L.slice(0,6).map(l=>({t:l.coffee||'A brew',d:fmtDate(l),s:clamp(Math.round(+l.stars||0),0,5),id:l.beanId||((window.BEANS_OK&&BEANS.find(b=>beanTitle(b)===l.coffee))||{}).id}))},
    footer:'Logged with The Brew Bench'};return bcLater(Promise.all(m.list.items.map(it=>bcThumb(it.id).then(i=>{it.img=i}))),()=>m)}
// A coffee from the gallery: the bag, your rating in beans, where it is from and what you tasted.
async function beanCardImg(b){const style=Object.assign({},CARD_STYLE),P=b.process&&PROCESSES[b.process],rk=beanRank(b),fmt=s=>s?new Date(s+'T12:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'–';
  const photo=b.img?await bcLoad(await BIMG.get(b.id)):null;
  return bcBlob({style,theme:originTheme(b.origin),origin:b.origin||'',kicker:'From my coffees',date:fmt(beanDay(b)),photo,title:beanTitle(b),by:b.roaster,
    sub:[b.variety?vName(b.variety):'',P?P.name:'',b.roast?bcCap(b.roast)+' roast':''].filter(Boolean).join('  ·  '),
    rating:b.rating?{kind:'beans',v:b.rating,word:rateWord(b.rating)}:null,
    pills:rk?[[rk<=3?'#'+rk+'\u00a0·\u00a0'+MEDALN[rk]+' of '+beanYear(b):'#'+rk+' of '+beanYear(b),1]]:beanMention(b)?[['Honourable mention\u00a0·\u00a0'+beanYear(b),1]]:[],
    tilesLabel:'The bag',tiles:[isBlend(b)?['Blend',(p=>p.length&&p.length<=2?p.map(x=>originName(x.o)).join(', '):p.length?p.length+' origins':'Several origins')(blendParts(b))]:['Origin',b.origin?originName(b.origin):'–'],['Roasted',fmt(b.roastDate)],['Tried',b.tried?fmt(b.tried):'Not yet']],
    expect:b.flavours?{label:'Tasting notes',items:b.flavours.split(/\s*[,;·]\s*/).filter(Boolean).map(bcNote)}:null,
    quote:b.notes?{label:'My notes',text:b.notes}:null,footer:'From my coffees'})}

/* ---------- Designed cards: your Top 5 and your shelf ---------- */
// The top of every card, as the app's own pages: a deep card in the season's colour (espresso without Seasons) with its
// drifting things and its scene in the free corner; a cream plate with the photo, the origin's stamp, a drawing or the
// bean; the card's label as a tag; the title in cream (a part of it in honey); a line under it; and the figures as
// frosted tiles, each a ring when it is a share of something. Returns where the card goes on below it.
// A figure's icon from what it counts, for the hero's figures (as the app's year and journal figures).
function bcStatIc(l){l=String(l||'').toLowerCase();return /bag/.test(l)?'bag':/roaster/.test(l)?'store':/origin|countr/.test(l)?'globe':/region/.test(l)?'map':/of coffee|gram|kg/.test(l)?'scale':
  /cup|brew/.test(l)?'cup':/rated|rating|average|star/.test(l)?'star':/mention|honour|medal/.test(l)?'medal':/door|day|month|week/.test(l)?'calendar':/recipe/.test(l)?'book':/blend|coffee|bean/.test(l)?'bean':'bean'}
const BC_STC=()=>[BC.HN,'#C9823F',BC.CR,'#A8D98F'];
function bcHeroCard(x,o){const SS=BC.SS||{feat:'#3A2418'},W=BC.W,F=BC.F,D2=BC.D,HX=36,HW=W-72,HYt=40,CR=BC.CR,HN=BC.HN,PR=o.pr||128,cx=W/2;
  const full=o.title+(o.hl?' '+o.hl:''),fs=o.size||74;x.font='800 '+fs+'px '+D2;x.letterSpacing='-1px';const nl=bcWrap(x,full,HW-110,2);x.letterSpacing='0px';
  const st=(o.stats||[]).map((s,i)=>s[2]==null&&!s[3]?[s[0],s[1],null,bcStatIc(s[1]),BC_STC()[i%4]]:s),stH=st.length?(st.some(s=>s[2]!=null)?276:st.some(s=>s[3])?290:150):0,extra=o.extra||0;
  const H=48+PR*2+28+84+88+(nl.length-1)*Math.round(fs*1.08)+(o.sub?(x.font='600 30px '+F,bcWrapSeg(x,o.sub,HW-100,4).length*40+12):0)+(o.rating?64:0)+extra+(st.length?80+stH:44);
  if(o.measure)return HYt+H;
  bcRound(x,HX,HYt,HW,H,56);x.fillStyle=SS.feat;x.fill();
  {x.save();bcRound(x,HX,HYt,HW,H,56);x.clip();
    // The season's scene edge to edge, its hills standing on the card's bottom edge (so nothing cuts it off), faint.
    if(SS.wide){x.globalAlpha=.16;const sh=Math.round(HW*150/400);x.drawImage(SS.wide,HX,HYt+H-sh,HW,sh);x.globalAlpha=1}
    if(SS.disc){const dk=SS.disc,dx=HX+HW-118,dy=HYt+112,dr=dk.r*2.6;x.globalAlpha=.2;x.fillStyle=BC.CR;x.beginPath();x.arc(dx,dy,dr,0,TAU);x.fill();
      if(dk.rays){x.strokeStyle=BC.CR;x.lineWidth=9;x.lineCap='round';for(let i=0;i<8;i++){const a=i*Math.PI/4;x.beginPath();x.moveTo(dx+Math.cos(a)*(dr+16),dy+Math.sin(a)*(dr+16));x.lineTo(dx+Math.cos(a)*(dr+38),dy+Math.sin(a)*(dr+38));x.stroke()}}x.globalAlpha=1}
    if(SS.dustD){x.globalAlpha=.5;x.fillStyle=x.createPattern(SS.dustD,'repeat');x.fillRect(HX,HYt,HW,H);x.globalAlpha=1}x.restore()}
  const pcy=HYt+48+PR+14,sceneB=st.length?HYt+H-stH-60:HYt+H-20;
  // The plate.
  x.save();x.beginPath();x.arc(cx,pcy,PR+14,0,TAU);x.fillStyle=CR;x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=44;x.shadowOffsetY=18;x.fill();x.restore();
  const pic=o.pic||{};
  if(pic.img){x.save();x.beginPath();x.arc(cx,pcy,PR,0,TAU);x.clip();const q=Math.max(2*PR/pic.img.width,2*PR/pic.img.height);x.drawImage(pic.img,cx-pic.img.width*q/2,pcy-pic.img.height*q/2,pic.img.width*q,pic.img.height*q);x.restore()}
  else if(pic.draw)pic.draw(x,cx,pcy,PR);
  else if(pic.stamp){x.save();x.beginPath();x.arc(cx,pcy,PR,0,TAU);x.fillStyle=pic.stamp.bg?pic.stamp.bg[1]:'#3A2618';x.fill();x.restore();bcStamp(x,cx,pcy,pic.stamp)}
  else bcLatte(x,cx,pcy,PR,o.origin||'');
  if(pic.badge){const b=pic.badge,bx=cx+PR*.78,by=pcy+PR*.72;x.save();x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=18;x.shadowOffsetY=6;
    if(b.flag){const fh=78,fw=Math.round(fh*b.flag.width/b.flag.height);bcRound(x,bx-fw/2-7,by-fh/2-7,fw+14,fh+14,18);x.fillStyle=CR;x.fill();x.restore();x.save();bcRound(x,bx-fw/2,by-fh/2,fw,fh,10);x.clip();x.drawImage(b.flag,bx-fw/2,by-fh/2,fw,fh);x.restore()}
    else{x.beginPath();x.arc(bx,by,52,0,TAU);x.fillStyle=CR;x.fill();x.restore();x.beginPath();x.arc(bx,by,44,0,TAU);x.fillStyle='#F1E2CE';x.fill();x.drawImage(b.img,bx-36,by-36,72,72)}}
  // The tag, the title, the line under it.
  let Y=pcy+PR+84;x.textAlign='center';
  if(o.tag){x.font='800 26px '+F;const tw=x.measureText(o.tag).width+60;bcRound(x,cx-tw/2,Y-36,tw,50,25);x.fillStyle=o.tagCol||HN;x.fill();x.fillStyle=o.tagCol?CR:'#24160E';x.fillText(o.tag,cx,Y-3)}
  Y+=88;x.font='800 '+fs+'px '+D2;x.letterSpacing='-1px';
  nl.forEach((l,i)=>{if(o.hl&&i===nl.length-1&&l.endsWith(o.hl)){const a=l.slice(0,l.length-o.hl.length),aw=x.measureText(a).width,hw=x.measureText(o.hl).width,X0=cx-(aw+hw)/2;x.textAlign='left';x.fillStyle=CR;x.fillText(a,X0,Y);x.fillStyle=HN;x.fillText(o.hl,X0+aw,Y);x.textAlign='center'}
    else{x.fillStyle=CR;x.fillText(l,cx,Y)}if(i<nl.length-1)Y+=Math.round(fs*1.08)});x.letterSpacing='0px';
  if(o.sub){x.font='600 30px '+F;x.fillStyle='rgba(255,248,238,.74)';bcWrapSeg(x,o.sub,HW-100,4).forEach(l=>{Y+=42;x.fillText(l,cx,Y)});Y+=10}
  if(o.rating){Y+=64;const n=Math.round(o.rating*2)/2,sz=34,bw=5*sz*1.18;{const h0=BC.HONEY,i0=BC.INK,g0=BC.BG1;BC.HONEY=HN;BC.INK=BC.CR;BC.BG1=SS.feat||'#3A2618';try{bcRating(x,'beans',n,cx-bw/2-40,Y-12,sz)}finally{BC.HONEY=h0;BC.INK=i0;BC.BG1=g0}}x.textAlign='left';x.font='800 28px '+D2;const rt=String(Math.round(o.rating*10)/10).replace(/\.5$/,'½'),rw=x.measureText(rt).width+32,rx=cx+bw/2-24;bcRound(x,rx,Y-32,rw,40,20);x.fillStyle=HN;x.fill();x.fillStyle='#24160E';x.fillText(rt,rx+16,Y-2);x.textAlign='center'}
  if(extra&&o.drawExtra){o.drawExtra(x,Y+28);Y+=extra}
  x.textAlign='left';
  // The figures: frosted tiles, a ring when it is a share.
  if(st.length){const ty=HYt+H-stH-36,gp=18,tw=(HW-72-gp*(st.length-1))/st.length,R=76,RG=2*R+12,ring=st.some(s=>s[2]!=null),icd=!ring&&st.some(s=>s[3]),top0=ty+(stH-(ring?RG+26+20:icd?92+56+34+20:38+24+20))/2;
    // A figure with an icon (st[3], an SXI name) has it on a disc in its colour (st[4]) above the number, as the app's.
    st.forEach(([v,l,fr,ic,dc],i)=>{const X=HX+36+i*(tw+gp),tcx=X+tw/2;bcRound(x,X,ty,tw,stH,30);x.fillStyle='rgba(255,248,238,.09)';x.fill();x.textAlign='center';
      if(fr!=null){const cy=top0+RG/2;x.lineWidth=12;x.lineCap='round';x.beginPath();x.arc(tcx,cy,R,0,TAU);x.strokeStyle='rgba(255,248,238,.14)';x.stroke();
        if(fr>0){x.save();x.shadowColor='rgba(226,184,102,.5)';x.shadowBlur=12;x.beginPath();x.arc(tcx,cy,R,-Math.PI/2,-Math.PI/2+TAU*clamp(fr,.03,1));x.strokeStyle=HN;x.stroke();x.restore()}
        x.font='800 50px '+D2;x.fillStyle=CR;x.fillText(String(v),tcx,cy+18)}
      else if(icd){if(ic)bcDisc(x,tcx,top0+40,40,dc||BC.HN,ic);x.textAlign='center';x.font='800 66px '+D2;x.fillStyle=CR;x.fillText(String(v),tcx,top0+92+56)}
      else{x.font='800 50px '+D2;x.fillStyle=HN;x.fillText(String(v),tcx,ring?top0+RG/2+18:top0+38)}
      x.font=(icd?'600 29px ':'600 24px ')+F;x.fillStyle='rgba(255,248,238,.78)';x.fillText(bcWrap(x,String(l),tw-20,1)[0],tcx,ring?top0+RG+26+18:icd?top0+92+56+34+12:top0+38+24+18);x.textAlign='left'})}
  bcBrk(HYt+H+20);return HYt+H}
// In the Seasons look, a card's footer names the season it was made in ("… · Winter 2026").
function bcSsn(ft){try{const k=typeof ssnKey==='function'&&ssnKey();return k?ft+' · '+SSN_NAME[k]+' '+new Date().getFullYear():ft}catch(e){return ft}}
function bcFoot(x,c,y,ft){ft=bcSsn(ft);const W=BC.W,P=BC.PAD;y+=70;x.fillStyle=BC.LIGHT?'rgba(60,36,20,.12)':'rgba(255,248,238,.14)';x.fillRect(P,y,W-2*P,2);
  y+=64;x.font='700 26px '+BC.D;const fw=x.measureText(ft).width;bcBean(x,W/2-fw/2-22,y-9,28,BC.HONEY);x.fillStyle=BC.INK;x.textAlign='left';x.fillText(ft,W/2-fw/2+6,y);
  y+=40;x.textAlign='center';x.font='500 22px '+BC.F;x.fillStyle=BC.MUTED;x.fillText(SITE_URL.replace(/^https?:\/\//,'').replace(/\/$/,''),W/2,y);x.textAlign='left';
  return bcOut(c,Math.round(W*BC.S),Math.round(Math.round(y+70)*BC.S))}
// A rating in a honey pill, at its left edge or (right) ending at X. Returns its width.
function bcHPill(x,v,X,cy,right){const t=String(Math.round(v*10)/10).replace(/\.5$/,'½');x.font='800 22px '+BC.F;const pw=x.measureText(t).width+44,ph=34,X0=right?X-pw:X;
  bcRound(x,X0,cy-ph/2,pw,ph,ph/2);x.fillStyle=BC.LIGHT?'#7A4A2E':BC.HN;x.fill();bcBean(x,X0+17,cy,15,BC.LIGHT?BC.CR:'#24160E');x.fillStyle=BC.LIGHT?BC.CR:'#24160E';x.fillText(t,X0+30,cy+8);return pw}
// Flavours on the petal wheel, on a cream plate: each family filled as far as it is tasted. Returns where it ends.
function bcWheelPlate(x,words,y,R1){const FAMS=typeof tnFams==='function'?tnFams():[],cnt={};let res=0;
  for(const w of words){const n=bbReady(()=>tnLeaf)&&tnLeaf(String(typeof w==='string'?w:w.t).replace(/\s*●+$/,'')),f=n&&(FW.byId[n.id]||n),id=f&&f.cat?f.cat.id:null;if(id){cnt[id]=(cnt[id]||0)+1;res++}}
  if(!res||!FAMS.length)return y;R1=R1||210;const R0=54,cx=BC.W/2,cy=y+R1+30,N=FAMS.length,mx=Math.max(1,...Object.values(cnt)),F=BC.F;
  x.save();x.beginPath();x.arc(cx,cy,R1+26,0,TAU);x.fillStyle=BC.CR;x.shadowColor='rgba(0,0,0,.25)';x.shadowBlur=36;x.shadowOffsetY=14;x.fill();x.restore();
  FAMS.forEach((f,i)=>{const a0=-Math.PI/2+i*TAU/N+.035,a1=-Math.PI/2+(i+1)*TAU/N-.035,n=cnt[f.id]||0,sec=(ra,rb)=>{x.beginPath();x.arc(cx,cy,rb,a0,a1);x.arc(cx,cy,ra,a1,a0,true);x.closePath()};
    sec(R0,R1);x.fillStyle=mixHex(f.c,BC.CR,n?.62:.8);x.fill();if(n){sec(R0,R0+(R1-R0)*(.32+.68*n/mx));x.fillStyle=f.c;x.fill()}
    const am=(a0+a1)/2,tr=R0+(R1-R0)*.74;x.textAlign='center';x.font='700 19px '+F;x.fillStyle='rgba(42,26,14,.8)';x.fillText(({'Sour/Fermented':'Sour','Green/Vegetative':'Green','Nutty/Cocoa':'Nutty','Spices':'Spice'})[f.n]||f.n,cx+Math.cos(am)*tr,cy+Math.sin(am)*tr+7);x.textAlign='left'});
  x.beginPath();x.arc(cx,cy,R0-8,0,TAU);x.fillStyle=BC.CR;x.fill();bcBean(x,cx,cy,34,'#8A5A3B');bcBrk(cy+R1+40);return cy+R1+60}
// Notes as bubbles in their family's colours, the stronger ones larger, rows centred with a gentle wave.
// A note's mark, as in the app's note pills: its drop, in its colour, on a disc of that colour made pale.
function bcNoteDot(x,cx,cy,c){const h=bcHex(c)||'#B07A56',bg=mixHex(h,BC.CR,.72);x.beginPath();x.arc(cx,cy,15,0,TAU);x.fillStyle=bg;x.fill();bcIcon(x,'drop',cx,cy,19,h,bg,'#fff')}
// Notes as the app shows them: cream pills, each with a dot in its family's colour, in centred rows.
function bcBubbles(x,items,y){const W=BC.W,IW=W-2*BC.PAD,F=BC.F,H=60,G=12;x.font='700 28px '+F;
  const its=items.slice(0,12).map(it=>{const t=String(typeof it==='string'?it:it.t).replace(/\s*●+$/,''),lf=bbReady(()=>tnLeaf)?tnLeaf(t):null;
    return{t,c:typeof it!=='string'&&it.c?it.c:lf&&lf.c?lf.c:bbReady(()=>tnColor)?tnColor(t):'#B07A56',w:x.measureText(t).width+82}});
  const rows=[[]];let rw=0;for(const b of its){if(rw+b.w>IW&&rows[rows.length-1].length){rows.push([]);rw=0}rows[rows.length-1].push(b);rw+=b.w+G}
  rows.forEach(row=>{let X=(W-(row.reduce((a,b)=>a+b.w,0)+G*(row.length-1)))/2;
    row.forEach(b=>{bcRound(x,X,y,b.w,H,H/2);x.fillStyle=BC.LIGHT?'#FFFFFF':BC.CR;x.fill();if(BC.LIGHT){x.lineWidth=2;x.strokeStyle='rgba(60,36,20,.1)';x.stroke()}
      bcNoteDot(x,X+32,y+H/2,b.c);x.textAlign='left';x.font='700 28px '+F;x.fillStyle='#1C130D';x.fillText(b.t,X+56,y+H/2+10);X+=b.w+G});y+=H+G});return y+8}
// The coffees as the Coffees page shows them: two across, each a frosted card tinted with its origin's colour, the coffee on
// its plate breaking out of the top; its name, its roastery and where it's from with the flag, what it is; then three small
// figures (how fresh, your rating, what's left) and the bag's bar.
function bcCoffeeCards(x,Y,list,imgs,flags,o){o=o||{};const W=BC.W,P=BC.PAD,IW=W-2*P,F=BC.F,D=BC.D,gp=22,cw=(IW-gp)/2,CH=470,OV=86,RH=OV+CH+gp+10,L=BC.LIGHT;
  list.forEach((b,i)=>{const X=P+(i%2)*(cw+gp),y=Y+Math.floor(i/2)*RH,top=y+OV,cx=X+cw/2,pr=92,f=fresh(b),g=gramsLeft(b),hasBag=g!=null&&b.bag>0;
    const base=typeof regCol==='function'?regCol(b.origin):'#8A5A3B',tint=/^#/.test(base)?base:'#8A5A3B';
    // The glass.
    x.save();x.shadowColor='rgba(0,0,0,'+(L?.12:.3)+')';x.shadowBlur=30;x.shadowOffsetY=12;bcRound(x,X,top,cw,CH,44);x.fillStyle=L?'rgba(255,252,246,.92)':'rgba(255,248,238,.07)';x.fill();x.restore();
    x.save();bcRound(x,X,top,cw,CH,44);x.clip();x.restore();
    bcPlate(x,cx,top+8,pr,imgs[i],b.origin);
    if(o.pid&&b.id===o.pid){x.beginPath();x.arc(cx+pr*.76,top+8-pr*.76,24,0,TAU);x.fillStyle=BC.HN;x.fill();x.font='800 26px '+D;x.fillStyle='#24160E';x.textAlign='center';x.fillText('★',cx+pr*.76,top+8-pr*.76+10);x.textAlign='left'}
    const tx=X+34,tw=cw-68;let ty=top+pr+72;
    // Name, roastery and origin, what it is.
    x.textAlign='center';x.font='800 36px '+D;x.fillStyle=BC.INK;const nl=bcWrap(x,beanTitle(b),tw,2);nl.forEach((l,j)=>x.fillText(l,cx,ty+j*42));ty+=(nl.length-1)*42+42;
    const fl=flags&&flags[i],ln=[b.roaster,b.origin?originName(b.origin):''].filter(Boolean).join('  ·  ');x.font='500 24px '+F;x.fillStyle=BC.MUTED;const lt=bcWrap(x,ln,tw-(fl?42:0),1)[0],lw=x.measureText(lt).width+(fl?42:0),lx=cx-lw/2;
    x.textAlign='left';if(fl)x.drawImage(fl,lx,ty-20,32,24);x.fillText(lt,lx+(fl?42:0),ty);
    const P2=b.process&&PROCESSES[b.process],what=[P2?bcShort(P2.name):'',b.roast?bcCap(b.roast)+' roast':''].filter(Boolean).join('  ·  ');
    if(what){ty+=34;x.textAlign='center';x.font='700 21px '+F;x.fillStyle=BC.HONEY;x.fillText(bcWrap(x,what,tw,1)[0],cx,ty);x.textAlign='left'}
    // Three figures.
    const fy=top+CH-170;x.fillStyle=bcI(.1);x.fillRect(tx,fy,tw,2);const c3=tw/3;
    const fig=(k,lab,val,dot)=>{if(k){x.fillStyle=bcI(.1);x.fillRect(tx+c3*k,fy+22,2,70)}bcFig(x,tx+c3*k+c3/2,fy+44,c3,lab,val,{lw:'600',ls:19,vs:28,dot})};
    fig(0,f?f.label:'Freshness',f?'Day '+f.d:'–',f?BC_FRESH[f.k]:null);fig(1,'Rating',b.rating?String(b.rating).replace('.5','½'):'–',null);fig(2,'Left',hasBag?gfmt(g)+' g':'–',null);
    if(hasBag){const by=top+CH-50;bcRound(x,tx,by,tw,12,6);x.fillStyle=bcI(.12);x.fill();bcRound(x,tx,by,Math.max(12,tw*clamp(g/b.bag,0,1)),12,6);x.fillStyle=BC.HONEY;x.fill()}
    if(i%2===1||i===list.length-1)bcBrk(y+RH-gp/2)});
  return Math.ceil(list.length/2)*RH-gp}
// A coffee on its plate, as the app shows it: a cream (or medal) rim with a soft shadow, the photo or the origin's tile.
function bcPlate(x,cx,cy,r,img,origin,rim){x.save();x.beginPath();x.arc(cx,cy,r+Math.max(5,r*.09),0,TAU);x.fillStyle=rim||BC.CR;x.shadowColor='rgba(0,0,0,.32)';x.shadowBlur=r*.35;x.shadowOffsetY=r*.12;x.fill();x.restore();bcPic(x,img,origin,cx-r,cy-r,r*2,r*2,r)}
// A deep panel in the season's colour (espresso without Seasons) with its drifting things: the stage the best stand on.
function bcStage(x,X,Y,w,h,r,beam){const SS=BC.SS||{feat:'#3A2418'};bcRound(x,X,Y,w,h,r);x.fillStyle=SS.feat;x.fill();x.save();bcRound(x,X,Y,w,h,r);x.clip();
  if(SS.wide&&beam){x.globalAlpha=.14;const sh=Math.round(w*150/400);x.drawImage(SS.wide,X,Y+h-sh,w,sh);x.globalAlpha=1}
  if(false){const bm=x.createLinearGradient(0,Y,0,Y+h);bm.addColorStop(0,'rgba(255,236,190,.28)');bm.addColorStop(1,'rgba(255,236,190,0)');x.fillStyle=bm;x.beginPath();x.moveTo(X+w/2-60,Y);x.lineTo(X+w/2+60,Y);x.lineTo(X+w/2+300,Y+h);x.lineTo(X+w/2-300,Y+h);x.closePath();x.fill()}
  if(SS.dustD){x.globalAlpha=.45;x.fillStyle=x.createPattern(SS.dustD,'repeat');x.fillRect(X,Y,w,h)}x.globalAlpha=1;x.restore();
}
function bcPic(x,img,origin,X,Y,w,h,r,edge,ew){x.save();bcRound(x,X,Y,w,h,r);x.clip();
  if(img){const s=Math.max(w/img.width,h/img.height),dw=img.width*s,dh=img.height*s;x.drawImage(img,X+(w-dw)/2,Y+(h-dh)/2,dw,dh)}
  // No photo: a tile in the origin's colours (its light ones on a light card), the bean mark on it. Built with palFrom,
  // not cardStyle, which would also restyle the card being drawn.
  else if(r>=Math.min(w,h)/2-1){x.restore();bcLatte(x,X+w/2,Y+h/2,Math.min(w,h)/2,origin);return}
  else{const t=originTheme(origin),L=BC.LIGHT,bg=L?palFrom(t.acc||'#8A5A3B',true).bg:t.bg;
    x.fillStyle=bg?bg[1]:(L?'#EFE3D3':'#4A2E1E');x.fillRect(X,Y,w,h);
    if(L){x.fillStyle='rgba(60,36,20,.05)';x.fillRect(X,Y,w,h)}
    bcBean(x,X+w/2,Y+h/2,Math.min(w,h)*0.42,L?'rgba(60,36,20,.16)':'rgba(255,248,238,.22)',L?'rgba(255,255,255,.35)':'rgba(0,0,0,.18)')}
  x.restore();if(edge){bcRound(x,X,Y,w,h,r);x.lineWidth=ew||3;x.strokeStyle=edge;x.stroke()}}
// The crown over the winner.
function bcCrown(x,cx,cy,s,col){x.save();x.translate(cx-s/2,cy-s/2);x.scale(s/24,s/24);x.beginPath();x.moveTo(3,8);x.lineTo(7.5,12);x.lineTo(12,5);x.lineTo(16.5,12);x.lineTo(21,8);x.lineTo(19,19);x.lineTo(5,19);x.closePath();x.fillStyle=col;x.fill();x.restore()}
const BC_FRESH={rest:'#8FB3D6',peak:'#7CC48A',good:BC.HN,fade:'#D08A6A'};

// Story-sized cards (1080 × 1920, the brew card's size): the footer sits at the bottom, the content above it.
const BC_FOOT=244;
// Chips on one line only: as many as fit, then "+N more".
// A tasting note on a card carries its wheel group's colour (Tropical amber, Candy pink…), the same for a bag's words,
// a brew's notes and your palate.
const bcGroupC=id=>{const n=FW.byId[id];return n?n.hue||n.c:null};
const bcNote=w=>{const n=bbReady(()=>tnLeaf)&&tnLeaf(w);return{t:w,c:(n&&bcGroupC(n.id))||(bbReady(()=>tnColor)?tnColor(w):null)}};

// Your Top 5 of a year, with room to breathe: the title, then a podium (the three medal coffees as framed photos on
// steps in their medal's colours, gold raised in the middle in a soft glow under a crown) with each one's name, roastery
// and rating set in a clean column beneath; 4th and 5th in rows; the honourable mentions on one line. The card is the
// brew card's height and the free space is shared out evenly between the sections.
async function top5CardImg(y){const style=Object.assign({},CARD_STYLE),it=t5Items(y),hm=t5Hm(y),nick=window.PROFILE_OK&&PROFILE&&PROFILE.nick,n=BEANS.filter(b=>beanYear(b)===y).length;
  const imgs=await Promise.all(it.map(async c=>c.b&&c.b.img?bcLoad(await BIMG.get(c.id)):null));
  return bcBlob({style,theme:originTheme(it[0]&&it[0].origin),minH:2620,draw:(x,c)=>{const W=BC.W,P=BC.PAD,IW=W-2*P,H=2620,end=H-BC_FOOT;
    const pod=[2,1,3].map(rk=>it.find(q=>q.rk===rk)).filter(Boolean),rest=it.filter(q=>q.rk>3),RH=128;
    const D={1:[280,350,110],2:[236,295,80],3:[236,295,56]},CG=26,LAB=196;
    let Y=bcHeroCard(x,{pic:{draw:(x,cx,cy,R)=>{x.beginPath();x.arc(cx,cy,R,0,TAU);x.fillStyle=MEDAL[1];x.fill();bcCrown(x,cx,cy+4,R*1.05,BC.CR)}},tag:nick?nick+'’s favourites':'My favourite coffees',title:'Top 5 of',hl:String(y),sub:[n?n+' coffee'+(n===1?'':'s')+' tasted this year':'',hm.length?hm.length+' honourable mention'+(hm.length===1?'':'s'):''].filter(Boolean).join('  ·  ')});
    // The sections' heights, and the space between them.
    const hPod=pod.length?70+D[1][1]+D[1][2]+LAB:0,hRest=rest.length*RH,hHm=hm.length?hmH(x,hm.slice(0,3)):0,secs=[hPod,hRest,hHm].filter(Boolean);
    const gap=96;
    if(pod.length){Y+=gap;const order=pod.map(q=>q.rk),tw=order.reduce((a,r)=>a+D[r][0],0)+CG*(order.length-1),base=Y+70+D[1][1]+D[1][2];let X=(W-tw)/2;const colX={};order.forEach(r=>{colX[r]=X;X+=D[r][0]+CG});
      // The stage: a deep panel in the season's colour, lit from above.
      bcStage(x,36,Y-20,W-72,hPod+20,48,true);
      for(const q of pod){const [w,h,sh]=D[q.rk],X0=colX[q.rk],med=MEDAL[q.rk],stepTop=base-sh,py=stepTop-h-14,i=it.indexOf(q),cx=X0+w/2;
        const sg=x.createLinearGradient(0,stepTop,0,base);sg.addColorStop(0,hexA(med,.95));sg.addColorStop(1,hexA(med,.5));bcRound(x,X0,stepTop,w,sh,[12,12,0,0]);x.fillStyle=sg;x.fill();
        x.save();bcRound(x,X0,stepTop,w,sh,[12,12,0,0]);x.clip();x.fillStyle='rgba(255,255,255,.32)';x.fillRect(X0,stepTop,w,3);x.restore();
        x.font='800 '+(q.rk===1?62:48)+'px '+BC.D;x.fillStyle='rgba(36,22,14,.6)';x.textAlign='center';x.fillText(String(q.rk),cx,stepTop+sh/2+(q.rk===1?22:17));
        // The coffee on its plate, rimmed in its medal, above its step.
        const pr=Math.round(w/2)-26,pcy=stepTop-pr-34;bcPlate(x,cx,pcy,pr,imgs[i],q.origin,med);
        if(q.rk===1)bcCrown(x,cx,pcy-pr-48,58,med);
        // Its label below the floor: name, roastery, rating.
        let ty=base+60;x.textAlign='center';x.font='800 '+(q.rk===1?32:27)+'px '+BC.D;x.fillStyle=BC.CR;const nl=bcWrap(x,q.name,w+(q.rk===1?10:0),2),lh=q.rk===1?38:33;nl.forEach((l,k)=>x.fillText(l,cx,ty+k*lh));ty+=(nl.length-1)*lh;
        if(q.roaster){ty+=36;x.font='500 22px '+BC.F;x.fillStyle='rgba(255,248,238,.72)';x.fillText(bcWrap(x,q.roaster,w,1)[0],cx,ty)}
        if(q.rating){const t=String(q.rating).replace('.5','½');x.font='800 22px '+BC.F;const pw=x.measureText(t).width+28;bcRound(x,cx-pw/2,ty+16,pw,34,17);x.fillStyle=BC.HN;x.fill();x.fillStyle='#24160E';x.fillText(t,cx,ty+40)}x.textAlign='left'}
      Y+=hPod}
    if(rest.length){Y+=gap;bcPane(x,P,Y,IW,hRest,28,MEDAL[4]);
      rest.forEach((q,k)=>{const ry=Y+k*RH,i=it.indexOf(q),med=MEDAL[q.rk],cy=ry+RH/2;if(k){x.fillStyle=bcI(.09);x.fillRect(P+28,ry,IW-56,1.5)}
        x.font='800 34px '+BC.D;x.fillStyle=hexA(med,.95);x.textAlign='center';x.fillText(String(q.rk),P+56,cy+12);x.textAlign='left';
        bcPlate(x,P+96+(RH-44)/2,ry+RH/2,(RH-44)/2-6,imgs[i],q.origin,med);
        const sw=q.rating?5*22*1.18:0,tx=P+96+RH-44+26,tw2=W-P-28-sw-24-tx;x.font='700 30px '+BC.D;x.fillStyle=BC.INK;x.fillText(bcWrap(x,q.name,tw2,1)[0],tx,cy-5);
        x.font='500 22px '+BC.F;x.fillStyle=BC.MUTED;x.fillText(bcWrap(x,[q.roaster,q.origin?originName(q.origin):''].filter(Boolean).join('  ·  ')||MEDALN[q.rk]+' place',tw2,1)[0],tx,cy+29);
        if(q.rating)bcRating(x,'beans',q.rating,W-P-28-sw,cy,22)});
      Y+=hRest}
    if(hm.length){Y+=gap;bcLabel(x,'Honourable mentions',P,Y+22);Y=bcChips(x,hm.slice(0,3),Y+48)}
    return bcFoot(x,c,Y,'From my coffees')}})}

// Your shelf: every bag you're drinking as a row in one panel (photo, name, roastery and origin, a freshness tag, your
// rating, and a ring for what's left). The card is as long as your shelf: a row per bag, up to twelve.
async function shelfCardImg(){const style=Object.assign({},CARD_STYLE),sh=shelfOrder(),nick=window.PROFILE_OK&&PROFILE&&PROFILE.nick;
  const many=sh.length>12,shown=many?sh.slice(0,11):sh,more=sh.length-shown.length,imgs=await Promise.all(shown.map(async b=>b.img?bcLoad(await BIMG.get(b.id)):null));
  const ros=new Set(sh.map(b=>(b.roaster||'').toLowerCase()).filter(Boolean)).size,ors=new Set(sh.map(realO).filter(Boolean)).size;
  const notes=[];sh.forEach(b=>(b.flavours||'').split(/\s*[,;·]\s*/).filter(Boolean).forEach(f=>{if(!notes.some(q=>q.toLowerCase()===f.toLowerCase()))notes.push(f)}));
  const rhS=shown.length<=3?200:176,minH=900+Math.ceil(shown.length/2)*590+(more?64:0)+(notes.length?520:0)+BC_FOOT+40;const flags=await Promise.all(shown.map(b=>bcLoadPx(bcFlagSrc(b.origin),64,48)));
  return bcBlob({style,theme:originTheme(sh[0]&&sh[0].origin),minH,draw:(x,c)=>{const W=BC.W,P=BC.PAD,IW=W-2*P,rh=rhS;
    let Y=bcHeroCard(x,{pic:imgs[0]?{img:imgs[0]}:null,tag:nick?nick+'’s coffees':'My coffees',title:'Drinking',hl:'now',stats:[[sh.length,sh.length===1?'bag open':'bags open'],[ros,ros===1?'roastery':'roasteries'],[ors,ors===1?'origin':'origins']]});Y+=60;
    const ph=bcCoffeeCards(x,Y,shown,imgs,flags)+(more?64:0);
    if(more){const my=Y+ph-64;x.font='600 26px '+BC.F;x.fillStyle=BC.MUTED;x.textAlign='center';x.fillText('and '+more+' more bag'+(more===1?'':'s'),W/2,my+30);x.textAlign='left'}
    Y+=ph;
    if(notes.length){Y+=70;bcLabel(x,'In my cups',P,Y);Y=bcBubbles(x,notes,Y+36)}
    return bcFoot(x,c,Y,'From my coffees')}})}
// A roastery's mark on a card: its logo on white, or its initials on its own colour (as in the app).
function bcRoMark(x,img,name,X,Y,s){x.save();bcRound(x,X,Y,s,s,s*.26);x.clip();
  if(img){x.fillStyle='#FFFFFF';x.fillRect(X,Y,s,s);const k=Math.min(s/img.width,s/img.height)*.84,dw=img.width*k,dh=img.height*k;x.drawImage(img,X+(s-dw)/2,Y+(s-dh)/2,dw,dh)}
  else{const h=roHue(name);x.fillStyle='hsl('+h+',38%,30%)';x.fillRect(X,Y,s,s);x.fillStyle='hsl('+h+',60%,88%)';x.font='800 '+Math.round(s*.36)+'px '+BC.D;x.textAlign='center';x.fillText(roIni(name),X+s/2,Y+s/2+s*.13);x.textAlign='left'}
  x.restore()}
const bcCount=(n,w)=>n+' '+w+(n===1?'':'s');
// One roastery: its logo and name, your average in beans, the counts, then its coffees (your favourite from them first,
// then the best rated) with their photos and ratings, and the flavours you found in them.
async function roasteryCardImg(name){const r=roFind(name);if(!r)return null;const style=Object.assign({},CARD_STYLE),nick=window.PROFILE_OK&&PROFILE&&PROFILE.nick;
  const pid=roFavBeans()[roKey(r.name)],list=[...r.list].sort((a,b)=>(b.id===pid)-(a.id===pid)||(b.rating||0)-(a.rating||0)||String(beanDay(b)).localeCompare(String(beanDay(a))));
  const many=list.length>10,shown=many?list.slice(0,9):list,more=list.length-shown.length;
  const [logo,...imgs]=await Promise.all([bcLoad(roLogo(r.name)),...shown.map(async b=>b.img?bcLoad(BIMG.peekThumb(b.id)||await BIMG.thumb(b.id)):null)]);
  const ors=new Set(list.map(realO).filter(Boolean)).size,notes=[];list.forEach(b=>(b.flavours||'').split(/\s*[,;·]\s*/).filter(Boolean).forEach(f=>{if(notes.length<12&&!notes.some(q=>q.toLowerCase()===f.toLowerCase()))notes.push(f)}));
  const rh=170,minH=900+Math.ceil(shown.length/2)*590+(more?64:0)+(notes.length?520:0)+BC_FOOT+40;const flags=await Promise.all(shown.map(b=>bcLoadPx(bcFlagSrc(b.origin),64,48)));
  return bcBlob({style,theme:originTheme(list[0]&&list[0].origin),minH,draw:(x,c)=>{const W=BC.W,P=BC.PAD,IW=W-2*P;
    let Y=bcHeroCard(x,{pic:{draw:(x,cx,cy,R)=>bcRoMark(x,logo,r.name,cx-R*.72,cy-R*.72,R*1.44)},tag:nick?'From '+nick+'’s roasteries':'From my roasteries',title:r.name,rating:r.avg||0,stats:[[list.length,list.length===1?'coffee':'coffees'],[ors,ors===1?'origin':'origins'],[r.bags,r.bags===1?'bag':'bags']]});Y+=60;
    // Its coffees on the shelf, your favourite first.
    const ph=bcCoffeeCards(x,Y,shown,imgs,flags,{pid})+(more?64:0);
    if(more){const my=Y+ph-64;x.font='600 26px '+BC.F;x.fillStyle=BC.MUTED;x.textAlign='center';x.fillText('and '+bcCount(more,'more coffee'),W/2,my+30);x.textAlign='left'}
    Y+=ph;if(notes.length){Y+=70;bcLabel(x,'In their coffees',P,Y);Y=bcBubbles(x,notes,Y+36)}
    return bcFoot(x,c,Y,'From my coffees')}})}
// All your roasteries: your favourite first on its own, then every one, most coffees first, with its logo, how many
// coffees and origins, and your average in beans.
async function roasteriesCardImg(){const style=Object.assign({},CARD_STYLE),nick=window.PROFILE_OK&&PROFILE&&PROFILE.nick,all=roasteries();
  const many=all.length>14,shown=many?all.slice(0,13):all,more=all.length-shown.length,fk=roKey(favRo()),fav=all.find(r=>roKey(r.name)===fk)||all.filter(r=>r.avg).sort((a,b)=>b.avg-a.avg||b.list.length-a.list.length)[0];
  const logos=await Promise.all(shown.map(r=>bcLoad(roLogo(r.name)))),coffees=all.reduce((a,r)=>a+r.list.length,0),ors=new Set(all.flatMap(r=>r.list.map(realO)).filter(Boolean)).size;
  const rh=132,minH=130+118+40+58+48+shown.length*rh+(more?64:0)+BC_FOOT+40;
  return bcBlob({style,theme:originTheme(all[0]&&all[0].list[0]&&all[0].list[0].origin),minH,draw:(x,c)=>{const W=BC.W,P=BC.PAD,IW=W-2*P;
    let Y=bcHeroCard(x,{pic:null,tag:nick?nick+'’s coffees':'My coffees',title:'My',hl:'roasteries',stats:[[all.length,all.length===1?'roastery':'roasteries'],[coffees,coffees===1?'coffee':'coffees'],[ors,ors===1?'origin':'origins']]});Y+=60;
    // A tile each, three across: the roastery's mark, its name (your favourite starred), its coffees and origins, your average.
    const cols=3,gp=14,tw=(IW-gp*(cols-1))/cols,TH=318,rr=Math.ceil(shown.length/cols);
    shown.forEach((r,i)=>{const X=P+(i%cols)*(tw+gp),ty=Y+Math.floor(i/cols)*(TH+gp),cx=X+tw/2,ms=118,o=new Set(r.list.map(realO).filter(Boolean)).size,star=r===fav;
      bcGlass(x,X,ty,tw,TH,30,'hsl('+roHue(r.name)+',45%,45%)');x.save();x.shadowColor='rgba(0,0,0,.3)';x.shadowBlur=20;x.shadowOffsetY=8;bcRound(x,cx-ms/2,ty+28,ms,ms,ms*.26);x.fillStyle=BC.CR;x.fill();x.restore();bcRoMark(x,logos[i],r.name,cx-ms/2,ty+28,ms);
      if(star){x.beginPath();x.arc(cx+ms/2,ty+28,20,0,TAU);x.fillStyle=BC.HONEY;x.fill();x.font='800 22px '+BC.D;x.fillStyle='#24160E';x.textAlign='center';x.fillText('★',cx+ms/2,ty+36)}
      x.textAlign='center';x.font='800 27px '+BC.D;x.fillStyle=BC.INK;x.fillText(bcWrap(x,r.name,tw-24,1)[0],cx,ty+28+ms+50);
      x.font='500 21px '+BC.F;x.fillStyle=BC.MUTED;x.fillText(bcWrap(x,bcCount(r.list.length,'coffee')+(o?'  ·  '+bcCount(o,'origin'):''),tw-20,1)[0],cx,ty+28+ms+82);x.textAlign='left';
      if(r.avg){x.font='800 22px '+BC.F;const pw=x.measureText(String(Math.round(r.avg*10)/10).replace(/\.5$/,'½')).width+44;bcHPill(x,r.avg,cx-pw/2,ty+28+ms+122)}
      if(i%cols===cols-1||i===shown.length-1)bcBrk(ty+TH+gp/2)});
    const ph=rr*(TH+gp)-gp+(more?64:0);
    if(more){const my=Y+rr*(TH+gp)-gp;x.font='600 26px '+BC.F;x.fillStyle=BC.MUTED;x.textAlign='center';x.fillText('and '+bcCount(more,'more roaster').replace(/roasters$/,'roasteries').replace(/roaster$/,'roastery'),W/2,my+46);x.textAlign='left'}
    Y+=ph;return bcFoot(x,c,Y,'From my coffees')}})}
// How tall a set of chips will be once wrapped (the same measure bcChips uses).
function hmH(x,items){const W=BC.W,P=BC.PAD;x.font='500 27px '+BC.F;let px=P,rows=1;for(const t of items){const w=x.measureText(t).width+48;if(px+w>W-P){px=P;rows++}px+=w+12}return 48+56+(rows-1)*70}
// Counts as pills: the figure in the accent, the word after it.

// Your gallery: every coffee you've collected, by roastery (A to Z, newest first within each), hung like prints on a wall, each framed with a small
// name card beneath (name, roastery, rating) and a medal on the ones that made a year's top 5; then where they're from.
// The card grows with the collection and shows all of it: three across for a small one, then four, five and six.
async function galleryCardImg(full){const style=Object.assign({},CARD_STYLE),nick=window.PROFILE_OK&&PROFILE&&PROFILE.nick;
  // More to a row as the gallery grows. The image shows up to 120 coffees (your Top 5s, then the best rated, then the
  // latest, in gallery order) and how many more, so it stays a length messaging apps keep readable; the PDF has them all.
  const all=galleryOrder(),N=all.length,cols=N<=9?3:N<=40?4:N<=90?5:6,K={3:0,4:1,5:2,6:3}[cols],pick=a=>a[K],CAP=120;
  const keep=!full&&N>CAP?new Set([...all].sort((a,b)=>(beanRank(a)?0:1)-(beanRank(b)?0:1)||(b.rating||0)-(a.rating||0)||String(beanDay(b)).localeCompare(String(beanDay(a)))).slice(0,CAP)):null;
  const shown=keep?all.filter(b=>keep.has(b)):all,more=N-shown.length;
  const imgs=await Promise.all(shown.map(async b=>b.img?bcLoad(cols===3?(BIMG.peek(b.id)||await BIMG.get(b.id)):(BIMG.peekThumb(b.id)||await BIMG.thumb(b.id))):null));
  const gapG=pick([30,22,18,14]),cwG=(BC.W-2*BC.PAD-gapG*(cols-1))/cols,chG=cwG+pick([118,104,92,84])+pick([30,27,23,21]),minH=900+Math.ceil(shown.length/cols)*(chG+gapG)+600+(more?80:0);
  const ros=new Set(all.map(b=>(b.roaster||'').toLowerCase()).filter(Boolean)).size,orc=new Map();all.forEach(b=>{if(b.origin)orc.set(b.origin,(orc.get(b.origin)||0)+1)});
  // Each origin's flag, for its pill under the wall.
  const oflag=new Map(await Promise.all([...orc.keys()].filter(k=>k&&k!=='blend').map(async k=>[k,await bcLoadPx(bcFlagSrc(k),72,54)])));
  const first=all.length?all.map(beanDay).sort()[0]:'',since=first?new Date(first+'T12:00').toLocaleDateString(undefined,{month:'short',year:'numeric'}):'';
  return bcBlob({style,theme:originTheme(all[0]&&all[0].origin),minH,draw:(x,c)=>{const W=BC.W,P=BC.PAD,IW=W-2*P;
    let Y=bcHeroCard(x,{pic:imgs[0]?{img:imgs[0]}:null,tag:nick?nick+'’s coffee journey':'My coffee journey',title:'My',hl:'coffees',stats:[[all.length,all.length===1?'coffee':'coffees'],[ros,ros===1?'roastery':'roasteries'],[orc.size,orc.size===1?'origin':'origins']]});Y+=60;
    // The wall: framed prints in a grid.
    // Whole pixels throughout, so every frame's edge is crisp, and the grid centred under the title.
    const gap=gapG,cw=Math.floor((IW-gap*(cols-1))/cols),gx=P+Math.floor((IW-(cw*cols+gap*(cols-1)))/2),mat=pick([14,10,8,7]),phH=cw-mat*2,nlh=pick([30,27,23,21]),two=(x.font='800 '+pick([25,22,19,17])+'px '+BC.D,shown.some(b=>bcWrap(x,beanTitle(b),cw-mat*2-8,2).length>1)),lab=pick([118,104,92,84])+(two?nlh:0),ch=mat+phH+lab;
    shown.forEach((b,i)=>{const col=i%cols,row=Math.floor(i/cols),X=gx+col*(cw+gap),yy=Math.round(Y+row*(ch+gap)),rk=beanRank(b);
      // The frame: a pane with a fine edge, the photo inset like a mounted print.
      // A soft shadow under each frame for a small wall; a large one keeps the fine edge only (blurring dozens of shadows is slow).
      bcPane(x,X,yy,cw,ch,24,typeof regCol==='function'?regCol(b.origin):null);bcPlate(x,X+cw/2,yy+mat+phH/2,Math.round(phH/2-phH*.1),imgs[i],b.origin);
      if(rk){const r=pick([24,20,17,15]),bx=X+cw-mat-r-8,by=yy+mat+r+8,med=MEDAL[rk];x.beginPath();x.arc(bx,by,r,0,TAU);x.fillStyle=med;x.fill();x.lineWidth=3;x.strokeStyle='rgba(18,11,7,.6)';x.stroke();
        if(rk<=3)bcCrown(x,bx,by+1,r*1.05,'#24160E');else{x.font='800 '+Math.round(r*0.95)+'px '+BC.D;x.fillStyle='#24160E';x.textAlign='center';x.fillText(String(rk),bx,by+r*0.34);x.textAlign='left'}}
      // The name card.
      const tx=X+mat+4,tw=cw-mat*2-8;let ty=yy+mat+phH+pick([40,36,32,29]);x.font='800 '+pick([25,22,19,17])+'px '+BC.D;x.fillStyle=BC.INK;x.textAlign='center';const nl=bcWrap(x,beanTitle(b),tw,two?2:1);nl.forEach((l,j)=>x.fillText(l,X+cw/2,ty+j*nlh));ty+=(nl.length-1)*nlh;x.textAlign='left';
      // The line under the name: roastery and origin when both fit, else the roastery alone (the gallery's order), never a lone "…".
      x.font='500 '+pick([20,18,16,15])+'px '+BC.F;x.fillStyle=BC.MUTED;const both=[b.roaster,b.origin?originName(b.origin):''].filter(Boolean).join(' · '),meta=x.measureText(both).width<=tw?both:(b.roaster||(b.origin?originName(b.origin):'')||'–');
      x.textAlign='center';x.fillText(bcWrap(x,meta,tw,1)[0],X+cw/2,ty+pick([30,27,24,22]));x.textAlign='left';
      if(b.rating){const sz=pick([18,15,13,12]);bcRating(x,'beans',b.rating,X+cw/2-5*sz*1.18/2,ty+pick([62,56,50,46]),sz)}});
    for(let r=1;r<=Math.ceil(shown.length/cols);r++)bcBrk(Y+r*(ch+gap)-gap/2);
    Y+=Math.ceil(shown.length/cols)*(ch+gap)-gap;
    if(more){Y+=52;x.font='600 26px '+BC.F;x.fillStyle=BC.MUTED;x.textAlign='center';x.fillText('and '+more+' more coffee'+(more===1?'':'s'),W/2,Y);x.textAlign='left'}
    if(orc.size){Y+=64;bcLabel(x,'Where they’re from',P,Y);Y=bcChips(x,[...orc].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([k,v])=>({t:originName(k)+(v>1?'  ×'+v:''),img:oflag.get(k)||null})),Y+26)}
    return bcFoot(x,c,Y,'From my coffees')}})}

// Your passport: a stamp for every origin you've had, inked in its own colours and set at a slight angle as if pressed
// by hand, with the bags and since when under each; then how far you are in each region, and your blends.
// Four stamps to a row; past 40 stamps, the latest 39 and how many more.
async function passportCardImg(){const style=Object.assign({},CARD_STYLE),D=passportData(),nick=window.PROFILE_OK&&PROFILE&&PROFILE.nick;
  const CAP=40,shown=D.got.length>CAP?D.got.slice(-(CAP-1)):D.got,more=D.got.length-shown.length,cols=4,rows=Math.ceil(shown.length/cols);
  const regs=D.regs.filter(r=>r.have).concat(D.nbl?[{name:'Blends',color:'#4F8A74',have:D.nbl,all:0}]:[]),rowH=226+92;
  const minH=130+118+40+58+56+(regs.length?80+regs.length*62:0)+64+rows*rowH+(more?70:0)+BC_FOOT+60;
  const mon=iso=>new Date(iso+'T12:00').toLocaleDateString(undefined,{month:'short',year:'numeric'}),flags=await Promise.all(shown.map(k=>k==='blend'?null:bcLoadPx(bcFlagSrc(k),64,48)));
  return bcBlob({style,theme:originTheme(D.got[D.got.length-1]),minH,draw:(x,c)=>{const W=BC.W,P=BC.PAD,IW=W-2*P;
    const nr=D.regs.filter(r=>r.have).length;let Y=bcHeroCard(x,{pic:{stamp:{key:'passport',name:nick?nick+'’s passport':'Coffee passport',sub:D.onMap+' origin'+(D.onMap===1?'':'s')+' · '+new Date().getFullYear(),acc:BC.HN,bg:['#2E1C12','#2E1C12','#2E1C12']}},tag:nick?nick+'’s coffee passport':'My coffee passport',title:'Coffee',hl:'passport',stats:[[D.onMap,D.onMap===1?'origin':'origins'],[nr,nr===1?'region':'regions']].concat(D.nbl?[[D.nbl,D.nbl===1?'blend':'blends']]:[])});Y+=60;
    // Regions: a ring each on the season's stage, filled by how many of its origins you've had, in the region's colour.
    if(regs.length){bcLabel(x,'Regions',P,Y);Y+=26;const per=regs.length<=4?regs.length:3,rr=Math.ceil(regs.length/per),th=268,gp=14,SH=40+rr*(th+gp)-gp+40;bcStage(x,36,Y,W-72,SH,44,false);
      const tw=(IW-gp*(per-1))/per;regs.forEach((r,i)=>{const X=P+(i%per)*(tw+gp),ty=Y+40+Math.floor(i/per)*(th+gp),cx=X+tw/2,R=Math.min(70,tw/2-26),cy=ty+28+R,f=r.all?Math.min(1,r.have/r.all):1;
        bcRound(x,X,ty,tw,th,26);x.fillStyle='rgba(255,248,238,.09)';x.fill();x.lineWidth=14;x.lineCap='round';x.beginPath();x.arc(cx,cy,R,0,TAU);x.strokeStyle='rgba(255,248,238,.14)';x.stroke();
        x.beginPath();x.arc(cx,cy,R,-Math.PI/2,-Math.PI/2+TAU*clamp(f,.04,1));x.strokeStyle=r.color;x.stroke();
        x.textAlign='center';x.font='800 42px '+BC.D;x.fillStyle=BC.CR;x.fillText(r.all?r.have+'/'+r.all:String(r.have),cx,cy+15);
        let rf=27;x.font='700 27px '+BC.F;while(x.measureText(r.name).width>tw-16&&rf>19){rf--;x.font='700 '+rf+'px '+BC.F}x.fillStyle='rgba(255,248,238,.85)';x.fillText(bcWrap(x,r.name,tw-16,1)[0],cx,ty+th-30);x.textAlign='left'});
      Y+=SH+70}
    // The stamps.
    bcLabel(x,'Stamps',P,Y);Y+=30;const cw=IW/cols,PG=rows*rowH+40;bcRound(x,P-16,Y-10,IW+32,PG,34);x.fillStyle=BC.CR2;x.fill();bcRound(x,P,Y+6,IW,PG-32,24);x.setLineDash([10,9]);x.lineWidth=2;x.strokeStyle='rgba(122,74,46,.28)';x.stroke();x.setLineDash([]);Y+=10;
    shown.forEach((k,i)=>{const col=i%cols,row=Math.floor(i/cols),cx=P+col*cw+cw/2,top=Y+row*rowH,cy=top+113,sc=0.96;
      x.save();x.translate(cx,cy);x.rotate((((i*37)%15)-7)*Math.PI/180);x.scale(sc,sc);{const T0=originTheme(k)||OT.house;bcStamp(x,0,0,{key:k,name:T0.name,sub:T0.sub,acc:mixHex(T0.acc||'#8A5A3B','#2A1A0E',.3),bg:[BC.CR2,BC.CR2,BC.CR2]})}x.restore();
      x.textAlign='center';x.font='700 25px '+BC.D;x.fillStyle='#2A1A0E';const nm=bcWrap(x,originName(k),cw-60,1)[0],nw=x.measureText(nm).width,fl=flags[i];if(fl){const X0=cx-(nw+42)/2;x.drawImage(fl,X0,top+226+10,32,24);x.textAlign='left';x.fillText(nm,X0+42,top+226+30);x.textAlign='center'}else x.fillText(nm,cx,top+226+30);
      const n=k==='blend'?D.nbl:D.nBags(k),sub=(k==='blend'?n+' blend'+(n===1?'':'s'):n+' bag'+(n===1?'':'s'))+' · '+mon(D.first(k));
      x.font='500 20px '+BC.F;x.fillStyle='rgba(42,26,14,.62)';x.fillText(bcWrap(x,sub,cw-16,1)[0],cx,top+226+60);x.textAlign='left';if(col===cols-1)bcBrk(top+rowH)});
    Y+=rows*rowH+20;
    if(more){Y+=20;x.font='600 26px '+BC.F;x.fillStyle=BC.MUTED;x.textAlign='center';x.fillText('and '+more+' more stamp'+(more===1?'':'s')+' in the passport',W/2,Y);x.textAlign='left';Y+=30}
    return bcFoot(x,c,Y,'From my coffee passport')}})}

/* ---------- Sharing and saving the image ---------- */
// Share where the phone can (WhatsApp, Instagram, Photos). Otherwise, and for Save on a phone, the card opens full size,
// where press-and-hold saves it: phone browsers can refuse a script-started download (Chrome on Android reports it as
// "Download failed"), so the viewer is the dependable way to keep it.
async function shareCard(blob,name,title,save){const file=name+'.jpg';
  if(NATIVE){try{await nativeShare(title,file,blob);return}catch(e){if(/cancel/i.test(e&&e.message||''))return}}
  if(!save&&navigator.canShare){const f=new File([blob],file,{type:'image/jpeg'});try{if(navigator.canShare({files:[f]})){await navigator.share({files:[f],title});return}}catch(e){if(e&&e.name==='AbortError')return}}
  if(matchMedia('(pointer:coarse)').matches||!save){cardViewer(blob,file,title);return}
  saveFile(file,blob)}
function cardViewer(blob,file,title){const d=$('vd'),u=URL.createObjectURL(blob);
  $('vd-in').innerHTML='<div class="vd-head" style="--c:#C9964A"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:#C9964A"></i>Brew card</span><h2 id="vd-title">'+esc(title)+'</h2></div>'+
    '<div class="vd-body"><img class="cardview" src="'+u+'" alt="'+esc(title)+'"><p class="hint" style="text-align:center">Press and hold the image to save it to your phone, or download it.</p>'+
    '<div class="actions"><a class="btn" id="cv-dl" download="'+esc(file)+'">Download</a>'+(navigator.canShare?icoBtn('share','id="cv-share"','Share this image'):'')+'</div></div>';
  // A data link, not a blob one: it survives the hand-off to the phone's download manager.
  const rd=new FileReader();rd.onload=()=>{const a=$('cv-dl');if(a)a.href=rd.result};rd.readAsDataURL(blob);
  const sb=$('cv-share');if(sb)sb.onclick=async()=>{const f=new File([blob],file,{type:'image/jpeg'});try{if(navigator.canShare({files:[f]}))await navigator.share({files:[f],title});else toast('This browser can’t share images. Press and hold the image to save it')}catch(e){if(!e||e.name!=='AbortError')toast('Sharing was blocked. Press and hold the image to save it')}};
  d.addEventListener('close',()=>setTimeout(()=>URL.revokeObjectURL(u),60000),{once:true});showDlg(d);d.scrollTop=0;$('vd-x').onclick=()=>d.close()}
// The brew log's cards read snapshots with okSnap above; the log drew before this file ran, so it draws again now.
window.CARD_OK=true;
// The log's Brew again buttons need this file, so the log is drawn again now it's here.
try{if(typeof renderLogList==='function')renderLogList()}catch(e){}
// Once: brews logged before entries kept their recipe's key get it now, from the name they have, so renaming the
// recipe later keeps them linked. Only your own brews (a shared log's others are theirs to update).
try{if(!localStorage.getItem('bb-lrk')){let n=0;for(const l of LOG)if(l&&l.snap&&l.snap.rec&&!l.snap.rk&&isMine(l)){const i=RECIPES.findIndex(r=>r.name===l.snap.rec);if(i>=0){l.snap.rk=rkey(RECIPES[i]);n++}}
  if(n)save('bb-log',LOG);localStorage.setItem('bb-lrk','1')}}catch(e){}
try{renderLogList()}catch(e){}

/* ---------- A share without a card of its own: its text, set in the cards' style ---------- */
// The same header, panes, labels and footer as every other card, so a PDF of a list or a guide looks like the rest.
// Laid out twice: once to measure (on a scratch canvas), then drawn on a canvas exactly that tall.
// A review: on the season's deep stage. Who wrote it (their initial in a honey disc) and the rating they gave in
// beans; the words large and centred under a quote mark; then their favourite, on a plate with its rating.
function bcReview(x,Y,text,o,measure){o=o||{};const W=BC.W,P=BC.PAD,IW=W-2*P,F=BC.F,D=BC.D,X0=P+48,X1=P+IW-48,cx=W/2,CR=BC.CR,HN=BC.HN,MU='rgba(255,248,238,.68)';
  const fs=text.length<70?52:text.length<160?42:36,lh=Math.round(fs*1.28);x.font='600 '+fs+'px '+D;const L=bcWrap(x,text,IW-150,9);
  const HD=136,QT=150+L.length*lh,FV=o.fav?150:0,h=HD+QT+FV+(o.fav?0:16);if(measure)return h;
  bcStage(x,P,Y,IW,h,40);const keep=[BC.HONEY,BC.INK,BC.LIGHT];BC.HONEY=HN;BC.INK=CR;BC.LIGHT=false;
  // Who, and their rating.
  const mx=X0+36,my=Y+70;x.beginPath();x.arc(mx,my,36,0,TAU);x.fillStyle=HN;x.fill();
  if(o.name){x.font='800 34px '+D;x.fillStyle='#24160E';x.textAlign='center';x.fillText(o.name.trim()[0].toUpperCase(),mx,my+12);x.textAlign='left'}else bcBean(x,mx,my,34,'#24160E');
  let rw=0;if(o.r){const sz=30,bw=5*sz*1.18;x.font='800 32px '+D;const vt=String(Math.round(o.r*10)/10).replace(/\.5$/,'½');rw=x.measureText(vt).width+16+bw;
    x.textAlign='right';x.fillStyle=HN;x.fillText(vt,X1,my+11);x.textAlign='left';bcRating(x,'beans',Math.round(o.r*2)/2,X1-rw,my,sz)}
  const nw=X1-rw-30-(mx+54);x.font='800 30px '+D;x.fillStyle=CR;x.fillText(bcWrap(x,o.name?o.name+'’s review':'My review',nw,1)[0],mx+54,my-4);
  if(o.what){x.font='500 23px '+F;x.fillStyle=MU;x.fillText(bcWrap(x,o.what,nw,1)[0],mx+54,my+28)}
  x.fillStyle='rgba(255,248,238,.14)';x.fillRect(X0,Y+HD,X1-X0,2);
  // The words.
  x.textAlign='center';x.font='800 150px Georgia,serif';x.fillStyle=HN;x.fillText('“',cx,Y+HD+140);
  x.font='600 '+fs+'px '+D;x.fillStyle=CR;L.forEach((l,j)=>{const by=Y+HD+150+j*lh+fs*.2;x.fillText(l,cx,by);bcBrk(by+16)});x.textAlign='left';
  // Their favourite.
  if(o.fav){const fy=Y+HD+QT,f=o.fav,pr=46,pcx=X0+pr+6,pcy=fy+FV/2-8;x.fillStyle='rgba(255,248,238,.14)';x.fillRect(X0,fy-14,X1-X0,2);
    bcPlate(x,pcx,pcy,pr,f.img,f.o);const tx=pcx+pr+30;let pw=0;if(f.r){x.font='800 22px '+F;pw=x.measureText(String(Math.round(f.r*10)/10).replace(/\.5$/,'½')).width+44;bcHPill(x,f.r,X1-pw,pcy)}
    x.font='700 22px '+F;x.fillStyle=HN;x.fillText('Favourite',tx,pcy-20);x.font='800 30px '+D;x.fillStyle=CR;x.fillText(bcWrap(x,f.t,X1-pw-24-tx,1)[0],tx,pcy+16);
    if(f.sub){x.font='500 22px '+F;x.fillStyle=MU;x.fillText(bcWrap(x,f.sub,X1-pw-24-tx,1)[0],tx,pcy+46)}}
  [BC.HONEY,BC.INK,BC.LIGHT]=keep;return h}
function docCardLay(x,doc,draw){const W=BC.W,P=BC.PAD,IW=W-2*P,F=BC.F;let Y=bcHeroCard(x,Object.assign({tag:[doc.kicker||'The Brew Bench',new Date().toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})].join('  ·  '),title:doc.title||'',sub:doc.sub||''},doc.hero||{},{measure:!draw}));Y+=14;
  const T=(s,font,col,X,y)=>{if(draw){x.font=font;x.fillStyle=col;x.fillText(s,X,y)}};
  Y+=24;
  const linked=doc.link&&!doc.blocks.some(b=>b.p===doc.link)?[{h:'Open it in The Brew Bench',p:doc.link}]:[];
  for(const b of doc.blocks.concat(linked)){if(b.textOnly)continue;
    if(b.h){if(draw)bcBrk(Y+20);Y+=64;if(draw)bcLabel(x,b.h,P,Y);Y+=10}
    // Words: a glass panel with a honey edge.
    if(b.p){x.font='500 29px '+F;const L=bcWrap(x,b.p,IW-84,400),h=48+L.length*41;Y+=18;if(draw){bcPane(x,P,Y,IW,h,26);x.fillStyle=BC.HONEY;bcRound(x,P+24,Y+24,6,h-48,3);x.fill();L.forEach((l,j)=>{T(l,'500 29px '+F,BC.INK,P+56,Y+56+j*41);bcBrk(Y+66+j*41)})}Y+=h}
    // Facts: frosted tiles two across, the label small over the value; a long value takes the whole row.
    if(b.kv&&b.kv.length){Y+=18;const G=16,hw=(IW-G)/2;x.font='700 31px '+F;
      const it=b.kv.map(([k,v])=>{const s=String(v),half=bcWrap(x,s,hw-52,9);return{k:bcCap(String(k)),s,wide:half.length>3}}),rows=[];
      for(let i=0;i<it.length;i++){const a=it[i],n=it[i+1];if(!a.wide&&n&&!n.wide){rows.push([a,n]);i++}else rows.push([a])}
      rows.forEach(r=>{const w=r.length===2?hw:IW;r.forEach(c=>{x.font='700 31px '+F;c.L=bcWrap(x,c.s,w-52,8)});const h=124+Math.max(...r.map(c=>c.L.length))*40+20;
        // Each fact centred in its tile, its icon on a disc above (as the app's fact tiles).
        if(draw){if(Y>P)bcBrk(Y-G/2);r.forEach((c,ci)=>{const X=P+ci*(hw+G),cx=X+w/2;bcGlass(x,X,Y,w,h,26);bcChip(x,c.k,cx,Y+46);
          x.textAlign='center';x.font='600 23px '+F;x.fillStyle=BC.MUTED;x.fillText(bcWrap(x,c.k,w-52,1)[0],cx,Y+106);c.L.forEach((l,j)=>T(l,'700 31px '+F,BC.INK,cx,Y+150+j*40));x.textAlign='left'})}
        Y+=h+G});Y-=G}
    if(b.review){Y+=18;const h=bcReview(x,Y,b.review,b,!draw);Y+=h}
    // Doors (an advent box): square frosted cards two across like the shelf, tinted with the coffee's region, the coffee
    // on a plate breaking out of the top with its door number, its name, flag and origin, and its rating when rated.
    if(b.doors&&b.doors.length){Y+=26;const gp=22,cw=(IW-gp)/2,CH=300,OV=78,pr=80,RH=OV+CH+gp;
      b.doors.forEach(([n,t,sb,r,o],i)=>{const X=P+(i%2)*(cw+gp),top=Y+Math.floor(i/2)*RH+OV,cx=X+cw/2,tw=cw-60;if(!draw)return;
        bcGlass(x,X,top,cw,CH,44,o&&typeof regCol==='function'?regCol(o):null);bcPlate(x,cx,top+4,pr,b._im&&b._im[i],o);
        const bx=cx+pr*.78,by=top+4-pr*.78;x.beginPath();x.arc(bx,by,28,0,TAU);x.fillStyle=BC.HN;x.fill();x.lineWidth=4;x.strokeStyle=BC.CR;x.stroke();
        x.font='800 26px '+BC.D;x.fillStyle='#24160E';x.textAlign='center';x.fillText(String(n),bx,by+9);
        let ty=top+pr+62;x.font='800 32px '+BC.D;x.fillStyle=BC.INK;const nl=bcWrap(x,t,tw,2);nl.forEach((l,j)=>x.fillText(l,cx,ty+j*38));ty+=(nl.length-1)*38+40;
        const fl=b._fl&&b._fl[i];x.font='500 23px '+F;x.fillStyle=BC.MUTED;const lt=sb?bcWrap(x,sb,tw-(fl?40:0),1)[0]:'',lw=x.measureText(lt).width+(fl?40:0),lx=cx-lw/2;x.textAlign='left';
        if(fl)x.drawImage(fl,lx,ty-19,30,22);if(lt)x.fillText(lt,lx+(fl?40:0),ty);
        if(r){x.font='800 22px '+F;const pw=x.measureText(String(Math.round(r*10)/10).replace(/\.5$/,'½')).width+44;bcHPill(x,r,cx-pw/2,top+CH-46)}
        if(i%2===1||i===b.doors.length-1)bcBrk(top+CH+gp/2)});
      Y+=Math.ceil(b.doors.length/2)*RH-gp}
    // A timeline: when, then what happened and a few words on it, strung on a line of dots.
    if(b.tl&&b.tl.length){Y+=18;const RX=P+42,TX=P+84,TW=IW-84-30,rows=b.tl.map(([w,t,d])=>{x.font='700 32px '+F;const T1=bcWrap(x,t,TW,2);x.font='500 26px '+F;return{w,T1,D:bcWrap(x,d||'',TW,8)}}),
        hs=rows.map(r=>40+r.T1.length*40+r.D.length*36+30),h=hs.reduce((a,v)=>a+v,0)+28;
      if(draw){bcPane(x,P,Y,IW,h,26);let ry=Y+14;const dots=[];rows.forEach((r,i)=>{dots.push(ry+30);
          x.font='800 24px '+BC.D;x.fillStyle=BC.HONEY;x.fillText(bcCap(String(r.w)),TX,ry+38);
          r.T1.forEach((l,j)=>T(l,'700 32px '+F,BC.INK,TX,ry+80+j*40));r.D.forEach((l,j)=>T(l,'500 26px '+F,BC.MUTED,TX,ry+80+r.T1.length*40+j*36-4));ry+=hs[i];bcBrk(ry)});
        x.fillStyle=bcI(.16);x.fillRect(RX-1.5,dots[0],3,dots[dots.length-1]-dots[0]);
        dots.forEach((dy,i)=>{x.beginPath();x.arc(RX,dy,i===0||i===dots.length-1?10:8,0,TAU);x.fillStyle=BC.HONEY;x.fill();x.lineWidth=5;x.strokeStyle=BC.PANE;x.stroke()})}
      Y+=h}
    // People: a monogram, the name, who they were, and what they did.
    if(b.people&&b.people.length){Y+=18;const TX=P+28+64+22,TW=IW-(TX-P)-28,rows=b.people.map(([n,r,d])=>{x.font='700 31px '+F;const N=bcWrap(x,n,TW,2);x.font='500 26px '+F;return{n,N,r,D:bcWrap(x,d||'',TW,8)}}),
        hs=rows.map(r=>34+r.N.length*39+34+r.D.length*36+26),h=hs.reduce((a,v)=>a+v,0)+16;
      if(draw){bcPane(x,P,Y,IW,h,26);let ry=Y+8;rows.forEach((r,i)=>{if(i){x.fillStyle=bcI(.09);x.fillRect(P+24,ry,IW-48,1.5)}
          const cx=P+28+32,cy=ry+56;x.beginPath();x.arc(cx,cy,32,0,TAU);x.fillStyle=bcA(.18);x.fill();x.lineWidth=3;x.strokeStyle=bcA(.6);x.stroke();
          x.font='800 30px '+F;x.fillStyle=BC.HONEY;x.textAlign='center';x.fillText((r.n.replace(/^(The|Sufi)\s+/,'').trim()[0]||'·').toUpperCase(),cx,cy+11);x.textAlign='left';
          r.N.forEach((l,j)=>T(l,'700 31px '+F,BC.INK,TX,ry+52+j*39));const by=ry+52+r.N.length*39;
          x.font='700 23px '+F;x.fillStyle=BC.HONEY;x.fillText(bcWrap(x,bcCap(String(r.r)),TW,1)[0],TX,by+2);
          r.D.forEach((l,j)=>T(l,'500 26px '+F,BC.MUTED,TX,by+40+j*36));ry+=hs[i];bcBrk(ry)})}
      Y+=h}
    // Terms and what they mean (coffee words, the flavour families): the term in bold, an optional colour dot, the text.
    if(b.defs&&b.defs.length){Y+=18;const TX=P+28,TW=IW-56,rows=b.defs.map(([t,d,c])=>{x.font='700 30px '+F;const N=bcWrap(x,t,TW-(c?30:0),2);x.font='500 26px '+F;return{N,c,D:d?bcWrap(x,d,TW,8):[]}}),
        hs=rows.map(r=>34+r.N.length*38+(r.D.length?8+r.D.length*36:0)+22),h=hs.reduce((a,v)=>a+v,0)+16;
      if(draw){bcPane(x,P,Y,IW,h,26,rows[0].c);let ry=Y+8;rows.forEach((r,i)=>{if(i){x.fillStyle=bcI(.09);x.fillRect(P+24,ry,IW-48,1.5)}
          let tx=TX;if(r.c){x.beginPath();x.arc(TX+9,ry+41,9,0,TAU);x.fillStyle=r.c;x.fill();tx+=30}
          r.N.forEach((l,j)=>T(l,'700 30px '+F,BC.INK,tx,ry+52+j*38));const by=ry+52+(r.N.length-1)*38+8;
          r.D.forEach((l,j)=>T(l,'500 26px '+F,BC.MUTED,TX,by+38+j*36));ry+=hs[i];bcBrk(ry)})}
      Y+=h}
    if(b.list&&b.list.length&&!b.tl&&!b.people&&!b.defs&&!b.doors){Y+=18;x.font='500 29px '+F;const lw=b.num?56:36,rows=b.list.map(t=>bcWrap(x,String(t),IW-56-lw,6)),hs=rows.map(L=>32+L.length*40),h=hs.reduce((a,v)=>a+v,0)+16;
      if(draw){bcPane(x,P,Y,IW,h,26);let ry=Y+8;rows.forEach((L,i)=>{if(i){x.fillStyle=bcI(.09);x.fillRect(P+24,ry,IW-48,1.5)}
        if(b.num)T(String(i+1),'800 28px '+F,BC.HONEY,P+28,ry+48);else{x.beginPath();x.arc(P+36,ry+38,6,0,TAU);x.fillStyle=BC.HONEY;x.fill()}
        L.forEach((l,j)=>T(l,'500 29px '+F,BC.INK,P+28+lw,ry+48+j*40));ry+=hs[i];bcBrk(ry)})}Y+=h}}
  return Y}
async function docCardImg(doc){const style=Object.assign({},CARD_STYLE);if(document.fonts&&document.fonts.ready)await document.fonts.ready;
  for(const b of doc.blocks)if(b.review&&b.fav&&b.fav.id&&b.fav.img===undefined){const bn=BEANS.find(z=>z.id===b.fav.id);b.fav.img=bn&&bn.img?await bcLoad(BIMG.peekThumb(bn.id)||await BIMG.thumb(bn.id)):null}
  for(const b of doc.blocks)if(b.doors&&b.doors.length&&!b._im){const ids=b.doors.map(d=>d[5]);
    b._im=await Promise.all(ids.map(async id=>{const bn=id&&BEANS.find(z=>z.id===id);return bn&&bn.img?bcLoad(BIMG.peekThumb(bn.id)||await BIMG.thumb(bn.id)):null}));
    b._fl=await Promise.all(b.doors.map(d=>d[4]&&d[4]!=='blend'?bcLoadPx(bcFlagSrc(d[4]),64,48):null))}
  const sc=document.createElement('canvas').getContext('2d');BC.F=getComputedStyle(document.body).fontFamily;const H=docCardLay(sc,doc,false)+BC_FOOT+60;
  return bcBlob({style,theme:(doc.cardTheme&&doc.cardTheme())||null,minH:H,draw:(x,c)=>bcFoot(x,c,docCardLay(x,doc,true),'Made with The Brew Bench')})}

/* ---------- The PDF: the share's card on A4 pages ---------- */
// A long card is cut between rows, never through a line: just above each page's end, the calmest pixel row (the
// background between panes) is where the page breaks. Each page is filled with the card's colour behind the slice.
// The work itself, shared by the background worker and the fallback here: it only uses what it is given, so its source
// can be handed to the worker as it is. mk(w,h) makes a canvas; jpg(canvas,q) gives JPEG data for jsPDF.
async function pdfCore(J,bm,title,brk0,mk,jpg){
  const iw=bm.width,ih=bm.height,full=mk(iw,ih),fx=full.getContext('2d',{willReadFrequently:true});fx.drawImage(bm,0,0);
  const PW=595.28,PH=841.89,pageH=Math.floor(iw*PH/PW),pdf=new J({unit:'pt',format:'a4',compress:true});pdf.setProperties({title:title||'The Brew Bench',creator:'The Brew Bench'});
  const calm=(from,to)=>{const h=to-from;if(h<=0)return to;const d=fx.getImageData(0,from,iw,h).data;let best=to,bs=Infinity;
    for(let r=h-1;r>=0;r--){let s=0;const o=r*iw*4;for(let i=4*8;i<iw*4-32;i+=24){s+=Math.abs(d[o+i]-d[o+i-24])+Math.abs(d[o+i+1]-d[o+i-23])+Math.abs(d[o+i+2]-d[o+i-22])+0.5*(Math.abs(d[o+i]-d[o+32])+Math.abs(d[o+i+1]-d[o+33])+Math.abs(d[o+i+2]-d[o+34]))}
      const sc=s+(h-1-r)*0.6;if(sc<bs){bs=sc;best=from+r}}return best};
  const colAt=y=>{const d=fx.getImageData(3,Math.max(0,Math.min(ih-1,y)),1,1).data;return[d[0],d[1],d[2]]};
  // A card up to about one and a half pages tall goes on one page, scaled to fit and framed in its own colour; only a
  // long one (a big gallery, a long list) runs over several.
  if(ih<=pageH*1.5){const k=Math.min(PW/iw,PH/ih),w=iw*k,h=ih*k,bg=colAt(Math.round(ih/2));pdf.setFillColor(...bg);pdf.rect(0,0,PW,PH,'F');
    pdf.addImage(await jpg(full,0.82),'JPEG',(PW-w)/2,(PH-h)/2,w,h,undefined,'FAST');return pdf.output('blob')}
  // Pages after the first start a little down the page, so a pane carried over doesn't touch the top edge.
  const brk=(brk0||[]).filter(v=>v>0&&v<ih).sort((a,b)=>a-b),TOP=Math.round(iw*30/PW);
  // Pages of a long PDF are kept to 900 px across (about 150 dpi on A4): sharp text, a third of the file.
  const pk=Math.min(1,900/iw);
  let y=0,n=0;while(y<ih-2){const room=pageH-(n?TOP:0);let end=Math.min(ih,y+room);
    if(end<ih){const ok=brk.filter(v=>v>y+room*0.45&&v<=end);end=ok.length?ok[ok.length-1]:calm(Math.max(y+Math.floor(room*0.7),end-Math.floor(room*0.22)),end)}
    const sh=end-y,cv=mk(Math.round(iw*pk),Math.max(1,Math.round(sh*pk)));{const cx=cv.getContext('2d');cx.imageSmoothingQuality='high';cx.drawImage(full,0,y,iw,sh,0,0,cv.width,cv.height)}
    const bg=colAt(n?y+2:end-1);if(n)pdf.addPage();pdf.setFillColor(...bg);pdf.rect(0,0,PW,PH,'F');
    pdf.addImage(await jpg(cv,0.74),'JPEG',0,n?TOP*PW/iw:0,PW,sh*PW/iw,undefined,'FAST');n++;y=end}
  return pdf.output('blob')}
// The PDF is put together in a background worker, so the screen doesn't freeze while it's made: the card's image is
// decoded, cut into pages and each page encoded there. Where workers can't do that (no OffscreenCanvas), or the
// worker fails, it is made here as before.
let PDFW=null;
function pdfWorker(){if(PDFW!==null)return PDFW;PDFW=false;
  try{if(typeof OffscreenCanvas!=='function'||typeof createImageBitmap!=='function'||!window.Worker)return PDFW;
    const src=new URL(typeof JSPDF_SRC==='string'?JSPDF_SRC:'vendor/jspdf.umd.min.js',location.href).href;
    const code='importScripts('+JSON.stringify(src)+');\n'+pdfCore.toString()+'\nself.onmessage=async e=>{const {id,blob,title,brk}=e.data;try{const bm=await createImageBitmap(blob);'+
      'const out=await pdfCore(self.jspdf.jsPDF,bm,title,brk,(w,h)=>new OffscreenCanvas(w,h),async(c,q)=>new Uint8Array(await (await c.convertToBlob({type:"image/jpeg",quality:q})).arrayBuffer()));'+
      'self.postMessage({id,blob:out})}catch(err){self.postMessage({id,err:String(err&&err.message||err)})}};';
    const w=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));const wait=new Map();let seq=0;
    w.onmessage=e=>{const p=wait.get(e.data.id);if(!p)return;wait.delete(e.data.id);e.data.blob?p.ok(e.data.blob):p.no(new Error(e.data.err||'pdf'))};
    w.onerror=e=>{e.preventDefault&&e.preventDefault();for(const p of wait.values())p.no(new Error('worker'));wait.clear();PDFW=false};
    PDFW={make:(blob,title,brk)=>new Promise((ok,no)=>{const id=++seq;wait.set(id,{ok,no});w.postMessage({id,blob,title,brk})})}}catch(e){PDFW=false}
  return PDFW}
async function cardPDF(blob,title){if(!blob)return null;const brk=blob._brk||[];
  const w=pdfWorker();if(w){try{return await w.make(blob,title,brk)}catch(e){}}
  const J=(window.jspdf||{}).jsPDF;if(!J)return null;
  const bm=await new Promise((ok,no)=>{const u=URL.createObjectURL(blob),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=e=>{URL.revokeObjectURL(u);no(e)};i.src=u});
  return pdfCore(J,bm,title,brk,(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},async(c,q)=>c.toDataURL('image/jpeg',q))}

/* ---------- An advent calendar ---------- */
// The season on a card, when the app wears Seasons: its colour for the deep panels, its drifting things scattered faintly
// over the whole card, its scene for the header and the stage. Without Seasons, espresso and no drifting.
async function bcSeason(){const k0=typeof ssnKey==='function'?ssnKey():'',rs=k0&&getComputedStyle(document.documentElement),tk=(n,d)=>rs&&rs.getPropertyValue(n).trim()||d,feat=(k0&&getComputedStyle(document.documentElement).getPropertyValue('--feat').trim())||'#3A2418',
    // Every card has its scene: the app's season, or (without Seasons) the season it is now. Its colour and drifting
    // things stay with Seasons.
    k=k0||(typeof yearSeason==='function'?yearSeason():'');
  // The card's wide scene leaves out the big moon or sun: drawn along the hero's foot it sat behind titles, stat tiles and
  // rings. The hero puts it in its top corner instead (bcHeroCard). The app keeps its own scene as it is.
  // The light ink and the honey of the card, the season's own as in the app.
  BC.CR=tk('--crm','#FFF8EE');BC.HN=tk('--gold','#E2B866');BC.CR2=BC.CR==='#FFF8EE'?'#F6ECDD':mixHex(BC.CR,tk('--esp','#1C130D'),.08);
  let disc=null;const wideSvg=typeof SSN_WIDE!=='undefined'&&SSN_WIDE[k]?SSN_WIDE[k].replace(/<circle cx="(\d+)" cy="(\d+)" r="(1[5-9]|2\d)"[^>]*\/>(<g stroke="currentColor"[^>]*>(?:<path[^>]*\/>)+<\/g>)?/,(m0,a,b,r,rays)=>{disc={r:+r,rays:!!rays};return ''}):'';
  const tile=(c,near)=>{try{const u=ssnTile(k,c,near);return bcLoadPx(u.slice(5,-2),140,200)}catch(e){return null}};
  const [scene,dust,dustD,wide]=k?await Promise.all([bcLoadPx('data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120" width="600" height="360" fill="'+BC.CR+'">'+SSN_SCENE[k]+'</svg>'),600,360),k0?tile(ssnCol(k,false),true):null,k0?tile(ssnCol(k,true),true):null,
    typeof SSN_WIDE!=='undefined'&&SSN_WIDE[k]?bcLoadPx('data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 150" width="1200" height="450" fill="'+BC.CR+'" color="'+BC.CR+'">'+wideSvg+'</svg>'),1200,450):null]):[null,null,null,null];
  return{k,feat,scene,dust,dustD,wide,disc}}
// The flavour wheel or a flavour profile as a share card: the season's card and its hero, the wheel on a paper pane,
// the wheel's credit and the card's footer (it was a plain paper sheet, the same in every season and theme).
async function fwCardImg(o){const style=Object.assign({},CARD_STYLE);if(document.fonts&&document.fonts.ready)await document.fonts.ready;
  const wb=await fwCanvas(Object.assign({},o,{bare:true})),u=URL.createObjectURL(wb),wi=await bcLoad(u);URL.revokeObjectURL(u);if(!wi)return null;
  const tm=/^(.*\S)\s+(wheel|profile)$/i.exec(o.title||''),hero={pic:{draw:(x,cx,cy,R)=>bcLatte(x,cx,cy,R,'')},tag:'The Brew Bench',title:tm?tm[1]:o.title,hl:tm?tm[2]:'',sub:o.sub};
  return bcBlob({style,minH:2600,draw:(x,c)=>{const W=BC.W,P=BC.PAD,IW=W-2*P,iw=IW-40,ih=Math.round(iw*wi.height/wi.width),ph=ih+40;
    let y=bcHeroCard(x,hero)+40;x.save();x.shadowColor='rgba(0,0,0,.25)';x.shadowBlur=30;x.shadowOffsetY=10;bcRound(x,P,y,IW,ph,40);x.fillStyle=bcTint('#F7F1E6',.08);x.fill();x.restore();
    x.drawImage(wi,P+20,y+20,iw,ih);y+=ph+46;
    x.textAlign='center';x.font='500 20px '+BC.F;x.fillStyle=BC.MUTED;const cl=bcWrap(x,FW_CREDIT,IW-60,2);cl.forEach((l,i)=>x.fillText(l,W/2,y+i*28));x.textAlign='left';y+=(cl.length-1)*28;
    return bcFoot(x,c,y,'Made with The Brew Bench')}})}
// A country's flag, as the app shows it.
function bcFlagSrc(o){const f=flagOf(o);if(!f||f.length<4)return null;const a=[...f];if(a.length<2)return null;const cc=String.fromCharCode(a[0].codePointAt(0)-0x1F1E6+97,a[1].codePointAt(0)-0x1F1E6+97);return typeof FLAG_SET!=='undefined'&&FLAG_SET.has(cc)?'vendor/flags/'+cc+'.svg':null}
// The calendar as one image, in the app's look: the box on its plate at the top of a deep card in the season's colour
// with its name and three rings, the doors (opened ones deep, with their coffee on a plate), the best three on a lit
// stage, the honourable mentions, the flavours on a plate, where they came from with their flags, and your review.
// The advent box: a red square with its doors drawn in cream.
function bcAdvBox(x,pcx,pcy){const CR=BC.CR;const bs=140;bcRound(x,pcx-bs/2,pcy-bs/2,bs,bs,36);x.fillStyle='#C2413A';x.fill();x.strokeStyle=CR;x.lineWidth=9;x.lineCap='round';
      const g0=pcx-bs/2+32,g1=pcx+bs/2-32,h0=pcy-bs/2+32,h1=pcy+bs/2-32;bcRound(x,g0,h0,g1-g0,h1-h0,10);x.stroke();for(const t of [1/3,2/3]){x.beginPath();x.moveTo(g0+(g1-g0)*t,h0);x.lineTo(g0+(g1-g0)*t,h1);x.moveTo(g0,h0+(h1-h0)*t);x.lineTo(g1,h0+(h1-h0)*t);x.stroke()}}
async function calCardImg(c){const style=Object.assign({},CARD_STYLE),s=calStats(c),sc=calScore(c,s);
  const SS=await bcSeason(),photo=c.img?await bcLoad(BIMG.peek(c.id)||await BIMG.get(c.id)):null,doors=Array.from({length:c.n},(_,i)=>s.doors.get(i+1)||null);
  const imgs=await Promise.all(doors.map(async b=>b&&b.img?bcLoad(BIMG.peekThumb(b.id)||await BIMG.thumb(b.id)):null));
  const W=BC.W,P=BC.PAD,IW=W-2*P,cols=c.n<=12?4:6,gap=c.n<=12?20:14,cw=Math.floor((IW-gap*(cols-1))/cols),ch=Math.round(cw*1.18),rows=Math.ceil(c.n/cols);
  const rk=calRank(c,[...s.doors.values()].filter(b=>b.rating)),top=rk.slice(0,3),hm=rk.slice(3,6),D={1:[250,250,104],2:[210,210,76],3:[210,210,54]},CG=26;
  const orc=new Map();doors.forEach(b=>{if(b&&b.origin&&b.origin!=='blend')orc.set(b.origin,(orc.get(b.origin)||0)+1)});const topO=[...orc].sort((a,b)=>b[1]-a[1])[0],ol=[...orc].sort((a,b)=>b[1]-a[1]).slice(0,9);
  const flags=await Promise.all(ol.map(([o])=>bcLoadPx(bcFlagSrc(o),76,56)));
  const notes=[];doors.forEach(b=>{if(b&&b.flavours&&bbReady(()=>tnSplit))for(const w of tnSplit(b.flavours))notes.push(w)});
  const FAMS=typeof tnFams==='function'?tnFams():[],cnt={};for(const w of notes){const n=tnLeaf(w),f=n&&(FW.byId[n.id]||n),id=f&&f.cat?f.cat.id:null;if(id)cnt[id]=(cnt[id]||0)+1}
  const famN=Object.keys(cnt).length,maxC=Math.max(1,...Object.values(cnt)),today=new Date(),td=today.getFullYear()===+c.year&&today.getMonth()===11?today.getDate():0;
  const HERO=880,STAGE=top.length?720:0,minH=40+HERO+100+rows*(ch+gap)+(top.length?140+STAGE:0)+(hm.length?120+hm.length*120:0)+(famN?160+640:0)+(ol.length?120+Math.ceil(ol.length/3)*76:0)+(c.notes?380:0)+BC_FOOT+160;
  return bcBlob({style,plain:true,theme:originTheme(topO&&topO[0]),minH,draw:(x,cv)=>{const F=BC.F,D2=BC.D,HN=BC.HN,CR=BC.CR;
    const pill=(t,cx,y,sz,bg,fg)=>{x.font='800 '+sz+'px '+F;const pw=x.measureText(t).width+sz*1.3,ph=Math.round(sz*1.55);bcRound(x,cx-pw/2,y,pw,ph,ph/2);x.fillStyle=bg||HN;x.fill();x.fillStyle=fg||'#24160E';x.textAlign='center';x.fillText(t,cx,y+ph*0.7);x.textAlign='left'};
    const plate=(cx,cy,r,img,o,rim)=>{x.save();x.beginPath();x.arc(cx,cy,r+Math.max(5,r*.09),0,TAU);x.fillStyle=rim||CR;x.shadowColor='rgba(0,0,0,.32)';x.shadowBlur=r*.35;x.shadowOffsetY=r*.12;x.fill();x.restore();bcPic(x,img,o,cx-r,cy-r,r*2,r*2,r)};
    const dust=(X,Y,w,h,img,a)=>{if(!img)return;x.save();bcRound(x,X,Y,w,h,0);x.clip();x.globalAlpha=a;const pt=x.createPattern(img,'repeat');x.fillStyle=pt;x.fillRect(X,Y,w,h);x.restore()};
    const scene=(X,Y,w,h,r,a)=>{if(!SS.scene)return;x.save();bcRound(x,X,Y,w,h,r);x.clip();x.globalAlpha=a;const sw=Math.min(w*0.72,640),sh=sw*0.6;x.drawImage(SS.scene,X+w-sw,Y+h-sh,sw,sh);x.restore()};
    // The box at the top, on the season's deep card, with its three rings.
    const box=bcAdvBox;
    let Y=bcHeroCard(x,{pic:photo?{img:photo}:{draw:box},tag:'Advent calendar · '+c.year,tagCol:'#C2413A',title:calName(c),sub:[c.roaster,c.n+' doors of '+c.g+' g'].filter(Boolean).join('  ·  '),
      stats:[[sc.v?sc.v.toFixed(1):'–','rating',sc.v/5],[s.open,'of '+c.n+' opened',s.open/c.n],[orc.size,orc.size===1?'origin':'origins',orc.size/Math.max(1,s.open)]]});
    // The doors: opened ones deep in the season's colour with their coffee on a plate, a cream tab with the number and the
    // rating in honey; today's ringed in red; the rest light, the number and its date.
    Y+=96;bcLabel(x,'The doors',P,Y);Y+=30;
    doors.forEach((b,i)=>{const X=P+(i%cols)*(cw+gap),yy=Y+Math.floor(i/cols)*(ch+gap),n=String(i+1),cx=X+cw/2;
      bcRound(x,X,yy,cw,ch,24);
      if(b){x.fillStyle=SS.feat;x.fill();const pr=Math.round(cw*0.31);plate(cx,yy+ch*0.5,pr,imgs[i],b.origin);
        const tw=Math.round(cw*0.46),th=cols>4?30:36;bcRound(x,cx-tw/2,yy,tw,th,[0,0,12,12]);x.fillStyle=CR;x.fill();
        x.font='800 '+(cols>4?20:24)+'px '+F;x.fillStyle='#24160E';x.textAlign='center';x.fillText(n,cx,yy+th*0.72);x.textAlign='left';
        if(b.rating)pill(String(b.rating).replace('.5','½'),cx,yy+ch-(cols>4?28:32)-10,cols>4?18:22)}
      else{x.fillStyle=bcI(BC.LIGHT?.07:.07);x.fill();x.textAlign='center';x.font='800 '+(cols>4?40:52)+'px '+D2;x.fillStyle=bcI(.45);x.fillText(n,cx,yy+ch*0.52);
        x.font='600 '+(cols>4?17:20)+'px '+F;x.fillStyle=BC.MUTED;x.fillText('Dec '+n,cx,yy+ch*0.52+(cols>4?32:38));x.textAlign='left'}
      if(+n===td){bcRound(x,X+2,yy+2,cw-4,ch-4,22);x.strokeStyle='#C2413A';x.lineWidth=4;x.stroke()}});
    for(let r=0;r<=rows;r++)bcBrk(Y+r*(ch+gap)-gap/2);
    Y+=rows*(ch+gap)-gap;
    // The best of the box on a lit stage, the winner crowned in the middle.
    if(top.length){Y+=110;bcLabel(x,'Best of the box',P,Y);Y+=30;const SX=36,SW=W-72;bcRound(x,SX,Y,SW,STAGE,48);x.fillStyle=SS.feat;x.fill();
      x.save();bcRound(x,SX,Y,SW,STAGE,48);x.clip();const bm=x.createLinearGradient(0,Y,0,Y+STAGE);bm.addColorStop(0,'rgba(255,236,190,.28)');bm.addColorStop(1,'rgba(255,236,190,0)');x.fillStyle=bm;
        x.beginPath();x.moveTo(W/2-60,Y);x.lineTo(W/2+60,Y);x.lineTo(W/2+300,Y+STAGE);x.lineTo(W/2-300,Y+STAGE);x.closePath();x.fill();x.restore();
      dust(SX,Y,SW,STAGE,SS.dustD,.45);
      const order=[2,1,3].filter(r=>top[r-1]),tw=order.reduce((a,r)=>a+D[r][0],0)+CG*(order.length-1),base=Y+STAGE-200;let X=(W-tw)/2;const colX={};order.forEach(r=>{colX[r]=X;X+=D[r][0]+CG});
      for(const r of order){const b=top[r-1],[w,,sh]=D[r],X0=colX[r],med=MEDAL[r],stepTop=base-sh,cx=X0+w/2,pr=Math.round(w/2)-30,pcy2=stepTop-pr-30;
        const sg=x.createLinearGradient(0,stepTop,0,base);sg.addColorStop(0,med);sg.addColorStop(1,hexA(med,.65));bcRound(x,X0,stepTop,w,sh,[16,16,0,0]);x.fillStyle=sg;x.fill();
        x.font='800 '+(r===1?58:46)+'px '+D2;x.fillStyle='rgba(36,22,14,.55)';x.textAlign='center';x.fillText(String(r),cx,stepTop+sh/2+(r===1?21:16));
        plate(cx,pcy2,pr,imgs[b.cal.d-1],b.origin,med);if(r===1)bcCrown(x,cx,pcy2-pr-46,58,med);
        let ty=base+52;x.font='800 '+(r===1?31:26)+'px '+D2;x.fillStyle=CR;const nl2=bcWrap(x,beanTitle(b),w+12,2),lh=r===1?36:31;nl2.forEach((l,j)=>x.fillText(l,cx,ty+j*lh));ty+=(nl2.length-1)*lh;
        ty+=34;x.font='500 22px '+F;x.fillStyle='rgba(255,248,238,.72)';x.fillText('Door '+b.cal.d,cx,ty);x.textAlign='left';pill(String(b.rating).replace('.5','½'),cx,ty+14,22)}
      Y+=STAGE;bcBrk(Y+20)}
    // The honourable mentions: a row each on its plate.
    if(hm.length){Y+=100;bcLabel(x,'Honourable mentions',P,Y);Y+=26;const RH=120;
      hm.forEach((b,j)=>{const ry=Y+j*RH,cy=ry+RH/2,pr=38;bcGlass(x,P,ry+6,IW,RH-12,30,typeof regCol==='function'?regCol(b.origin):null);
        plate(P+28+pr,cy,pr,imgs[b.cal.d-1],b.origin);const tx=P+28+2*pr+30;x.font='800 31px '+D2;x.fillStyle=BC.INK;x.fillText(bcWrap(x,beanTitle(b),IW-2*pr-220,1)[0],tx,cy-4);
        x.font='500 23px '+F;x.fillStyle=BC.MUTED;x.fillText('Door '+b.cal.d+(b.origin&&b.origin!=='blend'?'  ·  '+originName(b.origin):''),tx,cy+29);
        x.font='800 22px '+F;const t=String(b.rating).replace('.5','½'),pw=x.measureText(t).width+28;pill(t,W-P-30-pw/2,cy-17,22,BC.LIGHT?'#7A4A2E':HN,BC.LIGHT?CR:'#24160E');bcBrk(ry+RH)});Y+=hm.length*RH}
    // The flavours on a plate: the petal wheel.
    if(famN){Y+=110;bcLabel(x,'What was behind the doors',P,Y);Y+=36;const cx=W/2,R1=250,R0=62,cy=Y+R1+30,N=FAMS.length;
      x.save();x.beginPath();x.arc(cx,cy,R1+30,0,TAU);x.fillStyle=CR;x.shadowColor='rgba(0,0,0,.25)';x.shadowBlur=40;x.shadowOffsetY=16;x.fill();x.restore();
      FAMS.forEach((f,i)=>{const a0=-Math.PI/2+i*TAU/N+.035,a1=-Math.PI/2+(i+1)*TAU/N-.035,n=cnt[f.id]||0,sec=(ra,rb)=>{x.beginPath();x.arc(cx,cy,rb,a0,a1);x.arc(cx,cy,ra,a1,a0,true);x.closePath()};
        sec(R0,R1);x.fillStyle=mixHex(f.c,BC.CR,n?.62:.8);x.fill();if(n){sec(R0,R0+(R1-R0)*(.32+.68*n/maxC));x.fillStyle=f.c;x.fill()}
        const am=(a0+a1)/2,tr=R0+(R1-R0)*.74,lx=cx+Math.cos(am)*tr,ly=cy+Math.sin(am)*tr;x.textAlign='center';x.font='700 22px '+F;x.fillStyle='rgba(42,26,14,.8)';
        x.fillText(({'Sour/Fermented':'Sour','Green/Vegetative':'Green','Nutty/Cocoa':'Nutty','Spices':'Spice'})[f.n]||f.n,lx,ly+(n?18:8));if(n){x.font='800 32px '+D2;x.fillStyle='#2A1A0E';x.fillText(String(n),lx,ly-14)}x.textAlign='left'});
      x.beginPath();x.arc(cx,cy,R0-8,0,TAU);x.fillStyle=CR;x.fill();x.strokeStyle='rgba(42,26,14,.12)';x.lineWidth=2;x.stroke();x.textAlign='center';x.font='800 36px '+D2;x.fillStyle='#2A1A0E';x.fillText(String(notes.length),cx,cy+8);x.font='700 16px '+F;x.fillStyle='rgba(42,26,14,.6)';x.fillText('notes',cx,cy+30);x.textAlign='left';
      Y=cy+R1+30;bcBrk(Y+10)}
    // Where they came from: a tile each with its flag.
    if(ol.length){Y+=100;bcLabel(x,'Where they’re from',P,Y);Y=bcChips(x,ol.map(([o,v],i)=>({t:originName(o)+(v>1?'  ×'+v:''),img:flags[i]||null})),Y+26)}
    // Your review, as a quote on a card.
    if(c.notes){Y+=70;bcBrk(Y-30);Y+=bcReview(x,Y,c.notes,{r:sc.v,name:window.PROFILE_OK&&PROFILE&&PROFILE.nick||'',what:calName(c)+' '+c.year})}
    return bcFoot(x,cv,Y,'From my advent calendar')}})}

/* ---------- A year in coffee ---------- */
// The year as one image, in the year card's look: the cup with the season you brewed most in drawn in its foam (and that
// season's scene behind it), the cups, coffees and origins, the coffee of the year on its plate, the year month by month
// in season colours, your seasons, your taste, the notes you came back to and the year's highlights.
const bcSvgPx=(svg,w,h)=>bcLoadPx('data:image/svg+xml,'+encodeURIComponent(svg.replace(/^<svg /,'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" ')),w,h);
async function yearCardImg(y){const D=typeof yicFor==='function'&&yicFor(y);if(!D)return null;
  const style=Object.assign({},CARD_STYLE),nick=window.PROFILE_OK&&PROFILE&&PROFILE.nick,mo=D.mo||[];
  const ssc=YIC_SS.map(s=>s[4].reduce((t,m)=>t+(mo[m]||0),0)),smx=Math.max(...ssc),SK=smx?YIC_SS[ssc.indexOf(smx)]:yicSsnOf(y===new Date().getFullYear()?new Date().getMonth():11);
  const S0=D.best||D.reg,live=S0&&beanById(S0.id),best=live||S0;
  // The pictures: the cup, the season's scene, each season's icon on its disc, and the coffee of the year's photo.
  const cupSvg='<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="'+BC.CR+'"/><circle cx="50" cy="50" r="41" fill="'+BC.CR2+'"/><circle cx="50" cy="50" r="35" fill="'+BC.CR+'"/><circle cx="50" cy="50" r="29" fill="#5A3420"/><circle cx="50" cy="50" r="26" fill="#B5773F"/>'+(YIC_FOAM[SK[0]]||'').replace(/var\(--crm2\)/g,BC.CR2)+'</svg>';
  const icSvg=s=>SXI[s[3]].replace(/var\(--icx,var\(--crm\)\)/g,s[2]).replace(/var\(--icl,#fff\)/g,'#fff').replace(/currentColor/g,'#1C130D');
  const hlIc=k=>SXI[k].replace(/var\(--icx,var\(--crm\)\)/g,'#C9823F').replace(/var\(--icl,#fff\)/g,'#fff').replace(/currentColor/g,BC.CR);
  const HL=[D.st>=2&&['repeat',D.st+' days','Longest streak'],D.dw>=0&&['calendar',new Date(2024,0,7+D.dw).toLocaleDateString(undefined,{weekday:'long'})+'s','Your coffee day'],D.hr&&YIC_HR[D.hr]&&['clock',YIC_HR[D.hr],'When you brew most'],D.most&&['cup',D.most.name,'Most brewed · '+D.most.n+' cups']].filter(Boolean).slice(0,4);
  const [cup,wide,sIcs,hIcs,photo]=await Promise.all([bcSvgPx(cupSvg,512,512),bcSvgPx('<svg viewBox="0 0 400 150" fill="'+BC.CR+'" color="'+BC.CR+'">'+SSN_WIDE[SK[0]]+'</svg>',1200,450),
    Promise.all(YIC_SS.map(s=>bcSvgPx(icSvg(s),96,96))),Promise.all(HL.map(h=>bcSvgPx(hlIc(h[0]),96,96))),live&&live.img?(async()=>bcLoad(await BIMG.get(live.id)))():null]);
  const notes=(D.notes||[]).map(id=>FW.byId[id]).filter(Boolean).map(n=>n.n);
  const fmtG=g=>g>=1000?(g/1000).toFixed(g>=10000?0:1)+' kg':g+' g',MN=i=>new Date(2000,i,1).toLocaleDateString(undefined,{month:'long'});
  return bcBlob({style,theme:originTheme(best&&best.origin),minH:3900,draw:(x,c)=>{const W=BC.W,P=BC.PAD,IW=W-2*P,F=BC.F,DD=BC.D,gap=84,PF=BC.LIGHT?'rgba(255,252,246,.92)':'rgba(255,248,238,.07)',sTxt=s=>yicInk(s,BC.LIGHT),pane=(X,Y,w,h)=>{bcRound(x,X,Y,w,h,30);x.fillStyle=PF;x.fill()};
    // The year's season behind the cup, not the app's.
    const ss0=BC.SS;BC.SS=Object.assign({feat:'#3A2418'},ss0||{},{wide});
    let Y=bcHeroCard(x,{pic:{img:cup},tag:nick?nick+'’s year in coffee':'My year in coffee',title:String(y),hl:'in coffee',
      sub:smx?SK[1]+' was your season':'',stats:[[D.cups,D.cups===1?'cup brewed':'cups brewed'],[D.n,D.n===1?'coffee':'coffees'],[D.g?fmtG(D.g):D.or,D.g?'of coffee':(D.or===1?'origin':'origins')]]});
    BC.SS=ss0;
    // The coffee of the year on its plate.
    if(best){Y+=gap;bcLabel(x,D.best?'Coffee of the year':'Your regular',P,Y);Y+=34;const h=230;pane(P,Y,IW,h);
      const pr=78,pcx=P+40+pr,pcy=Y+h/2;bcPlate(x,pcx,pcy,pr,photo,best.origin);
      const tx=pcx+pr+44,tw=W-P-36-tx;x.font='800 40px '+DD;x.fillStyle=BC.INK;const nl=bcWrap(x,live?beanTitle(live):S0.name,tw,2);let ty=pcy-(nl.length>1?52:28);nl.forEach((l,k)=>x.fillText(l,tx,ty+k*46));ty+=(nl.length-1)*46+40;
      x.font='500 25px '+F;x.fillStyle=BC.MUTED;x.fillText(bcWrap(x,[best.roaster,best.origin&&best.origin!=='blend'?originName(best.origin):''].filter(Boolean).join('  ·  '),tw,1)[0]||'',tx,ty);
      const nb=live?beanBrews(live).length:S0.nb||0;ty+=40;x.font='800 25px '+F;x.fillStyle=BC.HONEY;x.fillText([best.rating?'Rated '+String(best.rating).replace('.5','½')+' of 5':'',nb?nb+' brew'+(nb===1?'':'s'):''].filter(Boolean).join('  ·  '),tx,ty);
      Y+=h;bcBrk(Y+20)}
    // Month by month: a bar a month in its season's colour, the busiest full and counted.
    const mx=Math.max(0,...mo);
    if(mx){Y+=gap;const bi=mo.indexOf(mx),bs=yicSsnOf(bi);bcLabel(x,'Month by month',P,Y);x.textAlign='right';x.font='700 25px '+F;x.fillStyle=BC.MUTED;const bt=MN(bi);x.fillText('Busiest ',W-P-x.measureText(bt).width-4,Y);x.font='800 25px '+F;x.fillStyle=sTxt(bs);x.fillText(bt,W-P,Y);x.textAlign='left';
      Y+=34;const h=300;pane(P,Y,IW,h);const ix=P+36,iw=IW-72,cw=iw/12,bw=Math.min(36,cw-14),base=Y+h-64,top=Y+70;
      mo.forEach((n,i)=>{const cx=ix+cw*i+cw/2,s=yicSsnOf(i),bh=n?Math.max(12,(base-top)*n/mx):8;bcRound(x,cx-bw/2,base-bh,bw,bh,[10,10,5,5]);x.fillStyle=n?(i===bi?s[2]:hexA(s[2],.45)):bcI(.12);x.fill();
        if(i===bi){x.textAlign='center';x.font='800 26px '+DD;x.fillStyle=sTxt(s);x.fillText(String(n),cx,base-bh-14)}
        x.textAlign='center';x.font=(i===bi?'800 ':'600 ')+'22px '+F;x.fillStyle=i===bi?BC.INK:BC.MUTED;x.fillText(MN(i).charAt(0),cx,base+40);x.textAlign='left'});
      Y+=h;
      // Your seasons: the cups in each, your season in cream.
      Y+=36;const th=210,tg=16,tw=(IW-tg*3)/4;
      YIC_SS.forEach((s,i)=>{const X=P+i*(tw+tg),top1=smx>0&&i===ssc.indexOf(smx);bcRound(x,X,Y,tw,th,28);x.fillStyle=top1?(BC.LIGHT?hexA(s[2],.42):BC.CR):PF;x.fill();
        const cx=X+tw/2;x.beginPath();x.arc(cx,Y+62,36,0,TAU);x.fillStyle=s[2];x.fill();if(sIcs[i])x.drawImage(sIcs[i],cx-22,Y+40,44,44);
        x.textAlign='center';x.font='800 42px '+DD;x.fillStyle=top1?'#1C130D':BC.INK;x.fillText(String(ssc[i]),cx,Y+148);x.font='600 22px '+F;x.fillStyle=top1?'#6B5647':BC.MUTED;x.fillText(s[1],cx,Y+182);
        if(top1){x.font='800 18px '+F;const t='Your season',pw=Math.min(tw-16,x.measureText(t).width+26);bcRound(x,cx-pw/2,Y-15,pw,30,15);x.fillStyle=BC.LIGHT?'#7A3F14':BC.HN;x.fill();x.fillStyle=BC.LIGHT?BC.CR:'#1C130D';x.fillText(t,cx,Y+6)}x.textAlign='left'});
      Y+=th;bcBrk(Y+20)}
    // Your taste, as a quote.
    if(D.line){Y+=gap;x.font='700 34px '+DD;const ql=bcWrap(x,D.line,IW-130,4),h=96+ql.length*46;pane(P,Y,IW,h);x.font='800 96px '+DD;x.fillStyle=BC.HONEY;x.fillText('“',P+30,Y+100);
      x.font='700 23px '+F;x.fillStyle=BC.HONEY;x.fillText(y===new Date().getFullYear()?'Your taste this year':'Your taste in '+y,P+100,Y+56);x.font='700 34px '+DD;x.fillStyle=BC.INK;ql.forEach((l,k)=>x.fillText(l,P+100,Y+102+k*46));Y+=h;bcBrk(Y+20)}
    // The highlights, two to a row.
    if(HL.length>=2){Y+=gap;bcLabel(x,'Highlights',P,Y);Y+=34;const hg=18,hw=(IW-hg)/2,hh=200;
      HL.forEach((h,i)=>{const X=P+(i%2)*(hw+hg),yy=Y+Math.floor(i/2)*(hh+hg);bcRound(x,X,yy,hw,hh,30);x.fillStyle=BC.CR;x.fill();x.beginPath();x.arc(X+58,yy+58,30,0,TAU);x.fillStyle='#C9823F';x.fill();if(hIcs[i])x.drawImage(hIcs[i],X+40,yy+40,36,36);
        x.font='800 32px '+DD;x.fillStyle='#1C130D';x.fillText(bcWrap(x,h[1],hw-56,1)[0],X+28,yy+138);x.font='600 22px '+F;x.fillStyle='#6B5647';x.fillText(bcWrap(x,h[2],hw-56,1)[0],X+28,yy+172)});
      Y+=Math.ceil(HL.length/2)*(hh+hg)-hg;bcBrk(Y+20)}
    // The notes you came back to.
    if(notes.length){Y+=gap;bcLabel(x,'Notes you kept coming back to',P,Y);Y=bcWheelPlate(x,notes,Y+20,200);Y=bcBubbles(x,notes,Y+10)}
    return bcFoot(x,c,Y,'From my coffees')}})}
