// #223: drawings (a Varieties plant or bean whose ready-made picture is missing: here none can be fetched) are swapped
// for bitmaps in quiet moments after start-up.
// The same picture at the same size appears many times (a flag on several pages), and copies queued close together
// were each drawn and encoded again: about a quarter of that start-up work was repeats. Once the queue has emptied,
// every bitmap made is a different picture (one encode per picture), and the pictures on the page are bitmaps.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost')||/vendor\/var\//.test(u.href),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');window.__enc=0;const t=HTMLCanvasElement.prototype.toBlob;HTMLCanvasElement.prototype.toBlob=function(){__enc++;return t.apply(this,arguments)}});
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof vBmp==='function');
// Settled: nothing queued or waiting, for a couple of seconds running.
await p.waitForFunction(()=>{const idle=!VBQ.length&&!VBT;window.__q=idle?(window.__q||0)+1:0;return window.__q>8},null,{polling:250,timeout:90000}).catch(()=>{});
// Flags are ready-drawn pictures (tools/flags.cjs), not drawings: none is left as an SVG for the page to draw.
const r=await p.evaluate(()=>({enc:__enc,made:VBMP.size,queued:VBQ.length,flags:document.querySelectorAll('img.flg').length,flagSvg:[...document.querySelectorAll('img.flg')].filter(i=>/\.svg/.test(i.getAttribute('src')||'')).length}));
ok('pictures were turned into bitmaps',r.made>20,r);
ok('every flag on the pages is a ready-drawn picture',r.flags>20&&!r.flagSvg,r);
ok('each picture is drawn and encoded once (no repeats)',r.enc===r.made,r);
ok('the queue has emptied',r.queued===0,r);
ok('no page errors',!errs.length,errs);await b.close()})();
