// QA: a roastery page with a two-digit rank (10th and lower, once you have 10+ roasteries) prints the rank across the
// laurel wreath's leaves: the wreath box is a fixed 118 px (#vd .bp-hon .hon-w) and the big rank text doesn't fit
// between the branches.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const [W,theme] of [[320,'light'],[360,'dark'],[412,'light']]){
const c=await b.newContext({viewport:{width:W,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t)},theme);
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
// Twelve more roasteries, each with one coffee rated 5, so the seed's roasteries rank 13th and lower.
await p.evaluate(()=>{const B=JSON.parse(localStorage.getItem('bb-beans'));for(let i=0;i<12;i++)B.push(Object.assign({},B[4],{id:'xr'+i+'x2345',name:'Lot '+i,roaster:'Roaster '+i,rating:5,shelf:false}));localStorage.setItem('bb-beans',JSON.stringify(B))});
await p.reload();await p.waitForFunction(()=>typeof openRoasterNow==='function');await p.waitForTimeout(800);
await p.evaluate(()=>openRoasterNow('Archers',true));await p.waitForFunction(()=>document.querySelector('#vd .hon-rk .hon-w b'));await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const w=document.querySelector('#vd .hon-rk .hon-w'),t=w.querySelector('b');const d=document.getElementById('vd');d.scrollTop+=w.getBoundingClientRect().top-250;return {rank:t.textContent}});
await p.waitForTimeout(400);
// Leaf pixels inside the rank's own box: hide the rank's text, take that box, count pixels that aren't the card's colour.
const box=await p.evaluate(()=>{const t=document.querySelector('#vd .hon-rk .hon-w b');const rg=document.createRange();rg.selectNodeContents(t);const q=rg.getBoundingClientRect();t.style.setProperty('color','transparent','important');return {x:q.left,y:q.top+q.height*.15,width:q.width,height:q.height*.7}});
const png=(await p.screenshot({clip:box,scale:'css'})).toString('base64');await p.evaluate(()=>document.querySelector('#vd .hon-rk .hon-w b').style.removeProperty('color'));
r.leafPixels=await p.evaluate(async b64=>{const i=new Image();i.src='data:image/png;base64,'+b64;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const d=x.getImageData(0,0,i.width,i.height).data;
  const bg=[d[0],d[1],d[2]];let n=0;for(let k=0;k<d.length;k+=4)if(Math.abs(d[k]-bg[0])+Math.abs(d[k+1]-bg[1])+Math.abs(d[k+2]-bg[2])>60)n++;return n},png);
ok(theme+' '+W+' px, roastery ranked '+r.rank+': the rank sits between the laurel branches, not over their leaves',r.leafPixels<15,r);
await p.waitForTimeout(300);await p.screenshot({path:'qa-rank-wreath-'+theme+'-'+W+'.png'});await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
