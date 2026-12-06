import {passable,nearestFree} from './house-walk.js?v=1';

const STEP=.2, COLS=67, ROWS=51;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function segmentClear(a,b,decor={}){
 const steps=Math.max(1,Math.ceil(distance(a,b)/.07));
 for(let i=0;i<=steps;i++){const t=i/steps;if(!passable(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,decor))return false}
 return true;
}
const point=i=>({x:((i%COLS)-33)*STEP,z:(Math.floor(i/COLS)-25)*STEP});
function anchor(p,decor){
 const x=Math.round(p.x/STEP)+33,z=Math.round(p.z/STEP)+25;
 let best=-1,cost=Infinity;
 for(let dz=-5;dz<=5;dz++)for(let dx=-5;dx<=5;dx++){
  let nx=x+dx,nz=z+dz;if(nx<0||nx>=COLS||nz<0||nz>=ROWS)continue;
  let id=nz*COLS+nx,q=point(id),d=distance(p,q);
  if(d<cost&&segmentClear(p,q,decor)){cost=d;best=id}
 }
 return best;
}
export function planRoute(from,to,decor={}){
 if(![from.x,from.z,to.x,to.z].every(Number.isFinite))return null;
 const start=nearestFree(from.x,from.z,decor),end=nearestFree(to.x,to.z,decor);
 const prefix=distance(from,start)>.02?[start]:[];
 if(segmentClear(start,end,decor))return [...prefix,end];
 const a=anchor(start,decor),b=anchor(end,decor);if(a<0||b<0)return null;
 const score=new Float64Array(COLS*ROWS).fill(Infinity),parent=new Int32Array(COLS*ROWS).fill(-1),closed=new Uint8Array(COLS*ROWS);
 const open=[a];score[a]=0;
 const heuristic=i=>distance(point(i),point(b));
 while(open.length){
  let best=0;for(let i=1;i<open.length;i++)if(score[open[i]]+heuristic(open[i])<score[open[best]]+heuristic(open[best]))best=i;
  let id=open[best];open[best]=open[open.length-1];open.pop();if(closed[id])continue;
  if(id===b){
   const raw=[end];for(let i=b;i!==-1;i=parent[i])raw.push(point(i));raw.push(start);raw.reverse();
   const result=[...prefix];let i=0;while(i<raw.length-1){let j=raw.length-1;while(j>i+1&&!segmentClear(raw[i],raw[j],decor))j--;result.push(raw[j]);i=j}
   return result;
  }
  closed[id]=1;const x=id%COLS,z=Math.floor(id/COLS),p=point(id);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   let nx=x+dx,nz=z+dz;if(nx<0||nx>=COLS||nz<0||nz>=ROWS)continue;
   let next=nz*COLS+nx;if(closed[next]||!segmentClear(p,point(next),decor))continue;
   const cost=score[id]+Math.hypot(dx,dz)*STEP;if(cost>=score[next])continue;
   score[next]=cost;parent[next]=id;open.push(next);
  }
 }
 return null;
}
