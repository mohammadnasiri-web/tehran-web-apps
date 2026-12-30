// Coordinates remain in this page. A new query invalidates any older GPS callback.
function bindNearby({lang, matches, nearest, hav, display, reset}) {
  const byId=id=>document.getElementById(id);
  const box=byId('nearResult'), input=byId('neighborhood'), gps=byId('gps');
  const tr=(fa,en)=>lang==='fa'?fa:en;
  const number=n=>Math.round(n).toLocaleString(lang);
  let generation=0, last=null;
  function clear(){
    generation++;
    gps.disabled=false;
    last=null;
    box.replaceChildren();
    reset();
  }
  function describe(p,kind){
    if(p.type==='gps'){
      const rows=byId("nearTransport").value==="metro"?nearest(p):TransportSearch.nearest(p,byId("nearTransport").value);
      const overlap=rows.length>1 && 1000*(rows[1].d-rows[0].d)<=2*p.accuracy;
      return kind+(overlap?tr(' با این دقت ممکن است ترتیب دو ایستگاه اول تغییر کند.',' The first two stops may change order within that accuracy.'):'');
    }
    const why={
      neighborhood:tr('مبدأ محاسبه مرکز تقریبی محله است. جای شما در محله می‌تواند ترتیب ایستگاه‌ها را تغییر دهد.','Distances start at the approximate neighborhood center. Your position can change the order.'),
      district:tr('فاصله‌ها از مرکز تقریبی منطقه‌اند. محله یا خیابان را مشخص کنید.','Distances start at the district center. Choose a neighborhood or street.'),
      street:tr('مبدأ یک نقطهٔ نمونه روی خیابان است. پلاک یا محل شما مشخص نیست.','This is a representative street point. It does not identify a building or your location.'),
      junction:tr('مبدأ تقاطع انتخاب‌شده روی نقشه است.','Distances start at the selected mapped intersection.')
    };
    return why[p.type]||kind;
  }
  function show(p,title,kind){
    generation++;gps.disabled=false;
    last={p,title,kind};
    const description=describe(p,kind);
    display(p,title,description);
    const hint=box.querySelector('.hint');
    if(!hint)return;
    hint.classList.add('originNote');
    const controls=document.createElement('div');
    controls.className='nearChoices';
    hint.after(controls);
    if(p.type!=='gps'){
      const locate=document.createElement('button');
      locate.type='button';locate.className='secondary';
      locate.textContent=tr('محاسبه از موقعیت گوشی','Use device location');
      locate.onclick=()=>gps.click();
      controls.append(locate);
    }
    if(['street','neighborhood','junction'].includes(p.type)){
      const nearby=(window.metroJunctions||[]).map(j=>({j,d:hav(p,j)}))
        .filter(({d})=>d<2.5).sort((a,b)=>a.d-b.d);
      if(nearby.length){
        const select=document.createElement('select');
        const text=tr('انتخاب تقاطع نزدیک در پاسداران','Choose a nearby Pasdaran intersection');
        select.setAttribute('aria-label',text);
        select.append(new Option(text,''));
        nearby.forEach(({j},i)=>select.append(new Option(j.label,String(i))));
        select.onchange=()=>{
          if(!select.value)return;
          const j=nearby[Number(select.value)].j;
          show(j,j.label,'');
          box.focus({preventScroll:true});
        };
        controls.append(select);
      }
    }
    const note=document.createElement('p');
    note.className='hint';
    note.textContent=tr('فاصلهٔ مستقیم تا نقطهٔ ثبت‌شدهٔ ایستگاه است. مسیر پیاده و نزدیک‌ترین ورودی محاسبه نشده‌اند.','Straight-line distances to mapped stop points. Walking paths and nearest entrances are not calculated.');
    controls.append(note);
  }
  input.addEventListener('input',clear);
  for(const id of ['districtFilter','districtNeighborhood'])byId(id).addEventListener('change',clear);
  byId('nearForm').onsubmit=e=>{
    e.preventDefault();clear();
    const q=input.value.trim();
    const choices=q?matches(q).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lng)):[];
    if(!choices.length){
      box.textContent=tr('نام محله، خیابان یا ایستگاه را بنویسید یا از موقعیت گوشی استفاده کنید.','Try a neighborhood, street or station name, or use device location.');
      return;
    }
    if(choices.length===1&&!choices[0].needsConfirmation){
      const p=choices[0];show(p,p.label,p.kind);return;
    }
    const title=document.createElement('b');
    title.textContent=tr('مبدأ محاسبه را انتخاب کنید','Choose the point for distance calculations');
    box.append(title);
    for(const p of choices){
      const b=document.createElement('button');
      b.className='stationrow';b.type='button';
      for(const [tag,label] of [['span',p.label],['small',p.kind]]){
        const n=document.createElement(tag);n.textContent=label;b.append(n);
      }
      b.onclick=()=>{show(p,p.label,p.kind);box.focus({preventScroll:true})};
      box.append(b);
    }
  };
  gps.onclick=()=>{
    clear();const key=generation;
    gps.disabled=true;
    box.textContent=tr('منتظر دریافت موقعیت گوشی…','Getting device location…');
    function fail(e){
      if(generation!==key)return;
      gps.disabled=false;
      box.textContent=(e?.code===1?tr('اجازهٔ مکان داده نشد.','Permission denied.'):tr('موقعیت در دسترس نیست.','Location unavailable.'))+
        tr(' نام محله یا خیابان را وارد کنید.',' Type a street or neighborhood instead.');
    }
    if(!navigator.geolocation)return fail();
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(generation!==key)return;
      const p={type:'gps',lat:coords.latitude,lng:coords.longitude,accuracy:coords.accuracy};
      if(!Number.isFinite(p.lat)||!Number.isFinite(p.lng)||Math.abs(p.lat)>90||Math.abs(p.lng)>180||!nearest(p).length)return fail();
      input.value='';
      const accuracy=Number.isFinite(p.accuracy)?tr('دقت گزارش‌شدهٔ گوشی حدود ','Reported device accuracy about ')+number(p.accuracy)+tr(' متر.',' m.'):'';
      show(p,tr('موقعیت گوشی','Device location'),accuracy);
    },fail,{enableHighAccuracy:true,timeout:14000,maximumAge:0});
  };
  return {show,refresh(){if(last)show(last.p,last.title,last.kind)}};
}
