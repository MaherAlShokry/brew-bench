// Coffee and water in the Dial-in: set either and the other follows the ratio; moving the ratio slider moves them too. Water you set keeps its grams when the
// ratio changes (the coffee follows); coffee you set keeps its grams (the water follows). Both fit at 360px wide.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);await p.evaluate(()=>{showTab('dial');loadRecipe(RECIPES.findIndex(r=>r.name==='Rao-style V60'));render();document.querySelector('#dial .dstep[data-step="recipe"]').open=true});await p.waitForTimeout(400);
const st=()=>p.evaluate(()=>({dose:S.dose,ratio:S.ratio,water:+$('i-water').value,slider:+$('i-ratio').value}));
const fill=async(id,v)=>{await p.fill('#'+id,String(v));await p.press('#'+id,'Enter');await p.evaluate(()=>document.activeElement.blur());await p.waitForTimeout(150)};
{const r=await p.evaluate(()=>{const i=$('i-ratio');return [+i.min,+i.max,+i.step]});ok('ratio moves in tenths over 1:12 to 1:20 (a V60)',r[0]===12&&r[1]===20&&r[2]===0.1,r)}
let s=await st();ok('water shows coffee × ratio',Math.abs(s.water-s.dose*s.ratio)<1,s);
await fill('i-water',400);s=await st();ok('setting water moves the coffee to fit the ratio',Math.abs(s.dose*s.ratio-400)<s.ratio,s);ok('water stays as typed',s.water===400,s);
await p.evaluate(()=>{const r=$('i-ratio');r.value=+r.min+1;r.dispatchEvent(new Event('input'))});await p.waitForTimeout(200);s=await st();ok('ratio slider with water set: water stays',Math.abs(s.water-400)<=1,s);
await fill('i-dose',20);s=await st();const r1=s.ratio;await p.evaluate(()=>{const r=$('i-ratio');r.value=+r.value-1;r.dispatchEvent(new Event('input'))});await p.waitForTimeout(150);s=await st();ok('ratio slider with coffee set: coffee stays, water follows',s.dose===20&&s.ratio<r1&&Math.abs(s.water-20*s.ratio)<1,s);
await p.click('#d-wplus');await p.waitForTimeout(150);s=await st();ok('water + steps 10 g',s.water===Math.floor(s.water/10)*10&&s.water>0,s);
const fit=await p.evaluate(()=>{const out=[];for(const id of ['d-dminus','d-dplus','i-dose','d-wminus','d-wplus','i-water']){const r=$(id).getBoundingClientRect(),q=$(id).closest('.card,.panel,section').getBoundingClientRect();if(r.width<20||r.left<q.left||r.right>q.right)out.push(id+' '+Math.round(r.left)+'-'+Math.round(r.right))}
  for(const [id,v] of [['i-water',1000],['i-dose','22.5']]){const i=$(id),o=i.value;i.value=v;if(i.scrollWidth>i.clientWidth+1)out.push(id+' digits cut');i.value=o}return out});ok('all fit at 360px',!fit.length,fit);
const shot=async f=>{await p.evaluate(()=>{const r=$('d-recbox').getBoundingClientRect();scrollBy(0,r.top-200)});await p.waitForTimeout(300);const a=await p.locator('.dose-row').boundingBox(),z=a;await p.screenshot({path:f,clip:{x:0,y:a.y-30,width:360,height:z.y+z.height-a.y+50}})};await shot('waterratio.png');await p.emulateMedia({colorScheme:'dark'});await shot('waterratio-dark.png');
ok('no errors',!errs.length,errs);await b.close()})();
