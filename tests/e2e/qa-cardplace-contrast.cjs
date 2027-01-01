// QA (audit #501/#503, coffee page name card after c123b90): dark look with Seasons on (winter, spring, autumn), the small
// "2026 top 5" under a coffee's place in the card drops below 4.5:1 where the season scene's pale hills pass behind it
// (measured on the pixels actually behind each letter: 3.3-3.9:1 at 360 and 412 px). Its colour is the card's --muted,
// crm mixed 80% with espresso (src/template.html:18366, used by `#vd .bp-hon .hon small` at :5335), over a scene drawn at
// --sfx-o:.4 under it. Summer and the plain look pass.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const w of [360,412])for(const season of ['winter','spring','autumn']){
const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce',deviceScaleFactor:2});
await c.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-yicmoment','2026');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme','dark');localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season:s}))},season);
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
await p.addStyleTag({content:'#toast{display:none!important}'});await p.waitForTimeout(600);
await p.evaluate(()=>openBean('guj1x2345'));await p.waitForSelector('#vd[open] .bd-cap .hon-rk small');await p.waitForTimeout(1500);
// The label with its letters, then with them transparent: the letters' own pixels, and what is behind each of them.
const el=await p.evaluate(()=>{const e=document.querySelector('#vd .bd-cap .hon-rk small');e.id='qa-lab';const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return{t:e.textContent,c:cs.color,fs:parseFloat(cs.fontSize),r:[r.left,r.top,r.width,r.height]}});
const a=(await p.screenshot()).toString('base64');await p.evaluate(()=>document.querySelector('#vd .bd-cap .hon-rk small').style.setProperty('color','transparent','important'));await p.waitForTimeout(200);const bg=(await p.screenshot()).toString('base64');
const res=await p.evaluate(async([a,bg,e])=>{const get=async s=>{const im=new Image();im.src='data:image/png;base64,'+s;await im.decode();const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const x=cv.getContext('2d');x.drawImage(im,0,0);return x};
  const xa=await get(a),xb=await get(bg),S=xb.canvas.width/innerWidth;let m=e.c.match(/[\d.]+/g).map(Number);if(/^color\(/.test(e.c))m=[m[0]*255,m[1]*255,m[2]*255];
  const lin=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)},L=(r,g,b)=>.2126*lin(r)+.7152*lin(g)+.0722*lin(b),lt=L(m[0],m[1],m[2]);
  const [X,Y,W,H]=e.r.map(v=>Math.round(v*S)),da=xa.getImageData(X,Y,W,H).data,db=xb.getImageData(X,Y,W,H).data,cr=[];
  for(let k=0;k<db.length;k+=4){if(Math.abs(da[k]-db[k])+Math.abs(da[k+1]-db[k+1])+Math.abs(da[k+2]-db[k+2])<60)continue;const l=L(db[k],db[k+1],db[k+2]);cr.push((Math.max(l,lt)+.05)/(Math.min(l,lt)+.05))}
  cr.sort((x,y)=>x-y);return{letterPixels:cr.length,worst5pct:+cr[Math.floor(cr.length*.05)].toFixed(2),median:+cr[Math.floor(cr.length/2)].toFixed(2)}},[a,bg,el]);
ok(w+' px, dark, '+season+': "'+el.t+'" in the name card is at least 4.5:1 against what is behind its letters',res.worst5pct>=4.5,{size:el.fs,...res});
if(w===412&&season==='winter'){await p.evaluate(()=>document.querySelector('#vd .bd-cap .hon-rk small').style.removeProperty('color'));await p.waitForTimeout(200);
  const C=await p.evaluate(()=>{const q=document.querySelector('#vd .bd-cap').getBoundingClientRect();return{x:q.left,y:q.top,width:q.width,height:q.height}});await p.screenshot({path:'qa-cardplace-contrast.png',clip:C})}
ok(w+' '+season+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
