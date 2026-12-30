(() => {
  const en=document.documentElement.lang==='en';
  const tr=(fa,eng)=>en?eng:fa;
  const {hav,nearest,adj,S}=window.MetroCore;
  const byId=new Map(TransportSearch.stops.map(s=>[s.id,s]));
  const lines=(Array.isArray(window.busLines)?window.busLines:[]).filter(row=>Array.isArray(row)&&Array.isArray(row[4])&&row[4].every(t=>Array.isArray(t)&&typeof t[0]==="string")).map(([id,ref,to,brt,list])=>({
    id,ref,to,brt,stops:list.map(([key,m])=>({
      s:byId.get(key.replace(/[ex]$/,'')),m,
      board:!key.endsWith('x'),exit:!key.endsWith('e')
    }))
  })).filter(line=>line.stops.every(t=>t.s&&Number.isFinite(t.m)));
  const el=id=>document.getElementById(id);
  const mode=el('tripMode'), result=el('tripResult');
  const chosen=[null,null];
  const inputs=[el('tripFrom'),el('tripTo')];
  const stations=[...adj.keys()].map(id=>S.get(id)).filter(s=>Number.isFinite(s?.location?.lat)&&Number.isFinite(s?.location?.lng));
  const stationName=s=>s.names[en?'en':'fa'];
  const stopName=s=>TransportSearch.label(s,en?'en':'fa');
  const metres=d=>Math.round(d*1000).toLocaleString(en?'en':'fa')+tr(' متر',' m');
  const clear=()=>{result.replaceChildren();el('routeResult').replaceChildren()};
  function add(parent,tag,text){
    const node=document.createElement(tag);
    node.textContent=text;parent.append(node);return node;
  }
  inputs.forEach((input,i)=>{
    const list=el(input.id+'List');
    function suggest(){
      list.replaceChildren();
      const q=input.value.trim();
      if(!q||chosen[i]?.label===input.value)return;
      const hits=PlaceSearch.find(q,stations,{lang:en?'en':'fa',transportStops:TransportSearch.stops,limit:8});
      const key=PlaceSearch.norm(q);
      if(key.length>=3){
        const station=stations.find(s=>PlaceSearch.norm(stationName(s)).startsWith(key));
        if(station&&!hits.some(h=>h.type==='station'&&h.name===station.names.fa)){
          hits.unshift({...station.location,type:'station',label:stationName(station),kind:tr('ایستگاه مترو','Metro station')});
        }
      }
      if(!hits.length)add(list,'p',tr('نام دیگری را امتحان کن.','Try a different name.'));
      for(const hit of hits){
        const b=add(list,'button',hit.label+' · '+hit.kind);
        b.type='button';
        b.onclick=()=>accept(i,hit);
      }
    }
    input.oninput=()=>{request++;gps.disabled=false;status.textContent="";clear();suggest()};
    input.onfocus=suggest;
    (window.ROAD_INDEX_READY||Promise.resolve()).then(()=>{if(input.value.trim()&&!chosen[i]&&document.activeElement===input)suggest()});
    input.setAttribute('aria-controls',list.id);
    list.setAttribute('aria-live','polite');
    input.onkeydown=e=>{
      if(e.key==='Escape')list.replaceChildren();
      if(e.key==='ArrowDown'){e.preventDefault();list.querySelector('button')?.focus()}
      if(e.key==='Enter'){e.preventDefault();list.querySelector('button')?.click()}
    };
    input.closest('.places').addEventListener('focusout',e=>{
      if(!input.closest('.places').contains(e.relatedTarget))setTimeout(()=>{
        if(!input.closest('.places').contains(document.activeElement))list.replaceChildren();
      },150);
    });
  });
  const hero=el('journey'),gps=el('locateTrip'),status=el('locStatus');
  let step=0,request=0;
  function centre(){
    const svg=el('previewNetwork');
    const point=chosen[step===2?1:0];
    const id=point?nearest(point)[0]?.s.id:'tehran:station:teatr-e-shahr';
    const dot=svg.querySelector('[data-stop="'+id+'"]');
    const flag=el('nearFlag'),personal=hero.classList.contains('personal');
    const device=point?.type==='gps';
    flag.hidden=!device||personal||!dot;
    hero.classList.toggle('located',device&&!personal&&!!dot);
    hero.classList.toggle('originPoint',!!point&&step!==2&&!personal&&!!dot);
    hero.classList.toggle('noPoint',!dot||!point);
    if(device&&id){
      const info=tr('نزدیک‌ترین ایستگاه به شما','Nearest station to you')+' · '+stationName(S.get(id))+' · '+metres(nearest(point)[0].d)+tr(' مستقیم',' straight line');
      flag.textContent=info;
      status.textContent=personal||!dot?info+tr(' · تصویر شخصی مختصات ندارد.',' · This image has no coordinates.'):tr('نشان روی ایستگاه است.','Marker shows the station.');
      const link=add(status,'a',tr(' موقعیت گوشی روی نقشهٔ جغرافیایی ↓',' Device location on geographic map ↓'));
      link.href='#interactiveMap';
    }
    if(!dot)return;
    const w=svg.clientWidth,h=svg.clientHeight;
    if(!w||!h)return;
    const unit=w>800?1.92:1.75;
    svg.setAttribute('viewBox',[dot.cx.baseVal.value-w*unit/2,dot.cy.baseVal.value-h*unit/2,w*unit,h*unit].join(' '));
    el('refMapTitle').title=tr('نزدیک‌ترین ایستگاه به نقطهٔ انتخابی','Nearest metro station');
    if(point&&!device)status.textContent=personal?stationName(S.get(id))+tr(' · ایستگاه نزدیک',' · Nearest station'):tr('نشان روی ایستگاه نزدیک به ','Marker at station near ')+(step===2?tr('مقصد','destination'):tr('مبدأ','origin'))+' · '+stationName(S.get(id));
  }
  function render(n,focus=false){
    step=n;request++;gps.disabled=false;status.textContent='';
    hero.classList.toggle('destination',n!==0);
    el('askFrom').hidden=n!==0;el('askTo').hidden=n!==1;
    el('travelOptions').hidden=n!==2;
    gps.hidden=n!==0;
    el('editFrom').hidden=n===0;el('editTo').hidden=n!==2;
    el('editFrom').querySelector('b').textContent=chosen[0]?.label||'';
    el('editTo').querySelector('b').textContent=chosen[1]?.label||'';
    if(n===1&&chosen[0]?.type==='gps')document.dispatchEvent(new CustomEvent('triplocation',{detail:chosen[0]}));
    centre();
    if(n===2){
      if(el('routePanel').classList.contains('hidden')&&!el('appLayout').classList.contains('map-mode'))el('tabroute').click();
      el('tripGo').click();
    }
    else if(focus){inputs[n].focus();inputs[n].select()}
  }
  function accept(i,place){
    request++;
    chosen[i]=place;
    if(!i&&place.type!=='gps')document.dispatchEvent(new CustomEvent('triplocation',{detail:null}));inputs[i].value=place.label;
    el(inputs[i].id+'List').replaceChildren();
    if(!i){chosen[1]=null;inputs[1].value='';el('tripToList').replaceChildren()}
    clear();
    history.pushState({tripStep:i+1},'',location.href);
    render(i+1,i===0);
    if(i===1)el('editTo').scrollIntoView({block:'start'});
  }
  function edit(n){
    if(history.state?.tripStep===step)history.go(n-step);
    else render(n,true);
  }
  el('editFrom').onclick=()=>edit(0);
  el('editTo').onclick=()=>edit(1);
  window.addEventListener('popstate',e=>{
    if(el('refMapDialog').open||e.state?.metroMap)return;
    const n=e.state?.tripStep||0;
    if(n===step)return;
    clear();render(n===2&&chosen[1]?2:n&&chosen[0]?1:0);
    hero.scrollIntoView({block:'nearest'});
  });
  gps.onclick=()=>{
    const key=++request;
    status.textContent=tr('در حال دریافت موقعیت…','Locating…');
    gps.disabled=true;
    function failed(){
      if(key!==request)return;
      gps.disabled=false;
      status.textContent=tr('موقعیت دریافت نشد. نام مبدأ را تایپ کنید.','Location unavailable. Type your starting point.');
    }
    if(!navigator.geolocation)return failed();
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(key!==request)return;
      const place={type:"gps",lat:coords.latitude,lng:coords.longitude,label:tr('موقعیت من','My location')};
      if(!nearest(place).length||nearest(place)[0].d>40)return failed();
      accept(0,place);
    },failed,{timeout:9000,enableHighAccuracy:true,maximumAge:0});
  };
  document.addEventListener('mapstylechange',centre);
  new ResizeObserver(centre).observe(el('referenceMapOpen'));
  render(0);
  for(const name of ['map','route','stations','near']){
    el('tab'+name).addEventListener('click',()=>{
      if(name==='map'||name==='route')hero.scrollIntoView({block:'start'});
      else el(name+'Panel').scrollIntoView({block:'start'});
    });
  }
  mode.onchange=()=>el('tripGo').click();
  for(const id of ['origin','dest','calc','swap']){
    el(id).addEventListener(id==='origin'||id==='dest'?'change':'click',e=>{
      if(e.isTrusted)result.replaceChildren();
    });
  }
  el('tripSwap').onclick=()=>{
    chosen.reverse();
    const a=inputs[0].value;
    inputs[0].value=inputs[1].value;inputs[1].value=a;
    clear();render(2);
  };
  // Enumerate directed rides from each end. Only connect two different
  // lines when the transfer is within a short straight-line walk.
  function roadTrips(a,b){
    const starts=[],ends=[];
    const best=new Map();
    function offer(legs,walk,ride){
      const score=walk+ride/4500+(legs.length-1)*.65;
      const kind=legs.some(l=>l.line.brt!==legs[0].line.brt)?'both':legs[0].line.brt?'brt':'bus';
      if(!best.has(kind)||score<best.get(kind).score)best.set(kind,{legs,score});
    }
    for(const line of lines){
      const stops=line.stops;
      const from=stops.map(t=>hav(a,t.s)),to=stops.map(t=>hav(b,t.s));
      for(let i=0;i<stops.length;i++)for(let j=i+1;j<stops.length;j++){
        const u=stops[i],v=stops[j];
        if(!u.board||!v.exit||from[i]>1.5&&to[j]>1.5)continue;
        const leg={line,i,j,u:u.s,v:v.s,d:v.m-u.m};
        if(from[i]<=1.5&&to[j]<=1.5)offer([leg],from[i]+to[j],leg.d);
        if(from[i]<=1.5)starts.push({...leg,walk:from[i]});
        if(to[j]<=1.5)ends.push({...leg,walk:to[j]});
      }
    }
    for(const x of starts)for(const y of ends){
      if(x.line.ref===y.line.ref||Math.abs(x.v.lat-y.u.lat)>.004)continue;
      const walk=hav(x.v,y.u);
      if(walk<=.35)offer([x,y],x.walk+y.walk+walk,x.d+y.d);
    }
    return best;
  }
  const separator=tr(' ← ',' → ');
  const data=window.METRO_DATA;
  const routeById=new Map(data.graph.routes.map(r=>[r.id,r]));
  const lineById=new Map(data.lines.map(l=>[l.id,l]));
  const fmt=n=>n.toLocaleString(en?'en':'fa');
  function metroLegs(path){
    const legs=[];
    path.edges.forEach((edge,i)=>{
      let leg=legs.at(-1);
      if(leg?.route!==edge.route){
        const ids=routeById.get(edge.route).stops.map(t=>t.stationId)
          .filter(id=>MetroCore.rideActive(id,edge.route));
        const end=ids.indexOf(edge.to)>ids.indexOf(path.path[i])?ids.at(-1):ids[0];
        const line=lineById.get(edge.line);
        leg={route:edge.route,colour:line.color,code:tr('خط ','Line ')+fmt(Number(line.code)),
          toward:stationName(S.get(end)),names:[stationName(S.get(path.path[i]))]};
        legs.push(leg);
      }
      leg.names.push(stationName(S.get(edge.to)));
    });
    return legs;
  }
  function foot(card,a,b,to){
    if(!a||!b||hav(a,b)<.005)return;
    add(card,'p',tr('پیاده تا ','Walk to ')+to+' · '+metres(hav(a,b))+tr(' فاصلهٔ مستقیم',' straight line')).className='foot';
  }
  function ride(card,leg,index){
    const {names,code,toward,colour}=leg;
    if(index)add(card,'p',tr('تعویض در ','Change at ')+names[0]+tr(' برای ',' for ')+code).className='transfer';
    const block=add(card,'div','');
    block.className='ride';
    block.style.setProperty('--line',colour);
    add(block,'strong',code+tr(' به سمت ',' toward ')+toward);
    add(block,'p',tr('سوار شوید در ','Board at ')+names[0]+tr('، پیاده شوید در ',' · Get off at ')+names.at(-1));
    if(names.length>2)add(block,'div',(leg.route?tr('ایستگاه‌های بین راه','Intermediate stations'):tr('توقف‌های ثبت‌شدهٔ بین راه','Mapped intermediate stops'))+' · '+names.slice(1,-1).join(separator)).className='via';
  }
  function roadLeg({line,i,j}){
    return {code:(line.brt?tr('تندرو ','BRT '):tr('اتوبوس ','Bus '))+line.ref,
      toward:line.to,colour:line.brt?'#ac4159':'#236b9b',
      names:line.stops.slice(i,j+1).map(t=>stopName(t.s))};
  }
  function show(plan,index,a,b){
    const card=add(result,'article','');
    card.className='itinerary';card.dataset.mode=plan.kind;
    const title=add(card,'h3',plan.title);
    if(!index)add(title,'span',plan.kind===mode.value?tr('انتخاب شما','Selected'):tr('پیشنهاد','Suggested'));
    let last=a;
    plan.legs.forEach((leg,i)=>{
      foot(card,last,leg.u,leg.names[0]);
      ride(card,leg,i);
      last=leg.v;
    });
    foot(card,last,b,b.label);
  }
  el('tripGo').onclick=()=>{
    clear();
    const [a,b]=chosen;
    if(!a||!b)return;
    if(hav(a,b)<.03){add(result,'p',tr('دو نقطه تقریباً یکسان‌اند.','These points are almost identical.'));return}
    const x=nearest(a)[0]?.s,y=nearest(b)[0]?.s;
    if(!x||!y){add(result,'p',tr('مختصات معتبر در دسترس نیست.','No valid coordinates available.'));return}
    if(!lines.length)add(result,'p',tr('دادهٔ خطوط اتوبوس در دسترس نیست.','Bus routes unavailable.'));
    const path=MetroCore.solve(x.id,y.id);
    const plans=[];
    if(path?.edges.length){
      const legs=metroLegs(path);
      let start=0;
      for(const leg of legs){
        leg.u=S.get(path.path[start]).location;
        start+=leg.names.length-1;
        leg.v=S.get(path.path[start]).location;
      }
      const title=tr('مترو','Metro')+' · '+(legs.length===1?tr('مستقیم','Direct'):fmt(legs.length-1)+tr(' تعویض',' transfer(s)'));
      plans.push({kind:'metro',title,legs,score:hav(a,x.location)+hav(b,y.location)+path.cost*.17});
    }
    const titles={bus:tr('اتوبوس','Bus'),brt:tr('تندرو','BRT'),both:tr('اتوبوس و تندرو','Bus + BRT')};
    for(const [kind,road] of roadTrips(a,b)){
      plans.push({kind,title:titles[kind],score:road.score,
        legs:road.legs.map(leg=>({...roadLeg(leg),u:leg.u,v:leg.v}))});
    }
    // Scores are only used for ordering. They are not travel times.
    const preferred=mode.value;
    plans.sort((u,v)=>Number(v.kind===preferred)-Number(u.kind===preferred)||u.score-v.score);
    if(!plans.length||preferred!=='auto'&&plans[0].kind!==preferred){
      add(result,'p',x.id===y.id&&preferred==='metro'?
        tr('نزدیک‌ترین ایستگاه هر دو مکان یکی است. ','Both places share the nearest station. ')+stationName(x):
        tr('در داده‌های موجود برای این شیوه مسیری پیدا نشد.','No trip found for this mode in the available data.'));
    }
    if(!plans.length)return;
    add(result,'small',tr('فاصله‌ها مستقیم و تقریبی‌اند. مسیر پیاده و زمان حرکت قطعی نیست.','Distances are approximate straight lines. Walking directions and live times are unavailable.'));
    for(const [index,plan] of plans.entries()){
      if(index===1)add(result,'h4',tr('گزینه‌های دیگر','Other options'));
      show(plan,index,a,b);
    }
    if(plans[0].kind==='metro'){
      el('origin').value=x.id;el('dest').value=y.id;
      el('calc').click();
      el('routeResult').replaceChildren();
    }
  };
})();
