// A coffee's photo changed in its editor shows new everywhere it appears: the Beans list, its page, its calendar door,
// the calendar's list card, its brews in the log and the Brew page's last brew. None keeps the old picture.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright'),fs=require('fs'),zlib=require('zlib');
const png=(r,g,b)=>{const w=40,raw=Buffer.concat(Array.from({length:w},()=>Buffer.concat([Buffer.from([0]),Buffer.from(Array(w).fill([r,g,b]).flat())])));
  const ch=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const c=Buffer.alloc(4);c.writeUInt32BE(zlib.crc32(Buffer.concat([Buffer.from(t),d]))>>>0);return Buffer.concat([l,Buffer.from(t),d,c])};
  const h=Buffer.alloc(13);h.writeUInt32BE(w,0);h.writeUInt32BE(w,4);h[8]=8;h[9]=2;
  return Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),ch('IHDR',h),ch('IDAT',zlib.deflateSync(raw)),ch('IEND',Buffer.alloc(0))])};
fs.writeFileSync('photoall-red.png',png(220,30,30));
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-x')){localStorage.setItem('bb-x','1');
  localStorage.setItem('bb-advent',JSON.stringify([{id:'calph1',name:'Box',roaster:'R',year:2026,n:24,g:50,ts:Date.now()}]));
  localStorage.setItem('bb-beans',JSON.stringify([{id:'phbean1',name:'Photo test',roaster:'R',tried:'2026-12-01',bag:250,shelf:true,img:true,cal:{id:'calph1',d:1},diary:[],ts:Date.now()}]));
  localStorage.setItem('bb-log',JSON.stringify([{id:'pl1',ts:Date.now(),date:'',coffee:'Photo test',stars:4,beanId:'phbean1',settings:'15g : 250g'}]))}});
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1200);
await p.evaluate(async()=>{const cv=document.createElement('canvas');cv.width=cv.height=200;const x=cv.getContext('2d');x.fillStyle='#38f';x.fillRect(0,0,200,200);await BIMG.put('phbean1',cv.toDataURL('image/jpeg'))});
await p.reload();await p.waitForTimeout(1800);
// Each place: what it draws for this coffee (red, blue or nothing yet), read from the picture's middle.
const red=sel=>p.evaluate(async sel=>{const els=[...document.querySelectorAll(sel)].filter(e=>e.getBoundingClientRect().height);if(!els.length)return 'none';
  const out=[];for(const e of els){e.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,500));const i=e.querySelector('img');if(!i){out.push('noimg');continue}if(!i.complete)await new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,1500)});
    const cv=document.createElement('canvas');cv.width=cv.height=4;const x=cv.getContext('2d');x.drawImage(i,0,0,4,4);const d=x.getImageData(2,2,1,1).data;out.push(d[0]>150&&d[2]<100?'red':d[2]>150?'blue':'other')}return out.join()},sel);
const places=async()=>{const r={};
  await p.evaluate(()=>{openDialogs(1).forEach(d=>d.close());showTab('beans')});await p.waitForTimeout(1200);r.list=await red('#beans .clist .bpic');
  await p.evaluate(()=>openBean('phbean1'));await p.waitForTimeout(1000);r.page=await red('#vd-in .bd-hero .bpic');
  await p.evaluate(()=>{openDialogs(1).forEach(d=>d.close());openCal('calph1')});await p.waitForTimeout(1000);r.door=await red('#vd-in .adv-door .bpic');
  await p.evaluate(()=>{openDialogs(1).forEach(d=>d.close());goTab('log')});await p.waitForTimeout(1200);await p.evaluate(()=>LOG_OPEN(+document.querySelector('#l-track .lg-e').dataset.i));await p.waitForTimeout(400);r.log=await red('#log .lg-e .bpic');
  await p.evaluate(()=>goTab('dial'));await p.waitForTimeout(1000);r.last=await red('#lastbrew .bpic');return r};
const before=await places();ok('the coffee shows its first photo in each place',Object.values(before).every(v=>/^blue/.test(v)),before);
await p.evaluate(()=>{showTab('beans');openBean('phbean1')});await p.waitForTimeout(900);await p.evaluate(()=>$('bd-edit').click());await p.waitForTimeout(800);
const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:3000}).catch(()=>null),p.tap('#be-phed').then(()=>p.waitForTimeout(250)).then(()=>p.tap('#be-pick'))]);if(fc){await fc.setFiles('photoall-red.png');await p.waitForTimeout(1200)}
await p.evaluate(()=>$('be-save').click());await p.waitForTimeout(1200);
const after=await places();
for(const [k,v] of Object.entries(after))ok('new photo in '+k,/^red(,red)*$/.test(v),{before:before[k],after:v});
ok('no errors',!errs.length,errs);await b.close()})();
