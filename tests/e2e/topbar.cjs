// The top bar on the main pages: your profile pill (picture, the time of day's greeting, your name) on the left, the
// round buttons on the right, the same on first opening the app as after moving between tabs.
{const o=require('path').join(__dirname,'out');for(const d of ['','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const bar=p=>p.evaluate(()=>{const me=$('ab-me'),r=me.getBoundingClientRect(),s=$('ab-search').getBoundingClientRect(),t=me.querySelector('.me-tx'),br=document.querySelector('.ab-brand');
  return {left:r.left<s.left,pill:r.width>120,greet:!!t&&getComputedStyle(t).display!=='none'&&/Good|Late-night/.test(t.textContent),title:getComputedStyle(br).display==='none',tab:document.documentElement.dataset.tab}});
for(const w of [320,390]){const p=await b.newPage({viewport:{width:w,height:800}});p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);
  const a=await bar(p);ok(w+'px: on opening the app, the profile pill with the greeting leads the Brew page',a.left&&a.pill&&a.greet&&a.title,a);
  await p.screenshot({path:'shots/topbar-open-'+w+'.png',clip:{x:0,y:0,width:w,height:90}});
  await p.click('.bottomnav [data-bn="recipes"]');await p.waitForTimeout(600);await p.click('.bottomnav [data-bn="dial"]');await p.waitForTimeout(600);
  const c=await bar(p);ok(w+'px: the same after going to Recipes and back',JSON.stringify(a)===JSON.stringify(c),c);
  await p.screenshot({path:'shots/topbar-back-'+w+'.png',clip:{x:0,y:0,width:w,height:90}});
  await p.goto('http://localhost:8099/index.html#recipes');await p.reload();await p.waitForTimeout(1500);
  const d=await bar(p);ok(w+'px: the same when the app opens on another main page',d.left&&d.pill&&d.greet&&d.tab==='recipes',d);await p.close()}
ok('no errors',!errs.length,errs);await b.close()})();
