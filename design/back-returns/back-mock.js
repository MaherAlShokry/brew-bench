// Prototype only (not app code): one "jump back" for every tap that carries you far down the same page.
(()=>{const SEL='#olist [data-o],#mapseason [data-o],#info [data-o],.jumpband [data-jump],#rhome [data-q]:not([data-q="surprise"]),#rhome [data-rb],#rhome [data-col],#rhome [data-cup],#pm-leg [data-pf],#flowlegend [data-fph],#tree .tmark,[data-kitg],.t3tile[data-py],.pp-rt';
 let JUMP=null;const tabNow=()=>(document.querySelector('main section.pgon')||{}).id;
 document.addEventListener('click',e=>{const el=e.target.closest(SEL);if(!el)return;
   if(JUMP&&JUMP.tab===tabNow())return; // a second jump from the detail keeps the first way back
   JUMP={y:scrollY,top:el.getBoundingClientRect().top,tab:tabNow(),el};try{history.pushState({jump:1},'',location.hash)}catch(_){}} ,true);
 addEventListener('popstate',()=>{if(!JUMP)return;const j=JUMP;JUMP=null;if(tabNow()!==j.tab)return;
   const sm=matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';const y=j.el.isConnected&&j.el.getClientRects().length?j.el.getBoundingClientRect().top+scrollY-j.top:j.y;scrollTo({top:Math.max(0,y),behavior:sm});
   const card=j.el.closest('.ocard,.chip,button')||j.el;if(!sm||sm==='auto')return;card.animate([{boxShadow:'0 0 0 0 var(--accent)'},{boxShadow:'0 0 0 4px var(--accent)'},{boxShadow:'0 0 0 0 transparent'}],{duration:900,easing:'ease-out',delay:250})});
 // A tab change forgets the way back (the entry stays under the new tab's, so back still returns to that tab).
 const st=window.showTab;window.showTab=function(id){if(JUMP&&id!==JUMP.tab)JUMP=null;return st.apply(this,arguments)};
})();
