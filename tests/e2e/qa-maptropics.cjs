// QA: on the Origins map, the "Tropic of Cancer" and "Tropic of Capricorn" labels are shown whole and large enough to
// read. Found in the map sweep (Seasons, light and dark, 320/360/412 px): they start left of the map's visible area, so
// they read "f Cancer" and "f Capricorn", and they are drawn about 4 to 5.5 px tall.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const [season,theme,w] of [['winter','dark',320],['summer','light',360],['spring','dark',412],[null,'light',360]]){const shot=season==='summer';
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof openBean==='function');
  await p.evaluate(require('./seed2.cjs'));await p.evaluate(s=>{localStorage.setItem('bb-ui',JSON.stringify(s[0]?{vibe:'seasons',season:s[0]}:{vibe:'roastery'}));localStorage.setItem('bb-theme',s[1])},[season,theme]);
  await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(500);
  const look=(season?'Seasons '+season:'Roastery')+' '+theme+', '+w+'px';
  await p.evaluate(()=>showTab('map'));await p.waitForFunction(()=>document.querySelectorAll('#worldmap text').length>=2,null,{timeout:10000}).catch(()=>{});await p.waitForTimeout(800);
  const t=await p.evaluate(()=>{const svg=document.getElementById('worldmap'),s=svg.getBoundingClientRect();return [...svg.querySelectorAll('text')].map(e=>{const r=e.getBoundingClientRect();return {t:e.textContent,left:Math.round(r.left-s.left),right:Math.round(s.right-r.right),px:+r.height.toFixed(1)}})});
  ok(look+': the map has its two tropic labels',t.length===2,t);
  for(const x of t){ok(look+': “'+x.t+'” sits wholly inside the map (not cut at its left edge)',x.left>=0&&x.right>=0,{left:x.left,right:x.right});
    ok(look+': “'+x.t+'” is drawn at least 9 px tall',x.px>=9,{px:x.px})}
  if(shot){const bb=await (await p.$('#worldmap')).boundingBox();await p.screenshot({path:'maptropics.png',clip:{x:0,y:bb.y,width:Math.min(w,220),height:bb.height}})}
  ok(look+': no errors',!errs.length,errs);await c.close()}
await b.close()})();
