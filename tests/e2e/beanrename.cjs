// Renaming a coffee renames its brews in the log (the name was kept as typed, "4" long after the bag was renamed), and
// the coffee kept with a dial-in brew follows; a name typed for one brew stays. Older brews are put right once on start.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-x')){localStorage.setItem('bb-x','1');localStorage.setItem('bb-logname','1');
  localStorage.setItem('bb-beans',JSON.stringify([{id:'bean1',name:'4',roaster:'The Barn',tried:'2026-12-04',bag:250,shelf:true,diary:[],ts:Date.now()}]));
  localStorage.setItem('bb-log',JSON.stringify([{id:'l1',ts:Date.now(),date:'',coffee:'4',settings:'15g : 240g',stars:3,snap:{b:'v60',dose:15,water:240,bean:{id:'bean1',name:'4',roaster:'The Barn'}}},
    {id:'l2',ts:Date.now()-1000,date:'',coffee:'Morning cup',settings:'',stars:4,beanId:'bean1'},{id:'l3',ts:Date.now()-2000,date:'',coffee:'4',settings:'',stars:4,beanId:'bean1'}]))}});
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);
await p.evaluate(()=>{showTab('beans');openBean('bean1')});await p.waitForTimeout(800);await p.evaluate(()=>$('bd-edit').click());await p.waitForTimeout(800);
await p.fill('#be-name','Gesha Village');await p.evaluate(()=>$('be-save').click());await p.waitForTimeout(900);
let s=await p.evaluate(()=>LOG.map(l=>[l.id,l.coffee,l.snap&&l.snap.bean&&l.snap.bean.name]));
ok('brews named after the coffee take its new name',s[0][1]==='Gesha Village'&&s[2][1]==='Gesha Village',s);
ok('the coffee kept with a dial-in brew follows',s[0][2]==='Gesha Village',s);
ok('a name typed for one brew stays',s[1][1]==='Morning cup',s);
ok('the Brew page\'s last brew says the new name',await p.evaluate(()=>{goTab('dial');return /Gesha Village/.test(document.body.innerText)}));
// An older rename: the brew still says "4" though the coffee is now "Gesha Village"; mended once on start.
await p.evaluate(()=>{LOG[0].coffee='4';LOG[0].snap.bean.name='4';save('bb-log',LOG);localStorage.removeItem('bb-logname')});await p.reload();await p.waitForTimeout(4000);
ok('an older rename is put right on start',await p.evaluate(()=>LOG[0].coffee==='Gesha Village'&&localStorage.getItem('bb-logname')==='1'));
ok('no errors',!errs.length,errs);await b.close()})();
