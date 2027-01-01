// "Zoom it out a bit as some colors are not covered" (the owner, Dec 24: Colombia's tile showed no red). A flag in a tile much wider
// than a flag shows every colour the flag has: each origin's flag is drawn in the profile tile's shape and its colours counted.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)process.exitCode=1};
const c=await b.newContext({viewport:{width:412,height:900},serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seedbig.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1500);
// The tile itself, on the profile.
await p.evaluate(()=>{BEANS.forEach(b=>{b.origin='colombia';delete b.blend});openMe()});await p.waitForTimeout(700);
const t=await p.evaluate(()=>{const f=document.querySelector('#vd .tb-o .flg-w'),r=f&&f.getBoundingClientRect(),q=document.querySelector('#vd .tb-o').getBoundingClientRect();return f&&[r.width===q.width,r.height,/flags\/co@l/.test(f.style.borderImageSource)]});ok("the profile's Origin tile draws the flag whole, edge to edge",t&&t[0]&&t[1]===150&&t[2],t);
await p.evaluate(()=>$('vd').close());await p.waitForTimeout(400);
// Every origin: the colours that make up 4% or more of the flag, each still there in the tile.
const n=await p.evaluate(async()=>{const l=Object.entries(ALLO()).filter(([,o])=>/flags\//.test(emoIc(o.flag||'')));const d=document.createElement('div');d.id='wf';d.style.cssText='position:fixed;inset:0;z-index:99999;background:#7a7a7a;overflow:auto';
  d.innerHTML=l.map(([k,o])=>'<div class="wfx" data-k="'+k+'" style="position:relative;width:403px;height:150px;overflow:hidden">'+wideFlag(o.flag).replace('<img ','<img style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:0" ')+'</div>').join('');document.body.append(d);
  await Promise.all(l.map(async([,o])=>{const i=new Image();i.src=/src="([^"]+)"/.exec(bigFlag(o.flag))[1];await i.decode()}));await new Promise(r=>setTimeout(r,300));return l.length});
const lost=[];const shots=[];for(let i=0;i<n;i++)shots.push(p.locator('.wfx').nth(i));
for(const s of shots){const k=await s.getAttribute('data-k'),png=(await s.screenshot({type:'png'})).toString('base64');
  const r=await p.evaluate(async([k,png])=>{const load=async src=>{const i=new Image();i.src=src;await i.decode();const c=document.createElement('canvas');c.width=120;c.height=90;const x=c.getContext('2d');x.drawImage(i,0,0,120,90);return x.getImageData(0,0,120,90).data};
    const hist=d=>{const m={};let n=0;for(let i=0;i<d.length;i+=4){if(d[i+3]<200)continue;n++;const q=[d[i],d[i+1],d[i+2]].map(v=>Math.round(v/51));m[q]=(m[q]||0)+1}for(const q in m)m[q]/=n;return m};
    const near=(m,q)=>Object.entries(m).reduce((a,[k,v])=>{const z=k.split(',').map(Number),y=q.split(',').map(Number);return a+(z.every((v,i)=>Math.abs(v-y[i])<=1)?v:0)},0);
    const F=hist(await load(/src="([^"]+)"/.exec(bigFlag(ALLO()[k].flag))[1])),T=hist(await load('data:image/png;base64,'+png));return Object.entries(F).filter(([q,v])=>v>=.04&&near(T,q)<.02).map(([q])=>q)},[k,png]);if(r.length)lost.push([k,r])}
ok('all '+n+' origins: no colour of the flag is lost in a wide tile',n>40&&!lost.length,lost);
ok('no errors',!errs.length,errs);await b.close()})();
