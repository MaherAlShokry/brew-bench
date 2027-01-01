// Compares two screen crawls pixel by pixel: lists every shot that differs (and by how much) or is missing.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const [A,B,D]=process.argv.slice(2);if(D)fs.mkdirSync(D,{recursive:true});
(async()=>{const b=await chromium.launch();const p=await b.newPage();let same=0,diff=0,miss=0;
 for(const f of fs.readdirSync(A).filter(f=>f.endsWith('.png')).sort()){if(!fs.existsSync(path.join(B,f))){console.log('missing',f);miss++;continue}
  const a='data:image/png;base64,'+fs.readFileSync(path.join(A,f)).toString('base64'),c='data:image/png;base64,'+fs.readFileSync(path.join(B,f)).toString('base64');
  const r=await p.evaluate(async([A,B,wantDiff])=>{const ld=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s});const a=await ld(A),b=await ld(B);
   if(a.width!==b.width||a.height!==b.height)return {size:a.width+'x'+a.height+' vs '+b.width+'x'+b.height};
   const cv=new OffscreenCanvas(a.width,a.height),x=cv.getContext('2d');x.drawImage(a,0,0);const da=x.getImageData(0,0,a.width,a.height).data;x.clearRect(0,0,a.width,a.height);x.drawImage(b,0,0);const db=x.getImageData(0,0,a.width,a.height).data;
   let n=0,mx=0,y0=-1;for(let i=0;i<da.length;i+=4){const d=Math.max(Math.abs(da[i]-db[i]),Math.abs(da[i+1]-db[i+1]),Math.abs(da[i+2]-db[i+2]));if(d>2){n++;if(y0<0)y0=Math.floor(i/4/a.width)}if(d>mx)mx=d}return {n,mx,y0}},[a,c]);
  if(r.size||r.n){diff++;console.log('DIFF',f,JSON.stringify(r))}else same++}
 console.log('same',same,'differ',diff,'missing',miss);await b.close()})();
