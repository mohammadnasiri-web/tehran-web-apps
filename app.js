'use strict';
const D=window.METRO_DATA,N=window.NEIGHBORHOODS||[], S=new Map(D.stations.map(s=>[s.id,s])), L=new Map(D.lines.map(l=>[l.id,l])), R=new Map(D.graph.routes.map(r=>[r.id,r]));
const fa=x=>new Intl.NumberFormat('fa-IR',{maximumFractionDigits:1}).format(x), norm=s=>window.PlaceSearch.norm(s), esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const active=s=>s&&s.status==='operational', stations=D.stations.filter(active);
const stopStatus=new Map(D.graph.routes.flatMap(r=>r.stops.map(t=>[r.id+'|'+t.stationId,t.status])));
const rideActive=(id,rid)=>active(S.get(id))&&stopStatus.get(rid+'|'+id)==='operational';
const segs=D.graph.segments.filter(e=>e.status==='operational'&&rideActive(e.from,e.routeId)&&rideActive(e.to,e.routeId));
// An operational track can pass an unopened stop, without permitting boarding or transfers there.
for(const r of D.graph.routes){let prev=null,pass=[];for(const stop of r.stops){const cur=stop.stationId;if(prev){const f=D.graph.segments.find(e=>e.routeId===r.id&&e.status==='operational'&&((e.from===prev&&e.to===cur)||(e.to===prev&&e.from===cur)));if(!f){pass=[]}else if(rideActive(prev,r.id)){pass=[prev]}else if(pass.length){pass.push(prev)}if(rideActive(cur,r.id)&&pass.length>1){segs.push({from:pass[0],to:cur,lineId:r.lineId,routeId:r.id,status:'operational',passThrough:pass.slice(1)})}}prev=cur}}
const adj=new Map(), stationLines=new Map(), stationRoutes=new Map();
for(const e of segs){for(const [a,b] of [[e.from,e.to],[e.to,e.from]]){if(!adj.has(a))adj.set(a,[]);adj.get(a).push({to:b,route:e.routeId,line:e.lineId,passThrough:e.passThrough?(a===e.from?e.passThrough:[...e.passThrough].reverse()):[]});if(!stationLines.has(a))stationLines.set(a,new Set());stationLines.get(a).add(e.lineId);if(!stationRoutes.has(a))stationRoutes.set(a,new Set());stationRoutes.get(a).add(e.routeId)}}
const compare=(a,b)=>a.names.fa.localeCompare(b.names.fa,'fa'), name=id=>S.get(id)?.names.fa||id, lineNum=id=>L.get(id)?.code||'?', color=id=>L.get(id)?.color||'#54655d';
const chip=id=>'<span class="chip" style="--c:'+color(id)+';--fg:'+(lineNum(id)==='4'||lineNum(id)==='3'?'#172b2b':'#fff')+'">'+fa(Number(lineNum(id)))+'</span>', chips=id=>[...(stationLines.get(id)||[])].sort().map(chip).join('');
function solve(a,b){if(!adj.has(a)||!adj.has(b))return null;if(a===b)return {path:[a],edges:[],changes:0,cost:0};const heap=[{id:a,r:'',cost:0,path:[a],edges:[],changes:0}],best=new Map();while(heap.length){heap.sort((x,y)=>x.cost-y.cost);const n=heap.shift();const k=n.id+'|'+n.r;if(best.has(k)&&best.get(k)<=n.cost)continue;best.set(k,n.cost);if(n.id===b)return n;for(const e of adj.get(n.id)||[]){const changed=n.r!==''&&n.r!==e.route;const cost=n.cost+1+(changed?4:0);const nk=e.to+'|'+e.route;if(!best.has(nk)||best.get(nk)>cost)heap.push({id:e.to,r:e.route,cost,path:[...n.path,e.to],edges:[...n.edges,e],changes:n.changes+Number(changed)})}}return null}
function hav(a,b){const rad=Math.PI/180,dlat=(b.lat-a.lat)*rad,dlon=(b.lng-a.lng)*rad;const h=Math.sin(dlat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dlon/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,h)))}
const validLocation=p=>Number.isFinite(p?.lat)&&Number.isFinite(p?.lng)&&Math.abs(p.lat)<=90&&Math.abs(p.lng)<=180;
const nearest=(p)=>!validLocation(p)?[]:stations.filter(s=>adj.has(s.id)&&validLocation(s.location)).map(s=>({s,d:hav(p,s.location)})).sort((a,b)=>a.d-b.d).slice(0,3);
function matches(q){return window.PlaceSearch.find(q,stations,{lang:'fa',area:typeof document==='undefined'?0:Number(document.getElementById('districtFilter')?.value||0),transportStops:window.TransportSearch?.stops||[]})}
window.MetroCore={solve,nearest,matches,S,adj,hav,rideActive};
if(typeof document!=='undefined'){
const $=id=>document.getElementById(id); const svg=$('map'), NS='http://www.w3.org/2000/svg';
const project=p=>({x:(p.lng-50.70)*1360,y:(35.99-p.lat)*1680});
const initial={x:(51.22-50.70)*1360-35,y:250,w:530,h:470};let view={...initial},filter='',route=null,selected=null,position=null;
const svgEl=(tag,attrs,parent)=>{let n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(parent)parent.append(n);return n};
function setView(){
 svg.setAttribute('viewBox',[view.x,view.y,view.w,view.h].join(' '));
 const box=svg.getBoundingClientRect(), k=Math.max(view.w/Math.max(1,box.width),view.h/Math.max(1,box.height));
 const points=[...document.querySelectorAll('.point')];points.forEach(el=>{el.setAttribute('r',(el.dataset.transfer==='true'?5.4:3.9)*k);el.setAttribute('stroke-width',1.8*k)});
 document.querySelectorAll('#tracks line').forEach(el=>el.setAttribute('stroke-width',(el.dataset.route==='true'?7:4.6)*k));
 const flag=$('hereFlag');if(flag&&position){const p=project(position);flag.setAttribute('transform','translate('+p.x+' '+p.y+') scale('+k+')')}
 document.querySelectorAll('#markers > circle').forEach((el,i)=>{el.setAttribute('r',(i===0?13:5.5)*k);if(i===1)el.setAttribute('stroke-width',2*k)});
 const labels=[...document.querySelectorAll('.nlabel')],placed=[];
 labels.sort((a,b)=>Number(b.dataset.priority||0)-Number(a.dataset.priority||0));
 const intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
 for(const el of labels){
  const px=Number(el.dataset.x),py=Number(el.dataset.y),focus=el.dataset.focus==='true';
  const isWithin=px>=view.x&&px<=view.x+view.w&&py>=view.y&&py<=view.y+view.h;
  if(!isWithin||((filter||route)&&!focus&&el.dataset.priority!=='3')||(!focus&&view.w>600&&el.dataset.priority==='0')){el.style.display='none';continue}
  el.style.display=''; el.setAttribute('font-size',(el.dataset.priority==='3'?13:focus?11:11.5)*k*(svg.getBoundingClientRect().width<480?.9:1)); el.setAttribute('stroke-width',2.4*k);
  const preferred=document.documentElement.dir==='rtl'?-1:1;
  let candidates=[[preferred*7,-7,preferred===-1?'end':'start'],[0,-11,'middle'],[0,17,'middle'],[-preferred*8,-7,preferred===-1?'start':'end'],[preferred*8,18,preferred===-1?'end':'start'],[-preferred*8,18,preferred===-1?'start':'end'],[0,-25,'middle'],[0,31,'middle'],[preferred*18,-24,preferred===-1?'end':'start'],[-preferred*18,31,preferred===-1?'start':'end']];
  let best=null,score=Infinity,box=null;
  for(const [dx,dy,anchor] of candidates){el.setAttribute('x',px+dx*k);el.setAttribute('y',py+dy*k);el.setAttribute('text-anchor',anchor);let bb=el.getBBox(),pad=2*k;let rect={x:bb.x-pad,y:bb.y-pad,w:bb.width+pad*2,h:bb.height+pad*2};
   let cost=placed.reduce((n,q)=>n+overlap(rect,q),0);let clip=Math.max(0,view.x-rect.x)+Math.max(0,view.y-rect.y)+Math.max(0,rect.x+rect.w-view.x-view.w)+Math.max(0,rect.y+rect.h-view.y-view.h);cost+=clip*40*k;
   if(cost<score){score=cost;best=[dx,dy,anchor];box=rect}if(cost===0)break;
  }
  if(!best||placed.some(q=>intersects(box,q))||box.x<view.x||box.y<view.y||box.x+box.w>view.x+view.w||box.y+box.h>view.y+view.h){el.style.display='none';continue}
  el.setAttribute('x',px+best[0]*k);el.setAttribute('y',py+best[1]*k);el.setAttribute('text-anchor',best[2]);placed.push(box);
 }

}
window.addEventListener('resize',()=>requestAnimationFrame(setView));
function zoom(f){const cx=view.x+view.w/2,cy=view.y+view.h/2;const w=Math.min(1700,Math.max(120,view.w*f)),h=view.h*w/view.w;view={x:cx-w/2,y:cy-h/2,w,h};setView()}
function focusPoint(p,scale=230){if(!validLocation(p))return;const a=project(p);view={x:a.x-scale/2,y:a.y-scale/2,w:scale,h:scale};setView()}
function fit(points){points=points.filter(validLocation);if(!points.length)return;let ps=points.map(project),xs=ps.map(p=>p.x),ys=ps.map(p=>p.y),minx=Math.min(...xs),maxx=Math.max(...xs),miny=Math.min(...ys),maxy=Math.max(...ys);let w=Math.max(160,maxx-minx+100),h=Math.max(145,maxy-miny+100);view={x:(minx+maxx-w)/2,y:(miny+maxy-h)/2,w,h};setView()}
function chooseStation(id){selected=id;$('maptip').innerHTML='<b>'+esc(name(id))+'</b> '+chips(id)+' <button class="small" id="setAsOrigin">مبدأ</button><button class="small" id="setAsDest">مقصد</button>';
$('setAsOrigin').onclick=()=>{$('origin').value=id;switchTab('route')};$('setAsDest').onclick=()=>{$('dest').value=id;switchTab('route')};renderMap()}
function renderMap(){const t=$('tracks'),n=$('stations'),m=$('markers'),g=$('grid');t.replaceChildren();n.replaceChildren();m.replaceChildren();g.replaceChildren();for(let x=0;x<1600;x+=60)svgEl('path',{d:'M'+x+' 0V1050',stroke:'#dfe8df','stroke-width':0.8},g);for(let y=0;y<1100;y+=60)svgEl('path',{d:'M0 '+y+'H1650',stroke:'#dfe8df','stroke-width':0.8},g);
const routeEdges=new Set();for(const [i,e] of (route?.edges||[]).entries()){const sequence=[route.path[i],...e.passThrough,e.to];for(let j=1;j<sequence.length;j++)routeEdges.add([sequence[j-1],sequence[j]].sort().join('|')+'|'+e.route)}const routeStations=new Set(route?.path||[]);const nearIds=new Set(position?nearest(position).map(v=>v.s.id):[]);
for(const e of D.graph.segments){let a=S.get(e.from),b=S.get(e.to);if(!validLocation(a?.location)||!validLocation(b?.location))continue;let p=project(a.location),q=project(b.location),inRoute=routeEdges.has([e.from,e.to].sort().join('|')+'|'+e.routeId),oper=e.status==='operational';let opacity=route?(inRoute?1:.18):(filter&&e.lineId!==filter?.16:1);svgEl('line',{x1:p.x,y1:p.y,x2:q.x,y2:q.y,stroke:color(e.lineId),'stroke-width':inRoute?8:4.7,'data-route':String(inRoute),'stroke-linecap':'round','stroke-opacity':oper?opacity:.25,'stroke-dasharray':oper?'':'6 5'},t)}
for(const s of D.stations){if(!validLocation(s.location))continue;if(!stationLines.has(s.id)&&!active(s))continue;let p=project(s.location),lines=[...(stationLines.get(s.id)||[])],check=active(s),dim=route?(!routeStations.has(s.id)):filter&&!lines.includes(filter),focus=route?routeStations.has(s.id):!!filter&&lines.includes(filter),important=focus||lines.length>1||s.id===selected||routeStations.has(s.id)||['تجریش','فرهنگ‌سرا','قائم','آزادگان','کهریزک','گلشهر','پرند','میدان کتاب','ورزشگاه تختی','کوهسار'].includes(s.names.fa);if(!check)continue;let circle=svgEl('circle',{cx:p.x,cy:p.y,r:4,fill:s.id===selected?'#172b2b':'#fff',stroke:lines.length>1?'#182e28':color(lines[0]),'stroke-width':2,opacity:dim?.24:1,class:'point',tabindex:dim?-1:0,'aria-label':s.names.fa+' '+lines.map(l=>'خط '+lineNum(l)).join(' '),role:'button','data-transfer':String(lines.length>1)},n);svgEl('title',{},circle).textContent=s.names.fa;circle.onclick=e=>{e.stopPropagation();if(!wasDragged())chooseStation(s.id)};circle.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();chooseStation(s.id)}};let label=svgEl('text',{x:p.x+6,y:p.y-5,'font-size':9,class:'nlabel','data-important':String(important),'data-focus':String(focus),'data-station-id':s.id,'data-x':p.x,'data-y':p.y,'data-priority':String(s.id===selected||routeStations.has(s.id)||nearIds.has(s.id)?3:focus?2.5:important?2:0),opacity:dim?.36:1,direction:'rtl','text-anchor':'end'},n);label.textContent=s.names.fa}
if(position){
 const p=project(position),gps=position.type==='gps',colour=gps?'#008654':'#216ce2';
 svgEl('circle',{cx:p.x,cy:p.y,r:14,fill:colour,'fill-opacity':'.18'},m);
 svgEl('circle',{cx:p.x,cy:p.y,r:5,fill:colour,stroke:'#fff','stroke-width':2},m);
 if(gps){
   const flag=svgEl('g',{id:'hereFlag',transform:'translate('+p.x+' '+p.y+')','pointer-events':'none'},m);
   svgEl('ellipse',{cx:0,cy:0,rx:8,ry:3,fill:'none',stroke:'#c51230','stroke-width':2.5},flag);
   svgEl('path',{d:'M0 -2C-7 -14 -29 -28 -29 -46A29 29 0 1 1 29 -46C29 -28 7 -14 0 -2Z',fill:'#c51230',stroke:'white','stroke-width':1.6},flag);
   svgEl('circle',{cx:0,cy:-46,r:23,fill:'white'},flag);
   for(const [i,label] of (LANG==='fa'?['شما','اینجا','هستید']:['You are','here']).entries()){
     svgEl('text',{x:0,y:(LANG==='fa'?-56+i*11:-48+i*13),fill:'#97112b','font-size':11,'font-weight':800,'text-anchor':'middle'},flag).textContent=label;
   }
 }
}

setView()}
let metroView='map';
function switchTab(which){if(!['map','near','route','stations','essential'].includes(which))which='map';const essential=which==='essential',routeTab=which==='route',mapTab=!essential&&!routeTab;if(mapTab)metroView=which;for(const k of ['near','route','stations']){$('tab'+k).setAttribute('aria-pressed',String(k===which));$(k+'Panel').classList.toggle('hidden',k!==which&&!(which==='map'&&k==='route'))}$('tabmap').setAttribute('aria-pressed',String(mapTab));$('tabmapview').setAttribute('aria-pressed',String(which==='map'));$('tabessential').setAttribute('aria-pressed',String(essential));$('essentialPanel').hidden=!essential;$('metroViewTools').hidden=!mapTab;$('appLayout').hidden=essential;$('journey').hidden=essential;$('appLayout').classList.toggle('map-mode',which==='map');if(!essential)requestAnimationFrame(setView)}
$('tabmap').onclick=()=>switchTab(metroView);$('tabmapview').onclick=()=>switchTab('map');for(const k of ['near','route','stations','essential'])$('tab'+k).onclick=()=>switchTab(k);

const LANG='fa';
function displayNearby(p,title,description){const mode=$('nearTransport').value;if(mode!=='metro'){window.TransportSearch.renderNearest($('nearResult'),p,title,description,mode,LANG);return}position=p;route=null;filter='';showFilter();const top=nearest(p);if(!top.length){$("nearResult").textContent=LANG==="fa"?"مختصات معتبری پیدا نشد.":"No valid locations.";return}$('nearResult').innerHTML='<b>'+esc(title)+'</b><p class="hint">'+esc(description)+'</p>'+top.map(({s,d},i)=>'<div class="nearcard"><div><h3>'+fa(i+1)+'. '+esc(s.names.fa)+' '+chips(s.id)+'</h3><p>'+ (d<1?fa(Math.round(d*1000))+' متر':fa(d)+' کیلومتر')+' فاصلهٔ مستقیم</p></div><button data-near="'+esc(s.id)+'">انتخاب مبدأ</button></div>').join('');$('nearResult').querySelectorAll('[data-near]').forEach(b=>b.onclick=()=>{$('origin').value=b.dataset.near;chooseStation(b.dataset.near);switchTab('route');$('origin').focus()});renderMap();fit([p,...top.map(x=>x.s.location)]);if(top[0].d>15)$('nearResult').insertAdjacentHTML('beforeend','<p class="hint">موقعیت شما از شبکهٔ مترو تهران فاصله دارد.</p>')}
document.addEventListener('triplocation',e=>{
 position=e.detail;
 renderMap();
 if(position)fit([position,...nearest(position).map(x=>x.s.location)]);
});
const nearby=bindNearby({lang:LANG,matches,nearest,hav,display:displayNearby,
  reset:()=>{if(position){position=null;renderMap()}}});
const showNearest=nearby.show;
window.PlaceSearch.init({lang:'fa',stations,transportStops:()=>window.TransportSearch.stops});
const options='<option value="">انتخاب ایستگاه</option>'+stations.filter(s=>adj.has(s.id)).sort(compare).map(s=>'<option value="'+esc(s.id)+'">'+esc(s.names.fa)+'</option>').join('');$('origin').innerHTML=options;$('dest').innerHTML=options;
$('swap').onclick=()=>{let a=$('origin').value;$('origin').value=$('dest').value;$('dest').value=a;if($('origin').value&&$('dest').value)calc()};
function calc(){let a=$('origin').value,b=$('dest').value;if(!a||!b){$('routeResult').textContent='اول هر دو ایستگاه را انتخاب کن.';return}const result=solve(a,b);if(!result){$('routeResult').textContent='مسیر متصل در نسخهٔ داده موجود نیست.';return}route=result;filter='';position=null;showFilter();if(a===b){$('routeResult').textContent='مبدأ و مقصد یکی هستند.';renderMap();focusPoint(S.get(a).location);return}let legs=[];result.edges.forEach((e,i)=>{let last=legs[legs.length-1];if(!last||last.route!==e.route){last={route:e.route,line:e.line,ids:[result.path[i]],n:0};legs.push(last)}last.ids.push(e.to);last.n++});$('routeResult').innerHTML='<div class="summary"><div class="metric"><b>'+fa(result.edges.length)+'</b><span>فاصلهٔ ایستگاهی</span></div><div class="metric"><b>'+fa(result.changes)+'</b><span>تعویض مسیر</span></div></div>'+legs.map((l,i)=>{const s=R.get(l.route).stops.map(x=>x.stationId).filter(id=>rideActive(id,l.route)),idx=s.indexOf(l.ids[0]),idx2=s.indexOf(l.ids[1]),end=idx2>idx?s[s.length-1]:s[0];return '<article class="leg" style="--c:'+color(l.line)+'"><b>'+chip(l.line)+' خط '+fa(Number(lineNum(l.line)))+' به‌سمت '+esc(name(end))+'</b><p>'+esc(name(l.ids[0]))+' تا '+esc(name(l.ids.at(-1)))+' • '+fa(l.n)+' ایستگاه</p>'+(i<legs.length-1?'<p>اینجا قطار یا شاخه را عوض کن.</p>':'')+'</article>'}).join('')+'<p class="hint">مسیر با در نظر گرفتن تعداد ایستگاه و جریمهٔ تعویض محاسبه شده؛ زمان حرکت واقعی یا مسیر پیادهٔ داخل ایستگاه را شامل نمی‌شود.</p>';renderMap();fit(result.path.map(id=>S.get(id).location))};$('calc').onclick=calc;
function showLineSequence(){const box=$('lineSequence');if(!box)return;if(!filter){box.hidden=true;box.replaceChildren();return}const routes=D.graph.routes.filter(r=>r.lineId===filter);box.hidden=false;box.innerHTML='<h3>ترتیب کامل ایستگاه‌های خط '+fa(Number(lineNum(filter)))+'</h3><p class="hint">ایستگاه‌ها به ترتیب مسیر؛ نقاط در دست ساخت برای سوار شدن فعال نیستند.</p>'+routes.map(r=>{const stops=r.stops.filter(t=>S.has(t.stationId));let first=stops.find(t=>rideActive(t.stationId,r.id)),last=[...stops].reverse().find(t=>rideActive(t.stationId,r.id));return '<section class="line-sequence-route"><h4>'+esc(name(first?.stationId||stops[0].stationId))+' ↔ '+esc(name(last?.stationId||stops.at(-1).stationId))+'</h4><ol>'+stops.map(t=>'<li class="'+(rideActive(t.stationId,r.id)?'':'future-stop')+'"><button data-seq="'+esc(t.stationId)+'" '+(rideActive(t.stationId,r.id)?'':'disabled')+'>'+esc(name(t.stationId))+'</button>'+(rideActive(t.stationId,r.id)?'':' <small>غیرفعال / در دست ساخت</small>')+'</li>').join('')+'</ol></section>'}).join('');box.querySelectorAll('[data-seq]:not([disabled])').forEach(b=>b.onclick=()=>{chooseStation(b.dataset.seq);focusPoint(S.get(b.dataset.seq).location)});}
function showFilter(){showLineSequence();$('linebar').innerHTML='<button data-line="" '+(!filter?'class="active"':'')+'>همه</button>'+D.lines.map(l=>'<button data-line="'+l.id+'" '+(filter===l.id?'class="active"':'')+'><i class="dot" style="--c:'+l.color+'"></i> خط '+fa(Number(l.code))+'</button>').join('');$('linebar').querySelectorAll('[data-line]').forEach(b=>b.onclick=()=>{filter=b.dataset.line;route=null;showFilter();renderMap();list();if(filter)fit(stations.filter(s=>stationLines.get(s.id)?.has(filter)).map(s=>s.location))})}
function list(){const mode=$('stationTransport').value;const status=$('transportListStatus');if(mode!=='metro'){return window.TransportSearch.renderList($('stationList'),status,$('stationSearch').value,mode,LANG,s=>{if(!s)return;$('nearTransport').value=mode;refreshNearMode();switchTab('near');showNearest(s,window.TransportSearch.label(s,LANG),window.TransportSearch.typeName(s,LANG));})}status.textContent=LANG==='en'?stations.length+' active metro stations in this dataset':fa(stations.length)+' ایستگاه مترو فعال در دادهٔ این نسخه';const q=$('stationSearch').value; $('stationList').innerHTML=stations.filter(s=>(!filter||stationLines.get(s.id)?.has(filter))&&(!q||window.PlaceSearch.stationMatches(q,s))).sort(compare).map(s=>'<button class="stationrow" data-id="'+esc(s.id)+'"><span>'+esc(s.names.fa)+'</span><span>'+chips(s.id)+'</span></button>').join('')||'<p class="hint">نتیجه‌ای نیست.</p>';$('stationList').querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{chooseStation(b.dataset.id);focusPoint(S.get(b.dataset.id).location)})};$('stationSearch').oninput=list;
function refreshNearMode(){const mode=$('nearTransport').value;const status=$('nearTransportStatus');status.textContent=mode==='metro'?(LANG==='en'?stations.length+' active metro stations in this dataset':fa(stations.length)+' ایستگاه مترو فعال در دادهٔ این نسخه'):window.TransportSearch.scope(mode,LANG);}
$('nearTransport').onchange=()=>{refreshNearMode();nearby.refresh()};
$('stationTransport').onchange=()=>{list()};
refreshNearMode();

$('zoomIn').onclick=()=>zoom(.75);$('zoomOut').onclick=()=>zoom(1.33);$('center').onclick=()=>{view={...initial};setView()};$('fullmap').onclick=()=>fit(stations.map(s=>s.location).filter(validLocation));svg.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?.85:1.18)},{passive:false});
const wasDragged=bindMetroGestures(svg,()=>view,setView);
$('mapcount').textContent=fa(stations.length)+' ایستگاه فعال در دادهٔ این نسخه؛ '+fa(D.lines.length)+' خط · ممیزی ۵ دی ۱۴۰۵';$('neighSource').innerHTML=' نام ۲۲ منطقه و ۳۶۹ محله از <a href="https://github.com/sadegh-khan/tehran-map-geojson" target="_blank" rel="noopener">مرجع مرز محله‌های تهران</a>؛ معابر از دادهٔ <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> (دریافت از <a href="https://download.geofabrik.de/asia/iran.html" target="_blank" rel="noopener">Geofabrik</a>، ۲۶ دسامبر ۲۰۲۶)، <a href="ROAD-DATA-SOURCES.txt">منابع و مجوز</a>. فاصله‌ها مستقیم و حدودی‌اند؛ نام‌های تکراری به تفکیک منطقه نمایش داده می‌شوند.';showFilter();list();renderMap();let initialTab='map';try{const pref=localStorage.getItem('tehran-metro-start-tab');if(['map','near','route','stations'].includes(pref))initialTab=pref}catch{}switchTab(initialTab);
const languageLink=document.querySelector('.lang-switch');
if(languageLink)languageLink.addEventListener('click',()=>{try{sessionStorage.setItem('metro-language-state',JSON.stringify({origin:$('origin').value,dest:$('dest').value,query:$('neighborhood').value,nearType:$('nearTransport').value,stationType:$('stationTransport').value,tab:$('tabessential').getAttribute('aria-pressed')==='true'?'essential':$('tabroute').getAttribute('aria-pressed')==='true'?'route':metroView,route:!!route,selected,filter,view:position?initial:view,position:null}));}catch(e){}});
try{let st=JSON.parse(sessionStorage.getItem('metro-language-state')||'null');sessionStorage.removeItem('metro-language-state');if(st){$('origin').value=st.origin||'';$('dest').value=st.dest||'';$('neighborhood').value=st.query||'';$('nearTransport').value=['metro','bus','taxi'].includes(st.nearType)?st.nearType:'metro';$('stationTransport').value=['metro','bus','taxi'].includes(st.stationType)?st.stationType:'metro';refreshNearMode();switchTab(st.tab||'map');if(st.route&&st.origin&&st.dest)calc();else{filter=st.filter||'';if(st.selected&&S.has(st.selected))chooseStation(st.selected);showFilter();list();view=st.view||view;renderMap();}}}catch(e){}
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
