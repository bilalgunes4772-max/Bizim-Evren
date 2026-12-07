// Shared action choreography, in metres and seconds. +Z is character forward.
export const clamp01=v=>Math.max(0,Math.min(1,v));
export const ease=v=>{v=clamp01(v);return v*v*(3-2*v)};
export const mix=(a,b,t)=>a+(b-a)*t;
export function bedMotion(progress){
 const t=clamp01(progress),seat=ease(t/.42),recline=ease((t-.32)/.68);
 return {sit:seat*(1-recline),recline,lift:mix(.43*seat,.85,recline),offset:mix(-.24*seat,-.66,recline)||0};
}
export function actionMotion(key,time){
 const t=Math.max(0,Number(time)||0),idle={left:[-.21,1.02,.10],right:[.21,1.02,.10],lean:0,look:0,tool:'',phase:'idle'};
 if(key==='cook'){const a=t*2.7;return {left:[-.20,1.03,.40],right:[.13+.10*Math.cos(a),1.05+.025*Math.sin(a*2),.48+.10*Math.sin(a)],lean:.11,look:.19,tool:'spoon',phase:'stir'};}
 if(key==='coffee')return {left:[-.14,1.02,.32],right:[.15,1.12+.045*Math.sin(t*2),.36],lean:.09,look:.16,tool:'cup',phase:'pour'};
 if(key==='serve')return {left:[-.20,1.08,.38],right:[.20,1.08,.38],lean:.05,look:.08,tool:'tray',phase:'carry'};
 if(key==='eat'){
  const cycle=t%4.2,p=ease((cycle-.7)/.85)*(1-ease((cycle-2.15)/.85));
  return {left:[-.20,.92,.28],right:[mix(.19,.065,p),mix(.88,1.47,p),mix(.44,.13,p)],lean:.07+.08*p,look:.14-.08*p,tool:'fork',phase:cycle<.7?'scoop':cycle<1.55?'lift':cycle<2.15?'bite':cycle<3?'lower':'rest'};
 }
 if(key==='dress'){const p=ease(t/.45)*(1-ease((t-1.25)/.65));return {left:[-.19-p*.08,1.00+p*.19,.17+p*.19],right:[.19+p*.08,1.00+p*.19,.17+p*.19],lean:.03,look:.08,tool:'',phase:t<.75?'reach':t<1.4?'change':'done'};}
 return idle;
}
export function actionTarget(name,action){
 const second=name==='Elif';
 if(action==='cook')return {x:second?-3.55:-5.44,z:-3.98,rot:Math.PI};
 if(action==='coffee')return {x:second?-2.5:-3.6,z:-3.98,rot:Math.PI};
 if(action==='table'||action==='eat')return {x:second?3.95:2.65,z:3.81,rot:Math.PI};
 if(action==='lie'||action==='sleep')return {x:second?2.59:1.51,z:-1.10,rot:0};
 if(action==='dress')return {x:second?6.05:5.06,z:-3.72,rot:Math.PI};
 return null;
}
export function shouldSwapOutfit(action,settled,elapsed){return action!=='dress'||(settled&&elapsed>=.75)}
