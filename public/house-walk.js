
export const roomAt=(x,z)=>z>=0?(x<0?'living':'dining'):(x<0?'kitchen':x>4.1?'wardrobe':'bedroom');
export const spots=[
 {id:'sofa',label:'Koltuk',room:'living',x:-4.4,z:3.25,r:1.65},
 {id:'tv',label:'Televizyon',room:'living',x:-1.95,z:3,r:1.4},
 {id:'stove',label:'Ocak ve tezgâh',room:'kitchen',x:-4.6,z:-3.6,r:1.55},
 {id:'island',label:'Mutfak tezgâhı',room:'kitchen',x:-3.55,z:-1.35,r:1.45},
 {id:'table',label:'Yemek masası',room:'dining',x:3.3,z:4.1,r:1.75},
 {id:'bed',label:'Yatak',room:'bedroom',x:2.05,z:-.95,r:1.6},
 {id:'wardrobe',label:'Gardırop',room:'wardrobe',x:5.55,z:-3.6,r:1.55}
];
export function obstacles(d={}){
 const a=[[-5.25,0,3.5,.13],[2.9,0,5.8,.13],[0,-4.5,.14,1.85],[0,3.8,.14,3.3],[4.1,-4.3,.14,2.3],[-5.2,3.15,1.08,3.4],[-3.4,3.1,1.38,1.38],[-1.3,3,.52,2.5],[-4,-4.88,5.75,.91],[-.95,-4.85,1.12,.84],[-3.6,-2.45,2.82,1.27],[3.3,2.7,2.3,1.6],[2.05,-2.9,2.24,3.05],[.51,-3.8,.56,.59],[3.59,-3.8,.56,.59],[5.55,-4.5,2.47,.82],[6.15,-2.6,.82,.32]];
 if(d.sofaShape===1)a.push([-4.22,4.33,1.35,1.08]);if(d.sofaShape===2)a.push([-4.21,2.02,1.65,1.05]);return a;
}
export function passable(x,z,d={},r=.23){return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=6.68&&Math.abs(z)<=5.18&&!obstacles(d).some(([cx,cz,w,h])=>Math.abs(x-cx)<w/2+r&&Math.abs(z-cz)<h/2+r)}
export function nearestFree(x,z,d={}){if(passable(x,z,d))return{x,z};for(let r=.15;r<4;r+=.15)for(let i=0;i<24;i++){let a=i*Math.PI/12,nx=x+Math.cos(a)*r,nz=z+Math.sin(a)*r;if(passable(nx,nz,d))return{x:nx,z:nz}}return{x:-.5,z:.55}}
export function stepWalk(p,u,v,orbit,dt,d={}){
 const mag=Math.hypot(u,v);if(mag<.08)return {...p,moving:false};
 const scale=Math.min(1,mag)/mag,dx=(Math.cos(orbit)*u+Math.sin(orbit)*v)*scale,dz=(-Math.sin(orbit)*u+Math.cos(orbit)*v)*scale;
 const stride=Math.min(.065,Math.max(0,dt))*2.65;let x=p.x,z=p.z;
 if(passable(x+dx*stride,z,d))x+=dx*stride;if(passable(x,z+dz*stride,d))z+=dz*stride;
 return {x,z,rot:Math.atan2(dx,dz),moving:Math.hypot(x-p.x,z-p.z)>.0001};
}
export function nearby(p){return spots.map(s=>({...s,distance:Math.hypot(p.x-s.x,p.z-s.z)})).filter(s=>s.distance<s.r).sort((a,b)=>a.distance-b.distance)[0]||null}
