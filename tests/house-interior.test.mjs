import {test} from 'node:test';
import assert from 'node:assert/strict';
import {livingWalls,roundPoint} from '../public/house-interior.js';
test('overview and other rooms keep the shell cut away',()=>{for(const [p,playing] of [[{x:-3,z:2},false],[{x:3,z:2},true],[{x:-3,z:-2},true]])assert.deepEqual(livingWalls({x:1,z:8},p,playing),{west:false,north:false,east:false,south:false})});
test('camera-facing walls are hidden and walls behind the room are visible',()=>{const p={x:-3,z:2};assert.deepEqual(livingWalls({x:2,z:8},p,true),{west:true,north:true,east:false,south:false});assert.deepEqual(livingWalls({x:-8,z:-2},p,true),{west:false,north:false,east:true,south:true})});
test('rounded geometry keeps bounds and removes sharp corners',()=>{const p=roundPoint(1,.5,.5,2,1,1,.2);assert.ok(p.every((n,i)=>n>0&&n<[1,.5,.5][i]));assert.deepEqual(roundPoint(1,0,0,2,1,1,.2),[1,0,0]);assert.deepEqual(roundPoint(1,.5,.5,2,1,1,0),[1,.5,.5])});
