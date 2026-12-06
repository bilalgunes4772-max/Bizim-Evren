// Camera-aware interior shell and rounded furniture geometry.
export function livingWalls(camera, player, playing){
 const inside=playing&&player.x<0&&player.x>-7&&player.z>0&&player.z<5.5;
 return {west:inside&&camera.x>-6.72,north:inside&&camera.z>.28,east:inside&&camera.x<-.28,south:inside&&camera.z<5.22};
}
export function roundPoint(x,y,z,w,h,d,r){
 const radius=Math.max(0,Math.min(r,w/2,h/2,d/2));
 const clamp=(n,half)=>Math.max(-half+radius,Math.min(half-radius,n));
 const a=clamp(x,w/2),b=clamp(y,h/2),c=clamp(z,d/2),dx=x-a,dy=y-b,dz=z-c,l=Math.hypot(dx,dy,dz);
 return l>0?[a+dx/l*radius,b+dy/l*radius,c+dz/l*radius]:[x,y,z];
}
export function roundedGeometry(T,w,h,d,r){
 const g=new T.BoxGeometry(w,h,d,6,6,6),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const v=roundPoint(p.getX(i),p.getY(i),p.getZ(i),w,h,d,r);p.setXYZ(i,...v)}
 g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function makeLivingShell(T,{group,box,mesh,material,house,wallMat,trim,cream,wood}){
 const west=group(0,0,0,house),north=group(0,0,0,house),east=group(0,0,0,house),south=group(0,0,0,house);
 function wall(w,h,d,x,y,z,p,m=wallMat){const o=box(w,h,d,m,x,y,z,p);o.castShadow=false;return o}
 // Keep the existing window aperture clear. Lower walls remain the original cutaway.
 for(const [z,len] of [[.615,1.23],[4.835,1.33]])wall(.15,1.76,len,-7,1.84,z,west);
 wall(.15,.58,2.94,-7,2.43,2.7,west);
 wall(3.5,2.25,.13,-5.25,1.595,0,north);
 wall(.14,2.25,3.3,0,1.595,3.8,east);
 wall(6.95,2.60,.12,-3.48,1.42,5.5,south);
 // Crown moulding and skirting follow the existing room boundaries.
 for(const [w,d,x,z,p] of [[.19,5.5,-6.94,2.75,west],[3.5,.19,-5.25,.06,north],[.20,3.3,-.06,3.8,east],[6.95,.18,-3.48,5.44,south]]){
  wall(w,.065,d,x,2.68,z,p,cream);wall(w,.11,d,x,.075,z,p,trim);
 }
 const curtain=material(0xd8c9b6,{roughness:.98,side:T.DoubleSide});
 // One lightweight rippled cloth mesh per curtain, rather than many separate strips.
 for(const z of [1.10,4.30]){
  const g=new T.PlaneGeometry(.53,1.95,24,8),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i);p.setZ(i,.055*Math.sin(u/.53*Math.PI*10)*(1+.12*v));}
  g.computeVertexNormals();const o=mesh(g,curtain,-6.78,1.40,z,west);o.rotation.y=Math.PI/2;o.castShadow=false;
 }
 wall(.11,.09,3.7,-6.8,2.42,2.7,west,wood);
 function update(camera,player,playing){const v=livingWalls(camera,player,playing);west.visible=v.west;north.visible=v.north;east.visible=v.east;south.visible=v.south;return v}
 update({x:0,z:0},{x:0,z:0},false);
 return {update};
}
