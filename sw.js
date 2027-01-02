/* V26: robust offline installation; do not delete the working cache on failure. */
const CACHE='tehran-utilities-v26';
const BASE=new URL('./',self.location.href);
const MARKER=new URL('__metro_offline_ready_v26',BASE).href;
const CORE=['metro.html','metro-en.html','app.js?v=26','app-en.js?v=26','essential.css?v=25','essential-data.js?v=25','essential.js?v=25',
 'nearby.js?v=16','junctions.js?v=16','metro-reference.webp','journey.css?v=21','bus-lines.js?v=13','trip.js?v=22',
 'gestures.js?v=12','reference-map.js?v=20','metro-data.js','neighborhoods.js','road-data-1.js','road-data-2.js',
 'road-data-3.js','road-data-4.js','road-data-5.js','road-index.js','transport-data.js','transport-search.js?v=20',
 'place-aliases.js','place-search.js?v=23','font.css','metro-manifest.json','metro-en-manifest.json','metro-icon.svg',
 'more-panel.css','more-panel.js?v=21'];
const OPTIONAL=['index.html','./','calendar.html','calendar-manifest.json','calendar-icon.svg','more-panel.js',
 'BUS-SOURCES.md','ROAD-DATA-SOURCES.txt','DATA-LICENSE.txt','FONT-LICENSE.txt','metro-fa.webp','metro-en.webp'];
const abs=p=>new URL(p,BASE).href;
async function save(cache,path,required){
 const url=abs(path);
 for(let i=0;i<(required?2:1);i++){
  try{const ctrl=new AbortController();const timeout=setTimeout(()=>ctrl.abort(),required?12000:4000);
   let response;try{response=await fetch(new Request(url,{cache:'reload',credentials:'same-origin',signal:ctrl.signal}));}finally{clearTimeout(timeout);}
   if(!response.ok||response.type==='opaque')throw Error('HTTP '+response.status+' '+path);
   if(path==='metro.html'||path==='metro-en.html'){
    const html=await response.clone().text(),expected=path==='metro.html'?'app.js?v=26':'app-en.js?v=26';
    if(!html.includes(expected)||!html.includes('offlineStatus'))throw Error('Stale Metro shell');
   }
   await cache.put(url,response.clone());
   if(path==='metro.html'||path==='metro-en.html')await cache.put(abs(path+'?v=26'),response.clone());
   return true;
  }catch(e){if(!required||i===1)throw e;}
 }
}
async function batches(cache,paths,required){
 for(let i=0;i<paths.length;i+=6){
  const results=await Promise.allSettled(paths.slice(i,i+6).map(p=>save(cache,p,required)));
  if(required&&results.some(x=>x.status==='rejected'))throw Error('Metro offline cache is incomplete');
 }
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await batches(cache,CORE,true);
 await cache.put(MARKER,new Response('ready-v26',{headers:{'Content-Type':'text/plain'}}));
 await self.skipWaiting();
 // Best effort optional files. Failure must not stop Metro's core from working.
 await batches(cache,OPTIONAL,false);
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 if(!await cache.match(MARKER))return;
 // Retain two previous caches so an already-open older version never loses data mid-session.
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>/^tehran-utilities-v\d+$/.test(k)&&!['tehran-utilities-v24','tehran-utilities-v25',CACHE].includes(k)).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
const fallback=(english=false)=>new Response('<!doctype html><html lang="'+(english?'en':'fa')+'" dir="'+(english?'ltr':'rtl')+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Metro</title><style>body{font-family:system-ui,Tahoma,sans-serif;background:#f1f5f4;color:#172b2b;padding:24px}a{display:block;color:#175e48;margin:16px 0}main{max-width:480px;margin:auto}</style><main><h1>'+(english?'Offline preparation incomplete':'آماده‌سازی آفلاین کامل نشده')+'</h1><p>'+(english?'Open Metro once with connectivity and wait for the offline-ready indicator. Your saved data is not deleted.':'یک‌بار خود برنامه مترو را با اینترنت باز کن و منتظر علامت آمادگی آفلاین بمان. اطلاعات ذخیره‌شده پاک نشده‌اند.')+'</p><a href="'+abs(english?'metro-en.html?v=26':'metro.html?v=26')+'">'+(english?'Try again':'تلاش دوباره')+'</a><a href="tel:115">115 '+(english?'Medical emergency':'اورژانس پزشکی')+'</a><a href="tel:112">112 '+(english?'Red Crescent':'هلال احمر')+'</a><a href="tel:125">125 '+(english?'Fire service':'آتش‌نشانی')+'</a><a href="tel:110">110 '+(english?'Police':'پلیس')+'</a></main></html>',{status:200,headers:{'Content-Type':'text/html; charset=utf-8'}});
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==BASE.origin||!u.pathname.startsWith(BASE.pathname))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const navigates=req.mode==='navigate';
  const page=navigates&&['metro.html','metro-en.html'].includes(u.pathname.slice(BASE.pathname.length));
  // Query variations from iOS Home Screen must resolve to the cached canonical page.
  if(page){const ready=await cache.match(MARKER);if(ready){const saved=await cache.match(abs(u.pathname.slice(BASE.pathname.length)));if(saved)return saved;}}
  const hit=await cache.match(req);
  if(hit)return hit;
  const legacy=await caches.match(req);
  if(legacy&&!navigates)return legacy; // exact version only, no query stripping for scripts
  if(navigates){
   try{const r=await fetch(req);if(r.ok)return r;}catch{}
   const clean=new URL(u);clean.search='';clean.hash='';
   return await cache.match(clean.href)||await caches.match(clean.href)||fallback(u.pathname.includes('metro-en'));
  }
  try{const r=await fetch(req);if(r.ok&&r.type!=='opaque')await cache.put(req,r.clone());return r;}catch{return new Response('',{status:503,statusText:'Offline asset unavailable'});}
 })());
});
