// Frame-by-frame recording of one transition, at 4x CPU, as a phone would draw it: every frame Chrome presents during
// the action, saved as JPEGs and laid out on one contact sheet (frame number and ms after the action on each).
// For "it pops / flickers / comes in late" reports: look at the frames, not at the end state.
// Usage: node tools/cast.cjs PORT TAG "<setup js>" "<action: CSS selector to tap, or js:code>"
//   e.g. node tools/cast.cjs 8099 tabs "showTab('dial')" '.bottomnav [data-bn="beans"]'
// Writes tools-out/cast/TAG-*.jpg and tools-out/cast/TAG.png. Env: W=ms to settle after load (default 6000), DARK=1, PHOTOS=1 (camera-sized photos on every coffee).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const seed=require(path.join(__dirname,'..','tests','e2e','seedbig.cjs'));const [port,tag,setup,act]=process.argv.slice(2);
const D=path.join(__dirname,'..','tools-out','cast');fs.mkdirSync(D,{recursive:true});
(async()=>{const b=await chromium.launch({args:process.env.ARGS?process.env.ARGS.split(' '):[]});const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,colorScheme:process.env.DARK?'dark':'light'});
await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:'+port+'/index.html');await p.evaluate(seed);if(process.env.PHOTOS)await p.evaluate(require(path.join(__dirname,'seedphotos.cjs')));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(+(process.env.W||6000));
await p.evaluate(setup||'0');await p.waitForTimeout(1500);
const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});const fr=[];
cdp.on('Page.screencastFrame',async f=>{fr.push([f.metadata.timestamp,f.data]);try{await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId})}catch(e){}});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:70,maxWidth:390,maxHeight:844,everyNthFrame:1});await p.waitForTimeout(300);
const t0=Date.now()/1000;if(act.startsWith('js:'))await p.evaluate(act.slice(3));else await p.tap(act);await p.waitForTimeout(1600);await cdp.send('Page.stopScreencast');
const files=fr.map(([t,d],i)=>{const f=path.join(D,tag+'-'+String(i).padStart(3,'0')+'_'+Math.round((t-t0)*1000)+'.jpg');fs.writeFileSync(f,Buffer.from(d,'base64'));return f});
const s=await b.newPage({viewport:{width:1560,height:400}});
await s.setContent('<body style="margin:0;display:grid;grid-template-columns:repeat(8,195px);gap:1px;background:#888">'+files.slice(0,32).map(f=>'<figure style="margin:0;position:relative"><img style="width:195px;display:block" src="data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64')+'"><figcaption style="position:absolute;bottom:0;left:0;background:#000;color:#fff;font:10px sans-serif">'+path.basename(f,'.jpg').slice(tag.length+1)+'</figcaption></figure>').join('')+'</body>');
await s.screenshot({path:path.join(D,tag+'.png'),fullPage:true});console.log(tag,fr.length,'frames ->',path.join('tools-out','cast',tag+'.png'));await b.close()})();
