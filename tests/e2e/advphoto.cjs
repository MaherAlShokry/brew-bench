// A calendar door's coffee: its photo can be changed. Choosing a photo in its editor sent a tap down to the calendar
// page's own tap handler (still on the shared sheet), which drew the coffee page over the editor and lost the photo.
// Now the editor stays, the new photo saves, and the coffee page shows it; the door tiles still open as before.
// Back steps out one page at a time: a coffee's editor → the coffee → the calendar → closed (back from an editor skipped
// the coffee, and saving the calendar's own editor left it as a step to come back to). The calendar's photo changes too.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright'),fs=require('fs'),zlib=require('zlib');
const png=(r,g,b)=>{const w=40,raw=Buffer.concat(Array.from({length:w},()=>Buffer.concat([Buffer.from([0]),Buffer.from(Array(w).fill([r,g,b]).flat())])));
  const ch=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const c=Buffer.alloc(4);c.writeUInt32BE(zlib.crc32(Buffer.concat([Buffer.from(t),d]))>>>0);return Buffer.concat([l,Buffer.from(t),d,c])};
  const h=Buffer.alloc(13);h.writeUInt32BE(w,0);h.writeUInt32BE(w,4);h[8]=8;h[9]=2;
  return Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),ch('IHDR',h),ch('IDAT',zlib.deflateSync(raw)),ch('IEND',Buffer.alloc(0))])};
fs.writeFileSync('advphoto-red.png',png(220,30,30));
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-x')){localStorage.setItem('bb-x','1');
  localStorage.setItem('bb-advent',JSON.stringify([{id:'cal1',name:'INSPIRATION COFFEE',roaster:'Inspiration Coffee',year:2026,n:24,g:50,ts:Date.now()}]));
  localStorage.setItem('bb-beans',JSON.stringify([{id:'bean1',name:'',roaster:'The Barn',tried:'2026-11-30',bag:50,shelf:true,img:true,cal:{id:'cal1',d:1},diary:[],ts:Date.now()}]))}});
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);
// It already has a photo (blue).
await p.evaluate(async()=>{const cv=document.createElement('canvas');cv.width=cv.height=200;const x=cv.getContext('2d');x.fillStyle='#38f';x.fillRect(0,0,200,200);await BIMG.put('bean1',cv.toDataURL('image/jpeg'))});
await p.reload();await p.waitForTimeout(1800);
await p.evaluate(()=>{showTab('beans');openCal('cal1')});await p.waitForTimeout(700);await p.tap('.adv-door[data-door="1"]');await p.waitForTimeout(1100);
const heroRed=()=>p.evaluate(()=>new Promise(ok=>{const i=document.querySelector('#vd-in .bd-hero img');if(!i)return ok(null);const go=()=>{const cv=document.createElement('canvas');cv.width=cv.height=4;const x=cv.getContext('2d');x.drawImage(i,0,0,4,4);const d=x.getImageData(2,2,1,1).data;ok(d[0]>150&&d[2]<100)};i.complete?go():i.onload=go}));
ok('the door opens its coffee, with its photo',await p.evaluate(()=>!!$('bd-edit')&&!!document.querySelector('#vd-in .bd-hero img')));
await p.tap('#bd-edit');await p.waitForTimeout(900);
const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:3000}).catch(()=>null),p.tap('#be-phed').then(()=>p.waitForTimeout(250)).then(()=>p.tap('#be-pick'))]);
ok('Choose a photo opens the picker',!!fc);
if(fc){await fc.setFiles('advphoto-red.png');await p.waitForTimeout(1500)}
ok('the editor stays open with the new photo in it',await p.evaluate(()=>!!$('be-save')&&!!document.querySelector('#be-photo img')));
const [fc2]=await Promise.all([p.waitForEvent('filechooser',{timeout:3000}).catch(()=>null),p.tap('#be-photo',{timeout:3000}).catch(()=>{})]);
ok('tapping the photo itself also opens the picker, editor still there',!!fc2&&await p.evaluate(()=>!!$('be-save')));
if(fc2)await fc2.setFiles([]);
await p.evaluate(()=>$('be-save').click());await p.waitForTimeout(1500);
ok('saved: back on the coffee page, its new photo showing',await p.evaluate(()=>!!$('bd-edit')&&!!$('bd-advback'))&&await heroRed());
await p.evaluate(()=>{openDialogs(1).forEach(d=>d.close())});await p.waitForTimeout(500);await p.evaluate(()=>{showTab('beans');openBean('bean1')});await p.waitForTimeout(1200);
ok('opened again later: still the new photo',await heroRed());
// The calendar's own taps still work: a door opens its coffee.
await p.evaluate(()=>{openDialogs(1).forEach(d=>d.close())});await p.waitForTimeout(500);await p.evaluate(()=>openCal('cal1'));await p.waitForTimeout(700);
await p.tap('.adv-door[data-door="1"]');await p.waitForTimeout(1100);ok('the door still opens its coffee',await p.evaluate(()=>!!$('bd-edit')));
const where=()=>p.evaluate(()=>$('vd').open?($('be-save')?'editor':$('bd-edit')?'coffee':document.querySelector('.adv-door')?'calendar':'other'):'closed');
const back=async()=>{await p.evaluate(()=>history.back());await p.waitForTimeout(800);return where()};
await p.tap('#bd-edit');await p.waitForTimeout(800);
let s=[await where(),await back(),await back(),await back()];
ok('back: editor → coffee → calendar → closed',s.join()==='editor,coffee,calendar,closed',s);
await p.evaluate(()=>openCal('cal1'));await p.waitForTimeout(700);await p.tap('.adv-door[data-door="1"]');await p.waitForTimeout(1100);
await p.tap('#bd-edit');await p.waitForTimeout(800);await p.tap('#be-cancel');await p.waitForTimeout(800);
s=[await where(),await back(),await back()];ok('Cancel: the coffee again, then the calendar, then closed',s.join()==='coffee,calendar,closed',s);
// The calendar's own photo.
await p.evaluate(()=>openCal('cal1'));await p.waitForTimeout(700);await p.tap('#adv-edit');await p.waitForTimeout(700);
await p.tap('#ac-phed');await p.waitForTimeout(200);const [fc3]=await Promise.all([p.waitForEvent('filechooser',{timeout:3000}).catch(()=>null),p.tap('#ac-pick')]);if(fc3){await fc3.setFiles('advphoto-red.png');await p.waitForTimeout(1200)}
ok('calendar editor: a photo picked, editor still open',!!fc3&&await p.evaluate(()=>!!$('ac-save')&&!!document.querySelector('#ac-photo img')));
await p.tap('#ac-save');await p.waitForTimeout(1200);
ok('saved: the calendar with its new photo',await where()==='calendar'&&await p.evaluate(()=>calById('cal1').img&&!!document.querySelector('#vd-in .adv-hero img')));
ok('back from the saved calendar closes it (no editor step left)',await back()==='closed');
ok('no errors',!errs.length,errs);await b.close()})();
