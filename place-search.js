(() => {
  'use strict';
  const N=window.NEIGHBORHOODS||[], D=window.DISTRICT_CENTERS||[];
  const digits={'۰':'0','۱':'1','۲':'2','۳':'3','۴':'4','۵':'5','۶':'6','۷':'7','۸':'8','۹':'9','٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9'};
  const num=s=>String(s??'').replace(/[۰-۹٠-٩]/g,x=>digits[x]);
  // One normalization system for Arabic/Persian script, Latin diacritics and all common spacing.
  // Slash between digits is kept deliberately: a numbered alley 8/38 is not alley 838.
  const fold=s=>num(String(s??'').normalize('NFKD')).replace(/\p{M}/gu,'').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[أإٱآ]/g,'ا').replace(/[ةۀ]/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ی').replace(/[\p{Cf}\u0640]/gu,'').toLowerCase();
  const norm=s=>{let v=fold(s);return v.replace(/(?<=\d)\s*\/\s*(?=\d)/g,'\u0001').replace(/(?<=\d)\s*[-–—]\s*(?=\d)/g,'\u0002').replace(/[\p{P}\p{Z}\s]/gu,'').replace(/\u0001/g,'/').replace(/\u0002/g,'-');};
  const opt=x=>new Intl.NumberFormat('fa-IR',{useGrouping:false}).format(x);
  const A=window.PLACE_ALIASES||{neighborhoods:[],names:{},roads:[]};
  // Locally verified Tehranpars square names, matched before broad text search.
  // Points 1 and 3 use the ODbL road index; points 2 and 4 are approximate
  // named junction/stop coordinates from the ODbL transit index. No house-level precision.
  const squares=[
    {n:1,word:'اول',aliases:['یکم','یک','first','1st'],lat:35.72638,lng:51.52536,area:8,name:'فلکه اول تهرانپارس (میدان قمر بنی هاشم)',alt:['میدان یکم تهرانپارس','میدان قمر بنی هاشم','فلکه قمر بنی هاشم']},
    {n:2,word:'دوم',aliases:['دو','second','2nd'],lat:35.734856,lng:51.531845,area:4,name:'فلکه دوم تهرانپارس (چهارراه اشراق)',alt:['چهارراه اشراق','فلکه سابق دوم تهرانپارس']},
    {n:3,word:'سوم',aliases:['سه','third','3rd'],lat:35.7429,lng:51.53424,area:4,name:'فلکه سوم تهرانپارس (فلکه سجادیه)',alt:['فلکه سجادیه','میدان سجادیه','میدان سوم تهرانپارس']},
    {n:4,word:'چهارم',aliases:['چهار','fourth','4th'],lat:35.749169,lng:51.537345,area:4,name:'فلکه چهارم تهرانپارس (محدوده سابق فلکه)',alt:['میدان چهارم تهرانپارس','فلکه سابق چهارم تهرانپارس']}
  ];
  function squareMatches(key,lang,area){
    let q=key.replace(/^فلک(?!ه)/,'فلکه');
    const candidates=[];
    for(const x of squares){
      if(area&&area!==x.area)continue;
      const aliases=[x.name,...x.alt];
      for(const o of [String(x.n),x.word,...x.aliases]){
        for(const pre of ['فلکه','میدان'])aliases.push(pre+o,pre+o+'تهرانپارس','تهرانپارس'+pre+o);
        aliases.push(o+'squaretehranpars','tehranpars'+o+'square');
      }
      const names=aliases.map(norm);
      if(!q||!names.some(k=>k===q||q.length>=3&&k.startsWith(q)))continue;
      candidates.push({...x,type:'street',key:norm(x.name),label:lang==='en'?`Tehranpars Square ${x.n} (${x.name})`:x.name,kind:lang==='en'?'Approximate public landmark':'موقعیت تقریبی میدان / تقاطع',matchMethod:names.includes(q)?'exact':'partial',needsConfirmation:!names.includes(q)});
    }
    return candidates;
  }

  const keys=(...lists)=>[...new Set(lists.flat(Infinity).filter(x=>x!=null).map(norm).filter(Boolean))];
  const wordAliases=new Map();
  for(const [name,variants] of Object.entries(A.names)){
    const all=keys(name,variants);
    for(const k of all){const v=wordAliases.get(k)||new Set();all.forEach(a=>v.add(a));wordAliases.set(k,v)}
  }
  // Names in source tags, including old names and bilingual forms, share one lexical key per spelling.
  // No road row or coordinate is duplicated; alternate names remain attached to their own source row.
  const equivalents=v=>{const out=keys(v);return [...new Set(out.flatMap(k=>[k,...(wordAliases.get(k)||[])]))]};
  const aliasRecords=new Map();
  for(const n of A.neighborhoods)aliasRecords.set(n.name+'|'+n.area,n.aliases);
  const roadExtras=new Map((A.roads||[]).map(r=>[r.name+'|'+r.area,r.aliases]));
  const typeGroups=[
    ['street',['خیابان','خیابون','خ','street','st','avenue','ave']],
    ['alley',['کوچه','فرعی','alley','lane']],
    ['square',['میدان','میدون','فلکه','square','sq']],
    ['boulevard',['بلوار','boulevard','blvd']],
    ['highway',['بزرگراه','highway','expressway','motorway']],
    ['road',['جاده','road','rd']],
    ['deadend',['بنبست','بن بست','deadend','culdesac']],
    ['passage',['گذر','passage']],
    ['bridge',['پل','bridge']]
  ];
  const types=new Map(typeGroups.flatMap(([t,words])=>words.map(w=>[norm(w),t])));
  const faPrefixes=typeGroups.flatMap(([t,words])=>words.filter(w=>/[\u0600-\u06ff]/.test(w)).filter(w=>w!=='خ').map(w=>[norm(w),t])).sort((a,b)=>b[0].length-a[0].length);
  const latinPatterns=[...types.entries()].filter(([w])=>/^[a-z]+$/.test(w)).sort((a,b)=>b[0].length-a[0].length).map(([w,type])=>[new RegExp('^'+w+'[.\\s-]+(.+)$|^(.+?)[.\\s-]+'+w+'\\.?$','i'),type]);
  const partCache=new Map();
  function roadParts(v){const c=partCache.get(v);if(c)return c;const r=roadPartsRaw(v);partCache.set(v,r);return r;}
  function roadPartsRaw(v){
    const text=fold(v).trim(), k=norm(v);let m;
    for(const [prefix,type] of faPrefixes)if(k.startsWith(prefix)&&k.length>prefix.length+1)return {bare:k.slice(prefix.length),type};
    m=text.match(/^خ[.\s]+(.+)$/u);if(m)return {bare:norm(m[1]),type:'street'};
    if(/[a-z]/.test(text))for(const [re,type] of latinPatterns){m=text.match(re);if(m)return {bare:norm(m[1]||m[2]),type};}
    return {bare:k,type:''};
  }
  // A transport descriptor is a filter, not a new geographic alias. Preserve the actual named stop.
  const transports=[
    ['bus',true,['ایستگاه اتوبوس تندرو','پایانه اتوبوس تندرو','ایستگاه تندرو','ایستگاه بی آر تی','ایستگاه BRT','BRT stop','BRT station','BRT terminal']],
    ['taxi',false,['ایستگاه تاکسی','پایانه تاکسی','توقفگاه تاکسی','خط تاکسی','taxi stand','taxi station','taxi terminal']],
    ['bus',false,['ایستگاه اتوبوس','پایانه اتوبوس','توقفگاه اتوبوس','bus stop','bus station','bus terminal']]
  ].flatMap(([type,brt,arr])=>arr.map(x=>({type,brt,word:norm(x)}))).sort((a,b)=>b.word.length-a.word.length);
  function transportParts(v){
    const k=norm(v);
    for(const t of transports){
      if(k.startsWith(t.word))return {type:t.type,brt:t.brt,bare:k.slice(t.word.length)};
      if(/^[a-z]/.test(t.word)&&k.endsWith(t.word))return {type:t.type,brt:t.brt,bare:k.slice(0,-t.word.length)};
    }
    return {type:'',brt:false,bare:k};
  }
  function transportKeys(s){
    const values=[s.name,s.en,s.alt].filter(Boolean);
    return equivalents([...values,...values.map(v=>transportParts(v).bare)]);
  }
  const stationQuery=q=>{const s=fold(q).trim(); const k=norm(s);return /^(?:ایستگاهمترو|ایستگاه|مترو)/u.test(k)?k.replace(/^(?:ایستگاهمترو|ایستگاه|مترو)/u,''):s.replace(/^(?:metro station|metro|station)\s+/i,'').replace(/\s+(?:metro station|metro|station)$/i,'');};
  let roads=[],lastRoadArray=null;
  function indexRoad(r){
    const [name,area,lat,lng,priority,en='',alt='']=r;
    const source=[name,en,...alt.split(/[;؛|]/).map(s=>s.trim()),...(roadExtras.get(name+'|'+area)||[])].filter(Boolean);
    const explicit=new Set(equivalents(source));
    const bare=new Set();const declared=roadParts(name).type||roadParts(en).type;
    for(const v of source){
      let part=roadParts(v);
      equivalents(part.bare).forEach(k=>bare.add(k));
      // Parenthetical actual name in source, e.g. Kuy Nasr (Gisha). Honor each explicit part.
      for(const token of v.split(/[()]/).map(x=>x.trim()).filter(x=>/[\p{L}]/u.test(x)&&norm(x).length>=3)){
        if(token!==v){equivalents(token).forEach(k=>explicit.add(k));let p=roadParts(token);equivalents(p.bare).forEach(k=>bare.add(k))}
      }
    }
    return{name,area,lat,lng,type:'street',priority,en,alt,key:norm(name),explicit:[...explicit],bare:[...bare],roadType:declared};
  }
  function syncRoads(){let r=window.ROAD_INDEX||[];if(lastRoadArray===r)return;lastRoadArray=r;roads=r.map(indexRoad)}
  syncRoads();
  const neighborhoods=N.map(n=>({...n,type:'neighborhood',key:norm(n.name),explicit:equivalents([n.name,...(aliasRecords.get(n.name+'|'+n.area)||[])]),en:(A.names[n.name]||[])[0]||''}));
  function stationNames(s){return equivalents([s.names.fa,s.names.en,...(s.aliases||[])])}
  function stationMatches(q,s){const k=norm(stationQuery(q));return !k||stationNames(s).some(v=>v.includes(k))}
  // A single edit or adjacent transposition; no digit correction, only plausible long names.
  function typo(a,b){
    if(a===b||a.length<5||b.length<5||Math.abs(a.length-b.length)>1||/\d/.test(a+b)||a.slice(0,2)!==b.slice(0,2)&&a.slice(-2)!==b.slice(-2))return false;
    if(a.length===b.length){let d=[];for(let i=0;i<a.length;i++)if(a[i]!==b[i])d.push(i);return d.length===1||(d.length===2&&d[1]===d[0]+1&&a[d[0]]===b[d[1]]&&a[d[1]]===b[d[0]])}
    if(a.length>b.length)[a,b]=[b,a];let i=0,j=0,skip=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++}else{if(++skip>1)return false;j++}}return true;
  }
  function labels(x,lang,translations={}){
    const en=lang==='en';
    const areaLabel=x.area?(en?`District ${x.area}`:`منطقه ${opt(x.area)}`):'';
    if(x.type==='district')return {label:areaLabel,kind:en?'Approximate district center; choose a neighborhood for accuracy':'مرکز تقریبی منطقه؛ برای دقت بیشتر محله انتخاب کن'};
    if(x.type==='station')return {label:en?(x.en||x.name):x.name,kind:en?'Metro station location':'موقعیت ایستگاه مترو'};
    if(x.type==='bus'||x.type==='taxi'){const cat=x.type==='taxi'?(en?'Taxi stand':'ایستگاه تاکسی'):(x.brt?(en?'Bus (BRT)':'اتوبوس (تندرو)'):(en?'Bus stop':'ایستگاه اتوبوس'));return{label:(en?(x.en||x.name):x.name)+(areaLabel?' — '+areaLabel:''),kind:cat+(areaLabel?' · '+areaLabel:'')};}
    const name=en?(x.en?(x.en+' ('+x.name+')'):(translations[x.name]?translations[x.name]+' ('+x.name+')':x.name)):x.name;
    const kind=x.type==='street'?(en?'Approximate point on named street':'نقطهٔ تقریبی در خیابان'):(en?'Approximate neighborhood center':'مرکز تقریبی محله');
    return {label:name+(areaLabel?' — '+areaLabel:''),kind:kind+(areaLabel?' · '+areaLabel:'')};
  }
  function parseQuery(q,selected){
    let raw=fold(q).trim(), key=norm(raw), area=Number(selected)||0;
    const only=key.match(/^(?:منطقه|district|region)(\d{1,2})(?:شهرتهران|تهران|tehran)?$/);
    if(only)return {district:Number(only[1]),key:'',area};
    // District suffix in generated suggestion labels; retains ambiguity between same names.
    const suffix=raw.match(/(?:[—–\-]\s*)?(?:منطقه|district|region)\s*(\d{1,2})\s*$/i);
    if(suffix&&suffix.index>0){area=Number(suffix[1]);raw=raw.slice(0,suffix.index).trim().replace(/[—–\-]+$/,'');const bilingual=raw.match(/^[^()]+\(([\u0600-\u06ff\s\u200c\-]+)\)$/u);if(bilingual&&/[\u0600-\u06ff]/.test(bilingual[1]))raw=bilingual[1];}
    key=norm(raw);
    const tp=transportParts(raw);
    const explicitTransport=Boolean(tp.type);
    const explicitStation=!explicitTransport&&norm(stationQuery(raw))!==key;
    const explicitNeighborhood=!explicitTransport&&/^(?:محله|neighborhood|neighbourhood)/u.test(key);
    if(explicitNeighborhood)raw=raw.replace(/^محله(?:ی(?=\s)|\s+ی(?=\s))?\s*|^neighbou?rhood\s*/iu,'');
    if(explicitStation)raw=stationQuery(raw);
    if(explicitTransport)raw=tp.bare;
    return {key:norm(raw),raw,area,district:0,stationOnly:explicitStation,metroOnly:explicitStation&&(/مترو/.test(key)||/metro/i.test(key)),neighborhoodOnly:explicitNeighborhood,transportType:tp.type,brtOnly:tp.brt};
  }
  function find(q,stations=[],options={}){
    syncRoads();const {lang='fa',area=0,aliases={},translations={},limit=18}=options;const p=parseQuery(q,area);let key=p.key;
    if(['منطقه','district','region'].includes(key))return D.map(d=>({...d,type:'district',...labels({...d,type:'district'},lang,translations)}));
    if(p.district){const d=D.find(x=>x.area===p.district);return d?[{...d,type:'district',...labels({...d,type:'district'},lang,translations)}]:[]}
    if(!key)return[];
    // Named road junction and neighborhood are different locations. Prefer a
    // mapped public stop when a user explicitly searches Zarabkhaneh/Pasdaran.
    const zarabAliases=['ضرابخانه','سه راه ضرابخانه','پاسداران ضرابخانه','ضرابخانه پاسداران','خیابان پاسداران ضرابخانه','پاسداران سه راه ضرابخانه','zarabkhaneh','zarrabkhaneh','pasdaran zarabkhaneh'].map(norm);
    if(!p.stationOnly&&!p.transportType&&!p.neighborhoodOnly&&zarabAliases.includes(key)&&(!p.area||p.area===3||p.area===4)){
      const stop=(options.transportStops||[]).find(x=>x.id==='n11181742968');
      if(stop){const en=lang==='en';return [{...stop,type:'junction',name:'سه راه ضرابخانه',label:en?'Zarabkhaneh junction (Pasdaran)':'سه‌راه ضرابخانه – پاسداران',kind:en?'Mapped stop near junction, approximate':'نزدیک تقاطع، موقعیت تقریبی از نقشه',matchMethod:'exact',needsConfirmation:false},...N.filter(n=>norm(n.name)===norm('پاسداران- ضرابخانه')).map(n=>({...n,type:'neighborhood',label:en?'Pasdaran–Zarabkhaneh neighborhood center':'مرکز محله پاسداران–ضرابخانه',kind:en?'Approximate neighborhood center':'مرکز محله؛ با سه‌راه متفاوت است',matchMethod:'exact',needsConfirmation:true}))]}
    }
    // Only resolve explicit two-street queries. A street alone remains ambiguous.
    const junctionKey=norm(p.raw.replace(/\s+و\s+/g,' ')).replace(/تقاطع|خیابان|نبش|چهارراه/g,'');
    if(junctionKey.includes('پاسداران') && junctionKey.length>8 && !p.stationOnly && !p.transportType){
      const points=(window.metroJunctions||[]).filter(j=>norm(j.label).startsWith(junctionKey));
      if(points.length)return points.slice(0,limit).map(j=>({...j,kind:lang==='en'?'Mapped intersection':'تقاطع روی نقشه',needsConfirmation:norm(j.label)!==junctionKey}));
    }
    const rp=roadParts(p.raw);const bare=rp.bare||key;
    // The old EN spelling list is now bilingual shared data; keep this option for backward-compatible callers.
    const requested=new Set(keys(key,aliases[key]));const requestedBare=new Set(keys(bare));
    const landmarks=(!p.transportType&&!p.stationOnly&&!p.neighborhoodOnly)?squareMatches(key,lang,p.area):[];
    const candidates=[],pending=[];
    const ok=x=>!p.area||x.area===p.area;
    const exactIn=(arr,set)=>arr.some(k=>set.has(k));
    const rankPartial=(arr,set)=>{
      for(const qk of set)if(qk.length>=2&&arr.some(k=>k.startsWith(qk)))return 20;
      // Embedded text only for long enough fragment; never an arbitrary short substring.
      for(const qk of set)if(qk.length>=5&&arr.some(k=>k.includes(qk)))return 29;
      return null;
    };
    const register=(x,values,base=0,bareValues=[],road=false)=>{
      let score=null;
      if(exactIn(values,requested))score=base;
      else if(road&&exactIn(bareValues,requestedBare))score=base+2;
      if(score!==null){candidates.push({x,score,method:'exact'});return}
      let partial=rankPartial(values,requested);
      if(road){const b=rankPartial(bareValues,requestedBare);if(b!==null)partial=partial===null?b:Math.min(b,partial)}
      if(partial!==null)candidates.push({x,score:partial+base,method:'partial'});
      else pending.push({x,keys:[...values,...bareValues],base});
    };
    if(!p.transportType&&!p.stationOnly)for(const n of neighborhoods){if(!ok(n))continue;const values=keys(n.explicit,translations[n.name]);if(rp.type&&!p.neighborhoodOnly&&!exactIn(values,requested))continue;register(n,values,0)}
    if(!p.transportType&&!p.stationOnly&&!p.neighborhoodOnly)for(const x of roads){
      if(!ok(x))continue;
      if(rp.type&&x.roadType&&rp.type!==x.roadType)continue;
      register(x,x.explicit,2+(x.priority||0)*.05,x.bare,true);
    }
    if(!p.transportType&&!p.area&&!p.neighborhoodOnly)for(const s of stations){
      if(!Number.isFinite(s.location?.lat)||!Number.isFinite(s.location?.lng))continue;
      const x={name:s.names.fa,en:s.names.en,lat:s.location.lat,lng:s.location.lng,type:'station'}, values=stationNames(s);
      if(rp.type&&!p.stationOnly&&!exactIn(values,requested))continue;
      register(x,values,1);
    }
    // Transport stop positions are legitimate origins; optional source data, same normalization.
    if(!p.metroOnly&&!p.neighborhoodOnly&&!rp.type&&options.transportStops)for(const s of options.transportStops){
      if(!s.name||s.named===false||p.area&&s.district!==p.area||p.transportType&&s.type!==p.transportType||p.brtOnly&&s.brt!==true)continue;
      register({...s,area:s.district,type:s.type==='taxi'?'taxi':'bus'},transportKeys(s),3);
    }
    const exact=candidates.filter(c=>c.method==='exact');
    let chosen=exact.length?exact:candidates.filter(c=>c.method==='partial');
    if(!chosen.length){
      for(const c of pending)if(c.keys.some(v=>[...requestedBare,...requested].some(qk=>typo(qk,v))))chosen.push({x:c.x,score:40+c.base,method:'typo'});
    }
    chosen.sort((a,b)=>a.score-b.score||((a.x.area||0)-(b.x.area||0))||a.x.name.localeCompare(b.x.name,lang==='en'?'en':'fa')||a.x.lat-b.x.lat||a.x.lng-b.x.lng);
    const out=[...landmarks.slice(0,limit)],seen=new Set(out.map(x=>out.length?x.label+'|'+x.type+'|'+Number(x.lat).toFixed(4)+'|'+Number(x.lng).toFixed(4):''));for(const {x,method} of chosen){
      if(out.length>=limit)break;
      if(landmarks.some(l=>Math.abs(l.lat-x.lat)<.00025&&Math.abs(l.lng-x.lng)<.00025&&x.type==='street'))continue;
      const item={...x,...labels(x,lang,translations),matchMethod:method,needsConfirmation:method!=='exact'};
      const k=item.label+'|'+item.type+'|'+Number(item.lat).toFixed(4)+'|'+Number(item.lng).toFixed(4);
      if(seen.has(k))continue;seen.add(k);out.push(item);if(out.length>=limit)break;
    }
    return out;
  }
  function init({lang='fa',stations=[],aliases={},translations={},transportStops=()=>[]}){const select=document.getElementById('districtFilter'), local=document.getElementById('districtNeighborhood'), input=document.getElementById('neighborhood'), list=document.getElementById('neighList'), status=document.getElementById('placeIndexStatus');if(!select||!local||!input||!list)return;const en=lang==='en';
    const option=(value,text)=>{let o=document.createElement('option');o.value=value;o.textContent=text;return o};
    select.replaceChildren(option('',en?'All 22 districts':'همهٔ مناطق ۲۲گانه'));
    for(const d of D){const c=N.filter(n=>n.area===d.area).length;select.append(option(String(d.area),en?`District ${d.area} · ${c} neighborhoods`:`منطقه ${opt(d.area)} · ${opt(c)} محله`))}
    function updateSuggestions(){let q=input.value.trim(),out=[];if(q)out=find(q,stations,{lang,area:Number(select.value),aliases,translations,transportStops:transportStops(),limit:30});else{let source=neighborhoods.filter(n=>!select.value||n.area===Number(select.value));out=source.slice(0,30).map(x=>({...x,...labels(x,lang,translations)}))}list.replaceChildren(...out.map(x=>option(x.label,x.kind)));}
    function fillLocal(){const ar=Number(select.value);local.replaceChildren(option('',en?'Choose a neighborhood or district center':'انتخاب محله یا مرکز منطقه'));local.hidden=!ar;if(ar){const d=D.find(x=>x.area===ar);local.append(option(en?`District ${ar}`:`منطقه ${opt(ar)}`,en?`Center of district ${ar}`:`مرکز منطقه ${opt(ar)}`));for(const n of neighborhoods.filter(n=>n.area===ar).sort((a,b)=>a.name.localeCompare(b.name,'fa'))){const l=labels(n,lang,translations);local.append(option(l.label,l.label));}}}
    select.addEventListener('change',()=>{fillLocal();input.value='';updateSuggestions();});local.addEventListener('change',()=>{if(local.value){input.value=local.value;updateSuggestions();}});input.addEventListener('input',updateSuggestions);fillLocal();updateSuggestions();
    const ready=window.ROAD_INDEX_READY||Promise.resolve(false);ready.then(ok=>{syncRoads();if(status)status.textContent=ok?(en?`${D.length} districts · ${N.length} neighborhoods · ${roads.length.toLocaleString('en-US')} named street/district entries`:`${opt(D.length)} منطقه · ${opt(N.length)} محله · ${new Intl.NumberFormat('fa-IR').format(roads.length)} نام معبر بر اساس منطقه`):(en?'District and neighborhood search available; extended street index could not load.':'جست‌وجوی مناطق و محله‌ها در دسترس است؛ فهرست کامل معابر بارگذاری نشد.');updateSuggestions();});
  }
  window.PlaceSearch={find,init,norm,stationMatches,typo,equivalents,transportParts,transportKeys,getRoadCount:()=>{syncRoads();return roads.length},getAliasCount:()=>A.neighborhoods.reduce((n,x)=>n+x.aliases.length,0)};
})();
