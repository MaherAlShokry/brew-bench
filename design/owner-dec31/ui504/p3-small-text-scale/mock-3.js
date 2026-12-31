// P3 mock: every text size snaps to the 7-step scale; nothing under --fs-xs (.78rem); small text never under weight 600.
(()=>{const R=parseFloat(getComputedStyle(document.documentElement).fontSize);const S=[.78,.86,1,1.1,1.18,1.3,1.5].map(x=>x*R);
 for(const e of document.querySelectorAll('body *')){if(e.closest('svg')||!e.checkVisibility())continue;if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
  const cs=getComputedStyle(e),f=parseFloat(cs.fontSize);if(f>=1.6*R)continue;const t=f<S[0]?S[0]:S.reduce((a,b)=>Math.abs(b-f)<Math.abs(a-f)?b:a);
  e.style.setProperty('font-size',t+'px','important');if(t<S[2]&&+cs.fontWeight<600)e.style.setProperty('font-weight','600','important')}})();
