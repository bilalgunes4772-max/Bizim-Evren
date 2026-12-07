import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const root=new URL('../public/characters/humans/',import.meta.url);
const loader=await readFile(new URL('../public/rigged-avatar.js',import.meta.url),'utf8');
const {inspectGlb}=await import('data:text/javascript;base64,'+Buffer.from(loader).toString('base64'));
for(const [member,outfits] of [['bilal',['white','black','denim','home','formal']],['elif',['blue','red','black','home','casual']]]){
 for(const outfit of outfits)test(member+' '+outfit+' is a textured rigged model with embedded assets and walk/idle clips',async()=>{
  const bytes=await readFile(new URL(member+'-'+outfit+'.glb',root));
  const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
  const metadata=inspectGlb(buffer);
  assert.ok(metadata.vertices>1000&&metadata.vertices<=300000);
  assert.ok(metadata.clips.some(n=>/^walk$/i.test(n)));
  assert.ok(metadata.clips.some(n=>/^idle$/i.test(n)));
  const j=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  assert.ok(j.images?.length>=2);
  assert.ok(j.nodes.some(n=>n.name==='pelvis'));
  assert.ok(j.nodes.some(n=>n.name==='head'));
  assert.ok(j.nodes.some(n=>String(n.name).startsWith('Hair_')));
  assert.ok(j.nodes.some(n=>String(n.name).startsWith('Cloth_')));
 });
}
