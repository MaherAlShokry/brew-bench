// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// Beans > Roastery: each card's favourite star is clearly visible, on the same disc as the rating pill in the other top
// corner (owner, Dec 22: a faint grey star on a white disc that vanished on white logos). Light and dark, two seasons.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const lum=c=>{const m=c.match(/[\d.]+/g).map(Number);const v=c.startsWith('color(')?m.slice(0,3).map(x=>x*255):m.slice(0,3);const f=x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)};return .2126*f(v[0])+.7152*f(v[1])+.0722*f(v[2])};
const errs=[];
for(const [mode,season] of [['light','winter'],['dark','winter'],['light','autumn'],['dark','summer']]){const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(([m,s])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',m);localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season:s}))},[mode,season]);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
  await p.evaluate(()=>{showTab('beans');bvStep(BVIEW,'roasteries');BVIEW='roasteries';BDIRTY.add('roasteries');renderBeanViews()});await p.waitForTimeout(1000);
  const r=await p.evaluate(()=>{const w=document.querySelector('#bv-roasteries .rv-cw:has(.bcc-rate)'),s=w.querySelector('.rv-star'),t=w.querySelector('.bcc-rate'),a=getComputedStyle(s),q=getComputedStyle(t),sr=s.getBoundingClientRect(),tr=t.getBoundingClientRect();
    return {sbg:a.backgroundColor,tbg:q.backgroundColor,sc:a.color,tc:q.color,h:Math.round(sr.height),th:Math.round(tr.height),cy:Math.round(sr.top+sr.height/2),tcy:Math.round(tr.top+tr.height/2)}});
  const cr=(Math.max(lum(r.sbg),lum(r.sc))+.05)/(Math.min(lum(r.sbg),lum(r.sc))+.05);
  ok(mode+' '+season+': the star sits on the rating pill\u2019s disc, same height and line, with a clear mark',r.sbg===r.tbg&&r.sc===r.tc&&r.h===r.th&&Math.abs(r.cy-r.tcy)<=1&&cr>=4.5,Object.assign(r,{cr:cr.toFixed(2)}));
  await c.close()}
ok('no page errors',errs.length===0,errs);await b.close()})();
