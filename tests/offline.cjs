const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const BASE='https://example.test/tehran-web-apps/';
function simulate({badOptional=false,badCore=false,offline=false}={}){
 const all=new Map(),events={},url=x=>typeof x==='string'?new URL(x,BASE).href:x.url;
 const tracker={skip:0,claim:0,deleted:[],calls:[]};
 const caches={keys:async()=>[...all.keys()],open:async name=>{
   if(!all.has(name))all.set(name,new Map());const rows=all.get(name);
   return {put:async(k,v)=>rows.set(url(k),v.clone()),match:async k=>rows.get(url(k))?.clone(),keys:async()=>[...rows.keys()].map(x=>new Request(x))};
 },match:async k=>{for(const r of all.values()){const a=r.get(url(k));if(a)return a.clone()}},delete:async k=>{tracker.deleted.push(k);return all.delete(k)}};
 const self={location:{href:BASE+'sw.js'},addEventListener:(k,fn)=>events[k]=fn,skipWaiting:async()=>{tracker.skip++},clients:{claim:async()=>{tracker.claim++}}};
 const fetch=async req=>{const u=url(req);tracker.calls.push(u);if(offline)throw Error('offline');if((badOptional&&u.endsWith('calendar.html'))||(badCore&&u.includes('essential-data.js')))return new Response('fail',{status:503});return new Response(u+(u.endsWith('metro.html')?' app.js?v=26 offlineStatus':u.endsWith('metro-en.html')?' app-en.js?v=26 offlineStatus':''),{status:200})};
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self,caches,fetch,URL,Request,Response,Promise,Error,AbortController,setTimeout,clearTimeout});
 return {events,caches,all,tracker,setOffline:()=>offline=true};
}
const run=(fn,request)=>new Promise((resolve,reject)=>fn({request,waitUntil:p=>p.then(resolve,reject),respondWith:p=>p.then(resolve,reject)}));
(async()=>{
 const good=simulate({badOptional:true}),old=await good.caches.open('tehran-utilities-v25');await old.put(BASE+'metro.html',new Response('old'));await run(good.events.install);assert.equal(good.tracker.skip,1);await run(good.events.activate);assert.equal(good.tracker.claim,1);assert.ok(good.all.has('tehran-utilities-v25'));const core=await good.caches.open('tehran-utilities-v26');assert.ok(await core.match(BASE+'__metro_offline_ready_v26'));assert.ok(await core.match(BASE+'metro.html?v=26'));assert.ok(await core.match(BASE+'essential-data.js?v=25'));good.setOffline();
 for(const path of ['metro.html','metro.html?v=26','metro.html?from=home','metro-en.html?v=26']){const res=await run(good.events.fetch,{url:BASE+path,method:'GET',mode:'navigate'});assert.equal(res.status,200);assert.ok((await res.text()).includes('metro'))}
 const data=await run(good.events.fetch,{url:BASE+'essential-data.js?v=25',method:'GET',mode:'no-cors'});assert.equal(data.status,200);
 const failed=simulate({badCore:true});const previous=await failed.caches.open('tehran-utilities-v25');await previous.put(BASE+'metro.html',new Response('old'));await assert.rejects(run(failed.events.install));assert.equal(failed.tracker.skip,0);assert.ok(failed.all.has('tehran-utilities-v25'));assert.equal(await (await failed.caches.open('tehran-utilities-v26')).match(BASE+'__metro_offline_ready_v26'),undefined);
 const cold=simulate({offline:true});const f=await run(cold.events.fetch,{url:BASE+'metro.html?v=26',method:'GET',mode:'navigate'});assert.equal(f.status,200);assert.ok((await f.text()).includes('آماده‌سازی آفلاین کامل نشده'));
 console.log('PASS offline: partial optional failure, complete offline core, exact and Home Screen URL, retained old cache on failure, cold-start emergency fallback');
})().catch(e=>{console.error(e);process.exit(1)});
