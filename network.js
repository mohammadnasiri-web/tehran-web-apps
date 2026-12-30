// Original schematic for the V11 Metto Data graph (ODbL, see DATA-LICENSE.txt).
// Each route's control points are [stop index, column, row]. Interpolate
// between bends, retaining the indexes of unopened stops in the source.
(() => {
  const anchors = {
    '1-main': [[0,23,1],[9,23,10],[11,23,13],[13,23,17],[15,23,20],[18,23,24],[28,23,34]],
    '1-parand': [[0,23,32],[3,17,32],[4,14,32]],
    '2-main': [[0,36,4],[9,27,13],[10,26,17],[11,25,20],[13,23,20],[17,17,20],[18,15,20],[21,12,20]],
    '3-main': [[0,29,1],[6,29,7],[9,26,10],[11,23,10],[12,21,10],[13,20,11],[14,20,13],[15,20,17],[17,20,24],[18,20,25],[24,14,31]],
    '4-main': [[0,33,17],[5,28,17],[6,26,17],[7,23,17],[9,20,17],[11,17,17],[12,15,20],[16,11,16],[18,9,16],[19,9,14]],
    '4-mehrabad': [[0,11,16],[2,11,19]],
    '5-main': [[0,12,20],[1,9,16],[2,8,17],[5,5,20],[12,5,27]],
    '6-main': [[0,5,6],[4,9,10],[7,12,13],[10,17,13],[13,20,13],[15,23,13],[18,27,13],[19,28,17],[21,28,23],[26,28,28]],
    '7-main': [[0,32,23],[4,28,23],[7,23,24],[8,20,24],[10,17,24],[13,17,20],[14,17,17],[16,17,13],[21,17,8]]
  };
  const data = window.METRO_DATA;
  const stations = new Map(data.stations.map(s=>[s.id,s]));
  const nodes = new Map();
  const root = document.querySelector('#referenceMapOpen svg');
  const lang = document.documentElement.lang;
  function draw(tag,attrs,label){
    const el=document.createElementNS(root.namespaceURI,tag);
    for(const [key,val] of Object.entries(attrs)) el.setAttribute(key,val);
    if(label) el.textContent=label;
    root.append(el);
  }
  for(const route of data.graph.routes){
    const points=anchors[route.id.split('line-')[1]];
    const line=data.lines.find(l=>l.id===route.lineId);
    const path=[];
    route.stops.forEach(({stationId:id,status},i)=>{
      if(status!=='operational'||stations.get(id).status!=='operational')return;
      const j=points.findIndex(([k])=>k>=i);
      const [k,x,y]=points[j], [h,a,b]=points[j-1]||points[j];
      const f=j?(i-h)/(k-h):0;
      if(!nodes.has(id)) nodes.set(id,{x:100*(a+f*(x-a)),y:90*(b+f*(y-b)),lines:[]});
      const node=nodes.get(id);
      node.lines.push(line);
      path.push(node.x+','+node.y);
    });
    draw('polyline',{points:path.join(' '),fill:'none',stroke:line.color,'stroke-width':15,'stroke-linejoin':'round'});
  }
  // Label bearings in the same insertion order as active stations, tuned for Vazirmatn.
  const bearings={"fa": [0, 0, 0, 0, 0, 0, 0, 0, 0, 42, 25, 42, 0, 42, 180, -42, 0, 0, 42, 180, 0, 0, 0, 0, 0, 0, 0, 0, 0, 138, -42, 180, 0, 0, 205, 0, 25, 0, 25, 0, 25, 0, 42, 0, -42, -42, -42, -42, -42, 42, 42, 42, 155, 0, 0, 0, 0, 0, 0, 0, 205, 0, 138, -25, 205, 180, 42, 42, 0, -42, 0, 0, 25, 0, 25, 0, 180, 0, 42, 42, 42, 42, 42, 42, -62, 180, -25, -25, -25, -25, -42, 205, 0, 138, 138, 25, 0, 25, 0, 0, 0, 0, 0, 0, 0, 0, 180, -25, -25, -25, -25, -25, -25, 42, -62, 138, 42, 42, -62, -62, -42, 80, 0, 180, 180, 0, 0, 0, 0, 42, 42, 42, 42, 222, 42, -42, 180, 0, 0, 180, 0, 180, 0, 0, 0], "en": [0, 0, 0, 0, 0, 0, 0, 0, 0, 138, 0, 222, 138, 42, 0, -42, 0, 0, 138, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 138, -42, 180, 0, 0, 205, 0, 25, 0, 25, 0, 25, 0, 42, 0, -42, -42, -42, -62, -42, 42, 42, -42, 155, 0, 0, 0, 0, 0, 0, 0, 205, 0, 25, 42, 205, 180, 42, 42, 0, -42, 0, 0, 25, 0, 25, 0, 180, 0, 42, 42, 42, 42, 42, 42, 242, 180, -25, -25, -25, -25, -42, 205, 0, 138, 138, 25, 0, 25, 0, 0, 0, 0, 0, 0, 0, 0, 180, -25, -25, -25, -25, -25, -25, 42, -62, 138, 42, 42, 80, 242, 100, -62, 0, 180, 180, 0, 0, 0, 0, 42, 42, 42, 42, 222, 42, -42, 180, 0, 0, 180, 0, 180, 0, 0, 0]}[lang];
  let index=0;
  for(const [id,{x,y,lines}] of nodes){
    const transfer=lines.length>1;
    draw('circle',{'data-stop':id,cx:x,cy:y,r:transfer?16:10,fill:'white',stroke:transfer?'#172b2b':lines[0].color,'stroke-width':6});
    const label=stations.get(id).names[lang];
    const bearing=bearings[index++];
    const left=bearing>90;
    const angle=left?bearing-180:bearing;
    draw('text',{transform:'translate('+x+' '+y+') rotate('+angle+')',x:left?-36:36,y:9,
      'text-anchor':(lang==='fa')!==left?'end':'start','font-weight':transfer?800:550,
      'font-size':lang==='fa'?24:20,stroke:'white','stroke-width':6,'paint-order':'stroke',fill:'#142e30'},label);
  }
  data.lines.forEach((line,i)=>{
    const x=370+i*165;
    draw('rect',{x,y:3050,width:140,height:64,rx:22,fill:line.color});
    draw('text',{x:x+70,y:3093,'font-size':32,'text-anchor':'middle','font-weight':800,
      fill:['3','4'].includes(String(line.code))?'#122':'white'},line.names[lang]);
  });
  document.getElementById('refMapZoomImage').append(...Array.from(root.children,n=>n.cloneNode(true)));
})();

// The separate third-party BRT PDF is optional. Its stop list stays local.
const brtButton = document.getElementById('brtMapOpen');
function refreshBrtAvailability() {
  brtButton.disabled = !navigator.onLine;
}
window.addEventListener('offline', refreshBrtAvailability);
window.addEventListener('online', refreshBrtAvailability);
refreshBrtAvailability();
