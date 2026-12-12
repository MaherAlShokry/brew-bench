// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
// Nothing clipped on a share card: every card, dark and light, with ordinary names and with very long ones. Each piece of
// text is measured where it's drawn; it fails when text runs over other text, across a divider line or off the card.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const long of [false,true]){const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
await p.evaluate(()=>{const B=JSON.parse(localStorage.getItem('bb-beans'));localStorage.setItem('bb-advent',JSON.stringify([{id:'cfcal1',name:'Test calendar',roaster:'Roaster',year:2026,n:24,g:50}]));B.slice(0,3).forEach((b,i)=>b.cal={id:'cfcal1',d:i+1});localStorage.setItem('bb-beans',JSON.stringify(B))});
await p.reload();await p.waitForTimeout(1500);await p.evaluate(()=>{location.hash='#beans'});await p.waitForTimeout(2000);
const r=await p.evaluate(async LONG=>{
  if(LONG){const N=['Finca El Paraíso Lychee Double Anaerobic Thermal Shock','Gesha Village Oma Lot 74 Natural Reserve','La Esmeralda Jaramillo Mario Washed Geisha'],R=['Tim Wendelboe Coffee Roasters','Onyx Coffee Lab Rogers Arkansas','The Barn Berlin'];
    BEANS.forEach((b,i)=>{const o=beanTitle(b);b.name=N[i%3];b.roaster=R[i%3];LOG.forEach(l=>{if(l.coffee===o)l.coffee=beanTitle(b)})})}
  // Drawn on the page (not in the worker) so every call can be measured.
  BCW=Promise.resolve(false);const y=new Date().getFullYear(),P=CanvasRenderingContext2D.prototype,ft=P.fillText,fr=P.fillRect;let T=[],L=[];
  const s=()=>BC.S||1;
  P.fillText=function(t,X,Y){if(this.canvas===BC_CV&&String(t).trim()){const m=this.measureText(t),M=this.getTransform();
    T.push({t:String(t),x0:(M.a*(X-m.actualBoundingBoxLeft)+M.e)/s(),x1:(M.a*(X+m.actualBoundingBoxRight)+M.e)/s(),y0:(M.d*(Y-m.actualBoundingBoxAscent)+M.f)/s(),y1:(M.d*(Y+m.actualBoundingBoxDescent)+M.f)/s()})}
    return ft.apply(this,arguments)};
  // Thin rectangles are the divider lines.
  P.fillRect=function(X,Y,w,h){if(this.canvas===BC_CV){const M=this.getTransform(),a=Math.abs(w*M.a/s()),d=Math.abs(h*M.d/s());
    if((a<=3&&d>20)||(d<=3&&a>20)){const x0=(M.a*X+M.e)/s(),y0=(M.d*Y+M.f)/s(),x1=(M.a*(X+w)+M.e)/s(),y1=(M.d*(Y+h)+M.f)/s();L.push({x0:Math.min(x0,x1),x1:Math.max(x0,x1),y0:Math.min(y0,y1),y1:Math.max(y0,y1),v:a<=3})}}
    return fr.apply(this,arguments)};
  const F={brew:()=>{S.bean=null;return brewCard()},brewbean:()=>{useBean(BEANS[0]);return brewCard()},log:()=>logCard(LOG.find(l=>l.snap)||LOG[0]),loghand:()=>logCard(LOG.find(l=>!l.snap)||LOG[1]),recipe:()=>recipeCard(0),origin:()=>originCard('ethiopia'),
    logsum:()=>logSumCard(),bean:()=>beanCardImg(BEANS[0]),top5:()=>top5CardImg(y),shelf:()=>shelfCardImg(),roastery:()=>roasteryCardImg(BEANS[0].roaster),roasteries:()=>roasteriesCardImg(),gallery:()=>galleryCardImg(),
    passport:()=>passportCardImg(),calendar:()=>CALS[0]&&calCardImg(CALS[0]),year:()=>yearCardImg(y),variety:()=>docCardImg(varietyDoc(Object.keys(VBY)[0]))};
  const out={};
  for(const mode of ['dark','light'])for(const k in F){CARD_STYLE.mode=mode;T=[];L=[];const key=k+' '+mode,bad=[];
    try{const bl=await F[k]();if(!bl){out[key]=['no card'];continue}}catch(e){out[key]=['error '+e.message];continue}
    const W=BC.W;
    T.forEach(a=>{if(a.x0<8||a.x1>W-8)bad.push('off the card: "'+a.t+'"')});
    for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],c=T[j],ox=Math.min(a.x1,c.x1)-Math.max(a.x0,c.x0),oy=Math.min(a.y1,c.y1)-Math.max(a.y0,c.y0);
      if(ox>2&&oy>2&&!(a.t===c.t&&Math.abs(a.x0-c.x0)<1&&Math.abs(a.y0-c.y0)<1))bad.push('"'+a.t+'" over "'+c.t+'"')}
    T.forEach(a=>L.forEach(l=>{const ox=Math.min(a.x1,l.x1)-Math.max(a.x0,l.x0),oy=Math.min(a.y1,l.y1)-Math.max(a.y0,l.y0);
      if(l.v?(ox>-6&&oy>4):(oy>-4&&ox>4))bad.push('"'+a.t+'" on a divider')}));
    out[key]=[...new Set(bad)].slice(0,6);out[key].n=T.length}
  return Object.entries(out).map(([k,v])=>[k,v,v.n||0])},long);
for(const [k,bad,n] of r)ok((long?'long names, ':'')+k+': nothing clipped ('+n+' texts)',!bad.length&&n>3,bad);
ok((long?'long names: ':'')+'no page errors',!errs.length,errs);await c.close()}
await b.close()})();
