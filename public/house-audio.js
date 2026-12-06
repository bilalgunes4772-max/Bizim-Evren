// Local opt-in synthesized audio; no recording, network requests or uploads.
export function advanceFootsteps(remainder,travelled,moving){
 if(!moving||!Number.isFinite(travelled)||travelled<0||travelled>.25)return {remainder:0,steps:0};
 const total=Math.max(0,remainder)+travelled,steps=Math.floor((total+1e-9)/.48);
 return {remainder:Math.max(0,total-steps*.48),steps};
}
export function surfaceAt(x,z){
 if(x<0&&z<0)return 'tile';
 if(x>-5.9&&x<-1.1&&z>1.05&&z<4.55)return 'rug';
 if(x>1.45&&x<5.15&&z>1.1&&z<4.3)return 'rug';
 if(x>.7&&x<3.4&&z<-.875&&z>-4.525)return 'rug';
 return 'wood';
}
export function stepGain(distance){return Math.max(0,Math.min(1,1-distance/7))**2}
export function createHouseAudio(){
 let ctx=null,master=null,noise=null,enabled=false,closed=false,sequence=0,revision=0;
 async function setEnabled(value){
  const rev=++revision;if(closed)return false;
  if(!value){enabled=false;if(master)master.gain.setTargetAtTime(0,ctx.currentTime,.025);return false}
  const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return false;
  try{
   if(!ctx){ctx=new C();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.18),ctx.sampleRate);const data=noise.getChannelData(0);let last=0;for(let i=0;i<data.length;i++){last=.52*last+.48*(Math.random()*2-1);data[i]=last}}
   await ctx.resume();if(closed||rev!==revision)return false;enabled=ctx.state==='running';master.gain.setTargetAtTime(enabled?.55:0,ctx.currentTime,.03);return enabled;
  }catch{return false}
 }
 function step(surface,volume=1){
  if(!enabled||closed||ctx.state!=='running'||volume<.01)return;
  const t=ctx.currentTime,src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
  src.buffer=noise;src.playbackRate.value=.94+(sequence++%4)*.035;filter.type='lowpass';filter.frequency.value=surface==='tile'?1800:surface==='rug'?370:850;filter.Q.value=.65;
  const duration=surface==='rug'?.075:.135,peak=(surface==='rug'?.10:surface==='tile'?.20:.17)*volume;
  gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(peak,t+.009);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  src.connect(filter);filter.connect(gain);gain.connect(master);src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect()};src.start(t);src.stop(t+duration+.01);
  if(surface!=='rug'){
   const osc=ctx.createOscillator(),thud=ctx.createGain();osc.type='sine';osc.frequency.setValueAtTime(surface==='tile'?125:95,t);osc.frequency.exponentialRampToValueAtTime(48,t+.08);
   thud.gain.setValueAtTime(.0001,t);thud.gain.linearRampToValueAtTime(.08*volume,t+.008);thud.gain.exponentialRampToValueAtTime(.0001,t+.09);
   osc.connect(thud);thud.connect(master);osc.onended=()=>{osc.disconnect();thud.disconnect()};osc.start(t);osc.stop(t+.10);
  }
 }
 function dispose(){closed=true;enabled=false;if(ctx)ctx.close().catch(()=>{});}
 return {setEnabled,step,dispose};
}
