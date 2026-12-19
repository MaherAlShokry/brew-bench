// QA: in the Roastery look in light mode (the default look) the focus rings drawn in the accent colour are caramel
// #C9823F on the cream page and fields: 2.7–3.0:1, below 3:1. That is every text field (src/template.html:3933
// `:is(select,input,textarea):focus-visible{outline:2px solid var(--accent)!important}`), the tab rows such as the Beans
// views (:6733 `.ntab>button:focus-visible{outline:3px solid var(--accent)}`) and Log a brew's rating beans (:7451).
// The other looks and the seasons are at or above 3:1 here.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
const CR=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const page=async(theme,vibe,season)=>{const c=await b.newContext({viewport:{width:360,height:800},serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(a=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',a[0]);localStorage.setItem('bb-ui',JSON.stringify({vibe:a[1],season:a[2]}))},[theme,vibe,season]);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
  await p.evaluate(()=>{document.querySelector('meta[name=viewport]').content='width=device-width, initial-scale=1, minimum-scale=1'});await p.waitForTimeout(300);return {c,p}};
// Focus a control from the keyboard (focus it, Shift+Tab, Tab) and measure its outline: the share of sampled ring points
// that are drawn in the outline colour, and the 10th-percentile contrast of those points against their neighbours.
const ring=async(p,sel,shot)=>{const okf=await p.evaluate(sel=>{const top=[...document.querySelectorAll('dialog[open]')].pop()||document;const e=[...top.querySelectorAll(sel)].filter(x=>x.getClientRects().length)[0];if(!e)return 0;e.scrollIntoView({block:'center'});e.focus();return 1},sel);
  if(!okf)return {missing:sel};await p.keyboard.press('Shift+Tab');await p.keyboard.press('Tab');await p.waitForTimeout(200);
  const i=await p.evaluate(()=>{const e=document.activeElement,r=e.getBoundingClientRect(),cs=getComputedStyle(e);const m=/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)/.exec(cs.outlineColor)||(q=>q&&[0,q[1]*255,q[2]*255,q[3]*255])(/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)/.exec(cs.outlineColor));
    return {x:r.left,y:r.top,w:r.width,h:r.height,ow:cs.outlineStyle==='none'?0:parseFloat(cs.outlineWidth),oo:parseFloat(cs.outlineOffset)||0,oc:m?[+m[1],+m[2],+m[3]]:[0,0,0]}});
  const pad=10,clip={x:Math.floor(Math.max(0,i.x-pad)),y:Math.floor(Math.max(0,i.y-pad))};clip.width=Math.floor(Math.min(360-clip.x,i.w+2*pad));clip.height=Math.floor(Math.min(800-clip.y,i.h+2*pad));
  const png=await p.screenshot({clip});if(shot)require('fs').writeFileSync(shot,png);if(!i.ow)return {ring:'none'};
  const a=await p.evaluate(async u=>{const im=new Image();im.src=u;await im.decode();const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const x=cv.getContext('2d');x.drawImage(im,0,0);return Array.from(x.getImageData(0,0,im.width,im.height).data)},'data:image/png;base64,'+png.toString('base64'));
  const W=clip.width,H=clip.height,ox=i.x-clip.x,oy=i.y-clip.y;const px=(x,y)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=W||y>=H)return null;const k=(y*W+x)*4;return [a[k],a[k+1],a[k+2]]};
  const mid=i.oo+i.ow/2,out=i.oo+i.ow+1.5,inn=i.oo-1;let n=0;const cs=[];
  const S=[[t=>[ox+i.w*t,oy-mid],t=>[ox+i.w*t,oy-out],t=>[ox+i.w*t,oy-inn]],[t=>[ox+i.w*t,oy+i.h+mid-1],t=>[ox+i.w*t,oy+i.h+out-1],t=>[ox+i.w*t,oy+i.h+inn-1]],
    [t=>[ox-mid,oy+i.h*t],t=>[ox-out,oy+i.h*t],t=>[ox-inn,oy+i.h*t]],[t=>[ox+i.w+mid-1,oy+i.h*t],t=>[ox+i.w+out-1,oy+i.h*t],t=>[ox+i.w+inn-1,oy+i.h*t]]];
  for(const [fm,fo,fi] of S)for(let t=.4;t<=.601;t+=.02){const m=px(...fm(t)),o=px(...fo(t)),q=px(...fi(t));if(!m)continue;n++;if(Math.abs(m[0]-i.oc[0])+Math.abs(m[1]-i.oc[1])+Math.abs(m[2]-i.oc[2])<60)cs.push(Math.max(o?CR(m,o):1,q?CR(m,q):1))}
  cs.sort((x,y)=>x-y);return {shown:+(cs.length/n).toFixed(2),contrast:cs.length?+cs[Math.floor(cs.length*.1)].toFixed(2):0}};
const CASES=[['Add a coffee name field',"openBeanEditor(null)",'#be-name'],['Log a brew "Or type its name" field',"openLogForm()",'#l-coffee'],['Search sheet field',"openSearch()",'#gs-q'],
  ['Beans views tab',"goTab('beans')",'#bg-views button:nth-child(2)'],['Log a brew rating bean',"openLogForm()",'#l-stars>button']];
for(const [theme,vibe,season] of [['light','roastery','auto']]){const {c,p}=await page(theme,vibe,season);
  for(const [name,open,sel] of CASES){await p.evaluate(s=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();(0,eval)(s)},open);await p.waitForTimeout(1200);
    const r=await ring(p,sel,'focus-accent-'+sel.replace(/\W/g,'')+'.png');
    ok(theme+' '+vibe+', '+name+': the focus ring is 3:1 against what is next to it',r.shown>=.5&&r.contrast>=3,r)}
  await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
