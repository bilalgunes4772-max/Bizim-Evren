import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceFootsteps,surfaceAt,stepGain,createHouseAudio} from '../public/house-audio.js';
test('steps follow distance, not elapsed time',()=>{let remainder=0,steps=0;for(let i=0;i<40;i++){let next=advanceFootsteps(remainder,.048,true);remainder=next.remainder;steps+=next.steps}assert.equal(steps,4);assert.ok(remainder<1e-8)});
test('stopping or teleporting does not play a step',()=>{assert.deepEqual(advanceFootsteps(.46,.03,false),{remainder:0,steps:0});assert.deepEqual(advanceFootsteps(.46,3,true),{remainder:0,steps:0})});
test('floor materials and distance attenuation',()=>{assert.equal(surfaceAt(-3,-2),'tile');assert.equal(surfaceAt(-3,3),'rug');assert.equal(surfaceAt(6,4),'wood');assert.equal(stepGain(0),1);assert.ok(stepGain(2)>stepGain(4));assert.equal(stepGain(7),0)});
test('audio safely stays silent when disabled and disposed',async()=>{const a=createHouseAudio();assert.equal(await a.setEnabled(false),false);a.step('wood');a.dispose();assert.equal(await a.setEnabled(true),false)});
