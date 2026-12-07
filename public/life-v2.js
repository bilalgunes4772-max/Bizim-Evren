// Scene-independent interaction camera, body alignment and outfit selection.
export const isBed=k=>k==='lie'||k==='sleep';
export const isSeated=k=>['sit','movie','table','eat'].includes(k);
export const isWork=k=>['cook','coffee','serve','eat','dress'].includes(k);
export function avatarAsset(member,outfit){
 const allowed={Bilal:['white','black','denim','home','formal'],Elif:['blue','red','black','home','casual']};
 if(!allowed[member]?.includes(outfit))return null;
 return './characters/humans/'+member.toLowerCase()+'-'+outfit+'.glb';
}
export function interactionCamera(action,close,aspect,zoom=1){
 if(!close)return null;
 const a=Math.max(.5,aspect),z=Math.sqrt(Math.max(.7,Math.min(2.8,zoom))),w=Math.max(1,.9/a);
 if(isBed(action))return {height:2.3/z,distance:3.8*w/z,fov:43,y:.91,forward:-1.38,side:1.1,mode:'bed'};
 if(action==='cook'||action==='coffee')return {height:.95/z,distance:3.2*w/z,fov:48,y:1.20,forward:.29,side:1.15,mode:'kitchen'};
 if(action==='eat'||action==='table')return {height:.85/z,distance:3.1*w/z,fov:47,y:1.11,forward:.22,side:1.0,mode:'dining'};
 if(action==='dress')return {height:.65/z,distance:3.5*w/z,fov:45,y:1.0,forward:0,side:.65,mode:'wardrobe'};
 return {height:.65/z,distance:3.1*w/z,fov:48,y:1.05,forward:0,side:0,mode:'character'};
}
export function stance(action,elapsed){if(isBed(action))return elapsed<.65?'seat':elapsed<1.65?'recline':action==='sleep'?'sleep':'rest';if(action==='dress')return elapsed<.75?'reach':elapsed<1.6?'change':'stand';return action}
