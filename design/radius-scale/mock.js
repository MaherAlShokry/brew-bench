(()=>{const snap=r=>r<12?null:r<18?16:r<22?20:r<26?24:r<40?28:null;
const run=()=>document.querySelectorAll('body *').forEach(e=>{if(e.dataset.rsn)return;const cs=getComputedStyle(e);const r=parseFloat(cs.borderTopLeftRadius);if(cs.borderTopLeftRadius.includes('%'))return;const rr=e.getBoundingClientRect();if(r>=rr.height/2-1)return;const s=snap(r);if(s&&s!==r){e.style.setProperty('border-radius',s+'px','important');e.dataset.rsn=r}});
setInterval(run,400);run()})();
