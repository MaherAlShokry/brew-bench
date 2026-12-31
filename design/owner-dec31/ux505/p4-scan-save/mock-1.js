// P4 mock: after a label is read, "Add to Beans" is the first, labelled button, right under the read card.
// The dock moves up from the foot of the page (it isn't copied: one place for it).
(()=>{const o=document.getElementById('scan-out'),add=document.getElementById('sc-gallery'),brew=document.getElementById('sc-dial');if(!o||o.dataset.mk)return;const dock=o.querySelector('.sc-dock'),sum=o.querySelector('.sc-sum');if(!dock||!sum)return;o.dataset.mk=1;
 const cs=getComputedStyle(brew),sh=getComputedStyle(document.getElementById('sc-share'));const main={background:cs.backgroundColor,color:cs.color,height:cs.height,font:cs.font},light={background:sh.backgroundColor,color:sh.color};
 sum.after(dock);dock.classList.add('mk-up');
  add.classList.remove('ib');add.classList.add('pbtn','main');add.insertAdjacentHTML('beforeend','<span>Add to Beans</span>');add.setAttribute('aria-label','Add to Beans');
 brew.classList.remove('main');const imp=(e,o)=>{for(const k in o)e.style.setProperty(k,o[k],'important')};imp(add,{background:main.background,color:main.color,height:main.height});imp(brew,{background:light.background,color:light.color,'box-shadow':'none'});brew.querySelectorAll('svg,svg *').forEach(v=>imp(v,{color:light.color}));dock.insertBefore(add,brew);
 sum.textContent='Read on this phone. Check the details, then add it.';
})();
