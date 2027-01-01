// QA (minor; the roastery's name is printed right beside it): coffee page with a bag photo, the roastery's mark on the
// name strip, the letter on its round plate ("A" for Archers), is 3.4–3.9:1 in dark mode, every look (11.5px bold
// needs 4.5:1; light mode reads 3.9–4.5:1 depending on how it is sampled, borderline). Its colour is fixed at hsl(<roastery hue> 45% 32%) on a pale plate
// (src/template.html:6001/6003 `.bd-romk .ro-plate b`), so other roasteries' hues land higher or lower.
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
for(const [theme,vibe,season] of [['light','roastery','auto'],['dark','roastery','auto'],['dark','seasons','winter']])for(const photo of ['light','dark']){
  const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(a=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',a[0]);localStorage.setItem('bb-ui',JSON.stringify({vibe:a[1],season:a[2]}))},[theme,vibe,season]);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(1200);
  await p.evaluate(()=>{document.querySelector('meta[name=viewport]').content='width=device-width, initial-scale=1, minimum-scale=1'});
  // A plain light or dark bag photo, to find the worst case behind the see-through strip.
  if(photo!=='none')await p.evaluate(async k=>{const cv=document.createElement('canvas');cv.width=600;cv.height=800;const x=cv.getContext('2d');x.fillStyle=k==='light'?'#F6F3EC':'#121010';x.fillRect(0,0,600,800);const b=BEANS[0];await BIMG.put(b.id,cv.toDataURL('image/png'));b.img=1},photo);
  await p.evaluate(()=>openBean(BEANS[0].id));await p.waitForTimeout(1800);
  const v=await behind(p,'#vd .bd-romk .ro-plate b');
  if(theme==='dark'&&vibe==='roastery'&&photo==='light'){const r=await p.locator('#vd .bd-cap').boundingBox();await p.screenshot({path:'ro-mark-dark.png',clip:{x:0,y:r.y-10,width:360,height:r.height+20}})}
  ok(theme+' '+vibe+(season!=='auto'?' '+season:'')+', '+photo+' bag photo: the roastery mark letter is 4.5:1 on its plate',v>=4.5,v);await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
