// P1 mock: the Brew page's pill row starts the brew; Log this brew is second; Save as recipe moves under Tune it.
(()=>{const d=document.getElementById('dacts');if(!d||d.dataset.mk)return;d.dataset.mk=1;
 const play='<svg class="sxi" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4L18.5 12z" fill="currentColor"/></svg>';
 const log=d.querySelector('[data-dact=log]'),save=d.querySelector('[data-dact=save]');
 const st=document.createElement('button');st.type='button';st.className='on';st.dataset.dact='start';st.innerHTML=play+'<span>Start brewing</span>';
 st.onclick=e=>{e.stopPropagation();try{if(typeof dialRec==='function'&&dialRec())dialTimer();else openSelect(document.getElementById('i-rec'))}catch(x){}};
 log.classList.remove('on');d.insertBefore(st,log);
 // Save as recipe: a light pill at the foot of Tune it, beside the dials it saves.
 save.remove();const tune=document.querySelector('#dial .dtune');if(tune){const w=document.createElement('div');w.className='mk-save';w.appendChild(save);save.querySelector('span').textContent='Save as recipe';tune.appendChild(w)}
})();
