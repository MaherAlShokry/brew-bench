// QA (#457 kind 2): an origin's sheet (Map/Explore › an origin, e.g. Kenya). Its close button is a see-through light
// disc over the banner art with a cream ×, unlike every other sheet's solid dark disc. On the light seasons' bright
// banners the × nearly disappears: Summer about 1.8:1, Autumn 2.9:1, Spring 2.96:1 (icons need 3:1). Measured from
// the pixels of the button as drawn (the disc is see-through, so computed colours can't tell).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const LOOKS=[['roastery'],['pure'],['black'],['nordic'],['seasons','spring'],['seasons','summer'],['seasons','autumn'],['seasons','winter']];
for(const theme of ['light','dark'])for(const [vibe,season] of LOOKS){const shot=theme==='light'&&season==='summer';
  const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(([t,v,s])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify(Object.assign({vibe:v},s?{season:s}:{})))},[theme,vibe,season]);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
  await p.addStyleTag({content:'#toast{display:none!important}'});
  await p.evaluate(()=>openOrigin('kenya'));await p.waitForSelector('#vd[open] #vd-x');await p.waitForTimeout(900);
  const png=await p.locator('#vd-x').screenshot();
  // The × is the lightest pixel near the middle; the disc is read halfway between the × and the rim.
  const r=await p.evaluate(async b64=>{const im=new Image();im.src='data:image/png;base64,'+b64;await im.decode();const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const g=cv.getContext('2d');g.drawImage(im,0,0);
    const px=(x,y)=>[...g.getImageData(x,y,1,1).data].slice(0,3);const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
    const W=im.width,H=im.height;let icon=px(W>>1,H>>1);for(let x=W*.35|0;x<W*.65;x++)for(let y=H*.35|0;y<H*.65;y++){const q=px(x,y);if(lum(q)>lum(icon))icon=q}
    const discs=[[.2,.5],[.8,.5],[.5,.2],[.5,.8]].map(([a,b])=>px(W*a|0,H*b|0));const con=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
    return {icon,disc:discs[0],ratio:+Math.min(...discs.map(d=>con(icon,d))).toFixed(2)}},png.toString('base64'));
  const tag=theme+' '+[vibe,season].filter(Boolean).join(' ');
  ok(tag+': Kenya sheet, the close × is at least 3:1 on its disc',r.ratio>=3,r);
  if(shot)await p.screenshot({path:'qa-origin-close-summer.png',clip:{x:0,y:0,width:360,height:120}});
  ok(tag+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
