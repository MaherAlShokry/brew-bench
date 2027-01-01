// The Varieties cards' plants and beans are ready-made pictures (vendor/var), not drawings: drawn live, a first visit had
// a phone's graphics chip trace all of them at once (a second with nothing moving, on Android's drawing). Every drawing
// has its picture, light and dark (if this fails after adding a variety or changing a colour: node tools/varpics.cjs);
// the first screen shows them from its first frame; a change of theme swaps them; and one that's missing shows the drawing.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');const sharp=require('sharp');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const open=async block=>{const c=await b.newContext({viewport:{width:412,height:860},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',colorScheme:'light'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());if(block)await p.route(/vendor\/var\//,r=>r.abort());
  await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1500);return p};
const p=await open();await p.evaluate(()=>showTab('variety'));
const first=await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r([...document.querySelectorAll('#vgrid img[data-vl]')].filter(i=>{const q=i.getBoundingClientRect();return q.top<innerHeight&&q.bottom>0&&q.left<innerWidth&&q.right>0}).map(i=>i.getAttribute('src'))))));
ok('the first screen shows pictures from its first frame',first.length>3&&first.every(s=>/^vendor\/var\/\w+\.webp$/.test(s||'')),first.map(s=>String(s).slice(0,40)));await p.waitForTimeout(2500);
const all=await p.evaluate(()=>[...new Set([...document.querySelectorAll('#vgrid img[data-vl]')].flatMap(i=>[i.dataset.vl,i.dataset.vd]))]);
const miss=all.filter(f=>!fs.existsSync(path.join(__dirname,'../..',f)));ok('every plant and bean has its picture, light and dark (else: node tools/varpics.cjs)',all.length>150&&!miss.length,{n:all.length,missing:miss.slice(0,6)});
const have=fs.readdirSync(path.join(__dirname,'../../vendor/var')).length;ok('and no picture is left over from an old drawing',have===all.length,{have,used:all.length});
// A picture looks like its drawing.
const card=p.locator('#vgrid .vcard').first();const A=await card.screenshot();await card.evaluate(async c=>{for(const i of c.querySelectorAll('img[data-vl]')){i.onerror=null;i.src=VSVG.get(i.dataset.vl);await i.decode()}});await p.waitForTimeout(200);const B=await card.screenshot();
const [x,y]=await Promise.all([A,B].map(i=>sharp(i).resize(160).raw().toBuffer({resolveWithObject:true})));let n=0;for(let i=0;i<x.data.length;i+=x.info.channels)if(Math.max(...[0,1,2].map(k=>Math.abs(x.data[i+k]-y.data[i+k])))>36)n++;ok('a picture looks like its drawing',n/(x.data.length/x.info.channels)<.004,{pixels:n});
await p.evaluate(()=>{document.documentElement.dataset.theme='dark'});await p.waitForTimeout(900);
const dk=await p.evaluate(()=>{const l=[...document.querySelectorAll('#vgrid img[data-vl]')].filter(i=>!i.hasAttribute('data-vp'));return [l.length,l.filter(i=>i.getAttribute('src')!==i.dataset.vd).length]});ok('dark swaps in the dark pictures',dk[0]>10&&dk[1]===0,dk);
const q=await open(true);await q.evaluate(()=>showTab('variety'));await q.waitForTimeout(2500);
const fb=await q.evaluate(()=>[...document.querySelectorAll('#vgrid .vrow:first-of-type img[data-vl]')].slice(0,6).map(i=>[/^(data:image\/svg|blob:)/.test(i.getAttribute('src')||''),i.naturalWidth>0]));ok('without its picture a card shows the drawing',fb.length>3&&fb.every(([a,w])=>a&&w),fb);
ok('no errors',!errs.length,errs);await b.close()})();
