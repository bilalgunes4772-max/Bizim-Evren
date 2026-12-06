import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planRoute,segmentClear} from '../public/house-navigation.js';
import {passable} from '../public/house-walk.js';
const starts=[{x:-4.35,z:2.1},{x:3.3,z:4.25},{x:.75,z:-.65},{x:5.4,z:-1.35},{x:-3.7,z:-1.2}];
test('room-to-room routes use walkable segments across all sofa configurations',()=>{
 for(const sofaShape of [0,1,2])for(const a of starts)for(const b of starts){
  const d={sofaShape};if(!passable(a.x,a.z,d)||!passable(b.x,b.z,d))continue;
  const route=planRoute(a,b,d);assert.ok(route,JSON.stringify({a,b,d}));
  let last=a;for(const p of route){assert.ok(segmentClear(last,p,d));last=p}
  assert.ok(Math.hypot(last.x-b.x,last.z-b.z)<.001);
 }
});
test('blocked furniture destinations resolve to a walkable approach',()=>{
 const start={x:-.5,z:.55},end={x:-5,z:3.1},route=planRoute(start,end);
 assert.ok(route);let last=start;for(const p of route){assert.ok(segmentClear(last,p));last=p}
 assert.ok(passable(last.x,last.z));assert.ok(Math.hypot(last.x-end.x,last.z-end.z)<1.5);
});
test('invalid points are rejected',()=>assert.equal(planRoute({x:NaN,z:0},{x:1,z:1}),null));
