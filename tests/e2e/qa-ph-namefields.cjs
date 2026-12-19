// QA: the big name fields at the top of Add a coffee, Add an advent calendar and Add a roastery show their hint at 30%
// (name) and 38% (roastery) ink: "Coffee name" / "Calendar name" / "Roastery name" are 1.8–2.5:1 (large text, needs 3:1)
// and the "Roastery" line under them is 2.2–3.4:1 (needs 4.5:1), in every look, light and dark. These fields have no
// visible label, so the placeholder is the only thing saying what to type
// (src/template.html:6154 `.bf3-name::placeholder` ink 30%, :6159 `.bf3-ro input::placeholder` ink 38%).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
const CR=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const P=s=>{let m=/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/.exec(s);if(m)return [m[1]*255,m[2]*255,m[3]*255,m[4]==null?1:+m[4]];m=/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(s);return [+m[1],+m[2],+m[3],m[4]==null?1:+m[4]]};
const page=async(theme,vibe,season)=>{const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(a=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',a[0]);localStorage.setItem('bb-ui',JSON.stringify({vibe:a[1],season:a[2]}))},[theme,vibe,season]);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
  // At the app's 0.92 zoom element boxes and screenshot pixels don't line up; measure at scale 1.
  await p.evaluate(()=>{document.querySelector('meta[name=viewport]').content='width=device-width, initial-scale=1, minimum-scale=1'});
  await p.addStyleTag({content:'[data-qph]::placeholder{color:transparent!important}'});await p.waitForTimeout(300);return {c,p}};
// Contrast of a field's placeholder against the fill actually drawn behind it.
const ph=async(p,id)=>{const loc=p.locator('#'+id+':visible').first();await loc.scrollIntoViewIfNeeded();
  const r=await loc.evaluate(e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);const pl=parseFloat(cs.paddingLeft)+parseFloat(cs.borderLeftWidth),pt=parseFloat(cs.paddingTop)+parseFloat(cs.borderTopWidth);
    return {x:r.left+pl,y:r.top+pt,width:Math.min(r.width-pl-parseFloat(cs.paddingRight),200),height:Math.max(8,Math.min(r.height-pt-parseFloat(cs.paddingBottom),40)),col:getComputedStyle(e,'::placeholder').color,op:+getComputedStyle(e,'::placeholder').opacity}});
  const col=P(r.col);col[3]*=r.op;delete r.col;delete r.op;await loc.evaluate(e=>e.dataset.qph=1);const shot=await p.screenshot({clip:r});await loc.evaluate(e=>delete e.dataset.qph);
  const bg=await p.evaluate(async u=>{const im=new Image();im.src=u;await im.decode();const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const x=cv.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,im.width,im.height).data,a=[];
    for(let k=0;k<d.length;k+=4)a.push([d[k],d[k+1],d[k+2]]);a.sort((u,v)=>(u[0]+u[1]+u[2])-(v[0]+v[1]+v[2]));return a[a.length>>1]},'data:image/png;base64,'+shot.toString('base64'));
  const t=[0,1,2].map(j=>col[j]*col[3]+bg[j]*(1-col[3]));return +CR(t,bg).toFixed(2)};
const FIELDS=[["openBeanEditor(null)",[['Add a coffee "Coffee name"','be-name',3],['Add a coffee "Roastery"','be-roaster',4.5]]],
  ["openCalEditor(null)",[['Advent editor "Calendar name"','ac-name',3],['Advent editor "Roastery"','ac-roaster',4.5]]],["openAddRoastery()",[['Add a roastery "Roastery name"','ra-name',3]]]];
for(const [theme,vibe,season] of [['light','roastery','auto'],['dark','roastery','auto'],['light','nordic','auto'],['dark','seasons','winter']]){const {c,p}=await page(theme,vibe,season);
  for(const [open,list] of FIELDS){await p.evaluate(s=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();(0,eval)(s)},open);await p.waitForTimeout(900);
    for(const [name,id,need] of list){const v=await ph(p,id);ok(theme+' '+vibe+(season!=='auto'?' '+season:'')+', '+name+': placeholder is '+need+':1 on what is behind it',v>=need,v)}
    if(vibe==='roastery'&&open==='openBeanEditor(null)'){const r=await p.locator('#be-name').boundingBox();await p.screenshot({path:'ph-names-'+theme+'.png',clip:{x:0,y:Math.max(0,r.y-60),width:360,height:200}})}}
  await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
