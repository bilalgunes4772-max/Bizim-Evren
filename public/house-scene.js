
import {names} from './house-state.js';
import {createRiggedActor} from './rigged-avatar.js?v=2';
export async function createHouseScene(host,select){
 const T=await import('https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js');if(!host.isConnected)throw Error('Ev kapatıldı.');
 const scene=new T.Scene();scene.background=new T.Color(0x23272c);const camera=new T.OrthographicCamera(-10,10,10,-10,.1,100),renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.14;host.append(renderer.domElement);const cvs=renderer.domElement;cvs.style.cssText='display:block;width:100%;height:100%;touch-action:none';let disposed=false,raf,last=0,zoom=1,orbit=.67,focus='all',state=null;
 const sun=new T.DirectionalLight(0xffe3c5,3.4);sun.position.set(-6,16,9);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,far:40});sun.shadow.bias=-.0004;const ambient=new T.HemisphereLight(0xdde5ff,0x9c8473,2.0);scene.add(sun,ambient);
 const mats=new Set(),geos=new Set(),textures=new Set();function material(color,opt={}){let m=new T.MeshStandardMaterial({color,roughness:.8,...opt});mats.add(m);return m}let wood=material(0x9d7453),trim=material(0x5b493e),plaster=material(0xe6d9c6),stone=material(0xc0b8ac),dark=material(0x323a40),metal=material(0x8e9293,{metalness:.55,roughness:.34}),cream=material(0xe9e0d0),green=material(0x6f8879),rose=material(0xa76c66),black=material(0x25252a),glass=material(0x9fb7cb,{roughness:.16,metalness:.3}),rug=material(0xb4a28a),bedMat=material(0xc9b9a4),cabinet=material(0xb38d67),tableMat=material(0xa78564),wallMat=material(0xded3c1);
 function mesh(g,m,x,y,z,p=scene){geos.add(g);let o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}function box(w,h,d,m,x,y,z,p=scene){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p)}function ell(a,b,c,m,x,y,z,p=scene){let o=mesh(new T.SphereGeometry(1,20,12),m,x,y,z,p);o.scale.set(a,b,c);return o}function cyl(a,b,h,m,x,y,z,p=scene,n=20){return mesh(new T.CylinderGeometry(a,b,h,n),m,x,y,z,p)}function group(x=0,y=0,z=0,p=scene){let g=new T.Group();g.position.set(x,y,z);p.add(g);return g}

 // Premium physically shaded materials, deterministic microtexture and contact shading.
 let seed=1789;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 function surface(kind){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#b7b7b7';x.fillRect(0,0,256,256);for(let i=0;i<8500;i++){let v=90+Math.floor(rand()*110);x.fillStyle='rgba('+v+','+v+','+v+',.19)';x.fillRect(rand()*256,rand()*256,kind==='wood'?1.4:2,kind==='wood'?12+rand()*65:2)}if(kind==='fabric'){x.strokeStyle='#58585830';x.lineWidth=.6;for(let i=0;i<256;i+=4){x.beginPath();x.moveTo(i,0);x.lineTo(i,256);x.moveTo(0,i);x.lineTo(256,i);x.stroke()}}if(kind==='wood'){for(let j=0;j<18;j++){x.strokeStyle='#57575735';x.beginPath();x.moveTo(j*15,0);x.bezierCurveTo(j*15+7,70,j*15-5,180,j*15,256);x.stroke()}}let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,2);t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());textures.add(t);return t}
 const woodBump=surface('wood'),clothBump=surface('fabric'),wallBump=surface('wall');for(let m of [wood,trim,cabinet,tableMat]){m.bumpMap=woodBump;m.bumpScale=.026;m.roughness=.53}for(let m of [cream,green,rug,bedMat,rose]){m.bumpMap=clothBump;m.bumpScale=.018}wallMat.bumpMap=wallBump;wallMat.bumpScale=.009;
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;let sx=shadowCanvas.getContext('2d'),sg=sx.createRadialGradient(64,64,0,64,64,64);sg.addColorStop(0,'rgba(20,17,15,.48)');sg.addColorStop(.5,'rgba(20,17,15,.25)');sg.addColorStop(1,'rgba(20,17,15,0)');sx.fillStyle=sg;sx.fillRect(0,0,128,128);let contactTex=new T.CanvasTexture(shadowCanvas);textures.add(contactTex);let contactMat=new T.MeshBasicMaterial({map:contactTex,transparent:true,depthWrite:false,opacity:.7,polygonOffset:true,polygonOffsetFactor:-1});mats.add(contactMat);
 function contact(x,z,w,d,p=scene){let q=mesh(new T.PlaneGeometry(w,d),contactMat,x,.021,z,p);q.rotation.x=-Math.PI/2;q.castShadow=q.receiveShadow=false;return q}
 const house=group();const regions={living:[-3.5,2.8],kitchen:[-3.5,-2.6],dining:[2.7,2.8],bedroom:[2.6,-2.7],wardrobe:[5.3,-2.7]};const floors=[];
 box(14.1,.32,11.1,trim,0,-.28,0,house);
 for(let [x,z,w,d,m] of [[-3.5,2.75,6.9,5.4,wood],[-3.5,-2.75,6.9,5.4,stone],[3.5,2.75,6.9,5.4,wood],[2.05,-2.75,4.0,5.4,wood],[5.55,-2.75,2.8,5.4,wood]]){let f=box(w,.12,d,m,x,-.05,z,house);floors.push(f);if(m===wood)for(let j=0;j<Math.floor(w/.45);j++)box(.012,.005,d,trim,x-w/2+.25+j*.45,.015,z,house);else for(let j=0;j<Math.floor(w/.65);j++)box(.012,.005,d,cream,x-w/2+.3+j*.65,.015,z,house)}
 // Cutaway walls preserve a clear line of sight to all furniture.
 box(14,.96,.15,wallMat,0,.48,-5.5,house);box(.15,.96,11,wallMat,-7,.48,0,house);box(.12,.45,11,wallMat,7,.225,0,house);box(14,.12,.12,trim,0,.06,5.5,house);
 for(let [x,z,w,d] of [[-5.25,0,3.5,.13],[2.9,0,5.8,.13],[0,-4.5,.14,1.85],[0,3.8,.14,3.3],[4.1,-4.3,.14,2.3]])box(w,.47,d,wallMat,x,.235,z,house);
 // Living room: segmented upholstered sofa, TV, coffee table, shelves.
 const living=group(-3.5,0,2.8,house);box(4.8,.035,3.5,rug,0,.035,0,living);for(let j=0;j<16;j++)box(4.6,.005,.015,cream,0,.055,-1.55+j*.2,living);
 const sofaMat=material(0x6f8879,{bumpMap:clothBump,bumpScale:.018,roughness:.94});const sofa=group(-1.7,0,.35,living);sofa.rotation.y=Math.PI/2;box(3.4,.33,1.08,sofaMat,0,.32,0,sofa);box(3.4,.67,.22,sofaMat,0,.83,-.45,sofa);for(let j=0;j<3;j++){ell(.55,.14,.47,sofaMat,(j-1)*1.02,.59,.05,sofa);ell(.54,.32,.16,sofaMat,(j-1)*1.02,.88,-.33,sofa)}for(let x of [-1.61,1.61]){box(.23,.53,1.09,sofaMat,x,.62,0,sofa);ell(.13,.1,.53,sofaMat,x,.88,0,sofa)}for(let x of [-1.4,1.4])for(let z of [-.4,.4])box(.12,.18,.12,trim,x,.09,z,sofa);let pillow=ell(.30,.29,.13,rose,-1.1,.92,-.14,sofa);pillow.rotation.z=.25;ell(.3,.28,.13,cream,1.1,.93,-.14,sofa);
 cyl(.69,.69,.08,wood,.1,.46,.3,living,48);for(let x of [-.37,.37])for(let z of [-.03,.62])cyl(.035,.05,.42,trim,x,.22,z,living);box(.32,.045,.23,black,.1,.53,.3,living);
 const corner=group(0,0,0,sofa);box(1.08,.33,1.35,sofaMat,-1.18,.32,.98,corner);ell(.49,.14,.62,sofaMat,-1.18,.59,.98,corner);for(let x of [-1.57,-.78])box(.10,.18,.10,trim,x,.09,1.48,corner);const chaise=group(0,0,0,sofa);box(1.05,.33,1.65,sofaMat,1.13,.32,.99,chaise);ell(.49,.14,.76,sofaMat,1.13,.59,.99,chaise);corner.visible=chaise.visible=false;const tv=group(2.2,0,.2,living);tv.rotation.y=-Math.PI/2;box(2.5,.38,.52,wood,0,.23,0,tv);box(2.25,1.27,.12,black,0,1.1,0,tv);const screenC=document.createElement('canvas');screenC.width=512;screenC.height=288;const sc=screenC.getContext('2d'),screenTex=new T.CanvasTexture(screenC);screenTex.colorSpace=T.SRGBColorSpace;textures.add(screenTex);const screenMat=new T.MeshBasicMaterial({map:screenTex});mats.add(screenMat);mesh(new T.PlaneGeometry(2.13,1.15),screenMat,0,1.1,.068,tv);
 // Kitchen: cabinets, refrigerator, stove, sink, chopping board and food.
 const kitchen=group(-3.5,0,-2.75,house);for(let j=0;j<5;j++){let x=-2.8+j*1.15;box(1.11,.85,.83,cabinet,x,.43,-2.13,kitchen);box(1.13,.09,.91,cream,x,.90,-2.13,kitchen);box(.35,.035,.03,metal,x,.66,-1.70,kitchen)}
 box(1.12,2.28,.84,metal,2.55,1.14,-2.1,kitchen);box(.05,.68,.04,dark,2.9,1.3,-1.66,kitchen);box(1.12,.018,.86,dark,2.55,1.55,-2.1,kitchen);
 box(1.15,.055,.74,black,-1.65,.97,-2.1,kitchen);for(let x of [-1.94,-1.37])for(let z of [-2.3,-1.92])cyl(.17,.17,.02,dark,x,1.01,z,kitchen);
 const pan=group(-1.94,1.06,-2.3,kitchen);cyl(.20,.16,.12,black,0,0,0,pan);box(.36,.05,.05,trim,.3,.025,0,pan);const food=ell(.16,.025,.16,rose,0,.071,0,pan);food.visible=false;
 box(.82,.035,.56,metal,.65,.967,-2.14,kitchen);box(.61,.04,.39,dark,.65,.982,-2.14,kitchen);cyl(.025,.025,.25,metal,.65,1.07,-2.44,kitchen);box(.025,.025,.19,metal,.65,1.20,-2.35,kitchen);
 box(.65,.055,.42,wood,-.15,.98,-2.13,kitchen);for(let j=0;j<4;j++)ell(.07,.07,.07,rose,-.36+j*.14,1.06,-2.11,kitchen);
 box(2.65,.87,1.15,cabinet,-.1,.44,.30,kitchen);box(2.82,.10,1.27,cream,-.1,.92,.30,kitchen);for(let x of [-1.05,.87])box(.5,.025,.035,metal,x,.66,.89,kitchen);cyl(.19,.15,.22,cream,.45,1.08,.3,kitchen);
 // Dining area, four chairs, tableware and a visible shared meal.
 const dining=group(3.3,0,2.7,house);box(3.7,.03,3.2,rug,0,.025,0,dining);const rectTable=box(2.3,.10,1.6,tableMat,0,.83,0,dining);const ovalTable=cyl(1.15,1.15,.10,tableMat,0,.83,0,dining,48);ovalTable.scale.z=.72;const roundTable=cyl(1.05,1.05,.10,tableMat,0,.83,0,dining,48);ovalTable.visible=roundTable.visible=false;for(let x of [-.95,.95])for(let z of [-.6,.6])box(.10,.79,.10,trim,x,.40,z,dining);
 for(let z of [-1.11,1.11])for(let x of [-.65,.65]){let c=group(x,0,z,dining);box(.58,.10,.58,wood,0,.45,0,c);box(.58,.48,.08,green,0,.72,z>0?.25:-.25,c);for(let dx of [-.24,.24])for(let dz of [-.24,.24])box(.055,.43,.055,trim,dx,.22,dz,c)}
 const plates=[];for(let z of [-.45,.45]){cyl(.23,.19,.045,cream,-.55,.913,z,dining);cyl(.23,.19,.045,cream,.55,.913,z,dining);let p=ell(.17,.045,.17,rose,z<0?-.55:.55,.96,z,dining);plates.push(p);p.visible=false}
 // Bedroom with distinct pillows and blanket; wardrobe with rails and garments.
 const bedroom=group(2.05,0,-2.7,house);box(2.7,.04,3.65,rug,0,.02,0,bedroom);box(2.24,.35,3.05,wood,0,.25,-.2,bedroom);box(2.12,.26,2.93,cream,0,.55,-.2,bedroom);const headboard=box(2.27,.95,.13,wood,0,.70,-1.71,bedroom);const upholstered=group(0,0,0,bedroom);box(2.27,.95,.20,bedMat,0,.70,-1.70,upholstered);for(let i=0;i<7;i++)ell(.145,.42,.10,bedMat,-.91+i*.30,.73,-1.57,upholstered);upholstered.visible=false;for(let x of [-.54,.54])ell(.48,.13,.32,cream,x,.77,-1.12,bedroom);box(2.10,.095,1.83,bedMat,0,.73,.23,bedroom);for(let x of [-1.54,1.54]){box(.56,.55,.59,wood,x,.28,-1.1,bedroom);box(.56,.03,.05,metal,x,.37,-.79,bedroom);cyl(.055,.08,.23,metal,x,.68,-1.1,bedroom);cyl(.12,.19,.20,cream,x,.86,-1.1,bedroom)}
 const wardrobe=group(5.55,0,-2.7,house);box(2.47,2.02,.20,wood,0,1.02,-2.1,wardrobe);for(let x of [-1.17,1.17])box(.13,2.02,.79,wood,x,1.02,-1.8,wardrobe);box(2.47,.12,.82,wood,0,2.03,-1.8,wardrobe);box(2.25,.07,.67,wood,0,.2,-1.8,wardrobe);let rail=cyl(.028,.028,2.2,metal,0,1.76,-1.72,wardrobe);rail.rotation.z=Math.PI/2;for(let i=0;i<7;i++){let x=-.9+i*.30,m=[cream,dark,rose,glass,green,black,bedMat][i];box(.20,.70,.06,m,x,1.25,-1.72,wardrobe);box(.27,.19,.07,m,x,1.55,-1.72,wardrobe)}box(.74,.84,.10,glass,.60,.87,.1,wardrobe);box(.82,.09,.32,wood,.6,.4,.1,wardrobe);
 const plants=group();function plant(x,z){let p=group(x,0,z,plants);cyl(.25,.18,.4,rose,0,.20,0,p);for(let i=0;i<9;i++){let a=i*2.4;let y=.48+(i%4)*.14;cyl(.016,.016,y,green,Math.cos(a)*.1,.4+y/2,Math.sin(a)*.1,p);let l=ell(.13,.045,.27,green,Math.cos(a)*.20,y+.4,Math.sin(a)*.20,p);l.rotation.y=a}}plant(-6.3,4.6);plant(6.35,4.7);plant(.6,-4.9);
 const frames=group(),pictures=[];for(let i=0;i<3;i++){let f=group(-5.9+i*1.3,.78,-5.36,frames);box(1.02,.65,.065,trim,0,0,0,f);let pic=mesh(new T.PlaneGeometry(.88,.52),cream,0,0,.04,f);pictures.push(pic)}
 // Custom articulated characters, visually inspired by the supplied references.

 // Individually sculpted heads and articulated upper/lower limbs.
 function avatar(name){
 const female=name==='Elif',g=group(),body=group(0,0,0,g),skin=material(female?0xe4b597:0xd5a085,{roughness:.72}),hair=material(female?0x30241f:0x201c1a,{roughness:.55}),hairHi=material(female?0x4b3529:0x382d25,{roughness:.63}),beard=material(0x47372d,{roughness:.97}),eye=material(0x533724,{roughness:.24}),pupil=material(0x161416,{roughness:.24}),white=material(0xf1dfd3),lip=material(female?0xa64f49:0xaa7461),shirt=material(female?0x8faecb:0xf0ede5,{bumpMap:clothBump,bumpScale:.009}),pants=material(0x343c47,{bumpMap:clothBump,bumpScale:.012}),shoe=material(0x25282b),height=female?.94:1.03;
 body.scale.setScalar(height);
 // Lathed garment silhouette, with proper shoulder and waist ratios.
 const hips=group(0,.87,0,body);ell(female?.165:.183,.115,.114,pants,0,0,0,hips);
 const torso=group(0,.94,0,body);
 const profile=female?[[.125,0],[.132,.10],[.128,.22],[.17,.35],[.19,.42],[.14,.47],[.07,.49]]:[[.16,0],[.164,.12],[.188,.27],[.217,.40],[.21,.46],[.084,.50]];
 const garment=mesh(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),32),shirt,0,0,0,torso);garment.scale.z=.66;
 cyl(.064,.078,.15,skin,0,.55,0,torso);
 const head=group(0,.73,0,torso);
 // A continuous facial surface: jaw taper, cheekbone, brow ridge, muzzle and chin.
 const faceGeom=new T.SphereGeometry(1,56,40);
 const attr=faceGeom.attributes.position;
 for(let i=0;i<attr.count;i++){let x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),jaw=1-(female?.25:.13)*Math.max(0,-y),cheek=1+.07*Math.exp(-Math.pow((y+.05)/.34,2));let front=Math.max(0,z);let X=x*(female?.132:.137)*jaw*cheek,Y=y*(female?.185:.190),Z=z*(female?.119:.123)+front*front*(.010*Math.exp(-Math.pow((y+.53)/.20,2))-.009*Math.exp(-Math.pow((y-.18)/.17,2)));attr.setXYZ(i,X,Y,Z)}faceGeom.computeVertexNormals();mesh(faceGeom,skin,0,0,0,head);
 const earMat=material(female?0xc88c79:0xc08c75);for(let s of [-1,1]){ell(.021,.036,.020,skin,s*.130,-.008,-.004,head);ell(.011,.022,.011,earMat,s*.142,-.010,.005,head)}
 // Nose bridge, nostrils, almond eyes, eyelid and curved brows.
 ell(.019,.048,.020,skin,0,.004,.119,head);ell(.023,.019,.027,skin,0,-.031,.139,head);
 for(let s of [-1,1])ell(.009,.006,.010,earMat,s*.018,-.043,.140,head);
 const eyes=[],lids=[];
 function tube(points,r,m,parent){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),Math.max(8,points.length*4),r,6,false),m,0,0,0,parent)}
 for(let s of [-1,1]){let x=s*.056,y=.031,eg=group(x,y,.108,head);ell(.031,.012,.015,white,0,0,0,eg);ell(.0125,.0125,.006,eye,.001,0,.014,eg);ell(.006,.007,.003,pupil,.001,0,.019,eg);ell(.003,.003,.0015,cream,-.003,.004,.022,eg);eyes.push(eg);let lid=ell(.032,.012,.016,skin,x,y,.109,head);lid.visible=false;lids.push(lid);
 tube([[x-.032,y,.106],[x-.015,y+.012,.120],[x+.010,y+.014,.120],[x+.032,y,.106]],female?.0035:.0026,hair,head);
 tube([[x-.036,.071,.106],[x-.016,.081,.118],[x+.009,.079,.119],[x+.034,.069,.110]],female?.006:.008,hair,head)}
 tube([[-.034,-.080,.111],[-.013,-.075,.130],[0,-.078,.133],[.013,-.075,.130],[.034,-.080,.111]],.0058,lip,head);
 tube([[-.029,-.082,.115],[0,-.090,.132],[.029,-.082,.115]],.006,lip,head);
 // The hairline is a shaped cap rather than a floating sphere.
 const capGeom=new T.SphereGeometry(1,48,28,0,Math.PI*2,0,female?1.35:1.36);let ca=capGeom.attributes.position;
 for(let i=0;i<ca.count;i++){let x=ca.getX(i),y=ca.getY(i),z=ca.getZ(i);ca.setXYZ(i,x*(female?.144:.141),.055+y*(female?.145:.141)+(female?0:Math.max(0,z)*.013),z*.129-.012)}capGeom.computeVertexNormals();mesh(capGeom,hair,0,0,0,head);
 const hairLocks=[];
 if(female){
 // Long centre-parted dark waves, with finer highlights and different lengths.
 for(let s of [-1,1])for(let j=0;j<7;j++){let lock=group(s*(.094+j*.009),.124-j*.008,-.025-j*.011,head);let length=.42+(j%3)*.075;let pts=[[0,.012,0],[s*.034,-.085,.011],[s*.019,-.19,-.012],[s*.046,-.29,.025],[s*.020,-length,-.004]];tube(pts,.027+(j%3)*.005,hair,lock);tube(pts.map((v,i)=>[v[0]+s*.006,v[1],v[2]+.023]),.0045,hairHi,lock);hairLocks.push(lock)}
 for(let s of [-1,1])tube([[s*.006,.190,.018],[s*.06,.177,.092],[s*.109,.107,.104],[s*.135,.026,.058],[s*.135,-.13,-.01]],.022,hair,head);
 }else{
 // Textured short crop, swept fringe, tapered sides and a shaped beard.
 for(let j=0;j<12;j++){let x=-.115+j*.020;let y=.168+.020*Math.cos(x*10);tube([[x*.82,.10,-.074],[x,y,-.02],[x-.018,y+.025,.052],[x-.035,.141,.112]],.015+(j%3)*.002,j%3===0?hairHi:hair,head)}
 const beardGeom=new T.SphereGeometry(1,48,22,0,Math.PI*2,Math.PI*.62,Math.PI*.38);let b=beardGeom.attributes.position;for(let i=0;i<b.count;i++){let x=b.getX(i),y=b.getY(i),z=b.getZ(i);b.setXYZ(i,x*.131*(1-.12*Math.max(0,-y)),y*.196,z*.125+.001)}beardGeom.computeVertexNormals();mesh(beardGeom,beard,0,0,0,head);
 for(let s of [-1,1]){tube([[s*.014,-.050,.135],[s*.034,-.053,.127],[s*.050,-.066,.112]],.009,beard,head);tube([[s*.119,.043,.006],[s*.123,-.034,.032],[s*.097,-.102,.069]],.016,beard,head)}
 }
 // Separate elbow and knee pivots, flexible arms and visible shoes.
 const arms=[],forearms=[],legs=[];
 for(let s of [-1,1]){
 let arm=group(s*(female?.186:.214),.41,0,torso);ell(.058,.075,.060,shirt,0,-.037,0,arm);cyl(.055,.041,.19,skin,0,-.125,0,arm);let elbow=group(0,-.223,0,arm);ell(.040,.041,.039,skin,0,0,0,elbow);cyl(.039,.028,.18,skin,0,-.09,0,elbow);ell(.036,.052,.028,skin,0,-.202,.006,elbow);arms.push(arm);forearms.push(elbow);
 let leg=group(s*.083,-.04,0,hips);cyl(.080,.061,.365,pants,0,-.18,0,leg);let knee=group(0,-.365,0,leg);ell(.061,.055,.064,pants,0,0,0,knee);cyl(.059,.040,.335,pants,0,-.165,0,knee);ell(.063,.041,.112,shoe,0,-.345,.039,knee);legs.push({leg,knee})
 }
 const skirt=mesh(new T.LatheGeometry([[.14,0],[.16,.05],[.25,.36],[.28,.41]].map(v=>new T.Vector2(v[0],.41-v[1])),32),shirt,0,.48,0,body);skirt.visible=false;
 const jacket=group(0,0,0,torso);for(let s of [-1,1]){let seam=box(.012,.38,.018,cream,s*.021,.24,.115,jacket);seam.rotation.z=s*.06;box(.065,.055,.018,cream,s*.105,.30,.116,jacket)}jacket.visible=false;
 function outfit(key){if(key===lastOutfit)return;lastOutfit=key;let c={white:[0xf3eee5,0x333b45],black:[0x29282d,0x27272c],denim:[0x67859c,0x343c46],home:[0xbeb0a1,0xa49a92],formal:[0x38434e,0x272b30],blue:[0x85a8cc,0xe4b597],red:[0xc64148,0xe4b597],casual:[0xe4d9cb,0x5e6c81]}[key]||[0xf0ede5,0x343c47];shirt.color.set(c[0]);pants.color.set(c[1]);skirt.visible=female&&['blue','red','black'].includes(key);if(skirt.visible)pants.color.copy(skin.color);jacket.visible=!female&&['denim','formal'].includes(key)}
 let lastOutfit='';let footShadow=contact(0,0,.85,.65,g);
 return {g,body,torso,hips,head,arms,forearms,legs,skirt,eyes,lids,hairLocks,outfit,footShadow,goal:new T.Vector3(),lastKey:'',walking:false,pose:{sit:0,lie:0,walk:0},phase:0,speed:0,route:[]}
 }
 const avatars={Bilal:avatar('Bilal'),Elif:avatar('Elif')};const revisions={Bilal:0,Elif:0};
 async function loadAvatar(n,buffer){if(!avatars[n])throw Error('Geçersiz karakter');const a=avatars[n],rev=++revisions[n];if(!buffer){a.custom?.dispose();a.custom=null;a.body.visible=true;return}let custom=await createRiggedActor(T,buffer,n==='Elif'?1.75:1.85);if(disposed||rev!==revisions[n]){custom.dispose();return}a.custom?.dispose();a.custom=custom;a.g.add(custom.object);a.body.visible=false}
const tags={};for(let n of names){let tag=document.createElement('span');tag.className='houseAvatarTag';tag.textContent=n;host.append(tag);tags[n]=tag}const projected=new T.Vector3();
 const locations={
 living:{stand:[-3.5,3.3,0],sit:[-5.0,3.1,Math.PI/2],movie:[-5.0,3.1,Math.PI/2]},
 kitchen:{stand:[-3.7,-1.2,Math.PI],cook:[-4.7,-3.9,Math.PI],coffee:[-3.3,-3.9,Math.PI]},
 dining:{stand:[2.0,3.9,0],table:[2.65,3.81,Math.PI],eat:[2.65,3.81,Math.PI],serve:[3.3,3.9,Math.PI]},
 bedroom:{stand:[.75,-.65,Math.PI],lie:[1.51,-2.8,Math.PI],sleep:[1.51,-2.8,Math.PI]},
 wardrobe:{stand:[5.4,-1.35,Math.PI],dress:[5.4,-1.35,0]}
 };
 function target(name,p){let q=locations[p.room][p.action]||locations[p.room].stand,second=name==='Elif';let x=q[0],z=q[1],rot=q[2],y=.02;if(second){if(p.room==='living'&&['sit','movie'].includes(p.action))z+=.88;else x+=.89}if(['lie','sleep'].includes(p.action)){y=.77;z=-2.15;rot=0;}return {x,y,z,rot}}

 // Soft area lighting and visible environmental responses.
 contact(-5.2,3.15,2.3,4.1);contact(3.3,2.7,3.5,3.4);contact(2.05,-2.9,3,3.9);
 const tvGlow=new T.PointLight(0x9bbdff,0,4.5,2);tvGlow.position.set(-1.8,1.35,3.0);scene.add(tvGlow);
 const nightGlow=new T.PointLight(0xffba83,0,5,2);nightGlow.position.set(2.1,1.75,-4.0);scene.add(nightGlow);
 const steamCanvas=document.createElement('canvas');steamCanvas.width=steamCanvas.height=64;let pc=steamCanvas.getContext('2d'),pg=pc.createRadialGradient(32,32,0,32,32,31);pg.addColorStop(0,'rgba(235,241,247,.30)');pg.addColorStop(1,'rgba(235,241,247,0)');pc.fillStyle=pg;pc.fillRect(0,0,64,64);let steamTex=new T.CanvasTexture(steamCanvas);textures.add(steamTex);
 let steam=[];for(let i=0;i<12;i++){let m=new T.SpriteMaterial({map:steamTex,transparent:true,depthWrite:false,opacity:0});mats.add(m);let sp=new T.Sprite(m);scene.add(sp);steam.push(sp)}
 const blankets={};for(let n of names){let x=n==='Bilal'?1.51:2.40;let b=box(.84,.13,1.59,bedMat,x,.90,-2.28);b.visible=false;blankets[n]=b}
 let first=true;function update(s){state=s;let d=s.decor;corner.visible=d.sofaShape===1;chaise.visible=d.sofaShape===2;rectTable.visible=!d.tableShape;ovalTable.visible=d.tableShape===1;roundTable.visible=d.tableShape===2;headboard.visible=!d.bedShape;upholstered.visible=d.bedShape===1;sofaMat.color.set([0x6f8879,0xd4c5ad,0x48494d][d.sofa]);rug.color.set([0xb4a28a,0xa76851,0x6e879f][d.rug]);wallMat.color.set([0xded3c1,0xa5a29d,0x627185][d.wall]);bedMat.color.set([0xc9b9a4,0xc38b95,0x4b617a][d.bed]);cabinet.color.set([0xb38d67,0xe0d2bb,0x718b77][d.cabinet]);tableMat.color.set([0xa78564,0x534436,0xe1d9cf][d.table]);sun.color.set([0xffe3c5,0xe5efff,0x9eafff][d.light]);sun.intensity=[3.4,4.2,1.15][d.light];ambient.intensity=[2,2.4,1.1][d.light];plants.visible=d.plant===0;frames.visible=d.frames===0;food.visible=['cooking','ready'].includes(s.meal.phase);plates.forEach((p,i)=>p.visible=s.meal.phase==='served'&&!s.meal.eaten.includes(names[i]));
 for(let n of names){let a=avatars[n],p=s.people[n],t=target(n,p);a.outfit(p.outfit);if(a.goal.x!==t.x||a.goal.z!==t.z){a.route=[];let from=a.g.position;const crosses=from.z*t.z<0||from.x*t.x<0;if(!first&&crosses){if(Math.abs(from.z)>.8)a.route.push(new T.Vector3(from.x,.02,from.z>0?.7:-.7));a.route.push(new T.Vector3(t.x,.02,t.z>0?.7:-.7))}a.goal.set(t.x,.02,t.z);a.route.push(a.goal.clone())}a.target=t;if(first){a.g.position.copy(a.goal);a.route=[];a.g.rotation.y=t.rot}}first=false}
 const look=new T.Vector3(),desired=new T.Vector3();let desiredSpan=10,span=10,portraitName=null,viewHeight=18,viewDistance=19;function setFocus(k){portraitName=null;focus=k;let p=regions[k]||[0,0];desired.set(p[0],0,p[1]);zoom=k==='all'?1:1.8;resize()}
 function portrait(n){if(!avatars[n])return;portraitName=n;zoom=1;focus='portrait';resize()}
 function resize(){let w=host.clientWidth,h=host.clientHeight,aspect=w/Math.max(1,h),r=portraitName?Math.max(.58,.47/aspect):focus==='all'?Math.max(8.3,10.5/aspect):Math.max(3.9,4.7/aspect);r/=zoom/(focus==='all'||portraitName?1:1.8);desiredSpan=r;camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();renderer.setSize(Math.max(1,w),Math.max(1,h),false)}
 const ro=new ResizeObserver(resize);ro.observe(host);resize();
 let drag=null;const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),pointer=new T.Vector2();
 cvs.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,start:e.clientX};cvs.setPointerCapture(e.pointerId)};cvs.onpointermove=e=>{if(drag){orbit+=(e.clientX-drag.x)*.006;drag.x=e.clientX}};cvs.onpointerup=e=>{if(!drag)return;let moved=Math.abs(e.clientX-drag.start)>8;drag=null;if(moved)return;let r=cvs.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);let hit=new T.Vector3();if(ray.ray.intersectPlane(plane,hit)&&Math.abs(hit.x)<7&&Math.abs(hit.z)<5.5){select(hit.z>=0?(hit.x<0?'living':'dining'):(hit.x<0?'kitchen':hit.x>4.1?'wardrobe':'bedroom'))}};cvs.onpointercancel=()=>drag=null;
 let tvAt=0;function television(t){if(t-tvAt<150)return;tvAt=t;sc.fillStyle='#141922';sc.fillRect(0,0,512,288);if(state?.film){let g=sc.createLinearGradient(0,0,0,288);g.addColorStop(0,'#253d63');g.addColorStop(1,'#bd8c78');sc.fillStyle=g;sc.fillRect(0,0,512,288);let title=state.film.title;if(title==='Deniz manzarası'){sc.fillStyle='#396477';sc.fillRect(0,145,512,143);sc.strokeStyle='#b9d0d1';for(let i=0;i<10;i++){sc.beginPath();sc.moveTo(0,151+i*14);for(let x=0;x<512;x+=8)sc.lineTo(x,151+i*14+Math.sin(x*.03+t*.002+i)*3);sc.stroke()}}else if(title==='Yağmurlu şehir'){for(let i=0;i<13;i++){let h=40+(i*37)%135;sc.fillStyle='#202c40';sc.fillRect(i*40,288-h,34,h);sc.fillStyle='#e0c096';for(let j=0;j<h-15;j+=18)sc.fillRect(i*40+10,288-h+8+j,5,5)}sc.strokeStyle='#c7dbf280';for(let i=0;i<60;i++){let x=(i*71+t*.1)%512,y=(i*39+t*.4)%288;sc.beginPath();sc.moveTo(x,y);sc.lineTo(x-7,y+22);sc.stroke()}}else{sc.fillStyle='#e6ddc2';for(let i=0;i<70;i++){sc.beginPath();sc.arc(i*137%512,i*59%235,1+(i%3)*.4,0,7);sc.fill()}}}screenTex.needsUpdate=true}

 // Interpolate locomotion, body weight shifts, turn, sit, lie and hand actions.
 const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),angle=(a,b,k,dt)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*(1-Math.exp(-k*dt));
 let smoothOrbit=orbit;let shadowAt=0;
 function frame(t){if(disposed||!host.isConnected){dispose();return}let dt=last?Math.min(.06,(t-last)/1000):.016;last=t;
 if(portraitName){let a=avatars[portraitName];if(a.custom){desired.copy(a.g.position);desired.y+=1.55+(a.custom.object.position.y||0)}else{a.head.getWorldPosition(desired);desired.y-=.11;}orbit=a.g.rotation.y+.17}look.lerp(desired,1-Math.exp(-dt*4));smoothOrbit=angle(smoothOrbit,orbit,8,dt);span=damp(span,desiredSpan,5,dt);let aspect=host.clientWidth/Math.max(1,host.clientHeight);camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();viewHeight=damp(viewHeight,portraitName?look.y+.10:focus==='all'?18:13.5,4.2,dt);viewDistance=damp(viewDistance,portraitName?3.4:19,4.2,dt);camera.position.set(look.x+Math.sin(smoothOrbit)*viewDistance,viewHeight,look.z+Math.cos(smoothOrbit)*viewDistance);camera.lookAt(look);
 if(state)for(let n of names){let a=avatars[n],p=state.people[n],q=a.route[0]||a.goal,dx=q.x-a.g.position.x,dz=q.z-a.g.position.z,dist=Math.hypot(dx,dz);
 if(dist<.08&&a.route.length){a.route.shift();q=a.route[0]||a.goal;dx=q.x-a.g.position.x;dz=q.z-a.g.position.z;dist=Math.hypot(dx,dz)}
 let walking=dist>.07,pose=a.pose,sit=!walking&&['sit','movie','table','eat'].includes(p.action),lie=!walking&&['lie','sleep'].includes(p.action);
 pose.sit=damp(pose.sit,sit?1:0,5.5,dt);pose.lie=damp(pose.lie,lie?1:0,3.1,dt);pose.walk=damp(pose.walk,walking?1:0,7,dt);
 let speedTarget=walking&&pose.sit<.2&&pose.lie<.2?Math.min(2.05,dist*4+.15):0;a.speed=damp(a.speed,speedTarget,6,dt);a.phase+=dt*(a.speed*4.8+.3);
 if(walking){a.g.rotation.y=angle(a.g.rotation.y,Math.atan2(dx,dz),9,dt);if(dist>.0001){let step=Math.min(dist,a.speed*dt);a.g.position.x+=dx/dist*step;a.g.position.z+=dz/dist*step}}else a.g.rotation.y=angle(a.g.rotation.y,a.target.rot,7,dt);
 let stride=Math.sin(a.phase),bob=Math.cos(a.phase*2);a.body.position.y=-.34*pose.sit+1.01*pose.lie+.017*bob*pose.walk;a.body.position.z=.25*pose.lie;a.body.rotation.x=-Math.PI/2*pose.lie+.10*pose.sit*(1-pose.sit)*4+.055*pose.walk;
 a.torso.rotation.x=.035*Math.sin(t*.0016)+(p.action==='cook'&&!walking?.09:0);a.torso.rotation.z=.028*stride*pose.walk;a.torso.rotation.y=.045*stride*pose.walk;
 let cooking=!walking&&['cook','coffee','serve'].includes(p.action),eating=!walking&&p.action==='eat',dressing=!walking&&p.action==='dress';
 for(let i=0;i<2;i++){let l=a.legs[i],wave=Math.sin(a.phase+i*Math.PI),leg=-Math.PI/2*pose.sit+wave*.49*pose.walk,knee=Math.PI/2*pose.sit+Math.max(0,-wave)*.76*pose.walk;l.leg.rotation.x=damp(l.leg.rotation.x,leg,12,dt);l.knee.rotation.x=damp(l.knee.rotation.x,knee,12,dt);
 let phase=t*.0035+i*1.4,arm=-wave*.39*pose.walk-.24*pose.sit,elbow=-.18-.35*pose.walk;
 if(cooking){arm=-.78+Math.sin(phase)*.20;elbow=-.75+Math.cos(phase*1.5)*.3}
 if(eating&&i===1){let lift=(Math.sin(t*.0023)+1)/2;arm=-.55-lift*.62;elbow=-.48-lift*1.08}
 if(dressing){arm=-.32+Math.sin(phase)*.21;elbow=-.6+Math.cos(phase)*.3}
 if(lie){arm=-.09;elbow=-.10}
 a.arms[i].rotation.x=damp(a.arms[i].rotation.x,arm,9,dt);a.arms[i].rotation.z=damp(a.arms[i].rotation.z,(i===0?-1:1)*(.10+(cooking?.12:0)),8,dt);a.forearms[i].rotation.x=damp(a.forearms[i].rotation.x,elbow,9,dt)}
 a.head.rotation.y=damp(a.head.rotation.y,walking?.045*stride:Math.sin(t*.0007+(n==='Elif'?2:0))*.11,6,dt);a.head.rotation.x=damp(a.head.rotation.x,cooking?.09:eating?.13:0,6,dt);
 let blink=p.action==='sleep'&&!walking||(t+(n==='Elif'?1900:0))%5100<115;a.eyes.forEach(e=>e.visible=!blink);a.lids.forEach(e=>e.visible=blink);
 a.hairLocks.forEach((l,i)=>{l.rotation.z=.015*Math.sin(a.phase+i*.8)*pose.walk+.009*Math.sin(t*.002+i)});a.custom?.frame(p.action,dt,walking,pose);a.footShadow.visible=pose.lie<.4;blankets[n].visible=pose.lie>.83&&p.action==='sleep';
 }
 let cookingNow=state?.meal.phase==='cooking';for(let i=0;i<steam.length;i++){let sp=steam[i],f=(t*.00032+i/steam.length)%1;sp.visible=cookingNow;sp.position.set(-5.44+Math.sin(f*5+i)*.12,1.14+f*.72,-5.05+Math.cos(f*4+i)*.09);sp.scale.setScalar(.16+f*.39);sp.material.opacity=cookingNow?Math.sin(f*Math.PI)*.7:0}
 tvGlow.intensity=damp(tvGlow.intensity,state?.film?3.0+Math.sin(t*.004)*.5:0,3,dt);nightGlow.intensity=damp(nightGlow.intensity,state?.decor.light===2?6:1.2,3,dt);
 camera.updateMatrixWorld();for(let n of names){let a=avatars[n],tag=tags[n];projected.set(a.g.position.x,(['lie','sleep'].includes(state?.people[n]?.action)?1.55:2.1),a.g.position.z).project(camera);tag.hidden=!!portraitName||Math.abs(projected.x)>.92||Math.abs(projected.y)>.90||Math.abs(projected.z)>1;tag.style.left=(projected.x*.5+.5)*100+'%';tag.style.top=(-projected.y*.5+.5)*100+'%'}television(t);renderer.render(scene,camera);raf=requestAnimationFrame(frame)}raf=requestAnimationFrame(frame);
 function photos(urls){let loader=new T.TextureLoader();urls.forEach((u,i)=>{if(!u||!pictures[i])return;loader.load(u,tex=>{if(disposed){tex.dispose();return}tex.colorSpace=T.SRGBColorSpace;textures.add(tex);let m=new T.MeshBasicMaterial({map:tex});mats.add(m);pictures[i].material=m},undefined,()=>{})})}
 function dispose(){if(disposed)return;disposed=true;for(let a of Object.values(avatars))a.custom?.dispose();cancelAnimationFrame(raf);ro.disconnect();for(let g of geos)g.dispose();for(let m of mats)m.dispose();for(let t of textures)t.dispose();renderer.dispose();cvs.remove();for(let t of Object.values(tags))t.remove()}
 return {update,loadAvatar,focus:setFocus,portrait,rotate:n=>orbit+=n,zoom:n=>{zoom=T.MathUtils.clamp(zoom+n,.7,2.8);resize()},photos,dispose}
}
