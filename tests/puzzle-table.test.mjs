import {test} from 'node:test';import assert from 'node:assert/strict';import {dropPosition,isLoose} from '../public/puzzle-pro.js';
test('wrong drops remain on board and existing tray positions stay compatible',()=>{const p=dropPosition(1,3,4,{x:.5,y:.66,inside:true});assert.equal(p.placed,false);assert.ok(isLoose(p));assert.equal(isLoose({x:0,y:0,placed:false}),false);assert.ok(isLoose(dropPosition(5,3,4,{x:0,y:0,inside:true})))});
test('correct pieces snap and outside board returns to tray',()=>{assert.deepEqual(dropPosition(1,3,4,{x:.27,y:0,inside:true}),{x:.25,y:0,placed:true});assert.deepEqual(dropPosition(1,3,4,{x:.27,y:0,inside:false}),{x:0,y:0,placed:false});assert.equal(dropPosition(0,3,4,{x:.9,y:.99,inside:true}).x,.75)});

import {quarterTurn} from '../public/puzzle-pro.js';
test('rotated piece cannot snap until it is upright',()=>{assert.equal(quarterTurn(-1),3);assert.equal(quarterTurn(4),0);const target={x:.25,y:0,inside:true};assert.equal(dropPosition(1,3,4,target,1).placed,false);assert.equal(dropPosition(1,3,4,target,4).placed,true)});
