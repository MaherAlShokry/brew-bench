// QA: on a coffee page, the bag card's small labels ("Brewed" and "Bag", above the grams) are readable: at least 4.5:1.
// Found in the sweep of long pages below the fold. They fail in every look, Roastery included (2.5 to 3.3:1): the label
// has a see-through colour and is faded again with opacity.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// Contrast of an element's text as drawn (skip: parts inside it left as they are, such as the roastery's initials): its box shot as is and with its text hidden; the pixels that change are the letters.
const contrast=async(p,sel,skip)=>{const el=await p.$(sel);if(!el)return null;const r=await el.boundingBox();const clip={x:Math.max(0,r.x),y:Math.max(0,r.y),width:r.width,height:r.height};
  const A=(await p.screenshot({clip})).toString('base64');await el.evaluate((e,skip)=>{e.dataset.qaC=e.style.cssText;e.style.setProperty('color','transparent','important');e.querySelectorAll('*').forEach(x=>{if(!(skip&&x.closest(skip)))x.style.setProperty('color','transparent','important')})},skip);
  const B=(await p.screenshot({clip})).toString('base64');await el.evaluate(e=>{e.style.cssText=e.dataset.qaC;e.querySelectorAll('*').forEach(x=>x.style.removeProperty('color'))});
  return p.evaluate(async([A,B])=>{const ld=s=>new Promise(r=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);r(x.getImageData(0,0,i.width,i.height).data)};i.src='data:image/png;base64,'+s});
    const a=await ld(A),b=await ld(B),px=[];for(let i=0;i<a.length;i+=4){const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);if(d>24)px.push([d,i])}
    if(px.length<6)return null;px.sort((u,v)=>v[0]-u[0]);const t=px.slice(0,Math.max(3,Math.ceil(px.length*.12)));const f=[0,0,0],g=[0,0,0];for(const[,i]of t)for(let k=0;k<3;k++){f[k]+=a[i+k]/t.length;g[k]+=b[i+k]/t.length}
    const L=c=>{const q=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*q(c[0])+.7152*q(c[1])+.0722*q(c[2])};const l1=L(f),l2=L(g);return +((Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)).toFixed(2)},[A,B])};
const open=async(season,theme,w,dsf)=>{const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:dsf||1});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof openBean==='function');
  await p.evaluate(require('./seed2.cjs'));await p.evaluate(s=>{localStorage.setItem('bb-ui',JSON.stringify(s[0]?{vibe:'seasons',season:s[0]}:{vibe:'roastery'}));localStorage.setItem('bb-theme',s[1])},[season,theme]);
  await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(500);return {c,p}};
const looks=[];for(const t of ['light','dark'])for(const s of [null,'spring','summer','autumn','winter'])looks.push([s,t]);
const name=(s,t,w)=>(s?'Seasons '+s:'Roastery')+' '+t+', '+w+'px';
for(const [s,t] of looks)for(const w of (s==='winter'&&t==='dark'?[320,360,412]:[360])){const shot=s==='winter'&&t==='dark'&&w===360;const {c,p}=await open(s,t,w,shot?2:1);
  await p.evaluate(()=>openBean('guj1x2345'));await p.waitForTimeout(1200);
  const n=await p.evaluate(()=>{const l=[...document.querySelectorAll('#vd-in .bd-bagp .bg2-st small')].filter(e=>e.getBoundingClientRect().width);l.forEach((e,i)=>e.dataset.qaL=i);if(l[0])l[0].scrollIntoView({block:'center'});return l.map(e=>e.textContent.trim())});
  await p.waitForTimeout(600);ok(name(s,t,w)+': the bag card shows its Brewed and Bag labels',n.length>=2,n);
  for(let i=0;i<n.length;i++){const cr=await contrast(p,'[data-qa-l="'+i+'"]');ok(name(s,t,w)+': the bag card label “'+n[i]+'” is at least 4.5:1',cr>=4.5,{contrast:cr})}
  if(shot){const y=await p.evaluate(()=>document.querySelector('[data-qa-l="0"]').closest('.bg2-st').getBoundingClientRect().top);await p.screenshot({path:'baglabels.png',clip:{x:0,y:Math.max(0,y-14),width:w,height:90}})}
  ok(name(s,t,w)+': no errors',!p.errs.length,p.errs);await c.close()}
await b.close()})();
