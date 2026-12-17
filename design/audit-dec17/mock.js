(()=>{const L=c=>{const m=c.match(/[\d.]+/g).map(Number);const f=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])};
const cr=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
const tag=()=>document.querySelectorAll('#tech .tsc').forEach(t=>{const n=t.querySelector('.tsc-n');if(!n)return;const bg=L(getComputedStyle(n).backgroundColor);
 const p=document.createElement('i');p.style.color='var(--crm)';t.append(p);const lc=L(getComputedStyle(p).color);p.style.color='var(--esp)';const ld=L(getComputedStyle(p).color);p.remove();
 t.classList.toggle('lt',cr(bg,ld)>cr(bg,lc))});setInterval(tag,300);})();
