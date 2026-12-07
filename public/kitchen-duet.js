// Cooperative kitchen. Existing private universe_state table, independent save key.
export const KITCHEN_KIND='kitchen_duet_v1';
const pair=['Bilal','Elif'];
export const recipes=[
 {name:'İtalyan gecesi',dish:'Domatesli makarna',steps:[['Makarna','Haşla'],['Domates','Sotele'],['Fesleğen','Servis et']]},
 {name:'Pazar kahvaltısı',dish:'Omlet ve tost',steps:[['Yumurta','Çırp'],['Peynir','Pişir'],['Ekmek','Kızart']]},
 {name:'Tatlı molası',dish:'Çikolatalı krep',steps:[['Un','Karıştır'],['Süt','Pişir'],['Çikolata','Servis et']]},
 {name:'Pizza akşamı',dish:'Sebzeli pizza',steps:[['Hamur','Aç'],['Domates','Sür'],['Peynir','Fırınla']]}
];
export const ingredients=['Makarna','Domates','Fesleğen','Yumurta','Peynir','Ekmek','Un','Süt','Çikolata','Hamur'];
export const methods=['Haşla','Sotele','Servis et','Çırp','Pişir','Kızart','Karıştır','Aç','Sür','Fırınla'];
export function initialKitchen(){return {round:0,phase:'lobby',ready:{},step:0,stage:'prep',score:0,mistakes:0,start:0,deadline:0,prepared:null,history:[],best:0}}
export function kitchenRoles(round){return round%2?{prep:'Elif',cook:'Bilal'}:{prep:'Bilal',cook:'Elif'}}
export function kitchenTransition(input,a,member,now=Date.now()){
 if(!pair.includes(member)||!Number.isFinite(now))throw Error('Geçersiz oyuncu.');
 const s=JSON.parse(JSON.stringify(input)),roles=kitchenRoles(s.round),recipe=recipes[s.round%recipes.length];
 if(a.round!==s.round)throw Error('Bu tur değişti.');
 if(a.type==='ready'){
  if(s.phase!=='lobby'||s.ready[member])throw Error('Hazırlık tamamlanmış.');
  s.ready[member]=true;
  if(pair.every(n=>s.ready[n])){s.phase='active';s.start=now+2500;s.deadline=s.start+75000}
  return s;
 }
 if(a.type==='next'){
  if(s.phase!=='result')throw Error('Tur henüz bitmedi.');
  return {...initialKitchen(),round:s.round+1,history:s.history,best:s.best};
 }
 const finish=success=>{s.phase='result';s.success=success;s.score=success?Math.max(0,Math.round(1000+(s.deadline-now)/100-90*s.mistakes)):0;s.best=Math.max(s.best,s.score);s.history=[{round:s.round,dish:recipe.dish,score:s.score,mistakes:s.mistakes,success,at:now},...s.history].slice(0,20)};
 if(s.phase!=='active')throw Error('Tur aktif değil.');
 if(a.type==='expire'){if(now<s.deadline)throw Error('Süre dolmadı.');finish(false);return s}
 if(now<s.start)throw Error('Geri sayımı bekleyin.');
 if(now>=s.deadline){finish(false);return s}
 if(a.type!=='pick'||a.step!==s.step||a.stage!==s.stage||roles[s.stage]!==member)throw Error('Diğer oyuncunun sırası veya adım değişti.');
 const valid=s.stage==='prep'?ingredients:methods;if(!valid.includes(a.choice))throw Error('Geçersiz seçim.');
 const correct=recipe.steps[s.step][s.stage==='prep'?0:1];
 if(a.choice!==correct){s.mistakes++;s.deadline=Math.max(now,s.deadline-4500);if(s.deadline<=now)finish(false);return s}
 if(s.stage==='prep'){s.prepared=a.choice;s.stage='cook'}
 else{s.step++;s.prepared=null;s.stage='prep';if(s.step===recipe.steps.length)finish(true)}
 return s;
}
export async function mountKitchen(host,api){
 const {db,member,go,notify}=api;let dead=false,busy=false,row=null,loading=false,poll,timer,key='',deadlineAttempt=0;
 const root=document.createElement('section');root.className='duetKitchen';host.replaceChildren(root);
 const el=(tag,text,parent=root)=>{let n=document.createElement(tag);if(text!=null)n.textContent=text;parent.append(n);return n};
 const button=(text,fn,parent,cls='')=>{let b=el('button',text,parent);b.type='button';b.className=cls;b.onclick=async()=>{if(dead||b.disabled)return;try{await fn()}catch(e){notify(e.message)}};return b};
 const bar=el('div',null);bar.className='dkNav';button('← Eve dön',()=>go('residence'),bar);button('Oyun odası',()=>go('playroom'),bar);
 const title=el('header',null);el('small','BİLAL & ELİF / ORTAK MUTFAK',title);el('h1','İki şef, tek mutfak',title);el('p','Biri malzemeyi hazırlar, diğeri doğru işlemi seçer. Birbirinizin ipuçlarına ihtiyacınız var.',title);
 const content=el('div',null);content.className='dkContent';
 async function read(){let r=await db.from('universe_state').select('*').eq('kind',KITCHEN_KIND).maybeSingle();if(r.error)throw Error(r.error.message);if(r.data)return r.data;let ins=await db.from('universe_state').insert({kind:KITCHEN_KIND,payload:initialKitchen()});if(ins.error&&ins.error.code!=='23505')throw Error(ins.error.message);r=await db.from('universe_state').select('*').eq('kind',KITCHEN_KIND).single();if(r.error||!r.data)throw Error(r.error?.message||'Mutfak kaydı açılamadı.');return r.data}
 async function act(a){if(dead||busy)return;busy=true;try{for(let i=0;i<4;i++){const current=await read(),payload=kitchenTransition(current.payload,a,member);const r=await db.from('universe_state').update({payload,version:current.version+1,updated_at:new Date().toISOString()}).eq('kind',KITCHEN_KIND).eq('version',current.version).select();if(r.error)throw Error(r.error.message);if(r.data?.length){row=r.data[0];if(!dead)render();return}}throw Error('Diğer oyuncu aynı anda işlem yaptı. Tekrar dene.')}finally{busy=false}}
 function render(){if(dead||!row)return;let s=row.payload,r=recipes[s.round%recipes.length],roles=kitchenRoles(s.round),myRole=roles.prep===member?'prep':'cook';let k=row.version+'|'+(Date.now()<s.start?'countdown':'go');if(k===key)return;key=k;content.replaceChildren();
 const status=el('div',null,content);status.className='dkStatus';el('small','TUR '+(s.round+1)+' / '+r.name,status);el('h2',r.dish,status);let stats=el('div',null,status);stats.className='dkStats';for(const [a,b] of [['En iyi',s.best],['Hata',s.mistakes],['Görev',Math.min(3,s.step)+'/3']]){let v=el('div',null,stats);el('small',a,v);el('strong',String(b),v)}
 const rolesEl=el('div',null,content);rolesEl.className='dkRoles';for(const role of ['prep','cook']){const box=el('article',null,rolesEl);box.className='dkRole'+(s.phase==='active'&&s.stage===role?' current':'');el('small',role==='prep'?'HAZIRLIK':'PİŞİRME',box);el('strong',roles[role]+(roles[role]===member?' · Sen':''),box);el('span',s.phase==='lobby'?(s.ready[roles[role]]?'Hazır':'Bekleniyor'):s.stage===role?'Sıra onda':'Diğer şef',box)}
 if(s.phase==='lobby'){el('p','İkiniz de hazır olunca 75 saniyelik tur başlayacak.',content);const b=button(s.ready[member]?'Diğer şefi bekliyorsun':'Hazırım',()=>act({type:'ready',round:s.round}),content,'dkPrimary');b.disabled=!!s.ready[member];return}
 if(s.phase==='result'){let result=el('article',null,content);result.className='dkResult';el('h2',s.success?'Birlikte başardınız!':'Bu servis yetişmedi',result);el('strong',s.score+' puan',result);el('p',s.success?'Bir sonraki tarifte rolleriniz değişecek.':'Yeniden deneyin; ipuçlarını sesli veya sohbet üzerinden paylaşabilirsiniz.',result);button('Sonraki tarif',()=>act({type:'next',round:s.round}),result,'dkPrimary');let history=el('div',null,content);for(const x of s.history.slice(0,5))el('p',x.dish+' · '+x.score+' puan',history);return}
 const clock=el('div',null,content);clock.className='dkClock';let timerText=el('strong','',clock);timerText.dataset.kitchenClock='';let track=el('div',null,clock);track.className='dkTrack';el('i',null,track).dataset.kitchenTrack='';
 let tasks=el('div',null,content);tasks.className='dkTasks';for(let i=0;i<3;i++){let slot=el('span',i<s.step?'✓':i===s.step?'●':'○',tasks);slot.setAttribute('aria-label','Adım '+(i+1));slot.className=i<s.step?'done':i===s.step?'active':''}
 if(Date.now()<s.start){el('h2','Mutfak açılıyor…',content);return}
 const instruction=el('article',null,content);instruction.className='dkInstruction';el('small','ADIM '+(s.step+1)+' / '+(myRole==='prep'?'MALZEME':'İŞLEM'),instruction);el('h2',myRole==='prep'?r.steps[s.step][0]:r.steps[s.step][1],instruction);el('p',myRole==='prep'?'Malzemeyi seç. Diğer şefin işlem talimatı kendi ekranında.':'Doğru işlemi seç. Malzemenin hazırlanmasını bekle.',instruction);
 if(s.prepared)el('p','Hazır malzeme: '+s.prepared,instruction);
 const grid=el('div',null,content);grid.className='dkChoices';let choices=myRole==='prep'?ingredients:methods;for(const option of choices){const b=button(option,()=>act({type:'pick',round:s.round,step:s.step,stage:s.stage,choice:option}),grid);b.disabled=myRole!==s.stage}
 if(myRole!==s.stage)el('p','Diğer şefin hamlesi bekleniyor…',content)
 }
 function tick(){if(dead||!row)return;const s=row.payload;if(s.phase!=='active')return;const now=Date.now();render();const clock=root.querySelector('[data-kitchen-clock]'),track=root.querySelector('[data-kitchen-track]');if(clock)clock.textContent=now<s.start?'Başlıyor · '+Math.ceil((s.start-now)/1000):Math.max(0,Math.ceil((s.deadline-now)/1000))+' sn';if(track)track.style.width=Math.max(0,Math.min(100,(s.deadline-now)/750))+'%';if(now>=s.deadline&&!busy&&now-deadlineAttempt>1500){deadlineAttempt=now;act({type:'expire',round:s.round}).catch(e=>notify(e.message))}}
 async function refresh(){if(dead||busy||loading)return;loading=true;try{let r=await read();if(!dead&&(!row||r.version>row.version)){row=r;render()}}catch(e){notify(e.message)}finally{loading=false}}
 function dispose(){dead=true;clearInterval(poll);clearInterval(timer)}
 try{row=await read();if(!root.isConnected){dispose();return}render();poll=setInterval(refresh,1000);timer=setInterval(tick,150);tick();return{refresh,dispose}}catch(e){dispose();throw e}
}
