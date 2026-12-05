
export const chapters=[
 {name:'Ayın iki yarısı',story:'Gözlemevinin merceği kırıldı. Her biriniz farklı bir işaret görüyorsunuz.',shape:'moon',tone:'amber',line:'İlk ışık, iki insanın birbirini dinlediği yerde doğar.'},
 {name:'Fısıldayan bahçe',story:'Seranın kapısında altı mühür var. Biriniz biçimi, diğeriniz ışığın rengini biliyor.',shape:'flower',tone:'rose',line:'Birlikte büyüttüğümüz her şey, bizden bir parça taşır.'},
 {name:'Gölün hatırası',story:'Suya düşen işaretlerden yalnızca biri iki ipucuna da uyuyor.',shape:'star',tone:'amber',line:'Uzaklık, aynı gökyüzüne bakınca anlamını yitirir.'},
 {name:'Eve dönüş',story:'Deniz feneri son kez yanacak. İki doğru seçim onun ışığını geri getirecek.',shape:'moon',tone:'rose',line:'Bir yer değil, bir insan evimiz olur.'}
];
const shapes={moon:'Ay',flower:'Çiçek',star:'Yıldız'},tones={amber:'Altın',rose:'Pembe'};
const glyphs={moon:'☾',flower:'✿',star:'✧'};
const mapZones=[
 ['cabin','Evimiz','Birlikte yaşadığınız yer',36.1,56.8,'⌂','house'],
 ['observatory','Gözlemevi','İki yarım ipucu, tek gökyüzü',54.8,46.5,'✦','quest'],
 ['garden','Sera','Büyüttüğünüz küçük şeyler',37.1,72.1,'✿','garden'],
 ['lake','Göl','Birlikte oyalanacağınız kıyı',71.7,63.8,'≈','lake'],
 ['tower','Deniz feneri','Gökyüzüne anı bırakın',64,69.7,'◈','lantern'],
 ['arcade','Oyun evi','İki kişilik oyun salonu',23.1,66,'◇','games']
];
export function initialAtlas(){return {chapter:0,choices:{},attempts:0,completed:[],lanterns:[]}}
export function transitionAtlas(input,action,member,now=Date.now()){
 if(!['Bilal','Elif'].includes(member))throw Error('Üyelik doğrulanamadı.');
 const s=JSON.parse(JSON.stringify(input)),other=member==='Bilal'?'Elif':'Bilal';
 if(action.type==='choose'){
 const c=chapters[s.chapter];if(!c)throw Error('Hikâyenin tüm bölümleri tamamlandı.');if(action.chapter!==s.chapter)throw Error('Bölüm değişti; yeniden seç.');
 if(s.choices[member])throw Error('Seçimin kaydedilmiş.');if(!shapes[action.shape]||!tones[action.tone])throw Error('Geçersiz sembol.');
 s.choices[member]={shape:action.shape,tone:action.tone};
 if(s.choices[other]){let success=Object.values(s.choices).every(v=>v.shape===c.shape&&v.tone===c.tone);s.choices={};if(success){s.completed.push({chapter:s.chapter,at:now});s.chapter++;return {state:s,message:'Bir takımyıldız daha doğdu.',event:'unlock'}}s.attempts++;return{state:s,message:'İpuçlarını birleştirip yeniden deneyin.',event:'retry'}}
 return{state:s,message:'Seçimin gökyüzüne kaydedildi. Diğer kişiyi bekliyor.',event:'waiting'};
 }
 if(action.type==='lantern'){let message=String(action.text||'').trim();if(message.length<1||message.length>240)throw Error('1–240 karakter arasında bir not yaz.');if(s.lanterns.length>=60)throw Error('Gökyüzünde 60 fener var. Yeni bir not için birini kaldır.');s.lanterns.push({id:action.id,text:message,member,at:now});return{state:s,message:'Feneriniz gökyüzüne bırakıldı.',event:'lantern'}}
 if(action.type==='remove'){let i=s.lanterns.findIndex(v=>v.id===action.id&&v.member===member);if(i<0)throw Error('Yalnızca kendi fenerini kaldırabilirsin.');s.lanterns.splice(i,1);return{state:s,message:'Fener kaldırıldı.'}}
 throw Error('Geçersiz işlem.');
}
export async function mountAtlas(host,api){
 const {db,member,notify,go,context}=api;let row=null,dead=false,busy=false,timer=null,selected='cabin',audio=null,disposed=false,activeLayer='map';
 const el=(tag,t,p=host)=>{let e=document.createElement(tag);if(t!==null)e.textContent=t;p.append(e);return e};
 const button=(text,fn,p=host,cls='')=>{let b=el('button',text,p);b.type='button';b.className=cls;b.onclick=async()=>{if(b.disabled||dead)return;try{await fn()}catch(e){notify(e.message);toast(e.message)}};return b};
 host.replaceChildren();host.dataset.home='true';let shell=el('div','');shell.className='atlasShell';let headline=el('div','',shell);headline.className='atlasHeadline';
 let title=el('div','',headline);el('small','BİLAL / ELİF — 01',title).className='atlasKicker';el('h1','Bir dünya, iki kalp.',title);el('p','Kimsenin bilmediği bir yerde, yalnızca bize ait.',title);
 let badges=el('div','',headline);badges.className='atlasBadges';let count=el('span','',badges);count.className='atlasCount';let sound=button('♫',()=>toggleSound(),badges,'atlasRound');sound.setAttribute('aria-label','Ortam sesini aç');sound.setAttribute('aria-pressed','false');
 let stage=el('div','',shell);stage.className='atlasStage';let picture=el('img',null,stage);picture.src='./atlas.svg';picture.alt='Ay ışığındaki eviniz, göl, sera, gözlemevi ve deniz feneri';picture.className='atlasArtwork';let atmosphere=el('div','',stage);atmosphere.className='atlasAtmosphere';for(let i=0;i<32;i++){let s=el('i','',atmosphere);s.style.left=(8+(i*31.7)%84)+'%';s.style.top=(11+(i*17.31)%70)+'%';s.style.animationDelay=-(i*.42)+'s';s.style.setProperty('--size',(2+i%3)+'px')}
 let compass=el('div','',stage);compass.className='atlasCompass';el('span','N',compass);el('b','✧',compass);el('span','S',compass);
 let label=el('div','',stage);label.className='atlasSceneLabel';el('small','BÖLÜM I',label);el('strong','Ayışığı Adası',label);
 let pins={};for(let [id,name,desc,x,y,g] of mapZones){let p=button('',()=>select(id),stage,'atlasPin');p.style.left=x+'%';p.style.top=y+'%';p.setAttribute('aria-label',name);el('i',g,p);el('span',name,p);pins[id]=p;}
 let love=button('♡',()=>{context.send?.({gesture:'heart'});burst();toast('Bir kalp gönderdin.')},stage,'atlasLove');love.setAttribute('aria-label','Kalp gönder');
 let tip=el('span','Haritadan bir yer seç.',stage);tip.className='atlasHint';
 let panel=el('section','',shell);panel.className='atlasPortal';let toastBox=el('div','',shell);toastBox.className='atlasToast';toastBox.setAttribute('role','status');
 let nav=el('div','',shell);nav.className='atlasQuick';for(let [key,name,mark] of [['homeworld','3D dünyaya gir','↗'],['games','Oyunlar','◇'],['memories','Anılar','✧'],['together','Birlikte','♡']]){let b=button('',()=>go(key),nav);el('i',mark,b);el('span',name,b)}
 let sky=el('section','',shell);sky.className='atlasSky';let skyHeader=el('div','',sky);skyHeader.className='atlasSkyHeader';el('small','GÖKYÜZÜNDE BİZ',skyHeader);el('h2','Hatıralar takımyıldızı',skyHeader);let constellation=el('div','',sky);constellation.className='atlasConstellation';let info=el('p','',sky);info.className='atlasSkyInfo';
 let lastToast=0;
 function toast(t){let k=++lastToast;toastBox.textContent=t;toastBox.classList.add('show');setTimeout(()=>{if(k===lastToast)toastBox.classList.remove('show')},3200)}
 function burst(){for(let i=0;i<10;i++){let e=el('i','♥',stage);e.className='atlasHeart';e.style.left=(44+i*1.4)+'%';e.style.top=(67+i%3*2)+'%';e.style.setProperty('--dx',(i-4.5)*19+'px');e.style.animationDelay=(i*.07)+'s';setTimeout(()=>e.remove(),3000)}}
 const receive=p=>{if(p?.gesture==='heart'){burst();toast('Diğer yarından bir kalp geldi.')}};context.bindPosition?.(receive);
 async function toggleSound(){if(audio){try{await audio.close()}catch{}audio=null;sound.setAttribute('aria-pressed','false');sound.setAttribute('aria-label','Ortam sesini aç');return}
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Bu tarayıcı ses desteklemiyor.');let ac=new AC();audio=ac;await ac.resume();if(dead){ac.close();return}let g=ac.createGain();g.gain.value=.018;let filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=500;g.connect(filter).connect(ac.destination);for(let f of [130.81,196,261.63,329.63]){let o=ac.createOscillator();o.type='sine';o.frequency.value=f;o.connect(g);o.start()}let lfo=ac.createOscillator(),lGain=ac.createGain();lfo.frequency.value=.12;lGain.gain.value=.009;lfo.connect(lGain).connect(g.gain);lfo.start();sound.setAttribute('aria-pressed','true');sound.setAttribute('aria-label','Ortam sesini kapat')}
 async function read(){let r=await db.from('universe_state').select('*').eq('kind','story_atlas').maybeSingle();if(r.error)throw Error(r.error.message);if(!r.data){let x=await db.from('universe_state').insert({kind:'story_atlas',payload:initialAtlas()});if(x.error&&x.error.code!=='23505')throw Error(x.error.message);r=await db.from('universe_state').select('*').eq('kind','story_atlas').single();if(r.error)throw Error(r.error.message)}return r.data}
 async function act(a){if(busy||dead)return;busy=true;try{for(let i=0;i<3;i++){let current=await read();let next=transitionAtlas(current.payload,a,member);let r=await db.from('universe_state').update({payload:next.state,version:current.version+1,updated_at:new Date().toISOString()}).eq('kind','story_atlas').eq('version',current.version).select();if(r.error)throw Error(r.error.message);if(r.data.length){row=r.data[0];if(!dead){toast(next.message);if(next.event==='unlock'||next.event==='lantern')burst();render()}return}}throw Error('Ortak işlem çakıştı, tekrar dene.')}finally{busy=false}}
 function select(id){selected=id;activeLayer='map';renderPanel();for(let [k,p] of Object.entries(pins))p.classList.toggle('active',k===id)}
 function renderPanel(){if(dead||!row)return;const s=row.payload,zone=mapZones.find(z=>z[0]===selected);panel.replaceChildren();let mark=el('div',zone[5],panel);mark.className='atlasPortalMark';let body=el('div','',panel);body.className='atlasPortalBody';el('small','KEŞİF / '+String(mapZones.indexOf(zone)+1).padStart(2,'0'),body);el('h2',zone[1],body);el('p',zone[2],body);
 if(selected==='observatory'){let c=chapters[s.chapter];if(!c){el('p','Dört takımyıldızın hepsi aydınlandı. Bu gökyüzü artık sizin.',body).className='atlasComplete';return}el('h3',c.name,body);el('p',c.story,body);let clue=el('div','',body);clue.className='atlasClue';el('small',member.toUpperCase()+' İÇİN İPUCU',clue);el('strong',member==='Bilal'?'Aranan şekil: '+shapes[c.shape]:'Aranan renk: '+tones[c.tone],clue);el('p','İpucunu diğer yarınla paylaş. İkiniz de aynı doğru mührü seçmelisiniz.',body);let players=el('div','',body);players.className='atlasPlayers';for(let p of ['Bilal','Elif'])el('span',p+' · '+(s.choices[p]?'Hazır':'Bekliyor'),players);if(s.choices[member]){el('p','Diğer kişinin seçimi bekleniyor.',body).className='atlasWaiting';return}let seals=el('div','',body);seals.className='atlasSeals';for(let tone of Object.keys(tones))for(let shape of Object.keys(shapes)){let b=button('',()=>act({type:'choose',chapter:s.chapter,shape,tone}),seals,'atlasSeal '+tone);b.setAttribute('aria-label',tones[tone]+' '+shapes[shape]);el('strong',glyphs[shape],b);el('small',tones[tone]+' '+shapes[shape],b)}return}
 if(selected==='tower'){el('p','Gökyüzünüze yalnızca ikinizin okuyabileceği bir dilek veya anı bırakın.',body);let input=el('textarea',null,body);input.maxLength=240;input.placeholder='Bu gece sana söylemek istediğim…';button('Feneri gökyüzüne bırak',()=>act({type:'lantern',id:crypto.randomUUID(),text:input.value}),body,'atlasPrimary');return}
 if(selected==='arcade'){button('Oyun salonuna gir',()=>go('games'),body,'atlasPrimary');return}
 let line=el('div','',body);line.className='atlasActions';button('3D dünyada ziyaret et ↗',()=>go('homeworld:'+zone[6]),line,'atlasPrimary');
 if(selected==='cabin'){button('Mektup bırak',()=>go('letter'),line);button('Fotoğraf albümü',()=>go('photos'),line)}if(selected==='lake')button('Ortak puzzle',()=>go('puzzle'),line);if(selected==='garden')button('Bahçeye git',()=>go('homeworld:garden'),line);
 }
 function renderSky(){if(dead||!row)return;let s=row.payload;constellation.replaceChildren();let stars=el('div','',constellation);stars.className='atlasStars';for(let i=0;i<34;i++){let e=el('i','',stars);e.style.left=(5+i*29.4%90)+'%';e.style.top=(7+i*17.9%86)+'%';e.style.opacity=.2+i%5*.13}
 let svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 100 52');svg.setAttribute('preserveAspectRatio','none');let path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','M14 30 36 12 62 36 86 13');path.setAttribute('fill','none');path.setAttribute('stroke','#e6c4a2');path.setAttribute('stroke-opacity','.5');path.setAttribute('stroke-width','.35');path.setAttribute('stroke-dasharray','1 1');svg.append(path);constellation.append(svg);[[14,58],[36,23],[62,69],[86,25]].forEach(([x,y],i)=>{let b=button('✦',()=>{info.textContent=i<s.chapter?chapters[i].line:chapters[i].name+' · Gözlemevinde açılır.'},constellation,'atlasConstellationStar'+(i<s.chapter?' unlocked':''));b.style.left=x+'%';b.style.top=y+'%';b.setAttribute('aria-label',chapters[i].name);});
 for(let [i,l] of s.lanterns.entries()){let b=button('✧',()=>{info.textContent=l.member+' · '+new Date(l.at).toLocaleDateString('tr')+' — '+l.text;if(l.member===member){let del=button('Feneri kaldır',()=>{if(confirm('Bu fener kaldırılsın mı?'))return act({type:'remove',id:l.id})},info);del.className='atlasDelete'}},constellation,'atlasLantern');b.style.left=(9+i*17.73%82)+'%';b.style.top=(15+i*31.37%74)+'%';b.setAttribute('aria-label',l.member+' feneri '+(i+1))}
 info.textContent=s.chapter+'/4 takımyıldız · '+s.lanterns.length+' kişisel fener. Bir ışığa dokun.';
 }
 function render(){if(dead||!row||!shell.isConnected)return;count.textContent='✦ '+row.payload.chapter+' / 4';renderPanel();renderSky();for(let [k,p] of Object.entries(pins))p.classList.toggle('active',k===selected)}
 async function refresh(){if(dead||busy)return;try{let next=await read();if(!dead&&(!row||row.version!==next.version)){let old=row?.payload.chapter||0;row=next;if(next.payload.chapter>old){burst();toast('Bir takımyıldız daha doğdu.')}render()}}catch(e){notify(e.message)}}
 function dispose(){if(disposed)return;disposed=true;dead=true;clearInterval(timer);context.unbindPosition?.(receive);if(audio){audio.close().catch(()=>{});audio=null}}
 row=await read();if(!shell.isConnected){dispose();return}render();timer=setInterval(()=>{if(!shell.isConnected){dispose();return}refresh()},12000);return{refresh,dispose}
}
