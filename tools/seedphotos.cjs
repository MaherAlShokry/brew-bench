// Gives every coffee of the current bench a camera-sized photo (1600x2000 JPEG, drawn on a canvas), stored the way the
// app stores them (IndexedDB bb-images, key = coffee id, b.img=true). For recording what a phone with a real photo
// gallery sees: photos read and shrunk on first use, filling in late. Run in the page with page.evaluate(seedPhotos).
module.exports=async()=>{const beans=JSON.parse(localStorage.getItem('bb-beans')||'[]');
  const db=await new Promise((ok,no)=>{const r=indexedDB.open('bb-images',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const c=document.createElement('canvas');c.width=1600;c.height=2000;const x=c.getContext('2d');
  for(const [i,b] of beans.entries()){x.fillStyle='hsl('+(i*47%360)+' 45% 40%)';x.fillRect(0,0,1600,2000);
    for(let k=0;k<300;k++){x.fillStyle='hsl('+((i*47+k*13)%360)+' 50% '+(30+k%40)+'%)';x.beginPath();x.arc((k*577)%1600,(k*331)%2000,20+k%90,0,7);x.fill()}
    const u=c.toDataURL('image/jpeg',.9);await new Promise(ok=>{const t=db.transaction('img','readwrite');t.objectStore('img').put(u,b.id);t.oncomplete=ok});b.img=true}
  localStorage.setItem('bb-beans',JSON.stringify(beans))};
