// Prototype only: the strip stays while the verdict is out of view (no zone test).
(()=>{const mr=document.getElementById('minires'),vd=document.querySelector('#dial .dverdict');document.getElementById('mr-play').hidden=false;
new IntersectionObserver(es=>{for(const e of es){const off=!e.isIntersecting&&e.boundingClientRect.top<0;if(off){const ab=document.getElementById('appbar');if(ab)mr.style.setProperty('--mr-top',Math.round(ab.getBoundingClientRect().bottom)+'px')}mr.classList.toggle('mk-stay',off)}},{rootMargin:'-90px 0px 0px 0px'}).observe(vd)})();
