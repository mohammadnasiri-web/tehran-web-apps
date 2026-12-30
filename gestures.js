// Keep the geographic point under the pinch midpoint as fingers move.
function bindMetroGestures(svg, read, update) {
  const fingers = new Map();
  let moved = false, frame;
  function geometry() {
    const [a,b=a] = fingers.values();
    return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,
      distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
  }
  svg.addEventListener('pointerdown', e=>{
    if(e.button!==0 || fingers.size>=2)return;
    moved=!!fingers.size;
    fingers.set(e.pointerId,e);
    e.target.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', e=>{
    if(!fingers.has(e.pointerId))return;
    const a=geometry();
    if(!moved && Math.hypot(a.x-e.clientX,a.y-e.clientY)<4)return;
    moved=true;
    fingers.set(e.pointerId,e);
    const b=geometry(), box=svg.getBoundingClientRect(), view=read();
    const k=Math.max(view.w/box.width,view.h/box.height);
    const f=a.distance>1&&b.distance>1?Math.max(120,Math.min(1700,view.w*a.distance/b.distance))/view.w:1;
    const dx=a.x-box.left-box.width/2, dy=a.y-box.top-box.height/2;
    view.x+=(a.x-b.x)*k+(1-f)*(view.w/2+dx*k);
    view.y+=(a.y-b.y)*k+(1-f)*(view.h/2+dy*k);
    view.w*=f;view.h*=f;
    if(!frame)frame=requestAnimationFrame(()=>{frame=null;update()});
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    svg.addEventListener(type,e=>fingers.delete(e.pointerId));
  }
  return ()=>moved;
}
