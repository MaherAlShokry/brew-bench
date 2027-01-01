// Restoring a backup: roastery logos come back with the other photos, a restore that fails half way leaves the data as
// it was, and signed in, the comparison with the account starts afresh (so a restore never deletes newer coffees from
// the account and every other device).
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(()=>goTab('beans'));await p.waitForFunction(()=>window.BEANS_OK&&typeof applyBackup==='function');
const PIC='data:image/png;base64,iVBORw0KGgo=';
const r=await p.evaluate(async PIC=>{localStorage.setItem('bb-beans','[{"id":"old1","name":"Old"}]');localStorage.setItem('bb-syncshadow','{"uid":"u1","h":{"c|bb-beans|new1":"x"}}');
  const parts=backupParts({app:'brew-bench',data:{'bb-beans':'[{"id":"bak1","name":"Backed up"}]','bb-theme':'"kenya"'},images:{'logo:kuf roastery':PIC,'abcd1234':PIC}});
  const keys=parts.imgs.map(([k])=>k);
  // Half way through, storage turns the restore away.
  const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='bb-theme')throw new Error('QuotaExceededError');return set.call(this,k,v)};
  let failed=false;try{await applyBackup(parts)}catch(e){failed=true}Storage.prototype.setItem=set;
  const after=localStorage.getItem('bb-beans');
  await applyBackup(parts);
  return{keys,failed,after,beans:localStorage.getItem('bb-beans'),shadow:localStorage.getItem('bb-syncshadow'),logo:await BIMG.get('logo:kuf roastery')}},PIC);
ok('a backup’s roastery logos are kept',r.keys.includes('logo:kuf roastery'),r.keys);
ok('a restore that fails half way keeps the data as it was',r.failed&&/old1/.test(r.after||''),r);
ok('a restore that goes through brings in the backup',/bak1/.test(r.beans||'')&&!/old1/.test(r.beans||''),r.beans);
ok('and restores the logo',r.logo===PIC);
ok('and the sync comparison starts afresh',r.shadow===null,r.shadow);
ok('no errors',!errs.length,errs);await b.close()})();
