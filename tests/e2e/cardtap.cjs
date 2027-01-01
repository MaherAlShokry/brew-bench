// "I want to access recipes when clicking on the card, it is not registered" (the owner, Dec 24). On the Recipes shelf only the
// title's own words opened the recipe: the drawing, the tag, the colour round them and the numbers did nothing (82% of the card).
// A card that stands for one thing opens it from anywhere on it, tapped for real, and dips as a whole; its play button still
// starts the timer. The same for Beans' trophies card.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)process.exitCode=1};
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seedbig.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(2500);
await p.tap('.bottomnav [data-bn="recipes"]');await p.waitForTimeout(700);
const box=s=>p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.width,r.height]},s),up=s=>p.evaluate(s=>document.querySelector(s).scrollIntoView({block:'center',behavior:'instant'}),s);
const name=await p.evaluate(()=>document.querySelector('.rsh .rsh-open b').textContent);await up('.rsh');await p.waitForTimeout(200);
const [x,y,w,h]=await box('.rsh'),bad=[];
for(const [n,px,py] of [['the drawing, above the card',.5,-.08],['the drawing',.5,.12],['beside the drawing',.08,.1],['the tag',.2,.38],['the title',.3,.5],['the empty colour',.85,.62],['the numbers',.2,.88]]){
  await p.touchscreen.tap(x+w*px,y+h*py);await p.waitForTimeout(450);const t=await p.evaluate(()=>$('vd').open&&!$('vd').classList.contains('closing')?$('vd-title').textContent:'');if(t!==name)bad.push([n,t]);
  await p.evaluate(()=>{if($('vd').open)history.back()});await p.waitForTimeout(550)}
ok('a recipe card opens its recipe wherever you tap it',!bad.length,bad);
// The whole card dips, not only its title.
await p.evaluate(()=>{window.DIP=[];const a=Element.prototype.animate;Element.prototype.animate=function(k,o){if(JSON.stringify(k).includes('scale'))DIP.push(this.className);return a.call(this,k,o)}});
await p.touchscreen.tap(x+w*.3,y+h*.5);await p.waitForTimeout(400);ok('the card dips as a whole',(await p.evaluate(()=>DIP)).some(k=>/(^| )rsh( |$)/.test(k)),await p.evaluate(()=>DIP));
await p.evaluate(()=>history.back());await p.waitForTimeout(600);
await p.tap('.rsh .rsh-play');await p.waitForTimeout(600);ok('its play button still starts the timer',await p.evaluate(()=>$('timer').open&&!$('vd').open));await p.evaluate(()=>history.back());await p.waitForTimeout(700);
await p.tap('.bottomnav [data-bn="beans"]');await p.waitForTimeout(900);
if(await p.evaluate(()=>!!document.querySelector('.cd-tro'))){await up('.cd-tro');await p.waitForTimeout(400);const [a,t,W,H]=await box('.cd-tro');await p.touchscreen.tap(a+W*.4,t+H*.2);await p.waitForTimeout(600);
  ok('the trophies card opens your trophies wherever you tap it',await p.evaluate(()=>$('vd').open&&/trophies/i.test($('vd').textContent.slice(0,80))))}else ok('the trophies card is there to test',false);
ok('no errors',!errs.length,errs);await b.close()})();
