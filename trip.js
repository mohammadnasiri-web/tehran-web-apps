(() => {
  const en=document.documentElement.lang==='en';
  const tr=(fa,eng)=>en?eng:fa;
  const {hav,nearest,adj,S}=window.MetroCore;
  const byId=new Map(TransportSearch.stops.map(s=>[s.id,s]));
  const lines=window.busLines.map(([id,ref,to,brt,list])=>({
    id,ref,to,brt,stops:list.map(([key,m])=>({
      s:byId.get(key.replace(/[ex]$/,'')),m,
      board:!key.endsWith('x'),exit:!key.endsWith('e')
    }))
  }));
  const el=id=>document.getElementById(id);
  const mode=el('tripMode'), result=el('tripResult');
  const chosen=[null,null];
  const inputs=[el('tripFrom'),el('tripTo')];
  const stations=[...adj.keys()].map(id=>S.get(id));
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
    const svg=el('referenceMapOpen').querySelector('svg');
    const point=chosen[step===2?1:0];
    const id=point?nearest(point)[0].s.id:'tehran:station:teatr-e-shahr';
    const dot=svg.querySelector('[data-stop="'+id+'"]');
    if(!dot)return;
    const w=svg.clientWidth,h=svg.clientHeight;
    if(!w||!h)return;
    const unit=w>800?1.92:1.75;
    svg.setAttribute('viewBox',[dot.cx.baseVal.value-w*unit/2,dot.cy.baseVal.value-h*unit/2,w*unit,h*unit].join(' '));
    el('refMapTitle').title=tr('نزدیک‌ترین ایستگاه به نقطهٔ انتخابی','Nearest metro station');
    if(point)status.textContent=tr('نشان روی ایستگاه نزدیک به ','Marker at station near ')+(step===2?tr('مقصد','destination'):tr('مبدأ','origin'))+' · '+stationName(S.get(id));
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
    centre();
    if(n===2){
      if(el('routePanel').classList.contains('hidden')&&!el('appLayout').classList.contains('map-mode'))el('tabroute').click();
      el('tripGo').click();
    }
    else if(focus){inputs[n].focus();inputs[n].select()}
  }
  function accept(i,place){
    request++;
    chosen[i]=place;inputs[i].value=place.label;
    el(inputs[i].id+'List').replaceChildren();
    if(!i){chosen[1]=null;inputs[1].value='';el('tripToList').replaceChildren()}
    clear();
    history.pushState({tripStep:i+1},'',location.href);
    render(i+1,i===0);
    if(i===1)el('editTo').scrollIntoView({block:'center'});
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
      const place={lat:coords.latitude,lng:coords.longitude,label:tr('موقعیت من','My location')};
      if(nearest(place)[0].d>40)return failed();
      accept(0,place);
    },failed,{timeout:9000,maximumAge:60000});
  };
  new ResizeObserver(centre).observe(el('referenceMapOpen'));
  render(0);
  for(const name of ['map','route','stations','near']){
    el('tab'+name).addEventListener('click',()=>{
      if(name==='map'||name==='route')hero.scrollIntoView({block:'start'});
      else el(name+'Panel').scrollIntoView({block:'nearest'});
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
  function roadTrip(a,b,kind){
    const starts=[],ends=[];
    let best=null;
    function offer(legs,walk,ride){
      const score=walk+ride/4500+(legs.length-1)*.65;
      if(!best||score<best.score)best={legs,score};
    }
    for(const line of lines){
      if(kind==='brt'&&!line.brt||kind==='bus'&&line.brt)continue;
      const stops=line.stops;
      const from=stops.map(t=>hav(a,t.s)),to=stops.map(t=>hav(b,t.s));
      for(let i=0;i<stops.length;i++)for(let j=i+1;j<stops.length;j++){
        const u=stops[i],v=stops[j];
        if(!u.board||!v.exit||from[i]>1.5&&to[j]>1.5)continue;
        const leg={line,u:u.s,v:v.s,d:v.m-u.m};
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
  function walk(a,b,to){
    if(hav(a,b)<.005)return;
    add(result,'p',tr('پیاده تا ','Walk to ')+to+' · '+metres(hav(a,b))+tr(' فاصلهٔ مستقیم',' straight line'));
  }
  el('tripGo').onclick=()=>{
    clear();
    const [a,b]=chosen;
    if(!a||!b){
      add(result,'p',tr('هر دو مکان را از پیشنهادها انتخاب کن.','Select both places from the suggestions.'));
      inputs[a?1:0].focus();return;
    }
    if(hav(a,b)<.03){add(result,'p',tr('دو نقطه تقریباً یکسان‌اند.','These points are almost identical.'));return}
    add(result,'small',tr('موقعیت مکان‌ها تقریبی است. فاصله‌ها مسیر واقعی پیاده‌روی نیستند.','Approximate locations. Distances do not follow walking paths.'));
    if(mode.value==='metro'){
      const x=nearest(a)[0].s,y=nearest(b)[0].s;
      if(x.id===y.id){
        add(result,'p',tr('نزدیک‌ترین ایستگاه هر دو مکان یکی است. ','Both places share the nearest station. ')+stationName(x));return;
      }
      walk(a,x.location,stationName(x));
      add(result,'strong',tr('مترو از ','Metro from ')+stationName(x)+tr(' تا ',' to ')+stationName(y));
      walk(y.location,b,b.label);
      el('origin').value=x.id;el('dest').value=y.id;
      el('calc').click();
      add(result,'a',tr('جزئیات خطوط و تعویض‌ها ↓','Line and transfer details ↓')).href='#routeResult';
      return;
    }
    const plan=roadTrip(a,b,mode.value);
    if(!plan){
      add(result,'p',tr('در داده‌های موجود مسیر مستقیم یا با یک تعویض پیدا نشد. مترو یا مکان نزدیک‌تری را امتحان کن.','No direct or one-transfer trip in the available data. Try metro or a nearby place.'));
      return;
    }
    let last=a;
    for(const {line,u,v} of plan.legs){
      walk(last,u,stopName(u));
      add(result,'strong',(line.brt?tr('تندرو ','BRT '):tr('اتوبوس ','Bus '))+line.ref+tr(' به سمت ',' toward ')+line.to);
      add(result,'p',tr('در ','Get off at ')+stopName(v)+tr(' پیاده شو.',''));
      last=v;
    }
    walk(last,b,b.label);
  };
})();
