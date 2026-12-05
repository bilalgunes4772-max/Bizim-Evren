
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
const fixture=String.raw`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/universe.css"><main><div id="host"></div><p id="status"></p></main><script type="module">
import {mountLife,initialLife} from '/life.js';
let row={kind:'living_island',version:0,payload:initialLife()};let receivers=[];
const db={from(table){let update;const q={select(){return q},eq(){return q},gte(){return q},order(){return q},limit(){return q},maybeSingle:async()=>({data:row}),single:async()=>({data:row}),update(p){update=p;return q},then(fn){if(update){row={...row,...update};return fn({data:[row]})}return fn({data:[],count:0})}};return q}};
window.app=await mountLife(document.getElementById('host'),{db,user:{id:'fixture-user'},member:'Bilal',notify:t=>document.getElementById('status').textContent=t,go:()=>{},context:{send(){},bindPosition(fn){receivers.push(fn)},unbindPosition(fn){receivers=receivers.filter(f=>f!==fn)}}});
window.receive=p=>receivers.forEach(fn=>fn(p));window.ready=true;
</script></html>`;
const server=createServer(async(req,res)=>{try{let path=new URL(req.url,'http://localhost').pathname;if(path==='/'){res.setHeader('content-type','text/html');res.end(fixture);return}let file=path==='/three.module.js'?resolve('node_modules/three/build/three.module.js'):resolve('public',path.slice(1));let mime={'.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'}[extname(file)]||'application/octet-stream';res.setHeader('content-type',mime);res.end(await readFile(file))}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let url='http://127.0.0.1:'+server.address().port;let browser;
try{
browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('browser-artifacts',{recursive:true});
for(let viewport of [{width:1280,height:800},{width:393,height:873}]){
let page=await browser.newPage({viewport,deviceScaleFactor:1,isMobile:viewport.width<500,hasTouch:viewport.width<500});let errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text())});
await page.route('https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js',route=>route.fulfill({path:'node_modules/three/build/three.module.js',contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}}));
await page.goto(url);await page.waitForFunction(()=>window.ready===true,{timeout:30000});await page.waitForSelector('.lifeViewport canvas');await page.waitForTimeout(1800);
assert.equal(await page.locator('.lifeFallback').count(),0,'WebGL scene fell back');
let dimensions=await page.locator('canvas').evaluate(c=>({w:c.width,h:c.height,ctx:!!(c.getContext('webgl2')||c.getContext('webgl'))}));assert.ok(dimensions.w>250&&dimensions.h>250&&dimensions.ctx,'WebGL unavailable');
await page.screenshot({path:'browser-artifacts/island-'+viewport.width+'.png'});
await page.getByRole('button',{name:'Tam ekran keşif',exact:true}).click();assert.equal(await page.locator('.lifeScene.immersive').count(),1);await page.getByRole('button',{name:'Tam ekranı kapat',exact:true}).click();
await page.getByRole('button',{name:'Evimiz',exact:true}).click();await page.waitForTimeout(1200);assert.equal(await page.getByRole('button',{name:'Mektup masası'}).count(),1);await page.screenshot({path:'browser-artifacts/cabin-'+viewport.width+'.png'});
await page.getByRole('button',{name:'Bahçemiz',exact:true}).click();await page.getByRole('button',{name:'Lavanta · 12 ✦'}).click();await page.waitForTimeout(300);assert.equal(await page.getByRole('button',{name:'Sula',exact:true}).count(),1);
await page.getByRole('button',{name:'Sevgi işareti gönder',exact:true}).click();await page.evaluate(()=>window.receive({x:1,z:2}));await page.waitForTimeout(300);
assert.deepEqual(errors,[],'browser console errors');console.log('PASS real Chromium WebGL, navigation, fullscreen, garden and partner gesture '+viewport.width+'px');await page.close();
}
}finally{await browser?.close();server.close()}
