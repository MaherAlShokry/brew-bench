// Six sample bag photos (tall, 3:4, square, 4:3, wide, 3000x4000), each with a round logo so any squash shows.
module.exports=async()=>{const A=[['tall 9:16',900,1600],['portrait 3:4',900,1200],['square',1000,1000],['landscape 4:3',1200,900],['wide 16:9',1600,900],['big 3:4',3000,4000]];
 const bs=JSON.parse(localStorage.getItem('bb-beans'));const cv=document.createElement('canvas');const x=cv.getContext('2d');
 for(const [i,bb] of bs.entries()){const [lab,w,h]=A[i%A.length];cv.width=w;cv.height=h;const s=Math.min(w,h);
  x.fillStyle='hsl('+(25+i*23)%360+',25%,'+(30+i%3*8)+'%)';x.fillRect(0,0,w,h);// table
  const bw=s*.55,bh=s*.8,bx=(w-bw)/2,by=(h-bh)/2;x.fillStyle='#b98a5a';x.beginPath();x.moveTo(bx+bw*.08,by);x.lineTo(bx+bw*.92,by);x.lineTo(bx+bw,by+bh);x.lineTo(bx,by+bh);x.closePath();x.fill();// kraft bag
  x.fillStyle='#f4efe6';x.fillRect(bx+bw*.15,by+bh*.25,bw*.7,bh*.55);x.fillStyle='hsl('+(i*47)%360+',55%,40%)';x.beginPath();x.arc(w/2,by+bh*.42,bw*.18,0,7);x.fill();// label + round logo
  x.strokeStyle='#222';x.lineWidth=s*.012;x.strokeRect(bx+bw*.25,by+bh*.62,bw*.5,bw*.5*0+bh*.0001+bw*.12);// square stamp
  x.fillStyle='#222';x.font='bold '+Math.round(s*.045)+'px sans-serif';x.textAlign='center';x.fillText(lab,w/2,by+bh*.72);x.fillText(bb.name.slice(0,16),w/2,by+bh*.18);
  await BIMG.put(bb.id,cv.toDataURL('image/jpeg',.85));bb.img=1;bb.__shape=lab}
 localStorage.setItem('bb-beans',JSON.stringify(bs));return bs.slice(0,6).map(b=>b.name+' = '+b.__shape)};
