(() => {
 'use strict';
 const stops=Array.isArray(window.TRANSPORT_STOPS)?window.TRANSPORT_STOPS.filter(s=>['bus','taxi'].includes(s.type)&&Number.isFinite(s.lat)&&Number.isFinite(s.lng)):[];
 const meta=window.TRANSPORT_META||{}, P=window.PlaceSearch;
 const indexed=new Map(stops.map(s=>[s.id,P.transportKeys(s)]));
 const counts={bus:stops.filter(s=>s.type==='bus').length,taxi:stops.filter(s=>s.type==='taxi').length,brt:stops.filter(s=>s.type==='bus'&&s.brt===true).length};
 const hav=(a,b)=>{const r=Math.PI/180,dlat=(b.lat-a.lat)*r,dlng=(b.lng-a.lng)*r;const h=Math.sin(dlat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dlng/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,h)))};
 function nearest(p,type,limit=5){if(!Number.isFinite(p?.lat)||!Number.isFinite(p?.lng))return [];return stops.filter(s=>s.type===type).map(s=>({s,d:hav(p,s)})).sort((a,b)=>a.d-b.d||a.s.id.localeCompare(b.s.id)).slice(0,limit)}
 function find(q,type){
   const part=P.transportParts(q);let k=part.bare,pool=stops.filter(s=>s.type===type&&(!part.brt||s.brt===true));if(part.type&&part.type!==type)return [];
   if(!k)return pool.map(s=>({s,method:'all'}));
   let exact=[],prefix=[],partial=[],typo=[];
   for(const s of pool){
     if(!s.named)continue;
     const names=indexed.get(s.id)||[];
     if(names.includes(k))exact.push({s,method:'exact'});
     else if(k.length>=2&&names.some(n=>n.startsWith(k)))prefix.push({s,method:'prefix'});
     else if(k.length>=4&&names.some(n=>n.includes(k)))partial.push({s,method:'partial'});
     else if(k.length>=5&&names.some(n=>P.typo(k,n)))typo.push({s,method:'typo'});
   }
   return exact.length?exact:prefix.length?prefix:partial.length?partial:typo;
 }
 const safe=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const fmt=(lang,n,opt={maximumFractionDigits:1})=>new Intl.NumberFormat(lang==='en'?'en-US':'fa-IR',opt).format(n);
 const isEn=lang=>lang==='en';
 function label(s,lang){
   if(s.named===false||!s.name)return s.type==='taxi'?(isEn(lang)?'Unnamed taxi stand':'ایستگاه تاکسی بی‌نام'):(isEn(lang)?'Unnamed bus stop':'ایستگاه اتوبوس بی‌نام');
   return isEn(lang)?(s.en||s.name):s.name;
 }
 function typeName(s,lang){
   if(s.type==='taxi')return isEn(lang)?'Taxi stand':'ایستگاه تاکسی';
   if(s.brt===true)return isEn(lang)?'Bus · BRT':'اتوبوس · تندرو';
   return isEn(lang)?'Bus':'اتوبوس';
 }
 function district(s,lang){return s.district?(isEn(lang)?'District ':'منطقه ')+fmt(lang,s.district):''}
 function scope(type,lang){
   const count=fmt(lang,counts[type]||0);
   if(type==='bus')return isEn(lang)?count+' mapped bus points; '+fmt(lang,counts.brt)+' marked BRT. Points include boarding platforms, not distinct physical stations. Coverage may be incomplete.':count+' نقطهٔ اتوبوس در نقشه؛ '+fmt(lang,counts.brt)+' نقطه با برچسب تندرو. نقاط می‌توانند سکوهای رفت/برگشت باشند؛ پوشش ممکن است ناقص باشد.';
   return isEn(lang)?count+' mapped taxi stands; coverage may be incomplete.':count+' ایستگاه تاکسی ثبت‌شده در نقشه؛ پوشش ممکن است ناقص باشد.';
 }
 function source(type,lang){
   const date=String(meta.snapshotUtc||'').slice(0,10);
   return (isEn(lang)?'Source: OpenStreetMap contributors (ODbL), Geofabrik Iran; snapshot ':'منبع: مشارکت‌کنندگان نقشه باز OpenStreetMap (ODbL)، داده Geofabrik ایران؛ ') + date + '. ' + (isEn(lang)?'No routes, live schedules, current service or walking routes are provided.':'مسیر حرکت، زمان‌بندی زنده، فعالیت فعلی یا مسیر پیاده‌روی ارائه نمی‌شود.');
 }
 function sourceMarkup(type,lang){
   return '<p class="hint transport-source">'+safe(scope(type,lang))+'</p><p class="hint transport-source">'+safe(source(type,lang))+' <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap / ODbL</a></p>';
 }
 function renderNearest(el,p,title,description,type,lang){
   const rows=nearest(p,type),en=isEn(lang),unit=(d)=>d<1?fmt(lang,Math.round(d*1000),{maximumFractionDigits:0})+(en?' m':' متر'):fmt(lang,d)+(en?' km':' کیلومتر');
   el.innerHTML='<b>'+safe(title)+'</b><p class="hint">'+safe(description)+'</p>'+rows.map(({s,d},i)=>'<article class="nearcard transport-result"><div><h3>'+fmt(lang,i+1)+'. '+safe(label(s,lang))+' <span class="transport-pill">'+safe(typeName(s,lang))+'</span></h3><p>'+safe(unit(d))+(en?' straight-line distance':' فاصله مستقیم')+(s.district?' · '+safe(district(s,lang)):'')+'</p></div></article>').join('')+(rows.length?'':('<p class="hint">'+(en?'No mapped points available.':'نقطهٔ ثبت‌شده‌ای در دسترس نیست.')+'</p>'))+(rows[0]?.d>15?'<p class="hint">'+(en?'The selected area is far from the mapped Tehran points.':'این محدوده از نقاط نقشهٔ تهران فاصله دارد.')+'</p>':'')+sourceMarkup(type,lang);
   return rows;
 }
 function renderList(el,status,q,type,lang,onChoose,max=80){
   const rows=find(q,type),en=isEn(lang),shown=rows.slice(0,max);
   status.textContent=scope(type,lang)+' '+(en?'Showing ':'نمایش ')+fmt(lang,shown.length)+(en?' of ':' از ')+fmt(lang,rows.length)+(en?' results.':' نتیجه.');
   el.innerHTML=shown.map(({s,method})=>'<button class="stationrow transport-row" data-transport-id="'+safe(s.id)+'"><span>'+safe(label(s,lang))+'</span><small>'+safe(typeName(s,lang))+(s.district?' · '+safe(district(s,lang)):'')+(method==='typo'?(en?' · Maybe':' · پیشنهاد املایی'):'')+'</small></button>').join('')+(rows.length?'':'<p class="hint">'+(en?'No named stop found.':'ایستگاه نام‌داری پیدا نشد.')+'</p>')+(rows.length>max?'<button class="secondary transport-more" type="button">'+(en?'More mapped points':'نمایش موارد بیشتر')+'</button>':'')+sourceMarkup(type,lang);
   const idmap=new Map(shown.map(x=>[x.s.id,x.s]));
   el.querySelectorAll('[data-transport-id]').forEach(b=>b.onclick=()=>onChoose(idmap.get(b.dataset.transportId)));
   const more=el.querySelector('.transport-more');if(more)more.onclick=()=>renderList(el,status,q,type,lang,onChoose,max+80);
   return rows;
 }
 // Only show remote PDF on explicit user click. It is a reference, never a graph/routing source.
 function initBrt(){
   const dlg=document.getElementById('brtMapDialog'), frame=document.getElementById('brtMapFrame'), open=document.getElementById('brtMapOpen'), close=document.getElementById('brtMapClose');
   if(!dlg||!frame||!open||!close)return;
   open.onclick=()=>{frame.src='https://cdn.alibaba.ir/ostorage/alibaba-mag/wp-content/uploads/2025/03/BRT-map-pdf.pdf';dlg.showModal()};
   close.onclick=()=>dlg.close();dlg.addEventListener('close',()=>frame.removeAttribute('src'));
 }
 window.TransportSearch={stops,counts,meta,nearest,find,label,typeName,district,scope,source,renderNearest,renderList,initBrt};
})();
