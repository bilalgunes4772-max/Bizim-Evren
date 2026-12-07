
const pair=['Bilal','Elif'];
const other=m=>m==='Bilal'?'Elif':'Bilal';
export const prompts=[
 ['Birlikte geçireceğimiz boş bir gün olsa, ne yapardın?','Evde sakin bir gün','Yeni bir yer keşfetmek','Film ve atıştırmalık','Uzun bir yürüyüş'],
 ['Bir sonraki ortak anımız nasıl olsun?','Gece yolculuğu','Sürpriz bir buluşma','Birlikte yemek yapmak','Yeni bir oyun keşfetmek'],
 ['Bugün senden ne duymak isterdim?','Seni özledim','Seninle gurur duyuyorum','İyi ki varsın','Yanındayım'],
 ['Bir günlüğüne zamanı durdursak?','Uyuyup dinlenirdik','Birlikte uzun uzun konuşurduk','Fotoğraf çekerdik','Hiç plan yapmazdık'],
 ['İkimiz için en güzel küçük ritüel?','Günaydın mesajı','Gece sohbeti','Birlikte müzik','Birlikte kahve'],
 ['Gelecekte birlikte öğrenmek istediğin şey?','Yeni bir dil','Dans','Yemek yapmak','Fotoğrafçılık'],
 ['Bugün hangi ortamı seçerdin?','Yağmurlu bir pencere','Deniz kenarı','Işıklı şehir','Sessiz bir orman'],
 ['Birlikte bir film çeksek türü ne olurdu?','Komedi','Macera','Gizem','Romantik'],
 ['Şu an en çok neye ihtiyacın var?','Sohbet','Dinlenmek','Gülmek','Bir sarılma'],
 ['Birlikte koleksiyon yapsak ne biriktirelim?','Fotoğraflar','Mektuplar','Biletler','Şarkılar']
];
const day=n=>new Date(n+10800000).toISOString().slice(0,10);
const questionIndex=n=>Math.floor((n+10800000)/86400000)%prompts.length;
export function initialRitual(now=Date.now()){return {daily:{date:day(now),answers:{},index:questionIndex(now)},history:[],sync:{round:0,phase:'waiting',ready:{},start:0,taps:{},last:null,best:null,total:0}}}

const signalDirs=[['↑','Yukarı',0,-1],['→','Sağ',1,0],['↓','Aşağı',0,1],['←','Sol',-1,0]];
const signalMaps=[[12,7,8,3,2,1,6],[12,17,18,23,22,21,16],[12,11,6,5,10,15,16],[12,13,18,19,14,9,8],[12,7,6,1,0,5,10],[12,17,16,21,20,15,10]];
export function signalPath(seed,sector){const base=signalMaps[((seed%6)+sector*2)%6];const turn=Math.floor(seed/6)%4;return base.map(index=>{let x=index%5,y=Math.floor(index/5);for(let i=0;i<turn;i++)[x,y]=[4-y,x];return y*5+x})}
export function initialSignal(round=0,seed=0){return {round,seed,phase:'waiting',ready:{},sector:0,step:0,hearts:3,hint:null,mistakes:0,completed:0,best:null,started:0,finished:0}}
export function signalRole(g,member){return member===pair[(g.round+g.sector)%2]?'pilot':'navigator'}
export function signalTransition(input,a,member,now=Date.now()){
 if(!pair.includes(member))throw Error('Üyelik doğrulanamadı.');
 const g=JSON.parse(JSON.stringify(input||initialSignal()));
 if(a.round!==g.round)throw Error('Bu sefer değişti.');
 let message='';
 if(a.type==='signalReady'){
  if(g.phase!=='waiting'||g.ready[member])throw Error('Hazırlık tamamlandı.');
  g.ready[member]=true;
  if(pair.every(p=>g.ready[p])){g.phase='playing';g.started=now;g.seed=Math.floor(now%2147483647);message='Gece yolculuğu başladı.'}
  else message='Yol arkadaşın bekleniyor.';
 }else if(a.type==='signalNext'){
  if(!['won','lost'].includes(g.phase))throw Error('Sefer henüz bitmedi.');
  return {state:{...initialSignal(g.round+1,g.seed),completed:g.completed,best:g.best},message:'Yeni sefer hazır.'};
 }else if(a.type==='signalHint'||a.type==='signalMove'){
  if(g.phase!=='playing'||a.sector!==g.sector||a.step!==g.step||!Number.isInteger(a.dir)||a.dir<0||a.dir>3)throw Error('Harita değişti. Yeni konumdan devam edin.');
  const path=signalPath(g.seed,g.sector),pos=path[g.step],dir=signalDirs[a.dir],x=pos%5+dir[2],y=Math.floor(pos/5)+dir[3],target=x>=0&&x<5&&y>=0&&y<5?y*5+x:-1;
  if(a.type==='signalHint'){
   if(signalRole(g,member)!=='navigator')throw Error('Sinyali rehber gönderir.');
   if(g.hint!==null)throw Error('Bu adımın sinyali zaten gönderildi.');
   g.hint=a.dir;message='Sinyal gönderildi.';
  }else{
   if(signalRole(g,member)!=='pilot')throw Error('Aracı kaptan hareket ettirir.');
   if(target!==path[g.step+1]){g.hearts--;g.mistakes++;message='Fırtınaya girdiniz. Bir enerji kaybettiniz.';if(g.hearts===0){g.phase='lost';g.finished=now}}
   else{g.step++;message='Güvenli geçiş.';if(g.step===path.length-1){
     if(g.sector===2){g.phase='won';g.completed++;g.finished=now;const score=Math.max(0,300-g.mistakes*50);g.best=Math.max(g.best??0,score);message='Üç yıldız bulundu!'}
     else{g.sector++;g.step=0;message='Yıldız bulundu. Roller değişti!'}
   }}
   g.hint=null;
  }
 }else throw Error('Geçersiz sinyal işlemi.');
 return {state:g,message}
}

export function ritualTransition(input,a,member,now=Date.now()){
 if(!pair.includes(member))throw Error('Üyelik doğrulanamadı.');
 const s=JSON.parse(JSON.stringify(input));let d=s.daily,g=s.sync,message='';
 if(a.type?.startsWith('signal')){const next=signalTransition(s.signal,a,member,now);s.signal=next.state;return {state:s,message:next.message}}
 if(d.date!==day(now)){if(pair.every(p=>Number.isInteger(d.answers[p])))s.history=[d,...s.history].slice(0,30);s.daily=d={date:day(now),index:questionIndex(now),answers:{}}}
 if(a.type==='answer'){if(a.date!==d.date||!Number.isInteger(a.choice)||a.choice<0||a.choice>3)throw Error('Günün sorusu değişti.');if(Number.isInteger(d.answers[member]))throw Error('Bugünkü yanıtın kaydedildi.');d.answers[member]=a.choice;message=Number.isInteger(d.answers[other(member)])?'İki yanıt da hazır.':'Yanıtın kaydedildi.'}
 else if(a.type==='ready'){
 if(a.round!==g.round||g.phase!=='waiting')throw Error('Tur değişti.');
 if(g.ready[member])throw Error('Zaten hazırsın.');
 g.ready[member]=true;
 if(pair.every(p=>g.ready[p])){g.phase='countdown';g.start=now+7000;g.taps={};message='İkiniz de hazırsınız.'}else message='Diğer kişiyi bekliyorsun.';
 }else if(a.type==='tap'){
 if(g.phase!=='countdown'||a.round!==g.round||Number.isFinite(g.taps[member]))throw Error('Bu turda zaten dokundun veya tur sona erdi.');
 if(!Number.isFinite(a.at)||a.at<g.start-300||a.at>g.start+5000||Math.abs(a.at-now)>6000)throw Error('Dokunuş zaman aralığı dışında.');
 g.taps[member]=a.at;
 if(pair.every(p=>Number.isFinite(g.taps[p]))){let delta=Math.round(Math.abs(g.taps.Bilal-g.taps.Elif)),offset=Math.round((Math.abs(g.taps.Bilal-g.start)+Math.abs(g.taps.Elif-g.start))/2);g.last={delta,offset,score:Math.max(0,Math.round(100-delta/12-offset/35))};g.best=g.best===null?delta:Math.min(g.best,delta);g.total++;g.phase='result';message='Ortak ritminiz ölçüldü.'}else message='Dokunuş kaydedildi.';
 }else if(a.type==='next'){if(a.round!==g.round||!(g.phase==='result'||(g.phase==='countdown'&&now>g.start+6500)))throw Error('Tur henüz bitmedi.');g.round++;g.phase='waiting';g.ready={};g.start=0;g.taps={};message='Yeni tur hazır.'}
 else throw Error('Geçersiz işlem.');
 return {state:s,message}
}
const paths={orbit:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M4 6q18 6 16 12M6 20Q12 2 18 4',play:'m9 5 11 7-11 7z',lock:'M6 10h12v11H6zM8 10V6a4 4 0 0 1 8 0v4',arch:'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18',draw:'m3 21 3-7L17 3l4 4-11 11zM14 6l4 4',puzzle:'M4 4h6c-2 5 5 5 4 0h6v6c-5-2-5 5 0 4v6h-6c2-5-5-5-4 0H4v-6c5 2 5-5 0-4z',story:'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5',home:'M3 10 12 3l9 7v11H3zM9 21v-8h6v8',heart:'M12 20 4 12C-2 4 8 0 12 7c4-7 14-3 8 5z',photos:'M3 3h18v18H3zM3 16l6-6 4 4 3-3 5 5M15 7h.1',letter:'M3 5h18v14H3zM3 5l9 8 9-8',chat:'M3 4h18v13H9l-6 4zM7 9h10M7 13h6',clock:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 6v6l4 3',star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',arrow:'M5 12h14m-6-6 6 6-6 6'};
const adventures=[['kitchenDuet','heart','İki şef, tek mutfak','Süre dolmadan birlikte bir yemek hazırlayın.','İŞ BİRLİĞİ'],['sync','orbit','Senkron','Aynı anda, aynı ritim.','CANLI İKİ KİŞİ'],['mystery','lock','Gizem Odaları','İpuçları iki farklı ekranda.','4 ODA'],['architect','arch','Kör Mimar','Biri görür, biri inşa eder.','İŞ BİRLİĞİ'],['sketch','draw','Çiz & Tahmin','Kelimeler olmadan anlaşın.','İŞ BİRLİĞİ'],['puzzle','puzzle','Fotoğraf Puzzle','Kendi fotoğrafınızı tamamlayın.','ORTAK ATÖLYE'],['factory','story','Hikâye Fabrikası','Her satırda diğerine geç.','YARATICILIK'],['duet','heart','Birbirimizi Tanıyalım','Yeni bir soru, yeni bir cevap.','SORULAR'],['game','arch','Üç taş','Küçük bir karşılaşma.','DÜELLO'],['connect','arch','Dört bir sıra','Dört taşı birleştir.','DÜELLO'],['match','star','Hafıza','Eşleşen sembolleri bul.','ORTAK OYUN'],['maze','orbit','Labirent','Çıkışa birlikte ulaşın.','ORTAK OYUN'],['rps','star','Taş Kağıt Makas','Klasik karşılaşma.','DÜELLO'],['word','story','Kelime Zinciri','Son harfle devam edin.','DÜELLO'],['dots','arch','Noktalar & Kutular','Çizgileri tamamla.','DÜELLO'],['hunt','star','Hazine Avı','Gizli hazineleri bulun.','ORTAK OYUN'],['quiz','heart','Uyum Testi','Aynı seçimleri yapacak mısınız?','SORULAR']];
const privateAreas=[['residence','home','Evimiz','Ortamı, dekoru ve kedinizi düzenleyin.'],['chat','chat','Sohbet','Sadece size ait mesajlar.'],['plans','clock','Planlarımız','Birlikte geçireceğiniz zaman.'],['dream','star','Hayallerimiz','Gerçekleştirmek istedikleriniz.'],['vault','lock','Zaman kapsülü','Geleceğe bir şey bırakın.'],['mood','heart','Bugünkü hisler','Bugün nasıl hissediyorsun?'],['draw','draw','Ortak Tuval','İki kişinin izleri.']];
function makeOrb(canvas){let ctx=canvas.getContext('2d'),dead=false,raf=0,W=1,H=1,last=0,phase=0,pointer={x:0,y:0};const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function resize(){let r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.5);W=Math.max(1,Math.floor(r.width*d));H=Math.max(1,Math.floor(r.height*d));canvas.width=W;canvas.height=H;draw(0)}
 function draw(t){if(dead)return;let cx=W*.5,cy=H*.51,R=Math.min(W,H)*.37;ctx.clearRect(0,0,W,H);
 const glow=ctx.createRadialGradient(cx,cy,R*.05,cx,cy,R*1.65);glow.addColorStop(0,'rgba(87,101,222,.13)');glow.addColorStop(.55,'rgba(60,76,160,.07)');glow.addColorStop(1,'rgba(13,17,28,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
 for(let i=0;i<90;i++){let x=(i*97.71)%W,y=(i*53.17)%H;ctx.fillStyle='rgba(210,226,255,'+(.07+(i%5)*.06)+')';ctx.fillRect(x,y,i%9===0?2:1,i%9===0?2:1)}
 for(let j=0;j<3;j++){let rot=phase*.2+j*Math.PI/3;ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.beginPath();ctx.ellipse(0,0,R*(1.08+j*.05),R*(.37+j*.1),0,0,Math.PI*2);ctx.lineWidth=.7;ctx.strokeStyle='rgba(180,198,249,.16)';ctx.stroke();ctx.restore()}
 for(let strand=0;strand<2;strand++){let offset=strand*Math.PI,base=strand?'154,186,255':'219,225,255';for(let k=0;k<55;k++){let spread=(k-27)/27,alpha=(1-Math.abs(spread))*.15+.025;ctx.beginPath();for(let i=0;i<=120;i++){let a=i/120*Math.PI*2+phase*.23+offset,r=R*(.7+.16*Math.cos(3*a+phase*.5)+spread*.16);let x=cx+Math.cos(a)*r+Math.sin(a*2+phase)*R*.17+pointer.x*R*.035;let y=cy+Math.sin(a)*r*.73+Math.cos(a*3+phase+offset)*R*.12+pointer.y*R*.035;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle='rgba('+base+','+alpha+')';ctx.lineWidth=.7;ctx.stroke()}}
 for(let k=0;k<2;k++){let a=phase*.55+k*Math.PI;let x=cx+Math.cos(a)*R*.87,y=cy+Math.sin(a)*R*.48;let halo=ctx.createRadialGradient(x,y,0,x,y,R*.17);halo.addColorStop(0,'rgba(235,241,255,.75)');halo.addColorStop(.25,'rgba(173,192,255,.45)');halo.addColorStop(1,'rgba(120,155,255,0)');ctx.fillStyle=halo;ctx.beginPath();ctx.arc(x,y,R*.17,0,7);ctx.fill();ctx.fillStyle='#f0f2ff';ctx.beginPath();ctx.arc(x,y,Math.max(2,R*.019),0,7);ctx.fill()}
 }
 function tick(t){if(dead||!canvas.isConnected){dispose();return}if(t-last>33){phase=t*.0006;draw(t);last=t}raf=requestAnimationFrame(tick)}
 function move(e){let r=canvas.getBoundingClientRect();pointer.x=(e.clientX-r.left)/r.width*2-1;pointer.y=(e.clientY-r.top)/r.height*2-1}
 const ro=new ResizeObserver(resize);ro.observe(canvas);canvas.addEventListener('pointermove',move);resize();if(!reduced)raf=requestAnimationFrame(tick);
 function dispose(){if(dead)return;dead=true;cancelAnimationFrame(raf);ro.disconnect();canvas.removeEventListener('pointermove',move)}
 return dispose
}
export const featuredGames=['kitchenDuet','puzzle','mystery','architect','sketch','factory','sync'];
export function archiveTimeline(entries){
 return entries.filter(x=>['photos','memory','letter'].includes(x.kind)&&x.payload&&Number.isFinite(Date.parse(x.created_at))).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)).map(x=>({...x,month:new Date(x.created_at).toISOString().slice(0,7)}));
}
export async function mountExperience(host,api,route='portal'){
 const {db,member,go,notify,context}=api;let row=null,dead=false,busy=false,poll,tickId,artStop=null,dailyDraft=null,photoUrl=null,photoCount=null,archiveRows=[],archiveReady=false,archiveError=false,archiveBusy=false,archiveFilter='all',archiveDraft='',archiveTitle='',archiveMood='',archiveSearch='',signalOpen=false,studio=null,renderKey='',filter='all',pingId=0,clockOffset=0;
 const el=(tag,t,p=host)=>{let e=document.createElement(tag);if(t!==null)e.textContent=t;p.append(e);return e};
 const icon=(k,p)=>{let s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.6');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');s.setAttribute('aria-hidden','true');let path=document.createElementNS(s.namespaceURI,'path');path.setAttribute('d',paths[k]||paths.star);s.append(path);p.append(s)};
 const button=(t,fn,p=host,c='')=>{let b=el('button',t,p);b.type='button';b.className=c;b.onclick=async()=>{if(dead||b.disabled)return;try{await fn()}catch(e){message(e.message);notify(e.message)}};return b};
 host.replaceChildren();host.dataset.home='true';let shell=el('section','');shell.className='expShell exp-'+route;let notice=el('div','',shell);notice.className='expNotice';notice.setAttribute('role','status');let body=el('div','',shell);body.className='expBody';
 function message(t){if(!t||dead)return;let id=++pingId;notice.textContent=t;notice.classList.add('show');setTimeout(()=>{if(id===pingId)notice.classList.remove('show')},3500)}
 async function read(){let r=await db.from('universe_state').select('*').eq('kind','ritual_v1').maybeSingle();if(r.error)throw Error(r.error.message);if(!r.data){let i=await db.from('universe_state').insert({kind:'ritual_v1',payload:initialRitual()});if(i.error&&i.error.code!=='23505')throw Error(i.error.message);r=await db.from('universe_state').select('*').eq('kind','ritual_v1').single();if(r.error)throw Error(r.error.message)}return r.data}
 async function act(a){if(dead||busy)return;busy=true;try{for(let i=0;i<3;i++){let r=await read(),next=ritualTransition(r.payload,a,member);let x=await db.from('universe_state').update({payload:next.state,version:r.version+1,updated_at:new Date().toISOString()}).eq('kind','ritual_v1').eq('version',r.version).select();if(x.error)throw Error(x.error.message);if(x.data.length){row=x.data[0];if(!dead){message(next.message);render(true)}return}}throw Error('İşlem çakıştı. Tekrar dene.')}finally{busy=false}}
 function dailyState(){return row.payload.daily.date===day(Date.now())?row.payload.daily:initialRitual().daily}
 function eyebrow(text,p){el('small',text,p).className='expEyebrow'}
 function heading(k,t,desc){let h=el('div','',body);h.className='expHeading';eyebrow(k,h);el('h1',t,h);if(desc)el('p',desc,h)}
 function lineLink(item,p,num){let [key,ico,title,sub,meta]=item,b=button('',()=>go(key),p,'expLink');let symbol=el('span','',b);symbol.className='expLinkIcon';icon(ico,symbol);let copy=el('span','',b);copy.className='expLinkCopy';el('strong',title,copy);el('small',sub,copy);if(meta)el('span',meta,b).className='expLinkMeta';let arrow=el('span','',b);arrow.className='expLinkArrow';icon('arrow',arrow);return b}
 function pairStatus(p){let bar=el('div','',p);bar.className='expPair';for(let n of pair){let who=el('div','',bar);who.className='expPerson';let av=el('span',n[0],who);av.className='expAvatar '+(n===member?'self':'');let txt=el('div','',who);el('strong',n,txt);let meta=el('small',n===member?'Sen':'Diğer yarın',txt);meta.dataset.partner=n===member?'self':'remote'}let badge=el('span','',bar);badge.className='expPresence';badge.dataset.presence='true';return bar}
 function updatePresence(){let online=!!context?.partnerOnline?.();for(let p of shell.querySelectorAll('[data-presence]')){p.textContent=online?'İKİNİZ DE BURADASINIZ':'ÖZEL ALAN';p.classList.toggle('online',online)}}
 function photoPanel(p){let block=el('div','',p);block.className='expPhoto';if(photoUrl){let im=el('img',null,block);im.src=photoUrl;im.alt='Ortak albümünüzden son fotoğraf';im.loading='lazy'}else{let g=el('div','',block);g.className='expPhotoEmpty';icon('photos',g)}let c=el('div','',block);eyebrow('BİRLİKTE BİRİKTİRDİKLERİMİZ',c);el('h2',photoCount?photoCount+' fotoğraf':'İlk anınızı bırakın.',c);button(photoCount?'Albümü aç':'Fotoğraf ekle',()=>go('photos'),c,'expLight')}
 function dailyPanel(p,full=false){let d=dailyState(),q=prompts[d.index],both=pair.every(m=>Number.isInteger(d.answers[m])),mine=Number.isInteger(d.answers[member]);let panel=el('section','',p);panel.className='expDaily';eyebrow('GÜNÜN SORUSU / '+d.date.slice(8,10)+'.'+d.date.slice(5,7),panel);el('h2',q[0],panel);
 if(both){let answer=el('div','',panel);answer.className='expAnswers';for(let n of pair){let r=el('div','',answer);el('small',n,r);el('strong',q[d.answers[n]+1],r)}el('p',d.answers.Bilal===d.answers.Elif?'Bugün aynı cevabı seçtiniz.':'Bugün iki farklı cevap, yeni bir sohbet.',panel).className='expMuted'}
 else if(mine){el('p','Cevabın kaydedildi. '+other(member)+' yanıtladığında ikinizin cevabı burada görünecek.',panel).className='expMuted'}
 else if(full){let group=el('div','',panel);group.className='expOptions';q.slice(1).forEach((x,i)=>{let b=button(x,()=>{dailyDraft=i;for(let [j,child] of Array.from(group.children).entries())child.classList.toggle('selected',j===i);submit.disabled=false},group);b.classList.toggle('selected',dailyDraft===i)});let submit=button('Yanıtımı kaydet',()=>act({type:'answer',date:d.date,choice:dailyDraft}),panel,'expPrimary');submit.disabled=dailyDraft===null}
 else button('Cevapla',()=>go('ritual'),panel,'expPrimary');return panel}

 function signalPanel(p){
  const g=row.payload.signal||initialSignal(),role=signalRole(g,member),active=g.phase==='playing';
  const block=el('section','',p);block.className='signalPanel';
  const top=el('div','',block);top.className='signalTop';eyebrow('GECE SEFERİ / 01',top);button(signalOpen?'Kapat':'Oyuna gir',()=>{signalOpen=!signalOpen;render(true)},top,'expLight');
  el('h2','Kayıp Yıldızlar',block);el('p','Biri yolu görür, diğeri gemiyi sürer. Üç yıldızı bulmadan eve dönmeyin.',block);
  if(!signalOpen){if(active)el('small','Devam eden sefer · Bölge '+(g.sector+1)+'/3',block);return}
  const metrics=el('div','',block);metrics.className='signalMetrics';for(const t of ['Bölge '+(g.sector+1)+'/3','Enerji '+g.hearts+'/3','Rekor '+(g.best===null?'—':g.best)])el('span',t,metrics);
  if(g.phase==='waiting'){
   el('p','İlk kaptan: '+pair[g.round%2]+'. Her yıldızdan sonra roller değişir.',block);
   for(const n of pair)el('p',n+' · '+(g.ready[n]?'Hazır':'Bekleniyor'),block);
   const ready=button(g.ready[member]?'Yol arkadaşın bekleniyor':'Sefer için hazırım',()=>act({type:'signalReady',round:g.round}),block,'expPrimary');ready.disabled=!!g.ready[member];return;
  }
  if(!active){
   const outcome=el('div','',block);outcome.className='signalOutcome';el('strong',g.phase==='won'?'Üç yıldız da sizin!':'Fırtına gemiyi durdurdu',outcome);el('p',g.phase==='won'?'Ortak skor: '+(300-g.mistakes*50)+' · '+g.completed+' başarılı sefer':'Bir sonraki seferde farklı bir rotayı deneyin.',outcome);button('Yeni sefer',()=>act({type:'signalNext',round:g.round}),outcome,'expPrimary');return;
  }
  el('h3',role==='pilot'?'KAPTAN · Gemiyi sür':'REHBER · Güvenli yolu göster',block);
  el('p',role==='pilot'?'Rehberinin tarifini dinle veya gönderdiği sinyali izle. Yanlış yön enerji götürür.':'Aydınlık rota yalnızca senin ekranında. Kaptana bir sonraki adımı tarif et veya sinyal gönder.',block);
  const path=signalPath(g.seed,g.sector),grid=el('div','',block);grid.className='signalGrid';grid.setAttribute('role','img');grid.setAttribute('aria-label',role==='navigator'?'Güvenli rota, gemi ve hedef yıldız':'Gemi konumu ve bilinmeyen rota');
  for(let i=0;i<25;i++){
   const cell=el('span','',grid);cell.className='signalCell';
   if(role==='navigator'&&path.includes(i)){cell.classList.add('safe');cell.textContent=i===path.at(-1)?'★':String(path.indexOf(i)+1)}
   if(i===path[g.step]){cell.classList.add('ship');cell.textContent='✦'}
  }
  const signal=el('div',g.hint===null?'Henüz sinyal yok.':'Gelen sinyal: '+signalDirs[g.hint][0]+' '+signalDirs[g.hint][1],block);signal.className='signalRead';signal.setAttribute('aria-live','polite');
  const arrows=el('div','',block);arrows.className='signalArrows';
  signalDirs.forEach((d,dir)=>{const b=button(d[0]+' '+d[1],()=>act({type:role==='pilot'?'signalMove':'signalHint',round:g.round,sector:g.sector,step:g.step,dir}),arrows);b.disabled=role==='navigator'&&g.hint!==null});
  el('small','Rota '+(g.step+1)+' / '+path.length+' · '+other(member)+' '+(role==='pilot'?'rehber':'kaptan'),block);
 }

 function memoryTimeline(p){
  const section=el('section','',p);section.className='memoryJournal';
  const head=el('div','',section);head.className='memoryHead';eyebrow('BİZİM HİKÂYEMİZ',head);el('h2','Birlikte yaşadığımız günler',head);el('p','Fotoğraflar, notlar ve mektuplar aynı zaman çizelgesinde.',head);
  const counts=el('div','',section);counts.className='journalCounts';for(const [k,label] of [['photos','Fotoğraf'],['memory','Anı'],['letter','Mektup']]){let group=el('div','',counts);el('strong',String(archiveRows.filter(x=>x.kind===k).length),group);el('small',label,group)}
  const write=el('div','',section);write.className='memoryWrite';
  const title=el('input',null,write);title.placeholder='Bu anın adı (isteğe bağlı)';title.setAttribute('aria-label','Anı başlığı');title.maxLength=100;title.value=archiveTitle;title.oninput=()=>archiveTitle=title.value;
  const moods=el('div','',write);moods.className='journalMoods';for(const label of ['Mutluluk','Özlem','Huzur','Macera','Küçük şeyler']){const b=button(label,()=>{archiveMood=archiveMood===label?'':label;for(const child of moods.children){child.classList.toggle('active',child.textContent===archiveMood);child.setAttribute('aria-pressed',String(child.textContent===archiveMood))}},moods);b.classList.toggle('active',archiveMood===label);b.setAttribute('aria-pressed',String(archiveMood===label))}
  const input=el('textarea',null,write);input.placeholder='Bugünden saklamak istediğin küçük bir an…';input.setAttribute('aria-label','Yeni anı');input.maxLength=4000;input.value=archiveDraft;input.oninput=()=>archiveDraft=input.value;
  const save=button('Anıyı sakla',async()=>{const text=archiveDraft.trim();if(!text||archiveBusy)return;archiveBusy=true;save.disabled=true;try{const r=await db.from('universe_items').insert({kind:'memory',payload:{text,title:archiveTitle.trim(),mood:archiveMood,author:member}});if(r.error)throw Error(r.error.message);archiveDraft='';archiveTitle='';archiveMood='';await loadTimeline();notify('Anınız saklandı.')}catch(err){notify(err.message)}finally{archiveBusy=false;if(save.isConnected)save.disabled=false}},write,'expPrimary');save.disabled=archiveBusy;
  const controls=el('div','',section);controls.className='expFilter';for(const [k,label] of [['all','Tümü'],['photos','Fotoğraflar'],['memory','Anılar'],['letter','Mektuplar']]){let b=button(label,()=>{archiveFilter=k;render(true)},controls);b.classList.toggle('active',k===archiveFilter)}
  const search=el('input',null,section);search.className='journalSearch';search.placeholder='Anılarınızda ara…';search.setAttribute('aria-label','Anılarda ara');search.value=archiveSearch;const searchResult=el('small','',section);searchResult.className='journalSearchResult';
  if(archiveError){el('p','Bazı anılar yüklenemedi. Mevcut kayıtlarınız değişmedi.',section);button('Tekrar yükle',loadTimeline,section);return}
  if(!archiveReady){el('p','Anılar açılıyor…',section);return}
  let records=archiveRows.filter(r=>archiveFilter==='all'||r.kind===archiveFilter);if(!records.length){const empty=el('div','',section);empty.className='memoryEmpty';el('strong','Bu sayfa henüz boş.',empty);el('p','Bugünden bir anı bırakın veya birlikte çekildiğiniz bir fotoğraf ekleyin.',empty);return}
  let last='';for(const item of records){if(item.month!==last){last=item.month;const date=new Date(last+'-01T12:00:00Z');const label=el('h3',date.toLocaleDateString('tr-TR',{month:'long',year:'numeric',timeZone:'UTC'}),section);label.className='memoryMonth'}const card=el('article','',section);card.className='memoryCard';const meta=el('div','',card);meta.className='memoryMeta';el('span',item.kind==='photos'?'FOTOĞRAF':item.kind==='letter'?'MEKTUP':'ANI',meta);el('time',new Date(item.created_at).toLocaleDateString('tr-TR',{day:'numeric',month:'long'}),meta);if(item.payload.title)el('h3',String(item.payload.title),card);if(item.payload.author||item.payload.mood){const detail=el('small',[item.payload.author,item.payload.mood].filter(Boolean).join(' · '),card);detail.className='journalDetail'}card.dataset.search=[item.payload.title,item.payload.text,item.payload.author,item.payload.mood,item.created_at].filter(Boolean).join(' ').toLocaleLowerCase('tr-TR');if(item.imageUrl){let im=el('img',null,card);im.src=item.imageUrl;im.alt='Ortak anı fotoğrafı';im.loading='lazy'}if(item.payload.text)el('p',String(item.payload.text),card);button(item.kind==='photos'?'Albümü aç':item.kind==='letter'?'Mektupları aç':'Anı defterini aç',()=>go(item.kind),card,'expText')}
  function filterJournal(){const q=archiveSearch.trim().toLocaleLowerCase('tr-TR');let count=0;for(const card of section.querySelectorAll('.memoryCard')){card.hidden=!!q&&!card.dataset.search.includes(q);if(!card.hidden)count++}for(const month of section.querySelectorAll('.memoryMonth')){let sibling=month.nextElementSibling,visible=false;while(sibling?.classList.contains('memoryCard')){if(!sibling.hidden)visible=true;sibling=sibling.nextElementSibling}month.hidden=!visible}searchResult.textContent=q?count+' eşleşen kayıt':''}
  search.oninput=()=>{archiveSearch=search.value;filterJournal()};filterJournal();
 }
 async function loadTimeline(){
  if(route!=='archive'||dead)return;
  try{const groups=await Promise.all(['photos','memory','letter'].map(async kind=>{const r=await db.from('universe_items').select('id,kind,payload,created_at').eq('kind',kind).order('created_at',{ascending:false}).limit(40);if(r.error)throw Error(r.error.message);return (r.data||[]).map(x=>({...x,kind}))}));const entries=archiveTimeline(groups.flat()).slice(0,80);await Promise.all(entries.filter(x=>x.kind==='photos'&&x.payload.path).map(async x=>{try{let r=await db.storage.from('universe-photos').createSignedUrl(x.payload.path,3600);if(!r.error)x.imageUrl=r.data?.signedUrl}catch{}}));if(dead)return;archiveRows=entries;archiveReady=true;archiveError=false;render(true)}catch{if(!dead){archiveError=true;render(true)}}
 }
 function render(force=false){if(dead||!row||!shell.isConnected)return;let key=route+'|'+row.version+'|'+day(Date.now())+'|'+photoCount+'|'+!!photoUrl+'|'+filter;if(!force&&key===renderKey)return;renderKey=key;artStop?.();artStop=null;body.replaceChildren();
 if(route==='portal'){
 let label=el('div','',body);label.className='expIntro';eyebrow('B / E — ÖZEL OTURUM',label);el('h1','Bizim Evren',label);el('p',member==='Bilal'?'Hoş geldin, Bilal.':'Hoş geldin, Elif.',label);
 let hero=el('section','',body);hero.className='expHero';let visual=el('div','',hero);visual.className='expVisual';let canvas=el('canvas','',visual);canvas.className='expOrb';canvas.setAttribute('aria-hidden','true');artStop=makeOrb(canvas);
 let brand=el('div','',visual);brand.className='expOrbWords';eyebrow('İKİ AYRI YÖRÜNGE',brand);el('strong','Tek bir an.',brand);el('small','01 / SENKRON',brand);
 let overlay=el('div','',hero);overlay.className='expHeroActions';let b=button('',()=>go('sync'),overlay,'expHeroButton');el('span','Senkronu başlat',b);icon('arrow',b);let h=button('',async()=>{if(!context?.partnerOnline?.()){message('Diğer kişi şu an çevrimiçi değil.');return}let result=await context.send?.({gesture:'experienceHeart',member});if(result!=='ok'){message('Kalp gönderilemedi.');return}message('Bir kalp gönderdin.');hero.classList.add('heartSent');setTimeout(()=>hero.classList.remove('heartSent'),700)},overlay,'expHeart');icon('heart',h);h.setAttribute('aria-label','Kalp gönder');
 pairStatus(body);
 let today=el('div','',body);today.className='expSectionLabel';el('h2','Bugün',today);eyebrow(new Date().toLocaleDateString('tr',{day:'numeric',month:'long'}),today);dailyPanel(body);
 let list=el('section','',body);list.className='expList';let title=el('div','',list);title.className='expSectionLabel';el('h2','Birlikte bir şey yapın',title);button('Tümü →',()=>go('playroom'),title,'expText');for(let item of adventures.slice(1,5))lineLink(item,list);
 photoPanel(body);
 }else if(route==='sync'){
 heading('01 / CANLI DENEYİM','Senkron','İkiniz de hazır olun. Halka aydınlandığı anda dokunun.');let g=row.payload.sync;pairStatus(body);
 let stage=el('div','',body);stage.className='expSyncStage';let ring=el('div','',stage);ring.className='expSyncRing';let ringFace=el('div','',ring);ringFace.className='expRingFace';let counter=el('strong','',ringFace);counter.id='expCounter';let desc=el('small','',ringFace);desc.id='expCounterLabel';let progress=el('div','',stage);progress.className='expSyncProgress';let fill=el('i','',progress);fill.id='expSyncFill';
 let status=el('div','',body);status.className='expSyncStatus';for(let n of pair){let x=el('div','',status);el('strong',n,x);el('small',g.phase==='waiting'?(g.ready[n]?'Hazır':'Bekliyor'):(Number.isFinite(g.taps[n])?'Dokundu':'Bekliyor'),x)}
 if(g.phase==='waiting'){let b=button(g.ready[member]?'Diğer kişiyi bekliyoruz':'Hazırım',()=>act({type:'ready',round:g.round}),body,'expPrimary');b.disabled=!!g.ready[member]}
 if(g.phase==='countdown'){let b=button(Number.isFinite(g.taps[member])?'Dokunuş kaydedildi':'Dokun',()=>{let at=Date.now();return act({type:'tap',round:g.round,at})},body,'expPrimary expTap');b.id='expTap';b.disabled=true;let again=button('Yeni tur',()=>act({type:'next',round:g.round}),body,'expLight');again.id='expNext';again.hidden=true}
 if(g.phase==='result'){let r=el('div','',body);r.className='expResult';el('strong',g.last.delta+' ms',r);el('span','İki dokunuş arasındaki fark',r);el('p','Uyum puanı: '+g.last.score+'/100',r);button('Bir tur daha',()=>act({type:'next',round:g.round}),body,'expPrimary')}
 let summary=el('div','',body);summary.className='expSubstats';el('span','Tur '+(g.round+1),summary);el('span','En iyi: '+(g.best===null?'—':g.best+' ms'),summary);el('span',g.total+' tamamlanan tur',summary);el('p','Cihaz saati ve bağlantı gecikmesi sonucu etkileyebilir.',body).className='expMuted';updateClock();
 }else if(route==='ritual'){heading('02 / GÜNLÜK','Bugünün sorusu','İkiniz de cevaplayınca ortak yanıtlar açılır.');dailyPanel(body,true);let history=row.payload.history||[];if(history.length){let h=el('div','',body);h.className='expHistory';el('h2','Önceki günler',h);for(let d of history){let q=prompts[d.index];let details=el('details','',h);el('summary',d.date+' · '+q[0],details);for(let n of pair)el('p',n+': '+q[d.answers[n]+1],details)}}}
 else if(route==='playroom'){heading('03 / OYUNLAR','Oyun odası','Birlikte oynamak için tasarlanmış deneyimler.');signalPanel(body);let tabs=el('div','',body);tabs.className='expFilter';for(let [key,name] of [['all','Öne çıkanlar'],['coop','İş birliği'],['duel','Düello'],['classic','Tüm oyunlar']]){let b=button(name,()=>{filter=key;render(true)},tabs);b.classList.toggle('active',filter===key)}let featured=el('div','',body);featured.className='expFeatured';let mark=el('span','',featured);mark.className='expFeatureIcon';icon('orbit',mark);let c=el('div','',featured);eyebrow('CANLI DENEYİM',c);el('h2','İki şef, tek mutfak',c);el('p','75 saniye. Farklı roller. Tek ortak tarif.',c);button('Başlat',()=>go('kitchenDuet'),featured,'expPrimary');let list=el('div','',body);list.className='expList';for(let item of (filter==='all'?featuredGames.filter(k=>k!=='kitchenDuet').map(k=>adventures.find(a=>a[0]===k)):adventures.slice(1).filter(a=>filter==='classic'||(filter==='duel'?a[4]==='DÜELLO':a[4]!=='DÜELLO'))))lineLink(item,list)}
 else if(route==='private'){heading('04 / BİRLİKTE','Sizin alanınız','Bir günün içindeki küçük şeyler.');pairStatus(body);let list=el('div','',body);list.className='expList';for(let item of privateAreas)lineLink(item,list);dailyPanel(body)}
 else if(route==='archive'){heading('05 / ARŞİV','Anılarınız','Zamanla büyüyen, size ait bir arşiv.');photoPanel(body);memoryTimeline(body);let list=el('div','',body);list.className='expList';for(let item of [['memorygarden','star','Anı Bahçesi','Birbirinizin anılarını sulayın.'],['memory','story','Anı Defteri','Günlerinizin küçük notları.'],['letter','letter','Mektuplar','Birbirinize bıraktığınız sözler.'],['factory','story','Ortak Hikâyeler','Sırayla yazılan hikâyeler.'],['vault','lock','Zaman Kapsülü','Gelecekte açılacak notlar.']])lineLink(item,list)}
 updatePresence()
 }
 function updateClock(){if(dead||route!=='sync'||!row)return;let g=row.payload.sync,c=shell.querySelector('#expCounter'),label=shell.querySelector('#expCounterLabel'),ring=shell.querySelector('.expSyncRing'),fill=shell.querySelector('#expSyncFill');if(!c||!label||!ring)return;
 let remaining=g.start-Date.now(),tap=shell.querySelector('#expTap'),next=shell.querySelector('#expNext');
 if(g.phase==='waiting'){c.textContent='◎';label.textContent='HAZIR OL';fill.style.width='0%'}
 else if(g.phase==='result'){c.textContent=g.last.score;label.textContent='UYUM PUANI';ring.classList.add('lit');fill.style.width='100%'}
 else{let active=remaining<=0&&remaining>=-5000;ring.classList.toggle('lit',active);c.textContent=remaining>0?String(Math.ceil(remaining/1000)):active?'DOKUN':'BİTTİ';label.textContent=remaining>0?'GERİ SAYIM':active?'AYNI ANI YAKALA':'TUR SONA ERDİ';fill.style.width=Math.max(0,Math.min(100,(7000-remaining)/70))+'%';if(tap)tap.disabled=!active||Number.isFinite(g.taps[member])||busy;if(next)next.hidden=remaining>=-6500}}
 async function loadPhotos(){if(!['portal','archive'].includes(route))return;try{let r=await db.from('universe_items').select('payload',{count:'exact'}).eq('kind','photos').order('created_at',{ascending:false}).limit(1);if(r.error||dead)return;photoCount=r.count??0;let path=r.data?.[0]?.payload?.path;if(path){let signed=await db.storage.from('universe-photos').createSignedUrl(path,3600);if(!signed.error)photoUrl=signed.data.signedUrl}if(!dead)render(true)}catch{}}
 async function refresh(){if(dead||busy)return;try{let r=await read();if(!dead&&r.version!==row?.version){row=r;render()}}catch(e){notify(e.message)}}
 const receive=p=>{if(p?.gesture==='experienceHeart'&&p.member===other(member)){message(other(member)+' sana bir kalp gönderdi.');let h=shell.querySelector('.expHero');h?.classList.add('heartSent');setTimeout(()=>h?.classList.remove('heartSent'),700)}};context?.bindPosition?.(receive);
 function dispose(){if(dead)return;dead=true;clearInterval(poll);clearInterval(tickId);artStop?.();context?.unbindPosition?.(receive)}
 row=await read();if(!shell.isConnected){dispose();return}render();loadPhotos();loadTimeline();poll=setInterval(()=>{if(!shell.isConnected){dispose();return}refresh();updatePresence();if(route==='ritual'||route==='portal')render()},1800);tickId=setInterval(updateClock,50);return{refresh,dispose}
}
