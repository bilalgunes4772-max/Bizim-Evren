import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceGait,walkCameraFrame} from '../public/house-motion.js';
test('joystick displacement drives gait phase and speed, not remaining route distance',()=>{
 let g={speed:0,phase:0};for(let i=0;i<20;i++)g=advanceGait(g,.0424,.016);
 assert.ok(g.speed>2.3);assert.ok(g.phase>4&&g.phase<5);
 const phase=g.phase;for(let i=0;i<50;i++)g=advanceGait(g,0,.016);
 assert.equal(g.phase,phase);assert.ok(g.speed<.01);
});
test('half-speed travel gives a slower gait without changing distance-based cadence',()=>{
 const fast=advanceGait({speed:0,phase:0},.04,.02),slow=advanceGait({speed:0,phase:0},.02,.02);
 assert.ok(fast.speed>slow.speed);assert.ok(Math.abs(fast.phase-slow.phase*2)<1e-10);
});
test('follow camera fits portrait and landscape and zoom stays bounded',()=>{
 const normal=walkCameraFrame(2,1),portrait=walkCameraFrame(.45,1);
 assert.ok(portrait.distance>normal.distance);
 assert.ok(walkCameraFrame(2,2).distance<normal.distance);
 for(const a of [.1,.45,2,4])for(const z of [.1,1,4]){const c=walkCameraFrame(a,z);assert.ok(c.distance>=3.4&&c.distance<=9);assert.ok(c.height>=1.8&&c.height<=4.2)}
});

import {closeCameraFrame,qualityStep} from '../public/house-motion.js';
test('close camera and adaptive render scale stay in bounds',()=>{assert.ok(closeCameraFrame(2,1).distance<walkCameraFrame(2,1).distance);assert.ok(closeCameraFrame(.4,1).distance<=5);assert.equal(qualityStep(.75,45,1.5),.75);assert.equal(qualityStep(1.5,16,1.5),1.5);assert.ok(qualityStep(1.5,42,1.5)<1.5)});
