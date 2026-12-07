import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const out='generated-humans';
await mkdir(out,{recursive:true});
const characters=[
 {name:'Bilal',sex:'male',hair:'short04',skin:'#c9977f',face:{jawWidth:.27,chin:.06,noseWidth:.13,noseLength:.10,eyeSize:-.18,eyeSpacing:-.04,cheekbones:.10,lips:.05,forehead:.06},outfits:{
 white:[['tshirt','jeans','shoes'],{'tshirt':'#eeeae4','jeans':'#282c32','shoes':'#e7e7e3'}],
 black:[['tshirt','jeans','jacket','shoes'],{'tshirt':'#232326','jeans':'#202125','jacket':'#29292d','shoes':'#eeeae4'}],
 denim:[['tshirt','jeans','jacket','shoes'],{'tshirt':'#e9e5dc','jeans':'#29323b','jacket':'#68849d','shoes':'#e7e7e3'}],
 home:[['hoodie','jeans','shoes'],{'hoodie':'#77797c','jeans':'#96928d','shoes':'#c6bcb1'}],
 formal:[['shirt','jeans','jacket','shoes'],{'shirt':'#25262a','jeans':'#26282b','jacket':'#24262a','shoes':'#252222'}]}},
 {name:'Elif',sex:'female',hair:'long01',skin:'#d3a38d',face:{jawWidth:-.18,chin:-.06,noseWidth:-.12,noseLength:.02,eyeSize:.27,eyeSpacing:.02,eyeTilt:.10,cheekbones:.12,lips:.16,forehead:.03},outfits:{
 blue:[['dress','shoes'],{'dress':'#91b0ce','shoes':'#e8d9c9'}],
 red:[['dress','shoes'],{'dress':'#a72337','shoes':'#282328'}],
 black:[['dress','shoes'],{'dress':'#242328','shoes':'#252126'}],
 home:[['hoodie','jeans','shoes'],{'hoodie':'#e7d8c3','jeans':'#a09b96','shoes':'#ded4c8'}],
 casual:[['tshirt','jeans','shoes'],{'tshirt':'#62483e','jeans':'#85a2bd','shoes':'#eeeae4'}]}}
];
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1100,height:850}});
page.on('pageerror',e=>console.error('viewer:',e.message));
await page.goto('http://127.0.0.1:8765/?lang=en&cloth=0&breast=0&blink=0&look=off',{timeout:120000});
await page.waitForFunction(()=>window.__ready&&window.__export,{timeout:120000});
const manifest=[];
for(const p of characters){
 await page.evaluate(async p=>{await window.__set('sex',p.sex);for(const [k,v] of Object.entries(p.face))await window.__set(k,v);await window.__set('skin',p.skin);await window.__set('eyeColor','#553a27');await window.__set('hairColor','#29211e');await window.__set('browColor','#382a24');await window.__set('hair',p.hair);},p);
 for(const [outfit,[items,colors]] of Object.entries(p.outfits)){
 const data=await page.evaluate(async ({items,colors})=>{await window.__set('outfit',items);for(const [id,primary] of Object.entries(colors))await window.__set('clothColor',{id,primary,secondary:primary});const buffer=await window.__export({shape:'baked',pose:'rest',animations:['idle','walk'],fps:30,textureSize:1024,removeHiddenSkin:true,dynamicMorphs:false,quantize:false});const bytes=new Uint8Array(buffer);let b64='';for(let i=0;i<bytes.length;i+=16384)b64+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(b64);},{items,colors});
 const bytes=Buffer.from(data,'base64'),name=p.name.toLowerCase()+'-'+outfit+'.glb';
 if(bytes.length>25*1024*1024||bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(8)!==bytes.length)throw Error('Invalid GLB '+name);
 const j=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString('utf8'));
 if(!j.skins?.length||!j.nodes.some(n=>Number.isInteger(n.skin))||!j.animations?.some(a=>/walk/i.test(a.name)))throw Error('Missing rig or walk '+name);
 if([...(j.images||[]),...(j.buffers||[])].some(x=>x.uri&&!x.uri.startsWith('data:')))throw Error('External resource '+name);
 const verts=j.meshes.flatMap(m=>m.primitives).reduce((sum,p)=>sum+(j.accessors[p.attributes.POSITION]?.count||0),0);
 if(verts>300000)throw Error('Too many vertices '+name);
 await writeFile(out+'/'+name,bytes);
 manifest.push({name,bytes:bytes.length,vertices:verts,clips:j.animations.map(a=>a.name)});
 await page.screenshot({path:out+'/'+name.replace('.glb','.png')});
 console.log('Exported',name,bytes.length,verts);
 }
}
await writeFile(out+'/manifest.json',JSON.stringify({source:'MakeHuman / CharacterCreator CC0 output',models:manifest},null,2));
}finally{await browser.close()}
