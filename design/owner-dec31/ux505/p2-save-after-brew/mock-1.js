// P2 mock: after a brew, Save is the big button and Start again the round one; the clock steps back so the
// rating and "How did it taste?" come up; the drawdown question moves under Next time.
(()=>{const t=document.getElementById('timer'),c=document.getElementById('tm-card');if(!t||!c||!c.classList.contains('fin')||t.dataset.mk)return;t.dataset.mk=1;t.classList.add('mk-fin');
 const go=document.getElementById('tm-go'),sk=document.getElementById('tm-skip');
 const name=(document.querySelector('#tm-now h2,#tm-now b,#tm-now .tm-big')||{}).textContent||'';
 const goSvg=go.innerHTML,skSvg=sk.innerHTML;
 const ink=getComputedStyle(go.querySelector('svg')).fill;go.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" style="fill:none;stroke:'+ink+';stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round"/></svg>';go.setAttribute('aria-label','Save this brew');go.dataset.sub=name.trim()||go.dataset.sub;
 sk.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/></svg>';sk.setAttribute('aria-label','Start again');
 let pass=false;const swap=(a,b)=>a.addEventListener('click',e=>{if(pass)return;e.stopImmediatePropagation();e.preventDefault();pass=true;b.click();pass=false},true);swap(go,sk);swap(sk,go);
 const draw=document.querySelector('#tm-next .tm-draw'),why=document.querySelector('#tm-next .tm-why');if(draw&&why)why.after(draw);
})();
