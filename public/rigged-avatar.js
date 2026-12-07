import {actionMotion,bedMotion} from './life-choreography.js?v=1';

export const LIMIT=25*1024*1024;
const base='https://cdn.jsdelivr.net/npm/three@0.160.1/examples/jsm/loaders/GLTFLoader.js';
export function inspectGlb(data){
 if(!(data instanceof ArrayBuffer)||data.byteLength<20||data.byteLength>LIMIT)throw Error('GLB dosyası 25 MB altında olmalı.');
 let dv=new DataView(data);if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==data.byteLength||dv.getUint32(16,true)!==0x4e4f534a)throw Error('Geçerli GLB 2.0 dosyası değil.');
 let n=dv.getUint32(12,true);if(n>data.byteLength-20)throw Error('GLB dosyası bozuk.');
 let j;try{j=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,n)))}catch{throw Error('GLB verisi bozuk.')}
 if(!j.skins?.length||!j.nodes?.some(x=>Number.isInteger(x.skin)))throw Error('Model bir insan iskeleti ve skin içermeli.');
 if([...(j.buffers||[]),...(j.images||[])].some(x=>typeof x.uri==='string'&&!x.uri.startsWith('data:')))throw Error('Model harici dosya içermemeli. Dokuları GLB içine göm.');
 let unsupported=(j.extensionsRequired||[]).filter(x=>['KHR_draco_mesh_compression','EXT_meshopt_compression','KHR_texture_basisu'].includes(x));if(unsupported.length)throw Error('Sıkıştırılmamış GLB olarak dışa aktar.');
 let vertices=(j.meshes||[]).flatMap(m=>m.primitives||[]).reduce((sum,p)=>sum+(j.accessors?.[p.attributes?.POSITION]?.count||0),0);
 if(vertices>300000)throw Error('Mobil kullanım için model 300 bin verteks altında olmalı.');
 return {vertices,clips:(j.animations||[]).map((a,i)=>a.name||'Animation '+(i+1))};
}
export const matches={
 stand:/idle|stand|breath/i,walk:/walk|locomotion/i,sit:/sit|seated/i,movie:/sit|seated/i,table:/sit|seated/i,
 eat:/eat|drink/i,cook:/cook|stir|chop/i,coffee:/drink|pour|cook/i,serve:/carry|serve/i,dress:/dress|idle/i,lie:/lie|lying|lay|sleep/i,sleep:/sleep|lie|lying/i,hug:/hug|embrace/i
};
function norm(s){return s.toLowerCase().replace(/[^a-z0-9]/g,'').replace(/mixamorig|armature|bip001|bip01/g,'')}
function findBone(bones,words){for(let q of words){let b=bones.find(b=>norm(b.name)===q||norm(b.name).endsWith(q));if(b)return b}return null}
const aliases={hips:['hips','pelvis'],spine:['spine1','spine01','spine','chest'],head:['head'],leftHand:['lefthand','handl','lhand'],rightHand:['righthand','handr','rhand'],leftArm:['leftarm','leftupperarm','upperarml','lupperarm'],rightArm:['rightarm','rightupperarm','upperarmr','rupperarm'],leftForeArm:['leftforearm','leftlowerarm','lowerarml','lforearm'],rightForeArm:['rightforearm','rightlowerarm','lowerarmr','rforearm'],leftLeg:['leftupleg','leftthigh','upperlegl','thighl','lthigh'],rightLeg:['rightupleg','rightthigh','upperlegr','thighr','rthigh'],leftKnee:['leftleg','leftshin','lowerlegl','calfl','leftlowerleg'],rightKnee:['rightleg','rightshin','lowerlegr','calfr','rightlowerleg'],leftFoot:['leftfoot','footl','lfoot'],rightFoot:['rightfoot','footr','rfoot']};
function disposeAsset(obj){const geo=new Set(),mat=new Set(),tex=new Set();obj.traverse(o=>{if(o.geometry)geo.add(o.geometry);for(let m of [].concat(o.material||[])){mat.add(m);for(let v of Object.values(m))if(v?.isTexture)tex.add(v)}});geo.forEach(x=>x.dispose());mat.forEach(x=>x.dispose());tex.forEach(x=>x.dispose())}
let loaderPromise;
export async function createRiggedActor(T,buffer,height=1.85,preset=null){
 const metadata=inspectGlb(buffer);
 if(!loaderPromise)loaderPromise=import(base).catch(e=>{loaderPromise=null;throw e});
 let {GLTFLoader}=await loaderPromise,loader=new GLTFLoader(),gltf=await loader.parseAsync(buffer,'');
 const model=gltf.scene,container=new T.Group(),pivot=new T.Group();container.add(pivot);pivot.add(model);
 const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 if(!Number.isFinite(size.y)||size.y<.001||size.y>100000){disposeAsset(model);throw Error('Model boyutu geçersiz.')}
 model.position.sub(new T.Vector3(center.x,bounds.min.y,center.z));pivot.scale.setScalar(height/size.y);
 const bones=[];let skinned=0;model.traverse(o=>{if(o.isBone)bones.push(o);if(o.isSkinnedMesh)skinned++;if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});
 if(!skinned){disposeAsset(model);throw Error('Modelin hareketli skin verisi yok.')}
 const rig=Object.fromEntries(Object.entries(aliases).map(([key,words])=>[key,findBone(bones,words)]));
 const rest=new Map(bones.map(b=>[b,b.quaternion.clone()])),mixer=new T.AnimationMixer(model),humanoid=!!bones.find(b=>b.name==='pelvis')&&!!bones.find(b=>b.name==='thigh_l');
 const clips=gltf.animations.map(c=>{let tracks=c.tracks.filter(t=>!(/(^|[./:])(position|translation)$/.test(t.name)&&/hips|pelvis|root|armature/i.test(t.name)));return new T.AnimationClip(c.name,c.duration,tracks)});
 const outfitMaterials={top:new Set(),bottom:new Set()};if(preset)model.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material||[])){if((preset==='Bilal'&&m.name==='LightBrown')||(preset==='Elif'&&m.name==='White'))outfitMaterials.top.add(m);if((preset==='Bilal'&&m.name==='LightBlue')||(preset==='Elif'&&m.name==='Orange'))outfitMaterials.bottom.add(m)}});
 function setOutfit(key){if(!preset)return;const colors={white:[0xf3eee5,0x333b45],black:[0x29282d,0x27272c],denim:[0x67859c,0x343c46],home:[0xbeb0a1,0xa49a92],formal:[0x38434e,0x272b30],blue:[0x85a8cc,0x313f54],red:[0xc64148,0x35313c],casual:[0xe4d9cb,0x5e6c81]}[key];if(colors){for(const m of outfitMaterials.top)m.color?.set(colors[0]);for(const m of outfitMaterials.bottom)m.color?.set(colors[1])}}
 const blinkTargets=[];model.traverse(o=>{if(o.morphTargetDictionary&&o.morphTargetInfluences)for(const [n,i] of Object.entries(o.morphTargetDictionary))if(/^blink/i.test(n))blinkTargets.push([o,i])});
 let active=null,activeKey='',time=0,disposed=false,angle=0,vertical=0,shift=0;const deltaQ=new T.Quaternion(),sideQ=new T.Quaternion(),axis=new T.Vector3(1,0,0),sideAxis=new T.Vector3(0,0,1);
 function local(b,x,dt,z=0){if(!b)return;deltaQ.setFromAxisAngle(axis,x);sideQ.setFromAxisAngle(sideAxis,z);let dest=rest.get(b).clone().multiply(deltaQ).multiply(sideQ);b.quaternion.slerp(dest,1-Math.exp(-9*dt))}
 const v1=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3(),v4=new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion();
 // Aim a joint in world space; preserve its current twist. The child point is
 // read after updating matrices so differing bind-pose bone axes are supported.
 function aim(b,child,target,dt){if(!b||!child||!b.parent)return;b.updateWorldMatrix(true,true);b.getWorldPosition(v1);child.getWorldPosition(v2);v2.sub(v1).normalize();v3.copy(target).sub(v1).normalize();if(v2.lengthSq()<.1||v3.lengthSq()<.1)return;q1.setFromUnitVectors(v2,v3);b.getWorldQuaternion(q2);q1.multiply(q2);b.parent.getWorldQuaternion(q2).invert();q1.premultiply(q2);b.quaternion.slerp(q1,humanoid?1:1-Math.exp(-18*dt));b.updateWorldMatrix(true,true)}
 function reach(side,point,dt){const upper=rig[side+'Arm'],lower=rig[side+'ForeArm'],hand=rig[side+'Hand'];if(!upper||!lower||!hand)return;container.parent.updateWorldMatrix(true,false);const target=container.parent.localToWorld(new T.Vector3(...point));upper.getWorldPosition(v1);lower.getWorldPosition(v2);hand.getWorldPosition(v3);const shoulder=v1.clone(),a=v1.distanceTo(v2),b=v2.distanceTo(v3),dir=target.clone().sub(shoulder),distance=Math.max(.03,Math.min(a+b-.002,dir.length()));dir.normalize();const x=(a*a-b*b+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,a*a-x*x));let pole=new T.Vector3(side==='left'?-.6:.6,-1,-.12).applyQuaternion(container.parent.getWorldQuaternion(new T.Quaternion()));pole.addScaledVector(dir,-pole.dot(dir)).normalize();let elbow=shoulder.clone().addScaledVector(dir,x).addScaledVector(pole,h);aim(upper,lower,elbow,dt);aim(lower,hand,target,dt)}
 function poseLeg(side,sit,dt){const thigh=rig[side+'Leg'],knee=rig[side+'Knee'],foot=rig[side+'Foot'];if(!thigh||!knee||!foot||sit<.001)return;container.updateWorldMatrix(true,true);const q=container.getWorldQuaternion(new T.Quaternion()),hip=thigh.getWorldPosition(new T.Vector3()),k=knee.getWorldPosition(new T.Vector3()),f=foot.getWorldPosition(new T.Vector3()),l1=hip.distanceTo(k),l2=k.distanceTo(f),direction=new T.Vector3(0,-Math.cos(sit*Math.PI/2),Math.sin(sit*Math.PI/2)).applyQuaternion(q),kTarget=hip.clone().addScaledVector(direction,l1);aim(thigh,knee,kTarget,dt);const shinDirection=new T.Vector3(0,-1,0).applyQuaternion(q);aim(knee,foot,kTarget.clone().addScaledVector(shinDirection,l2),dt)}
 function handPosition(side,out){const b=rig[side+'Hand']||rig[side+'ForeArm'];return b?b.getWorldPosition(out):null}
 function frame(action,dt,walking,pose){
 if(disposed)return;time+=dt;let key=walking?'walk':action,staged=['cook','coffee','serve','eat','dress','lie','sleep'].includes(key),clip=staged?null:clips.find(c=>matches[key]?.test(c.name));if(humanoid&&!clip)clip=clips.find(c=>matches.stand.test(c.name));
 if(activeKey!==key){activeKey=key;if(active){active.fadeOut(.20);active=null}if(clip){active=mixer.clipAction(clip);active.reset().fadeIn(.22).play()}}
 if(active&&key==='walk')active.setEffectiveTimeScale(Math.max(.55,Math.min(1.6,(pose.speed||0)/1.75)));mixer.update(dt);
 // Use authored clips when available; otherwise animate recognized humanoid joints.
 let bed=bedMotion(pose.lie),sit=Math.max(pose.sit,bed.sit),lie=bed.recline,walk=pose.walk,blend=1-Math.exp(-9*dt);
 angle+=((-Math.PI/2*lie)-angle)*blend;vertical+=(((pose.lie>.001?bed.lift-.33*bed.sit:-.33*sit))-vertical)*blend;shift+=(bed.offset-shift)*blend;
 container.position.set(0,vertical,shift);container.rotation.x=angle;
 if(!humanoid&&(!clip||key==='eat')){
 let phase=Number.isFinite(pose.phase)?pose.phase:time*8,step=Math.sin(phase),work=['cook','coffee','serve','eat'].includes(key);
 local(rig.leftLeg,-1.3*sit+step*.45*walk,dt);local(rig.rightLeg,-1.3*sit-step*.45*walk,dt);
 local(rig.leftKnee,1.4*sit+Math.max(0,-step)*.65*walk,dt);local(rig.rightKnee,1.4*sit+Math.max(0,step)*.65*walk,dt);
 if(!clip){local(rig.leftArm,-step*.36*walk-(work?.65:.04),dt);local(rig.rightArm,step*.36*walk-(work?.65:.04),dt);
 local(rig.leftForeArm,work?-.9+Math.sin(time*3)*.25:-.12,dt);local(rig.rightForeArm,work?-.9+Math.cos(time*3)*.25:-.12,dt);local(rig.spine,work?.08:Math.sin(time*1.4)*.016,dt);if(pose.hug>.001){let e=pose.hug;local(rig.leftArm,-1.15*e,dt,.30*e);local(rig.rightArm,-1.15*e,dt,-.30*e);local(rig.leftForeArm,-.95*e,dt);local(rig.rightForeArm,-.95*e,dt);local(rig.spine,.10*e,dt)}}
 }
 if(humanoid&&sit>.001){poseLeg('left',sit,dt);poseLeg('right',sit,dt)}
 if(humanoid&&pose.hug>.1){reach('left',[-.20,1.20,.40],dt);reach('right',[.20,1.20,.40],dt)}
 if(humanoid&&lie>.1){const armY=.93+(1-lie)*.1;reach('left',[-.23,armY,-.88],dt);reach('right',[.23,armY,-.88],dt)}
 if(staged&&['cook','coffee','serve','eat','dress'].includes(key)){const m=actionMotion(key,pose.actionTime||0);local(rig.spine,m.lean,dt);local(rig.head,m.look,dt);reach('left',m.left,dt);reach('right',m.right,dt)}
 if(key==='sleep'){local(rig.spine,.013*Math.sin(time*1.7),dt);local(rig.head,.04,dt);}
 for(const [o,i] of blinkTargets)o.morphTargetInfluences[i]=key==='sleep'?1:(time%5.1<.1?1:0);
 // Sit and lie clips generally already contain their own body displacement.
 if(!humanoid&&clip&&['sit','movie','table'].includes(key))container.position.y=0;
 if(!humanoid&&clip&&['lie','sleep'].includes(key)){container.rotation.x=0;container.position.y=.75;container.position.z=0}
 }
 function dispose(){if(disposed)return;disposed=true;mixer.stopAllAction();mixer.uncacheRoot(model);container.removeFromParent();disposeAsset(model)}
 return {object:container,metadata,frame,dispose,setOutfit,handPosition}
}
