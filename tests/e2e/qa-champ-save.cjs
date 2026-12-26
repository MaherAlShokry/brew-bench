// QA (#457 kind 4): a champion's sheet (Learn › Championships › a winner, e.g. Nas Jaafar). The Save (bookmark) toggle
// next to close, when not saved, is a grey bookmark on a pale disc: 2.6-2.96:1 in every light look but Pure (toggles
// need 3:1), the same "faint favourite" as the roastery star in #464. A recipe's own sheet draws Save as a cream icon on
// the dark disc, which reads fine.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const LOOKS=[['roastery'],['pure'],['black'],['nordic'],['seasons','spring'],['seasons','summer'],['seasons','autumn'],['seasons','winter']];
for(const theme of ['light','dark'])for(const [vibe,season] of LOOKS){const shot=theme==='light'&&vibe==='roastery';
  const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(([t,v,s])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify(Object.assign({vibe:v},s?{season:s}:{})))},[theme,vibe,season]);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
  await p.addStyleTag({content:'#toast{display:none!important}'});
  await p.evaluate(()=>openChamp(CHAMPS[0]));await p.waitForSelector('#vd[open] .favbtn');await p.waitForTimeout(800);
  const r=await p.evaluate(()=>{const cv=document.createElement('canvas').getContext('2d');const P=c=>{cv.clearRect(0,0,1,1);cv.fillStyle='#000';cv.fillStyle=c;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]/255]};
    const over=(t,u)=>[0,1,2].map(i=>t[i]*t[3]+u[i]*(1-t[3])).concat(1);const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
    const e=document.querySelector('#vd .favbtn'),s=[...e.querySelectorAll('svg path')].find(x=>getComputedStyle(x).fill!=='none');
    const l=[];for(let x=e;x&&x.tagName!=='HTML';x=x.parentElement)l.push(P(getComputedStyle(x).backgroundColor));let bg=[255,255,255,1];for(let i=l.length-1;i>=0;i--)bg=over(l[i],bg);
    const f=P(getComputedStyle(s).fill);let o=1;for(let x=s;x!==e.parentElement;x=x.parentElement)o*=+getComputedStyle(x).opacity;const fg=over([f[0],f[1],f[2],f[3]*o],bg);
    const a=lum(fg),z=lum(bg);return {pressed:e.getAttribute('aria-pressed'),fg:fg.slice(0,3).map(Math.round),bg:bg.slice(0,3).map(Math.round),ratio:+((Math.max(a,z)+.05)/(Math.min(a,z)+.05)).toFixed(2)}});
  const tag=theme+' '+[vibe,season].filter(Boolean).join(' ');
  ok(tag+': Nas Jaafar sheet, the unsaved bookmark is at least 3:1 on its disc',r.ratio>=3,r);
  if(shot)await p.screenshot({path:'qa-champ-save.png',clip:{x:0,y:0,width:360,height:140}});
  ok(tag+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
