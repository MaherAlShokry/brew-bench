// The Tune it dials take a typed value: tap the number, type, Enter (or tap away). Grind in the grinder's own numbers,
// ratio as 1:16.2 or 16.2, bloom as seconds or m:ss; out-of-range values are held to what the dial allows; Escape
// keeps the old value. Also: China is named as the country (Yunnan is one of its regions).
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1800);
await p.evaluate(()=>{showTab('dial');$('dknobs').scrollIntoView({block:'center'})});await p.waitForTimeout(600);
const typ=async(k,t,key='Enter')=>{await p.tap('#dknobs .knob[data-k="'+k+'"]>b');await p.waitForTimeout(80);const f=await p.evaluate(()=>!!document.querySelector('#dknobs .kin')&&document.activeElement.classList.contains('kin'));await p.keyboard.press('Control+A');await p.keyboard.type(t);
  if(key==='blur')await p.evaluate(()=>document.activeElement.blur());else await p.keyboard.press(key);await p.waitForTimeout(250);return f};
const val=k=>p.evaluate(k=>document.querySelector('#dknobs .knob[data-k="'+k+'"]>b').textContent,k);
await p.tap('#dknobs .knob[data-k="ratio"]>b');await p.waitForTimeout(80);
const fm=await p.evaluate(()=>{const f=document.querySelector('#dknobs .kin'),w=f.closest('.kin-w'),b=f.closest('.knob').querySelector(':scope>b'),fr=f.getBoundingClientRect(),cr=f.closest('.knob').getBoundingClientRect();
  return {im:f.inputMode,ek:f.enterKeyHint,pre:w.firstChild.textContent,wide:Math.round(fr.width),inCard:fr.left>=cr.left&&fr.right<=cr.right,sel:f.selectionEnd-f.selectionStart===f.value.length}});
await p.keyboard.press('Escape');await p.waitForTimeout(150);
ok('The number pad, with Done',fm.im==='decimal'&&fm.ek==='done',fm);
ok('Ratio keeps its "1:" outside the field; the number is selected to type over',fm.pre==='1:'&&fm.sel,fm);
ok('The field sits inside its dial, sized to its number',fm.inCard&&fm.wide>20&&fm.wide<80,fm);
ok('Tapping a number opens a focused field',await typ('grind','4.8'));
ok('Grind takes the grinder number',await val('grind')==='4.8',await val('grind'));
await typ('ratio','1:16.2');ok('Ratio takes 1:16.2',await val('ratio')==='1:16.2',await val('ratio'));
await typ('ratio','15');ok('Ratio takes 15',await val('ratio')==='1:15',await val('ratio'));
await typ('temp','120');ok('Water is held to the dial (100°)',await val('temp')==='100°',await val('temp'));
await typ('bloom','1:00','blur');ok('Bloom takes m:ss, tapping away sets it',await val('bloom')==='60s',await val('bloom'));
await typ('bloom','90','Escape');ok('Escape keeps the old value',await val('bloom')==='60s',await val('bloom'));
await typ('grind','abc');ok('Nonsense keeps the old value',await val('grind')==='4.8',await val('grind'));
ok('No field left behind',await p.evaluate(()=>!document.querySelector('.kin')));
ok('The state follows',await p.evaluate(()=>S.ratio===15&&S.temp===100&&S.bloom===60),await p.evaluate(()=>[S.ratio,S.temp,S.bloom]));
ok('China is the country, not "China (Yunnan)"',await p.evaluate(()=>O.china.name==='China'));
ok('No page errors',!errs.length,errs);await b.close()})();
