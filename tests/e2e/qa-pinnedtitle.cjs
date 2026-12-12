// QA: with the Seasons look, the name in the bar pinned at the top of a coffee page and a roastery page
// (shown once you scroll down) is readable: at least 4.5:1 against the bar (16 px text).
// Found in the sweep of long pages below the fold (Seasons, light and dark, 320/360/412 px). The Roastery look passes.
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
const pages=[['coffee page',"openBean('guj1x2345')",'#vd-in .vd-head .bd-mtitle'],['roastery page',"openRoaster('Archers')",'#vd-in .vd-head .ro-hm','.ro-mark']];
const runs=[];for(const t of ['dark','light'])for(const s of ['spring','summer','autumn','winter'])runs.push([s,t,360]);runs.push(['summer','dark',320],['summer','light',412],[null,'dark',360],[null,'light',360]);const shots=[];
for(const [season,theme,w] of runs){const shot=season==='summer'&&w===360;
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof openBean==='function');
  await p.evaluate(require('./seed2.cjs'));await p.evaluate(s=>{localStorage.setItem('bb-ui',JSON.stringify(s[0]?{vibe:'seasons',season:s[0]}:{vibe:'roastery'}));localStorage.setItem('bb-theme',s[1])},[season,theme]);
  await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(500);
  const look=(season?'Seasons '+season:'Roastery')+' '+theme+', '+w+'px';
  for(const [name,open,sel,skip] of pages){await p.evaluate(open);await p.waitForTimeout(1200);
    await p.evaluate(()=>{document.getElementById('vd').scrollTop=900});await p.waitForTimeout(900);
    const pinned=await p.evaluate(s=>{const e=document.querySelector(s);return !!e&&e.getBoundingClientRect().width>0&&getComputedStyle(e).visibility!=='hidden'&&+getComputedStyle(e).opacity>.5},sel);
    ok(look+': the '+name+' shows its name in the pinned bar after scrolling',pinned);
    const cr=pinned?await contrast(p,sel,skip):null;ok(look+': the name in the '+name+"'s pinned bar is at least 4.5:1",cr>=4.5,{contrast:cr});
    if(shot&&((theme==='dark'&&name==='coffee page')||(theme==='light'&&name==='roastery page')))shots.push((await p.screenshot({clip:{x:0,y:0,width:w,height:80}})).toString('base64'));
    await p.evaluate(()=>history.back());await p.waitForTimeout(700)}
  ok(look+': no errors',!errs.length,errs);await c.close()}
// One picture: the coffee page bar (summer, dark) above the roastery page bar (summer, light).
{const c=await b.newContext({viewport:{width:360,height:160},deviceScaleFactor:2});const p=await c.newPage();await p.setContent('<body style="margin:0">'+shots.map(s=>'<img style="display:block;width:360px" src="data:image/png;base64,'+s+'">').join('')+'</body>');await p.waitForTimeout(200);await p.screenshot({path:'pinnedtitle.png'});await c.close()}
await b.close()})();
