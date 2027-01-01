// #559 mock: drawTree with the zig-zag layout (see spec.md). Injected after the app starts; redraws the tree.
drawTree=function(){
  const svg=$('tree'),lum=h=>{const v=parseInt(h.slice(1),16);return(.299*(v>>16)+.587*(v>>8&255)+.114*(v&255))/255};
  // The data's grid, opened up so the bigger nodes have room: each generation is a column, each variety a filled pill
  // in its family's colour with a bean on a disc, Coffea arabica the espresso trunk they all grow from.
  const XS=1.22,TOP=74,LEFT=18;
  // Each generation is packed on its own: in order, near its parents, never closer than a row. The tree is then only as
  // tall as its fullest generation and shows whole, so a swipe up or down on it scrolls the page.
  // #559 (mock): the two fullest generations, Heirlooms and lines (12) and Selections (17), zig-zag over two
  // sub-columns at half a row each, so the tree is as tall as 9 rows, not 17. The wild species then spread
  // round the trunk over the middle of that height, so the first view is mostly names.
  const ROW=36,HALF=20,ZZ={590:1,790:1},gen={},at={},ys=TREE.nodes.map(n=>n[2]),y0=Math.min(...ys),y1=Math.max(...ys);
  TREE.nodes.forEach(n=>(gen[n[1]]=gen[n[1]]||[]).push(n));
  const labOf=id=>SHORT[id]||VBY[id].name,wOf=id=>Math.ceil(textW(labOf(id),id==='arabica'?'800 16px':'700 13px'))+(id==='arabica'?66:48);
  const xs=Object.keys(gen).map(Number).sort((a,b)=>a-b),step=x=>ZZ[x]?HALF:ROW,off={},shift={},xo={};let sh=0;
  for(const x of xs){const c=gen[x].sort((a,b)=>a[2]-b[2]);shift[x]=sh;
    // The second sub-column starts past the widest name in the first (and its note marker), then later columns move along.
    if(ZZ[x]){off[x]=Math.max(...c.filter((v,i)=>!(i%2)).map(v=>wOf(v[0])+((TREE.notes||{})[v[0]]?46:18)));sh+=off[x];c.forEach((v,i)=>xo[v[0]]=i%2?off[x]:0)}}
  const colX=x=>Math.round(x*XS)+LEFT+(shift[x]||0);
  const tall=Math.max(...xs.map(x=>(gen[x].length-1)*step(x)));
  for(const x of xs){const c=gen[x],n=c.length,R=step(x);
    // Wild species: evenly over the middle 3/4 of the height; the trunk sits between the two that feed it.
    if(x===xs[0]){const S=tall/4;c.forEach((v,i)=>at[v[0]]=Math.round(tall/2+(i-1.5)*S));continue}
    const want=c.map(v=>(v[2]-y0)/(y1-y0)*tall),dn=[],up=[];
    for(let i=0;i<n;i++)dn[i]=Math.max(want[i],i?dn[i-1]+R:0);
    for(let i=n-1;i>=0;i--)up[i]=Math.min(want[i],i<n-1?up[i+1]-R:tall);
    c.forEach((v,i)=>{at[v[0]]=Math.round((Math.min(dn[i],tall-(n-1-i)*R)+Math.max(up[i],i*R))/2)})}
  {const f=TREE.edges.filter(e=>e[1]==='arabica').map(e=>at[e[0]]);if(f.length)at.arabica=Math.round(f.reduce((a,b)=>a+b)/f.length)}
  const pos={};for(const [id,x] of TREE.nodes){const lab=labOf(id),big=id==='arabica',h=big?44:30;
    pos[id]={x:colX(x)+(xo[id]||0),y:at[id]+TOP+15-h/2,h,w:wOf(id),lab,big,c:FAM[VBY[id].fam].color}}
  const kids={},pars={};for(const [a,b] of TREE.edges){kids[a]=1;pars[b]=1}
  let W=0,H=0,e='',n='',t='',j='';
  for(const id in pos){const p=pos[id];W=Math.max(W,p.x+p.w);H=Math.max(H,p.y+p.h)}
  // A variety with a note (what its DNA says) gets a numbered honey marker; the notes are written out under the tree.
  const noted=Object.keys(TREE.notes||{}).filter(id=>pos[id]).sort((a,b)=>pos[a].x-pos[b].x||pos[a].y-pos[b].y);
  noted.forEach((id,k)=>{const p=pos[id],cx=p.x+p.w+(kids[id]?24:16),cy=p.y+p.h/2;W=Math.max(W,cx+14);
    t+='<g class="tmark" data-id="'+id+'"><circle class="tm-hit" cx="'+cx+'" cy="'+cy+'" r="18"/><circle cx="'+cx+'" cy="'+cy+'" r="10.5"/><text x="'+cx+'" y="'+(cy+4)+'">'+(k+1)+'</text></g>'});
  {const ul=$('treenotes');if(ul){ul.innerHTML=noted.map((id,k)=>'<li data-id="'+id+'"><span class="tn-k">'+(k+1)+'</span><span><b>'+esc(pos[id].lab)+'</b>'+esc(TREE.notes[id])+'</span></li>').join('');ul.hidden=!noted.length}}
  W=Math.ceil(W+26);H=Math.ceil(H+30);
  // Generation headings as espresso pills on a row that slides with its columns.
  {const b=svg.parentElement;let g=b.querySelector('.tgen');if(!g){g=document.createElement('div');g.className='tgen';b.prepend(g)}g.style.width=W+'px';
    g.innerHTML=TCOLS.map(([x,lab],k)=>'<span style="left:'+colX(x)+'px"><i>'+(k+1)+'</i>'+esc(lab)+'</span>').join('')}
  // A parent's branches to the next generation leave it together: a short stem, then a bracket that splits to each
  // child with rounded corners, so a big family reads as one clean fork instead of a fan of crossing curves. A branch
  // that jumps generations (a cross with an older parent) is a soft curve, quieter until you tap.
  const cols=[...new Set(TREE.nodes.map(n=>n[1]))].sort((a,b)=>a-b),ci=id=>cols.indexOf(TREE.nodes.find(n=>n[0]===id)[1]);
  // The bracket stands just before the children's column (past the widest name in the parents' column), each parent
  // feeding that column on its own line, a few pixels apart.
  const fork={},lane={},colL={};TREE.edges.forEach(([a,b])=>{if(ci(b)-ci(a)===1){fork[a]=(fork[a]||0)+1;const k=ci(b);colL[k]=colL[k]||[];if(!colL[k].includes(a))colL[k].push(a)}});
  for(const k in colL){colL[k].sort((a,b)=>pos[a].y-pos[b].y);const x0=Math.min(...TREE.nodes.filter(n=>ci(n[0])==k).map(n=>pos[n[0]].x)),n=colL[k].length;colL[k].forEach((a,i)=>lane[a]=x0-18-(n-1-i)*7)}
  TREE.edges.forEach(([a,b],k)=>{const p=pos[a],c=pos[b],x1=p.x+p.w,y1=p.y+p.h/2,x2=c.x,y2=c.y+c.h/2,near=ci(b)-ci(a)===1;let d;
    if(near){const bx=lane[a],dy=y2-y1,r=Math.min(10,Math.abs(dy)/2),sg=Math.sign(dy);
      d=Math.abs(dy)<1?'M'+x1+' '+y1+'H'+x2:'M'+x1+' '+y1+'H'+(bx-r)+'Q'+bx+' '+y1+' '+bx+' '+(y1+sg*r)+'V'+(y2-sg*r)+'Q'+bx+' '+y2+' '+(bx+r)+' '+y2+'H'+x2}
    else{const m=Math.min(90,(x2-x1)*0.5);d='M'+x1+' '+y1+'C'+(x1+m)+' '+y1+' '+(x2-m)+' '+y2+' '+x2+' '+y2}
    e+='<path class="e'+(near?'':' far')+'" pathLength="1" style="--i:'+k+';--c:'+c.c+'" data-a="'+a+'" data-b="'+b+'" d="'+d+'"/>'});
  for(const id in fork)if(fork[id]>1){const p=pos[id];j+='<circle class="tj fk" style="--c:'+p.c+'" cx="'+lane[id]+'" cy="'+(p.y+p.h/2)+'" r="3.4"/>'}
  for(const id in pos){const p=pos[id],cy=p.y+p.h/2,r=p.big?16:11,dx=p.x+(p.big?7:5)+r;
    // Joints where a branch leaves a variety and where one arrives.
    if(kids[id])j+='<circle class="tj" style="--c:'+p.c+'" cx="'+(p.x+p.w)+'" cy="'+cy+'" r="4.2"/>';
    if(pars[id])j+='<circle class="tj" style="--c:'+p.c+'" cx="'+p.x+'" cy="'+cy+'" r="4.2"/>';
    n+='<g class="n'+(p.big?' big':'')+(lum(p.c)>.5?' lt':'')+'" data-id="'+id+'" tabindex="0" role="button" aria-label="'+esc(p.lab)+'" style="--c:'+p.c+'"><rect x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+p.h+'" rx="'+p.h/2+'"/>'+
      '<circle class="disc" cx="'+dx+'" cy="'+cy+'" r="'+r+'"/>'+
      '<g transform="translate('+dx+' '+cy+') rotate(-35)"><ellipse class="bean" rx="'+(p.big?8.6:5.8)+'" ry="'+(p.big?6.2:4.2)+'"/><path class="crease" d="M'+(p.big?-6.6:-4.5)+' .7Q0 -1.8 '+(p.big?6.6:4.5)+' .7"/></g>'+
      '<text x="'+(dx+r+(p.big?10:8))+'" y="'+(cy+(p.big?5.6:4.6))+'">'+esc(p.lab)+'</text></g>'}
  svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.style.setProperty('--tw',W+'px');
  // Tree rings round the trunk every arabica grows from.
  const A=pos.arabica;let rings='';if(A)[10,20].forEach((g,k)=>{rings+='<rect class="tring r'+k+'" x="'+(A.x-g)+'" y="'+(A.y-g)+'" width="'+(A.w+2*g)+'" height="'+(A.h+2*g)+'" rx="'+(A.h/2+g)+'"/>'});
  svg.innerHTML=rings+'<g class="edges">'+e+'</g>'+n+j+t;
};
if(document.getElementById('tree'))drawTree();
