// Run with node tests/nearest.cjs. All fixtures are public mapped places.
const assert=require('node:assert/strict');
global.window=global;
for(const f of ['metro-data','neighborhoods','junctions','transport-data','place-aliases','place-search','transport-search','app'])require('../'+f);
const {hav,nearest,adj,S,solve,matches}=MetroCore;
const xyz=({lat,lng})=>{
  const a=lat*Math.PI/180,b=lng*Math.PI/180;
  return [Math.cos(a)*Math.cos(b),Math.cos(a)*Math.sin(b),Math.sin(a)];
};
// Independent chord-to-arc computation on a sphere, in metres.
function meters(p,q){
  const a=xyz(p),b=xyz(q);
  return 12742000*Math.asin(Math.hypot(...a.map((x,i)=>x-b[i]))/2);
}
const center=matches('پاسداران-ضرابخانه — منطقه ۴')[0];
assert.deepEqual(nearest(center).map(r=>Math.round(r.d*1000)),[486,1183,1372]);
assert.equal(matches('تقاطع پاسداران و بوستان ۷')[0].node,429412486);
const points=[...NEIGHBORHOODS,...metroJunctions,...Array.from(adj.keys(),id=>S.get(id).location)];
for(const p of points){
  const ranked=Array.from(adj.keys(),id=>({id,d:meters(p,S.get(id).location)})).sort((a,b)=>a.d-b.d);
  const top=nearest(p);
  assert.equal(top.length,3);
  top.forEach(({s,d},i)=>{
    assert.equal(s.id,ranked[i].id);
    assert(Math.abs(d*1000-ranked[i].d)<.001);
  });
}
assert.deepEqual(nearest({lat:NaN,lng:51}),[]);
assert.deepEqual(nearest({lat:91,lng:51}),[]);
assert(Math.abs(hav({lat:0,lng:0},{lat:0,lng:1})-111.1949266)<.00001);
console.log('PASS independent ranking and distances',points.length);
for(const node of [429412486,30772623,423793591]){
  const p=metroJunctions.find(j=>j.node===node);
  console.log(node,p.label,nearest(p).map(r=>[r.s.names.fa,Math.round(r.d*1000)]));
}
let count=0;
for(const a of adj.keys())for(const b of adj.keys()){
  const r=solve(a,b);
  assert(r&&r.path[0]===a&&r.path.at(-1)===b);
  assert(r.edges.every((e,i)=>adj.get(r.path[i]).includes(e)&&e.to===r.path[i+1]));
  assert.equal(r.changes,r.edges.filter((e,i)=>i&&e.route!==r.edges[i-1].route).length);
  count++;
}
console.log('PASS metro journeys',count);
