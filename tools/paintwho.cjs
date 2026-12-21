// node tools/paintwho.cjs PORT : the paints of one "open a coffee" (the speed check's way), grouped by layer and element, with
// the area in screens (each paint counted up to 6, as perfguard does) and when each paint happened (ms).
const {chromium}=require('playwright');const seed=require(require('path').join(__dirname,'..','tests','e2e','seedbig.cjs'));const port=+process.argv[2];
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await c.route(/.*/,r=>r.request().url().startsWith('http://localhost')?r.continue():r.abort());const p=await c.newPage();
 await p.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}},seed.toString());
 await p.goto('http://localhost:'+port+'/index.html');await p.waitForTimeout(2500);await p.reload();const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await p.waitForTimeout(4000);
 const frame=(await cdp.send('Page.getFrameTree')).frameTree.frame.id;
 await p.evaluate(()=>{(typeof bvStep==='function'&&typeof BVIEW!=='undefined'&&BVIEW!=='coffees'?(BVIEW='coffees',renderBeanViews()):0);showTab('beans')});await p.waitForTimeout(1500);
 for(let i=0;i<3;i++){await p.tap('#beans .crow >> nth='+(i%3));await p.waitForTimeout(700);await p.evaluate(()=>$('vd').close());await p.waitForTimeout(700)}
 await b.startTracing(p,{categories:['devtools.timeline','disabled-by-default-devtools.timeline']});
 await p.tap('#beans .crow >> nth=1');await p.waitForTimeout(700);await p.evaluate(()=>$('vd').close());await p.waitForTimeout(700);
 const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents,V=390*844,F=String(frame).toUpperCase();let t0=null,tot=0;const g={};
 for(const e of ev){if(e.name!=='Paint'||!e.args||!e.args.data||!e.args.data.clip)continue;const d=e.args.data;if(String(d.frame||'').toUpperCase()!==F)continue;if(t0==null)t0=e.ts;
  const cc=d.clip,w=Math.abs(cc[2]-cc[0]),h=Math.abs(cc[5]-cc[1]),a=Math.min(w*h,6*V)/V;tot+=a;const k=(d.layerId||'')+' node'+(d.nodeId||'');(g[k]=g[k]||{n:0,a:0,ts:[],sz:w+'x'+h}).n++;g[k].a+=a;g[k].ts.push(Math.round((e.ts-t0)/1000))}
 const rows=Object.entries(g).sort((x,y)=>y[1].a-x[1].a).slice(0,14);
 for(const [k,v] of rows){let nm='';try{const id=+k.split('node')[1];if(id){const r=await cdp.send('DOM.resolveNode',{backendNodeId:id});const o=await cdp.send('Runtime.callFunctionOn',{objectId:r.object.objectId,functionDeclaration:'function(){const e=this.nodeType===1?this:this.parentElement;return e?(e.tagName+(e.id?"#"+e.id:"")+(e.className&&e.className.baseVal===undefined?"."+String(e.className).split(" ").slice(0,3).join("."):"")):"?"}',returnByValue:true});nm=o.result.value}}catch(e){nm='(gone)'}
  console.log(v.a.toFixed(1).padStart(6),String(v.n).padStart(4),v.sz.padStart(10),k.padEnd(22),nm.slice(0,60),v.ts.slice(0,8).join(','))}
 console.log('total',tot.toFixed(1));await b.close()})();
