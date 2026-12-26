(() => {
  'use strict';
  const N=window.NEIGHBORHOODS||[], D=window.DISTRICT_CENTERS||[];
  const digits={'۰':'0','۱':'1','۲':'2','۳':'3','۴':'4','۵':'5','۶':'6','۷':'7','۸':'8','۹':'9','٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9'};
  const num=s=>String(s||'').replace(/[۰-۹٠-٩]/g,x=>digits[x]);
  const norm=s=>num(s).replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[أإ]/g,'ا').replace(/ة/g,'ه').replace(/[\s\u200c\u200f\u0640\u064b-\u065f\-–—،,()'’]/g,'').toLowerCase();
  const stripStreet=s=>s.replace(/^(خیابان|کوچه|بلوار|بزرگراه|جاده|گذر|میدان|street|avenue|boulevard|road|alley)/,'');
  const opt=x=>new Intl.NumberFormat('fa-IR',{useGrouping:false}).format(x);
  const streetAliases={'لالهزارنو':'خیابانلالهزارشمالی','لالهزارجدید':'خیابانلالهزارشمالی','lalehzarno':'خیابانلالهزارشمالی','lalehzarnew':'خیابانلالهزارشمالی'};
  let roads=[],lastRoadArray=null;
  function syncRoads(){let r=window.ROAD_INDEX||[];if(lastRoadArray===r)return;lastRoadArray=r;roads=r.map(x=>({name:x[0],area:x[1],lat:x[2],lng:x[3],type:'street',priority:x[4],en:x[5]||'',alt:x[6]||'',key:norm(x[0]),enKey:norm(x[5]),altKey:norm(x[6])}));}
  syncRoads();
  const neighborhoods=N.map(n=>({...n,type:'neighborhood',key:norm(n.name)}));
  function labels(x,lang,translations={}){
    const en=lang==='en';
    const areaLabel=x.area?(en?`District ${x.area}`:`منطقه ${opt(x.area)}`):'';
    if(x.type==='district')return {label:areaLabel,kind:en?'Approximate district center; choose a neighborhood for accuracy':'مرکز تقریبی منطقه؛ برای دقت بیشتر محله انتخاب کن'};
    if(x.type==='station')return {label:en?(x.en||x.name):x.name,kind:en?'Station location':'موقعیت ایستگاه'};
    const name=en?(x.en?(x.en+' ('+x.name+')'):(translations[x.name]?translations[x.name]+' ('+x.name+')':x.name)):x.name;
    const kind=x.type==='street'?(en?'Approximate point on named street':'نقطهٔ تقریبی در خیابان'):(en?'Approximate neighborhood center':'مرکز تقریبی محله');
    return {label:name+(areaLabel?' — '+areaLabel:''),kind:kind+(areaLabel?' · '+areaLabel:'')};
  }
  function parseQuery(q,selected){let raw=num(q).trim();let key=norm(raw);let ar=Number(selected)||0;const only=key.match(/^(?:منطقه|district|region)(\d{1,2})(?:شهرتهران|tehran)?$/);if(only)return {district:Number(only[1]),key:'',area:ar};const suffix=raw.match(/(?:[—–\-]\s*)?(?:منطقه|district|region)\s*(\d{1,2})\s*$/i);if(suffix&&suffix.index>0){ar=Number(suffix[1]);raw=raw.slice(0,suffix.index).trim().replace(/[—–\-]+$/,'');const bilingual=raw.match(/^[^()]+\(([\u0600-\u06ff\s\u200c\-]+)\)$/);if(bilingual&&/[\u0600-\u06ff]/.test(bilingual[1]))raw=bilingual[1];key=norm(raw);}
    return{key,area:ar,district:0};}
  function find(q,stations=[],options={}){
    syncRoads();const {lang='fa',area=0,aliases={},translations={},limit=18}=options;const p=parseQuery(q,area);let key=p.key;
    if(['منطقه','district','region'].includes(p.key))return D.map(d=>({...d,type:'district',...labels({...d,type:'district'},lang,translations)}));
    if(p.district){const d=D.find(x=>x.area===p.district);return d?[{...d,type:'district',...labels({...d,type:'district'},lang,translations)}]:[]}
    key=norm(aliases[key]||streetAliases[key]||key);if(!key)return[];
    const bare=stripStreet(key)||key;
    const candidates=[];
    const add=(x,score)=>candidates.push({x,score});
    const ok=x=>!p.area||x.area===p.area;
    for(const n of neighborhoods){if(!ok(n))continue;const k=n.key, translated=norm(translations[n.name]);if(k===key||translated===key&&translated)add(n,0);else if(k.includes(key)||translated&&translated.includes(key))add(n,20);else if(k.length>=4&&key.includes(k))add(n,35);}
    for(const x of roads){if(!ok(x))continue;const r=x.key,rs=stripStreet(r)||r;const translated=stripStreet(x.enKey)||x.enKey;const alt=stripStreet(x.altKey)||x.altKey;
      if(r===key||x.enKey===key||x.altKey===key&&x.altKey)add(x,2+x.priority*.1);
      else if(rs===bare||translated&&translated===bare||alt&&alt===bare)add(x,4+x.priority*.1);
      else if(r.startsWith(key)||rs.startsWith(bare)||x.enKey&&x.enKey.startsWith(key))add(x,25+x.priority*.1);
      else if(key.length>=3&&(r.includes(key)||x.enKey&&x.enKey.includes(key)||x.altKey&&x.altKey.includes(key)))add(x,32+x.priority*.1);
    }
    if(!p.area)for(const s of stations){const fk=norm(s.names.fa),ek=norm(s.names.en);let x={name:s.names.fa,en:s.names.en,lat:s.location.lat,lng:s.location.lng,type:'station'};if(fk===key||ek===key)add(x,1);else if(fk.includes(key)||ek.includes(key))add(x,30);}
    candidates.sort((a,b)=>a.score-b.score||((a.x.area||0)-(b.x.area||0))||a.x.name.localeCompare(b.x.name,lang==='en'?'en':'fa'));
    const exact=candidates.filter(c=>c.score<10);const chosen=exact.length?exact:candidates;
    const out=[],seen=new Set();for(const {x} of chosen){const item={...x,...labels(x,lang,translations)};const k=item.label+'|'+item.type;if(seen.has(k))continue;seen.add(k);out.push(item);if(out.length>=limit)break;}
    return out;
  }
  function init({lang='fa',stations=[],aliases={},translations={}}){const select=document.getElementById('districtFilter'), local=document.getElementById('districtNeighborhood'), input=document.getElementById('neighborhood'), list=document.getElementById('neighList'), status=document.getElementById('placeIndexStatus');if(!select||!local||!input||!list)return;const en=lang==='en';
    const option=(value,text)=>{let o=document.createElement('option');o.value=value;o.textContent=text;return o};
    select.replaceChildren(option('',en?'All 22 districts':'همهٔ مناطق ۲۲گانه'));
    for(const d of D){const c=N.filter(n=>n.area===d.area).length;select.append(option(String(d.area),en?`District ${d.area} · ${c} neighborhoods`:`منطقه ${opt(d.area)} · ${opt(c)} محله`))}
    function updateSuggestions(){let q=input.value.trim(),out=[];if(q)out=find(q,stations,{lang,area:Number(select.value),aliases,translations,limit:30});else{let source=neighborhoods.filter(n=>!select.value||n.area===Number(select.value));out=source.slice(0,30).map(x=>({...x,...labels(x,lang,translations)}))}list.replaceChildren(...out.map(x=>option(x.label,x.kind)));}
    function fillLocal(){const ar=Number(select.value);local.replaceChildren(option('',en?'Choose a neighborhood or district center':'انتخاب محله یا مرکز منطقه'));local.hidden=!ar;if(ar){const d=D.find(x=>x.area===ar);local.append(option(en?`District ${ar}`:`منطقه ${opt(ar)}`,en?`Center of district ${ar}`:`مرکز منطقه ${opt(ar)}`));for(const n of neighborhoods.filter(n=>n.area===ar).sort((a,b)=>a.name.localeCompare(b.name,'fa'))){const l=labels(n,lang,translations);local.append(option(l.label,l.label));}}}
    select.addEventListener('change',()=>{fillLocal();input.value='';updateSuggestions();});local.addEventListener('change',()=>{if(local.value){input.value=local.value;updateSuggestions();}});input.addEventListener('input',updateSuggestions);fillLocal();updateSuggestions();
    const ready=window.ROAD_INDEX_READY||Promise.resolve(false);ready.then(ok=>{syncRoads();if(status)status.textContent=ok?(en?`${D.length} districts · ${N.length} neighborhoods · ${roads.length.toLocaleString('en-US')} named street/district entries`:`${opt(D.length)} منطقه · ${opt(N.length)} محله · ${new Intl.NumberFormat('fa-IR').format(roads.length)} نام معبر بر اساس منطقه`):(en?'District and neighborhood search available; extended street index could not load.':'جست‌وجوی مناطق و محله‌ها در دسترس است؛ فهرست کامل معابر بارگذاری نشد.');updateSuggestions();});
  }
  window.PlaceSearch={find,init,norm,getRoadCount:()=>{syncRoads();return roads.length}};
})();
