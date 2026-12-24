// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
// The ratio calculator's "4:6 pours" (five equal pours) add up to the water it shows, for the presets and the sliders.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html#guide');await p.waitForTimeout(1500);
const read=()=>p.evaluate(()=>{const t=$('c-out').innerText,g=k=>{const m=new RegExp(k+'\\s*([\\d.]+)\\s*g','i').exec(t.replace(/\n/g,' '));return m?+m[1]:null};
  return{water:g('Water'),pour:g('4:6 pours'),text:t.replace(/\s+/g,' ')}});
// "1 cup": 15 g at 1:16.5.
await p.click('#c-pre button[data-v="1"]');await p.waitForTimeout(500);
const one=await read();
ok('1 cup: water and pours shown',one.water>0&&one.pour>0,one);
ok('1 cup: five pours of '+one.pour+' g make the '+one.water+' g of water',Math.abs(one.pour*5-one.water)<=0.5,one);
// A slider pick: 17 g at 1:15.5.
await p.evaluate(()=>{const d=$('c-dose'),r=$('c-ratio');d.value=17;d.dispatchEvent(new Event('input'));r.value=15.5;r.dispatchEvent(new Event('input'))});await p.waitForTimeout(500);
const s=await read();
ok('17 g at 1:15.5: five pours of '+s.pour+' g make the '+s.water+' g of water',Math.abs(s.pour*5-s.water)<=0.5,s);
ok('no page errors',!errs.length,errs);await b.close()})();
