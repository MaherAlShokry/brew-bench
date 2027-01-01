// QA: design-system claims of 3e72518 checked element by element (360 px, light). Each line names the element.
// Corners (#356): only --r-sm 16 / --r-md 20 / --r-lg 24 / --r-xl 28, pills and circles (and 0–4 px bars) — these still
// use raw 7–40 px values. Headings (#349, not the places #383 already lists): sheet section and group headings off the
// 1.3rem (20.8) / 1.1rem (17.6) 800 tiers. Fields (#355): single-line fields 48 px, 16 px corners, no border.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');window.__tipsTest=1e9});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
await p.evaluate(()=>{const bs=JSON.parse(localStorage.getItem('bb-beans'));bs[0].cal={id:'qcal',d:1};localStorage.setItem('bb-beans',JSON.stringify(bs));localStorage.setItem('bb-advent',JSON.stringify([{id:'qcal',name:'Advent box',roaster:'The Barn',year:2026,n:24,g:50}]))});
await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(1200);
const open=async js=>{await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(300);await p.evaluate(js);await p.waitForTimeout(1400)};
const css=(sel)=>p.evaluate(s=>{const e=[...document.querySelectorAll(s)].find(x=>x.checkVisibility());if(!e)return null;const cs=getComputedStyle(e),q=e.getBoundingClientRect();
  return {r:[cs.borderTopLeftRadius,cs.borderTopRightRadius,cs.borderBottomRightRadius,cs.borderBottomLeftRadius].map(v=>v.includes('%')?999:Math.round(parseFloat(v))),w:Math.round(q.width),h:Math.round(q.height),fs:cs.fontSize,fw:cs.fontWeight,bw:cs.borderTopWidth,bc:cs.borderTopColor,t:e.textContent.trim().slice(0,24)}},sel);
const RAD=[0,1,2,3,4,16,20,24,28];
const rad=async(n,js,sel)=>{if(js)await open(js);const x=await css(sel);ok('corners on the scale: '+n+' ('+sel+')',x&&x.r.every(v=>RAD.includes(v)||v>=Math.min(x.w,x.h)/2-1),x&&{radius:x.r,size:x.w+'x'+x.h})};
const head=async(n,js,sel)=>{if(js)await open(js);const x=await css(sel);ok('heading on a tier (20.8 or 17.6 px, 800): '+n+' ('+sel+')',x&&['20.8px','17.6px'].includes(x.fs)&&x.fw==='800',x&&{text:x.t,size:x.fs,weight:x.fw})};
const field=async(n,js,sel)=>{if(js)await open(js);const x=await css(sel);ok('field shape (48 px, 16 px corners, no border): '+n+' ('+sel+')',x&&x.h===48&&x.r.every(v=>v===16)&&(x.bw==='0px'||/, 0\)|transparent/.test(x.bc)),x&&{height:x.h,radius:x.r,border:x.bw+' '+x.bc})};
// Corners
await open("goTab('dial')");await rad('Brew, setup tile icons','', '#dial .ftile .ft-ic');
await open("goTab('map')");await rad('Map, origin cards','', '#map .ocard .oc-top');
await open("goTab('settings')");await rad('Settings, vibe previews','', '#settings-in .vibe .vb-pv');
await open("goTab('scan')");await rad('Scan, camera card','', '#scan #scan-drop');
await rad('Coffee page, banner bottom','openBean(BEANS[0].id)','#vd .bp-band');
await rad('Roastery page, banner bottom',"openRoaster('Archers')",'#vd .ro-band');
await rad('Edit coffee, name field','openBeanEditor(BEANS[0])','#vd #be-name');await rad('Edit coffee, roastery field','','#vd #be-roaster');
await rad('Edit the calendar, art tile',"openCalEditor(calById('qcal'))",'#vd .acf-art');
await rad('Profile, hero card','openMe()','#vd .me-hero');
await rad('Share, preview stage','openShare(beanDoc(BEANS[0]))','#sharesheet .s3-stage');
await rad('Timer, bottom sheet',"goTab('recipes');openTimer(2)",'#timer .tm-sheet');
await rad('New recipe, − / + buttons','openRecipeEditor(null,true)','#vd .re-pm');
// Headings
await head('Gear sheet, "Where it sits"',"goTab('gear');openGearGrinder(document.querySelector('[data-glib]').dataset.glib)",'#vd h4.gx-h');
await head('Search, result groups','openSearch()','#vd h3.gx-h');
await head('Compare with…, "Same brewer"','openComparePick(0)','#vd h3.rcp-h');
await head('Roastery page, "Your coffees from here"',"openRoaster('Archers')",'#vd h3.ro-h');
await head('Advent calendar, "The doors"',"openCal('qcal')",'#vd h3.ab-h');
await head('Two brews, "What changed"','openBrewCompare(0,1)','#vd h3.bc-h');
await head('Share, "Send to"','openShare(beanDoc(BEANS[0]))','#sharesheet h3.s3-lbl');
await head('Profile, "Milestones"','openMe()','#vd h3.mx-msh');
await head('Settings, "Vibe"',"goTab('settings')",'#settings-in h4.st-h');
// Fields
await field('Gear picker search',"goTab('gear');openGearPicker('grinders')",'#vd #gp-q');
await field('Dropdown search (long lists)',"goTab('dial');openSelect(document.getElementById('i-brewer'))",'#sel-q');
await field('Sign in, email','openSignIn()','#vd #au-email');
await field('Taste-note search','openLogForm()','#tn-q');
await p.screenshot({path:'qa-ds-consistency.png'});
ok('no page errors',!errs.length,errs);await b.close()})();
