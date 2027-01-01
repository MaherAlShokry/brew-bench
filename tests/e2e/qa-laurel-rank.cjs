// QA: coffee page with a bag photo, light mode: the coffee's place in the year ("4" inside the laurel on the name strip)
// is dark brown on the strip's dark see-through panel: 1.5:1 in Roastery and 1.1–1.2:1 in the seasons over a light bag
// photo, 1.5–2.1:1 over a dark one (large bold text needs 3:1). Without a photo, and in dark mode, it is fine.
// Cause: the contrast round (3e72518, #342) added `#vd .bd-tag b{color:var(--accent-ink)!important}`
// (src/template.html:18321, "Coffee sheet tag number: text uses the ink variant") for a light background, but the
// name strip over a photo is dark; before it the number was the medal / accent colour like the laurel (template.html:17704).
// Side effect of #342. (Since Dec 31 the place is on the honours card under the photo, as on a roastery's page.) Measured from pixels: the text is hidden, the pixels behind the number are compared with its colour.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
const CR=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const P=s=>{let m=/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/.exec(s);if(m)return [m[1]*255,m[2]*255,m[3]*255,m[4]==null?1:+m[4]];m=/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(s);return [+m[1],+m[2],+m[3],m[4]==null?1:+m[4]]};
// 10th-percentile contrast of an element's text against the real pixels behind its glyph box (text hidden for the shot).
const behind=async(p,sel)=>{const r=await p.evaluate(sel=>{const e=document.querySelector(sel);const rg=document.createRange();rg.selectNodeContents(e);const q=rg.getBoundingClientRect();return {x:Math.floor(q.left),y:Math.floor(q.top),width:Math.ceil(q.width),height:Math.ceil(q.height),col:getComputedStyle(e).color}},sel);
  const col=P(r.col);delete r.col;const st=await p.addStyleTag({content:sel+'{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}'});await p.waitForTimeout(100);
  const png=await p.screenshot({clip:r});await st.evaluate(e=>e.remove());
  const px=await p.evaluate(async u=>{const im=new Image();im.src=u;await im.decode();const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const x=cv.getContext('2d');x.drawImage(im,0,0);return Array.from(x.getImageData(0,0,im.width,im.height).data)},'data:image/png;base64,'+png.toString('base64'));
  const cs=[];for(let k=0;k<px.length;k+=4){const bg=[px[k],px[k+1],px[k+2]];cs.push(CR([0,1,2].map(j=>col[j]*col[3]+bg[j]*(1-col[3])),bg))}cs.sort((a,b)=>a-b);return +cs[Math.floor(cs.length*.1)].toFixed(2)};
for(const [theme,vibe,season] of [['light','roastery','auto'],['light','seasons','spring'],['dark','roastery','auto']])for(const photo of ['light','dark','none']){
  const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(a=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',a[0]);localStorage.setItem('bb-ui',JSON.stringify({vibe:a[1],season:a[2]}))},[theme,vibe,season]);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(1200);
  await p.evaluate(()=>{document.querySelector('meta[name=viewport]').content='width=device-width, initial-scale=1, minimum-scale=1'});
  // A plain light or dark bag photo, to find the worst case behind the see-through strip.
  if(photo!=='none')await p.evaluate(async k=>{const cv=document.createElement('canvas');cv.width=600;cv.height=800;const x=cv.getContext('2d');x.fillStyle=k==='light'?'#F6F3EC':'#121010';x.fillRect(0,0,600,800);const b=BEANS[0];await BIMG.put(b.id,cv.toDataURL('image/png'));b.img=1},photo);
  await p.evaluate(()=>openBean(BEANS[0].id));await p.waitForTimeout(1800);
  const v=await behind(p,'#vd .bp-hon .hon-rk b');
  if(theme==='light'&&vibe==='roastery'&&photo==='light'){const r=await p.locator('#vd .bp-hon').boundingBox();await p.screenshot({path:'laurel-rank-light.png',clip:{x:0,y:r.y-10,width:360,height:r.height+20}})}
  ok(theme+' '+vibe+(season!=='auto'?' '+season:'')+', '+photo+' bag photo: the place number in the laurel is 3:1 on its card',v>=3,v);await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
