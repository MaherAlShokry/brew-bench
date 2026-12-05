// The Hario Switch with its valve open is a V60: the Brew page offers every V60 recipe on the Switch too (after its own,
// marked "V60 recipe, valve open"), and picking one keeps the Switch as the brewer. The V60's own list is unchanged.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const p=await b.newPage();p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);
const s=await p.evaluate(()=>{goTab('dial');S.brewer='sw';render();const o=[...$('i-rec').options],own=o.findIndex(x=>/valve open/.test(x.textContent)),v=o[own];
  const firstOwn=o.slice(1).findIndex(x=>!/valve open/.test(x.textContent));
  $('i-rec').value=v.value;$('i-rec').dispatchEvent(new Event('change',{bubbles:true}));
  const sw={n:o.filter(x=>/valve open/.test(x.textContent)).length,ownFirst:firstOwn===0,brewer:S.brewer,rec:dialRec()&&dialRec().b,steps:(dialPlan()||{steps:[]}).steps.length};
  S.brewer='v60';S.rec=null;render();const v6=[...$('i-rec').options].filter(x=>/valve open|Switch/.test(x.textContent)).length;return{sw,v6}});
ok('V60 recipes listed for the Switch, after its own',s.sw.n>5&&s.sw.ownFirst,s);
ok('picking one keeps the Switch, with the recipe\'s steps',s.sw.brewer==='sw'&&(s.sw.rec==='v60'||s.sw.rec==='neo')&&s.sw.steps>2,s);
ok('the V60\'s own list has no Switch recipes added',s.v6===0,s);
ok('no errors',!errs.length,errs);await b.close()})();
