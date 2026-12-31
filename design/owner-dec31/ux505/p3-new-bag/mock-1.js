// P3 mock: "Bought 1x" on the shelf becomes "New bag" (one tile, one sheet). The sheet takes the roast date and
// size, puts the current bag under Earlier bags and starts the new one.
(()=>{const t=document.getElementById('bd-buys');if(!t||t.dataset.mk)return;t.dataset.mk=1;
 const n=(t.textContent.match(/(\d+)\s*×/)||[])[1]||'1';
 const lab=[...t.querySelectorAll('b,span,strong')].find(e=>/Bought/.test(e.textContent)&&!e.children.length)||t;
 lab.textContent='New bag';const s=document.createElement('small');s.className='mk-sub';s.textContent='Bought '+n+'× so far';lab.after(s);
 window.MK_OPEN=()=>{try{askSheet({title:'A new bag',text:'This bag moves to Earlier bags.',ok:'Add the bag',icon:'bag',input:{value:250,unit:'g',step:10,min:50,max:5000,label:'Bag size in grams'}});
   setTimeout(()=>{const f=document.querySelector('#selsheet .ask-in');if(f&&!document.getElementById('mk-rd')){const w=document.createElement('label');w.className='mk-rd';w.innerHTML='<span>Roast date</span><input id="mk-rd" type="date" value="2026-12-27">';f.before(w);const g=document.createElement('span');g.className='mk-gl';g.textContent='Bag size';f.before(g)}},60)}catch(e){}};
})();
