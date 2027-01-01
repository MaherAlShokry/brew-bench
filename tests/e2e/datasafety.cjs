// Data safety: the account sync's merge keeps both devices' edits; the shared log can't be used to change the app's
// code (a path through __proto__), can't wipe your own brews, keeps only plain values from others, and ties a brew to
// its writer by id, not by name; deleting an account keeps it when its data couldn't be removed; and a save that
// doesn't fit says so. The sync server is a stub: writes are caught and the stream is driven by hand.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const puts=[];
await p.route(u=>!u.href.startsWith('http://localhost'),async r=>{const u=r.request().url(),m=r.request().method();
  if(/sync\.example/.test(u)){if(m==='PUT'||m==='DELETE')puts.push({m,u,body:r.request().postData()});return r.fulfill({status:/\/users\/|\/userimg\//.test(u)&&m==='DELETE'?403:200,body:'null'})}return r.abort()});
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-syncdb','https://sync.example');
  window.ES=[];window.EventSource=class{constructor(u){this.u=u;this.on={};ES.push(this)}addEventListener(k,f){this.on[k]=f}close(){}}});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1800);

// 1. The account sync's field-by-field merge.
const m=await p.evaluate(()=>{
  const base={id:'c1',name:'Halo',flavours:'peach, jasmine',diary:[{id:'d1',t:'opened'},{id:'d2',t:'old'}],rating:3};
  const local={id:'c1',name:'Halo',flavours:'peach, jasmine, honey',diary:[{id:'d1',t:'opened'},{id:'d3',t:'phone note'}],rating:4};
  const remote={id:'c1',name:'Halo Hartume',flavours:'peach, jasmine, bergamot',diary:[{id:'d1',t:'opened'},{id:'d2',t:'old'},{id:'d4',t:'web note'}],rating:5};
  const out=syncFieldMerge(base,local,remote);
  const H={};const a1=syncMerge(H,'x','A','A'),a2=syncMerge(H,'x','B','A'),H2={x:fnv('A')},a3=syncMerge(H2,'x','A','C'),a4=syncMerge({},'y','A','B');
  return{out,a1,a2,a3,a4}});
ok('merge: a field changed on one side only takes that side',m.out.name==='Halo Hartume',m.out);
ok('merge: tasting notes added on both devices are all kept',/honey/.test(m.out.flavours)&&/bergamot/.test(m.out.flavours)&&/peach/.test(m.out.flavours),m.out.flavours);
ok('merge: diary entries added on both devices are kept, one deleted on a device stays deleted',(()=>{const ids=m.out.diary.map(x=>x.id).sort().join();return ids==='d1,d3,d4'})(),m.out.diary);
ok('merge: a field changed on both keeps this device\'s value',m.out.rating===4,m.out.rating);
ok('merge: same on both is nothing to do, a local change goes up, an account change comes down',m.a1===''&&m.a2==='push'&&m.a3==='pull'&&m.a4==='pull',m);

// 2. Shared log: join, then drive the stream.
await p.evaluate(()=>{joinGroup('ABCD-2345','Sam')});await p.waitForTimeout(800);
const s=await p.evaluate(async()=>{const es=ES[ES.length-1],ev=(k,path,data)=>es.on[k]({data:JSON.stringify({path,data})});
  const mine=LOG.filter(ownLog).map(l=>l.id),n=mine.length,stamped=LOG.filter(ownLog).every(l=>l.byId===myId());
  // A path through __proto__ must not reach the app's shared object template.
  ev('put','/log/__proto__/polluted','yes');ev('patch','/log/x1/constructor/prototype',{polluted2:'yes'});
  const pol=({}).polluted===undefined&&({}).polluted2===undefined;
  // Someone wipes the whole group: your own brews stay.
  ev('put','/',null);await new Promise(r=>setTimeout(r,400));
  const after=LOG.filter(ownLog).length;
  // A friend called Sam too (another id): not yours to edit or delete.
  ev('put','/log/f1',{id:'f1',ts:Date.now(),by:'Sam',byId:'someoneelse',coffee:'Friend cup',stars:99,notes:'x'.repeat(9000),rates:'bad'});
  await new Promise(r=>setTimeout(r,400));const f=LOG.find(l=>l.id==='f1');
  // Your own delete isn't sent back up when the server drops it.
  const gone=mine[0];LOG.splice(LOG.findIndex(l=>l.id===gone),1);save('bb-log',LOG);queue('del',gone);
  ev('put','/',{log:{f1:{id:'f1',ts:1,by:'Sam',byId:'someoneelse'}}});await new Promise(r=>setTimeout(r,400));
  return{n,stamped,pol,after,friend:f&&{edit:canEdit(f),mine:isMine(f),stars:f.stars,notes:f.notes.length,rates:'rates' in f},back:LOG.some(l=>l.id===gone),kept:LOG.filter(ownLog).length}});
ok('joining stamps your brews with your id',s.n>0&&s.stamped,s);
ok('a shared-log path through __proto__ is ignored',s.pol,s);
ok('a wiped shared log keeps your own brews',s.after===s.n,s);
ok('a friend with your name can\'t edit or delete your brews, and theirs aren\'t yours',s.friend&&!s.friend.edit&&!s.friend.mine,s.friend);
ok('a friend\'s brew keeps plain values only (stars 0 to 5, long text cut, odd fields dropped)',s.friend&&s.friend.stars===5&&s.friend.notes===4000&&!s.friend.rates,s.friend);
ok('a brew you deleted isn\'t sent back up',!s.back&&s.kept===s.n-1,s);
await p.waitForTimeout(600);
ok('your kept brews are sent back to the shared log',puts.some(x=>x.m==='PUT'&&/\/groups\/ABCD-2345\/log\//.test(x.u)),puts.length);
const h=await p.evaluate(async()=>{goTab('log');await new Promise(r=>setTimeout(r,500));const e=[...document.querySelectorAll('.logentry')].find(x=>/Friend cup/.test(x.textContent));
  return{del:!!(e&&e.querySelector('[data-del]')),edit:!!(e&&e.querySelector('[data-edit]'))}});
ok('a friend\'s brew shows no delete or edit button',!h.del&&!h.edit,h);

// 3. Deleting an account whose data couldn't be removed keeps it.
const w=await p.evaluate(async()=>{ACCT={uid:'u1',refresh:'r'};let err='';try{await syncWipe('tok')}catch(e){err=e.message}const a=!!ACCT;ACCT=null;return{err,a}});
ok('a refused data delete throws, so the account is kept',/account is kept/.test(w.err)&&w.a,w);

// 4. A save that doesn't fit says so.
const q=await p.evaluate(()=>{let said='';const t=window.toast;window.toast=x=>{said=x};SAVE_WARN=0;const set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')};try{save('bb-log',LOG)}finally{Storage.prototype.setItem=set}
  return new Promise(r=>setTimeout(()=>{window.toast=t;r(said)},50))});
ok('a save that doesn\'t fit shows a message',/storage for the app is full/.test(q),q);
ok('no page errors',!errs.length,errs);
await b.close()})();
