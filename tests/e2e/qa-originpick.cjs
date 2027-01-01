// QA: the Origin picker (Add or edit a coffee > Origin; also Scan > Origin and Profile > Favourite origin) groups its
// countries under region pills in each region's own fixed colour with cream text: "Arabia" #D2A04A is 2.25:1,
// "Central America and Caribbean" #8AA35A 2.67:1, "Asia and Pacific" #4F8A74 3.81:1 (12.5 px, needs 4.5:1), in light
// and dark and every look. Not the same as #268: these pills don't use --cherry, they use the REG region colours.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const cr=sel=>{const P=c=>{let v=c.match(/[\d.]+/g).map(Number);if(/^color\(/.test(c))v=[v[0]*255,v[1]*255,v[2]*255,v[3]];return [v[0],v[1],v[2],v[3]==null?1:v[3]]};const L=([r,g,b])=>{const f=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
  const bgOf=e=>{const st=[];for(let x=e;x;x=x.parentElement){const c=P(getComputedStyle(x).backgroundColor);if(c[3]>0){st.push(c);if(c[3]>=1)break}}let bg=[255,255,255,1];for(let i=st.length-1;i>=0;i--){const a=st[i][3];bg=[0,1,2].map(k=>st[i][k]*a+bg[k]*(1-a))}return bg};
  return [...document.querySelectorAll(sel)].filter(e=>e.textContent.trim()).map(e=>{const bg=bgOf(e),f=P(getComputedStyle(e).color),fc=[0,1,2].map(k=>f[k]*f[3]+bg[k]*(1-f[3])),a=L(fc),c=L(bg);
    return {t:e.textContent.trim(),cr:+((Math.max(a,c)+.05)/(Math.min(a,c)+.05)).toFixed(2),col:getComputedStyle(e).color,bg:'rgb('+bg.map(Math.round).join(',')+')'}})};
for(const theme of ['light','dark'])for(const w of [320,360,412]){
  const shot=theme==='light'&&w===360;
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block'});
  await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t)},theme);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.addStyleTag({content:'#toast{display:none!important}'});await p.waitForFunction(()=>typeof openBeanEditor==='function');await p.waitForTimeout(800);
  await p.evaluate(()=>{showTab('beans');openBeanEditor(null)});const o=p.locator('#vd select[aria-label="Origin"]').first();await o.waitFor({state:'attached'});await p.waitForTimeout(600);
  const wr=p.locator('#vd .selw:has(select[aria-label="Origin"])').first();await wr.scrollIntoViewIfNeeded();await wr.click();
  await p.waitForSelector('#selsheet .selgrp h4 span',{state:'visible'});await p.waitForTimeout(600);
  const r=await p.evaluate(cr,'#selsheet .selgrp h4 span');
  ok(theme+' '+w+'px: the Origin picker has its five region labels',r.length===5,r.map(x=>x.t));
  const bad=r.filter(x=>x.cr<4.5);
  ok(theme+' '+w+'px: every region label is 4.5:1 or better',!bad.length,bad.map(x=>x.t+' '+x.cr+' on '+x.bg));
  if(shot){const h=p.locator('#selsheet .selgrp h4',{hasText:'Arabia'});await h.scrollIntoViewIfNeeded();await p.waitForTimeout(300);const bx=await h.boundingBox();await p.screenshot({path:'originpick.png',clip:{x:0,y:Math.max(0,bx.y-20),width:w,height:150}})}
  ok(theme+' '+w+'px: no page errors',!errs.length,errs);await c.close()}
await b.close()})();
