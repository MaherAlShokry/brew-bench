// P8 mock: Share image stays in reach at the foot of the share sheet while you pick a look; the colours sit in one
// sideways row; "More" (the phone's own share menu, sends a PDF) is called "Other apps".
(()=>{const run=()=>{const d=document.getElementById('sharesheet');if(!d||!d.open)return;
  const a=d.querySelector('.sh-acts');if(a&&!a.classList.contains('mk-pin')){a.classList.add('mk-pin');(d.querySelector('.sheet')||d).appendChild(a)}
  if(a)a.style.setProperty('background-color',getComputedStyle(d).backgroundColor,'important');
  const c=d.querySelector('.shcols');if(c){for(const[k,v]of[['display','flex'],['flex-wrap','nowrap'],['overflow-x','auto'],['gap','6px'],['scrollbar-width','none']])c.style.setProperty(k,v,'important');[...c.children].forEach(x=>x.style.setProperty('flex','0 0 58px','important'))}
  d.querySelectorAll('.s3-send button[data-sh=native] span:last-child').forEach(s=>{if(s.textContent==='More')s.textContent='Other apps'})};
 run();new MutationObserver(run).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
})();
