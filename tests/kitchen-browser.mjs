import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
import {initialKitchen,KITCHEN_KIND,recipes} from '../public/kitchen-duet.js';
let row={kind:KITCHEN_KIND,version:0,payload:initialKitchen()};
const fixture=`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/universe.css"><link rel="stylesheet" href="/kitchen-duet.css"><body><main><div id="host"></div><p id="status"></p></main><script type="module">
import {mountKitchen} from '/kitchen-duet.js';
const member=new URLSearchParams(location.search).get('member');
const db={from(){let version,change;const q={select(){return q},eq(k,v){if(k==='version')version=v;return q},maybeSingle:async()=>({data:await(await fetch('/state')).json()}),update(p){change=p;return q},then(fn,reject){return fetch('/state',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({version,change})}).then(r=>r.json()).then(fn,reject)}};return q}};
window.app=await mountKitchen(document.getElementById('host'),{db,member,go:k=>window.lastRoute=k,notify:t=>document.getElementById('status').textContent=t});window.ready=true;
</script></body></html>`;
const server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname;if(p==='/state'){res.setHeader('content-type','application/json');if(req.method==='POST'){let body='';for await(const x of req)body+=x;const {version,change}=JSON.parse(body);if(version===row.version){row={...row,...change};res.end(JSON.stringify({data:[row]}))}else res.end(JSON.stringify({data:[]}))}else res.end(JSON.stringify(row));return}if(p==='/'){res.setHeader('content-type','text/html');res.end(fixture);return}res.setHeader('content-type',{'.js':'application/javascript','.css':'text/css'}[extname(p)]||'application/octet-stream');res.end(await readFile(resolve('public',p.slice(1))))}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
let browser;
const waitState=async(fn)=>{const until=Date.now()+12000;while(Date.now()<until){if(fn(row.payload))return;await new Promise(r=>setTimeout(r,50))}assert.fail('Kitchen state did not advance: '+JSON.stringify(row.payload))};
try{browser=await chromium.launch({headless:true,args:['--no-sandbox']});const a=await browser.newPage({viewport:{width:1280,height:850}}),b=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true});const errors=[];for(const p of [a,b])p.on('pageerror',e=>errors.push(e.message));await Promise.all([a.goto(url+'?member=Bilal'),b.goto(url+'?member=Elif')]);await Promise.all([a.waitForFunction(()=>window.ready),b.waitForFunction(()=>window.ready)]);
await a.getByRole('button',{name:'Hazırım',exact:true}).click();await waitState(s=>s.ready.Bilal);assert.equal(row.payload.phase,'lobby');await b.getByRole('button',{name:'Hazırım',exact:true}).click();await waitState(s=>s.phase==='active');
await a.getByRole('button',{name:'Makarna',exact:true}).waitFor();await b.getByRole('button',{name:'Haşla',exact:true}).waitFor();assert.equal(await b.getByRole('button',{name:'Haşla',exact:true}).isDisabled(),true);
await a.getByRole('button',{name:'Süt',exact:true}).click();await waitState(s=>s.mistakes===1);
for(let i=0;i<3;i++){await a.getByRole('button',{name:recipes[0].steps[i][0],exact:true}).click();await waitState(s=>s.stage==='cook'&&s.step===i);await b.getByRole('button',{name:recipes[0].steps[i][1],exact:true}).click();await waitState(s=>s.step===i+1)}
assert.equal(row.payload.phase,'result');assert.equal(row.payload.success,true);assert.ok(row.payload.score>0);await a.getByText('Birlikte başardınız!',{exact:true}).waitFor();await b.getByText('Birlikte başardınız!',{exact:true}).waitFor();await mkdir('browser-artifacts',{recursive:true});await b.screenshot({path:'browser-artifacts/kitchen-duet-mobile.png',fullPage:true});assert.equal(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await a.getByRole('button',{name:'Sonraki tarif'}).click();await waitState(s=>s.round===1);assert.deepEqual(errors,[]);console.log('PASS two-player ready, separate roles, timed mistake, all three steps, score, mobile layout and role swap');
}finally{await browser?.close();server.close()}
