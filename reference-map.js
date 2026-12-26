(() => {
  'use strict';
  const dialog = document.getElementById('refMapDialog');
  if (!dialog) return;
  const viewport = document.getElementById('refMapZoomViewport');
  const image = document.getElementById('refMapZoomImage');
  const opener = document.getElementById('referenceMapOpen');
  const close = document.getElementById('referenceMapClose');
  const minus = document.getElementById('referenceMapMinus');
  const plus = document.getElementById('referenceMapPlus');
  const reset = document.getElementById('referenceMapReset');
  const percent = document.getElementById('referenceMapPercent');
  const ptr = new Map();
  const MAX=8, MIN=1;
  let scale=1, tx=0, ty=0, baseW=0, baseH=0, lastFocus=null, lastTap=0, lastTapPoint=null, downPoint=null, moved=false;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const center=()=>({x:viewport.clientWidth/2,y:viewport.clientHeight/2});
  function measure(){
    const w=viewport.clientWidth, h=viewport.clientHeight;
    if(!w||!h)return;
    const ratio=(image.naturalWidth||770)/(image.naturalHeight||589);
    baseW=Math.min(w,h*ratio);baseH=baseW/ratio;
    image.style.width=baseW+'px';image.style.height=baseH+'px';
    redraw();
  }
  function redraw(){
    if(!baseW||!baseH)return;
    const limX=Math.max(0,(baseW*scale-viewport.clientWidth)/2),limY=Math.max(0,(baseH*scale-viewport.clientHeight)/2);
    tx=clamp(tx,-limX,limX);ty=clamp(ty,-limY,limY);
    image.style.transform=`translate(-50%, -50%) translate(${tx}px, ${ty}px) scale(${scale})`;
    percent.textContent=new Intl.NumberFormat(document.documentElement.lang==='fa'?'fa-IR':'en-US',{style:'percent',maximumFractionDigits:0}).format(scale);
    minus.disabled=scale<=MIN+0.001;plus.disabled=scale>=MAX-0.001;
  }
  function changeScale(next, from, to=from){
    const before=scale;scale=clamp(next,MIN,MAX);const c=center(),r=scale/before;
    // Keep the content beneath the gesture's original midpoint fixed under its new midpoint.
    tx=to.x-c.x-(from.x-c.x-tx)*r;ty=to.y-c.y-(from.y-c.y-ty)*r;redraw();
  }
  function point(e){let r=viewport.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
  const middle=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function open(){
    if(dialog.open)return;
    lastFocus=document.activeElement;scale=1;tx=ty=0;ptr.clear();lastTap=0;lastTapPoint=null;
    dialog.showModal();document.body.classList.add('ref-modal-open');measure();close.focus();
  }
  function shut(){if(dialog.open){document.body.classList.remove('ref-modal-open');ptr.clear();dialog.close();}}
  opener.addEventListener('click',open);
  document.getElementById('referenceMapExpand').addEventListener('click',open);
  close.addEventListener('click',shut);
  dialog.addEventListener('close',()=>{document.body.classList.remove('ref-modal-open');ptr.clear();lastFocus?.focus();});
  dialog.addEventListener('cancel',e=>{e.preventDefault();shut()});
  image.addEventListener('load',()=>{if(dialog.open)measure()});
  new ResizeObserver(()=>{if(dialog.open)measure()}).observe(viewport);
  plus.addEventListener('click',()=>changeScale(scale*1.35,center()));
  minus.addEventListener('click',()=>changeScale(scale/1.35,center()));
  reset.addEventListener('click',()=>{scale=1;tx=ty=0;redraw()});
  viewport.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    if(ptr.size>=2)return;
    const p=point(e);ptr.set(e.pointerId,p);
    if(ptr.size===1){downPoint=p;moved=false;}else{moved=true;lastTap=0;}
    try{viewport.setPointerCapture(e.pointerId)}catch{}
  });
  viewport.addEventListener('pointermove',e=>{
    const old=ptr.get(e.pointerId);if(!old)return;
    const p=point(e);
    if(downPoint&&distance(downPoint,p)>8)moved=true;
    if(ptr.size===2){
      const other=[...ptr].find(([k])=>k!==e.pointerId)?.[1];
      if(other){const a=distance(old,other),b=distance(p,other);if(a>1&&b>1)changeScale(scale*b/a,middle(old,other),middle(p,other));}
    }else{tx+=p.x-old.x;ty+=p.y-old.y;redraw()}
    ptr.set(e.pointerId,p);
  });
  function end(e,normal){
    if(!ptr.has(e.pointerId))return;let p=point(e),wasTwo=ptr.size===2;
    ptr.delete(e.pointerId);
    if(normal&&!moved&&!wasTwo&&ptr.size===0&&e.pointerType!=='mouse'){
      let now=performance.now();if(lastTapPoint&&now-lastTap<340&&distance(lastTapPoint,p)<32){changeScale(scale>1.1?1:2.5,p);lastTap=0;lastTapPoint=null;}else{lastTap=now;lastTapPoint=p;}
    }
    if(ptr.size===1){const next=[...ptr.values()][0];downPoint=next;moved=true;}
    if(ptr.size===0)downPoint=null;
  }
  viewport.addEventListener('pointerup',e=>end(e,true));
  viewport.addEventListener('pointercancel',e=>end(e,false));
  viewport.addEventListener('lostpointercapture',e=>end(e,false));
  viewport.addEventListener('dblclick',e=>{if(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents)return;const p=point(e);changeScale(scale>1.1?1:2.5,p)});
  viewport.addEventListener('wheel',e=>{e.preventDefault();changeScale(scale*Math.exp(-e.deltaY*.002),point(e))},{passive:false});
  dialog.addEventListener('keydown',e=>{if(e.key==='+'||e.key==='='){e.preventDefault();changeScale(scale*1.35,center())}else if(e.key==='-'){e.preventDefault();changeScale(scale/1.35,center())}else if(e.key.startsWith('Arrow')){e.preventDefault();if(e.key==='ArrowLeft')tx+=40;if(e.key==='ArrowRight')tx-=40;if(e.key==='ArrowUp')ty+=40;if(e.key==='ArrowDown')ty-=40;redraw()}});
  const preview=opener.querySelector('img');
  const error=document.getElementById('referenceMapError');
  function updateImageError(){if(preview.complete&&!preview.naturalWidth){error.hidden=false;opener.hidden=true;document.getElementById('referenceMapExpand').disabled=true;}}
  preview.addEventListener('error',updateImageError);updateImageError();
})();
