// PROTOTYPE ONLY (design session; injected in the test browser, not app code). Issue #222 motion set.
(()=>{if(window.__proto)return;window.__proto=1;
const E='cubic-bezier(.2,.8,.2,1)';
const SET={
 page:{k:[{opacity:.85,transform:'scale(.96)'},{opacity:1,transform:'none'}],d:260},
 back:{k:[{opacity:.85,transform:'scale(1.025)'},{opacity:1,transform:'none'}],d:260},
 view:{k:[{opacity:.85,transform:'translateY(12px) scale(.985)'},{opacity:1,transform:'none'}],d:240}};
// start the clock on the first frame the phone actually draws, not at the tap
const play=(el,s,origin)=>{if(document.documentElement.dataset.motion==='reduced'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 el.style.transformOrigin=origin;const a=el.animate(s.k,{duration:s.d,easing:E,fill:'backwards'});a.pause();if(window.__freeze!=null){a.currentTime=window.__freeze;return}
 requestAnimationFrame(()=>requestAnimationFrame(()=>a.play()))};
// Level 1: tabs, opening a page, going back (replaces bb-tab 300ms .97 / bb-push 360ms .955 / bb-pop 320ms .97)
document.addEventListener('animationstart',e=>{const n=e.animationName,t=e.target;if(!/^bb-(tab|push|pop)$/.test(n)||t.__pl)return;t.__pl=1;
 t.getAnimations().forEach(a=>a.animationName===n&&a.cancel());play(t,n==='bb-pop'?SET.back:SET.page,'50% '+(scrollY+innerHeight*.45)+'px');setTimeout(()=>t.__pl=0,400)},true);
// Level 2: Beans strip and other in-page view swaps (replaces 14px sideways slide and opacity-0 starts)
const oAn=Element.prototype.animate;Element.prototype.animate=function(k,o){const f=k&&k[0]||{};
 if(this.classList&&!this.__pv&&(String(f.transform).includes('translateX')&&this.classList.contains('bview')||(f.opacity===0&&/translateY\(10px\)/.test(f.transform)))){this.__pv=1;const me=this;oAn.call(this,[{opacity:1},{opacity:1}],{duration:1});setTimeout(()=>me.__pv=0,300);play(this,SET.view,'50% 0');return{finished:Promise.resolve(),cancel(){},onfinish:null}}
 return oAn.call(this,k,o)};
// Level 4: look changes cross-fade through the app's existing lookSwap hook
if(document.startViewTransition){const st=document.createElement('style');st.textContent='::view-transition-old(root){animation:200ms ease-out both bbv-out}::view-transition-new(root){animation:none}@keyframes bbv-out{to{opacity:0}}';document.head.appendChild(st);
 window.lookSwap=fn=>document.startViewTransition(fn)}
})();
