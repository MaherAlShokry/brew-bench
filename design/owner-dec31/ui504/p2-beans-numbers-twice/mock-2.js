// P2 mock: no second number strip under the Beans hero.
// Roastery: its strip (roasteries, origins, average) is already in the hero (stats + "12 origins") -> removed.
// Top 5: its strip (numbers of the five) becomes one muted line under "Top 5 of 2026".
(()=>{const r=document.querySelector('.rv-tix');if(r)r.hidden=true;
 const t=document.querySelector('.t5-tix');if(t&&!t.hidden){const s=[...t.querySelectorAll(':scope>span')].map(x=>x.querySelector('b').textContent+' '+x.querySelector('small').textContent.toLowerCase()).join(' · ');
  const h=document.querySelector('.crown-h>b');h.insertAdjacentHTML('beforeend','<small class="mk2-sub">'+s+'</small>');t.hidden=true}})();
