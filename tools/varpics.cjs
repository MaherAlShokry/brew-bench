// Makes the Varieties cards' plants and beans into pictures (vendor/var/NAME.webp, light and dark), from the drawings the
// built app holds, at 2.5x the size a card shows them. Run after a variety is added or a drawing or its colours change
// (tests/e2e/varpics.cjs says when): node tools/varpics.cjs, with the app served on http://localhost:8099. Pictures no
// drawing uses any more are removed.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const dir=path.join(__dirname,'../vendor/var');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:412,height:870}});await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>window.BEANS_OK);await p.evaluate(()=>showTab('variety'));await p.waitForTimeout(2500);
const L=await p.evaluate(async()=>{const o={};for(const i of document.querySelectorAll('#vgrid img[data-vl]'))for(const k of ['vl','vd'])o[i.dataset[k]]=i.classList.contains('vc-plant')?[400,300]:[210,135];const out=[];
  for(const [f,[w,h]] of Object.entries(o)){const im=new Image();im.src=VSVG.get(f);await im.decode();const c=document.createElement('canvas');c.width=w;c.height=h;
    // In its own proportions, centred, as the browser fits the drawing in the card's box.
    const z=Math.min(w/im.naturalWidth,h/im.naturalHeight),dw=im.naturalWidth*z,dh=im.naturalHeight*z;c.getContext('2d').drawImage(im,(w-dw)/2,(h-dh)/2,dw,dh);out.push([f,c.toDataURL('image/webp',.86).split(',')[1]])}return out});
fs.mkdirSync(dir,{recursive:true});const keep=new Set(L.map(([f])=>path.basename(f)));let n=0;for(const f of fs.readdirSync(dir))if(!keep.has(f)){fs.unlinkSync(path.join(dir,f));n++}
let kb=0;for(const [f,d] of L){const x=Buffer.from(d,'base64');kb+=x.length/1024;fs.writeFileSync(path.join(dir,path.basename(f)),x)}console.log(L.length+' pictures, '+Math.round(kb)+' KB, '+n+' old ones removed');await b.close()})();
