// QA (look; owner to confirm): Beans → Passport region tiles in the Seasons look. 65bdf27 (#224) mixes each tile from
// only 18% of its region's colour into the season surface, in light and dark alike (template.html:17635, which also
// overrides the dark-mode 30% mix at template.html:6003). The tiles were meant to keep each region's colour, but they now
// differ from each other about half as much as before or as in Roastery (average distance between tile colours ~16
// vs ~27–30 in RGB): in light Summer, Asia, Central America and Blends all read as the same khaki.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// Average RGB distance between every two region tiles' colours.
const spread=()=>{const P=c=>{let v=c.match(/[\d.]+/g).map(Number);if(/^color\(/.test(c))v=[v[0]*255,v[1]*255,v[2]*255];return v.slice(0,3)};
  const t=[...document.querySelectorAll('#beans .pp-rt')].map(e=>P(getComputedStyle(e).backgroundColor));let s=0,n=0;
  for(let i=0;i<t.length;i++)for(let j=i+1;j<t.length;j++){s+=Math.hypot(t[i][0]-t[j][0],t[i][1]-t[j][1],t[i][2]-t[j][2]);n++}return n?Math.round(s/n):0};
for(const theme of ['light','dark']){let base=0;
  for(const look of ['roastery','spring','summer','autumn','winter']){
    const shot=theme==='light'&&look==='summer';const ui=look==='roastery'?{vibe:'roastery'}:{vibe:'seasons',season:look};
    const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block'});
    await c.addInitScript(([t,u])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify(u))},[theme,ui]);
    const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
    await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof renderBeanViews==='function');await p.waitForTimeout(800);
    await p.evaluate(()=>{goTab('beans');BVIEW='passport';BDIRTY.add('passport');renderBeanViews()});await p.waitForTimeout(1500);
    const s=await p.evaluate(spread);const tag=theme+' '+look;
    if(look==='roastery'){base=s;ok(tag+': region tiles found',s>0,s)}
    else ok(tag+': region tiles stay as distinct from each other as in Roastery (at least 80%)',s>=base*.8,{seasons:s,roastery:base});
    if(shot){await p.evaluate(()=>document.querySelector('#beans .pp-regs2').scrollIntoView({block:'center'}));await p.waitForTimeout(500);await p.screenshot({path:'regioncolour.png',clip:await p.locator('#beans .pp-regs2').boundingBox()})}
    ok(tag+': no page errors',!errs.length,errs);await c.close()}}
await b.close()})();
