// P4 mock: the brewer chips leave the top and join "Brew by kind" as "By brewer"; the second Champions entry goes.
(()=>{const home=document.getElementById('rhome');if(!home||home.dataset.mk4)return;home.dataset.mk4=1;
 const bs=home.querySelector('.bshelf'),cups=home.querySelector('.cups');const ch=cups.querySelector('[data-cup=champ]');if(ch)ch.hidden=true;
 const h=document.createElement('h3');h.className='rh mk4-h';h.textContent='By brewer';cups.after(h);h.after(bs)})();
