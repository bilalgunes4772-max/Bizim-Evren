import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialKitchen,kitchenTransition,kitchenRoles,recipes} from '../public/kitchen-duet.js';
function ready(){
 const first=kitchenTransition(initialKitchen(),{round:0,type:'ready'},'Bilal',100);
 assert.equal(first.phase,'lobby');
 const second=kitchenTransition(first,{round:0,type:'ready'},'Elif',200);
 assert.equal(second.phase,'active');return second;
}
test('both players ready, correct roles and complete meal',()=>{
 let s=ready();assert.equal(s.start,2700);
 assert.throws(()=>kitchenTransition(s,{round:0,type:'pick',step:0,stage:'prep',choice:'Makarna'},'Elif',3000));
 assert.throws(()=>kitchenTransition(s,{round:0,type:'pick',step:0,stage:'prep',choice:'Makarna'},'Bilal',1000));
 for(let i=0;i<3;i++){
 s=kitchenTransition(s,{round:0,type:'pick',step:i,stage:'prep',choice:recipes[0].steps[i][0]},'Bilal',3000+i*300);
 s=kitchenTransition(s,{round:0,type:'pick',step:i,stage:'cook',choice:recipes[0].steps[i][1]},'Elif',3100+i*300);
 }
 assert.equal(s.phase,'result');assert.ok(s.score>1000);assert.equal(s.history.length,1);
 let n=kitchenTransition(s,{round:0,type:'next'},'Elif',5000);
 assert.equal(n.round,1);assert.equal(kitchenRoles(1).prep,'Elif');assert.equal(n.best,s.score);
});
test('mistakes subtract time; stale moves and expired rounds are handled',()=>{
 let s=ready();const old=s.deadline;
 s=kitchenTransition(s,{round:0,type:'pick',step:0,stage:'prep',choice:'Süt'},'Bilal',3000);
 assert.equal(s.mistakes,1);assert.equal(s.deadline,old-4500);
 assert.throws(()=>kitchenTransition(s,{round:0,type:'pick',step:1,stage:'prep',choice:'Makarna'},'Bilal',3001));
 s=kitchenTransition(s,{round:0,type:'expire'},'Elif',old);
 assert.equal(s.phase,'result');assert.equal(s.success,false);assert.equal(s.score,0);
});
