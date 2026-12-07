import {roomAt,passable} from './house-walk.js?v=1';

export const names=['Bilal','Elif'];
export const outfits={Bilal:{white:'Beyaz basic',black:'Siyah kombin',denim:'Kot ceket',home:'Ev kıyafeti',formal:'Şık kombin'},Elif:{blue:'Mavi elbise',red:'Kırmızı elbise',black:'Siyah elbise',home:'Ev kıyafeti',casual:'Günlük kombin'}};
export const rooms={living:'Salon',kitchen:'Mutfak',dining:'Yemek alanı',bedroom:'Yatak odası',wardrobe:'Gardırop'};
export const actions={stand:['Ayakta',null],sit:['Koltuğa otur','living'],movie:['Film izle','living'],cook:['Yemek yap','kitchen'],coffee:['Kahve yap','kitchen'],serve:['Servis et','dining'],table:['Masaya otur','dining'],eat:['Yemek ye','dining'],lie:['Yatağa gir','bedroom'],sleep:['Uyu','bedroom'],dress:['Kıyafet değiştir','wardrobe'],hug:['Sarılma','living']};
export const decorOptions={sofa:['Adaçayı','Krem','Antrasit'],sofaShape:['Düz','Köşe','Şezlong'],bedShape:['Ahşap','Döşemeli','Minimal'],tableShape:['Dikdörtgen','Oval','Yuvarlak'],rug:['Kum','Kiremit','Mavi'],wall:['Krem','Taş','Gece'],bed:['Keten','Gül','Gece'],cabinet:['Meşe','Krem','Yeşil'],table:['Meşe','Koyu','Beyaz'],light:['Akşam','Gündüz','Gece'],plant:['Var','Yok'],frames:['Var','Yok']};
export const hugPositions={Bilal:{x:-2.25,z:.78,rot:0},Elif:{x:-2.25,z:1.42,rot:Math.PI}};
export const atmospheres={sunrise:{label:'Günaydın',light:1,weather:'clear'},rain:{label:'Yağmurlu akşam',light:0,weather:'rain'},cinema:{label:'Film gecesi',light:2,weather:'clear'},stars:{label:'Yıldızlı gece',light:2,weather:'stars'}};
const roomFor=a=>actions[a]?.[1];
export function initialHouse(){return {people:{Bilal:{room:'living',action:'stand',outfit:'white'},Elif:{room:'living',action:'stand',outfit:'blue'}},decor:Object.fromEntries(Object.keys(decorOptions).map(k=>[k,0])),meal:{recipe:'Makarna',phase:'empty',cooks:[],eaten:[],started:0},invite:null,film:null,events:[]}}
export function transitionHouse(input,a,member,now=Date.now()){
 if(!names.includes(member))throw Error('Üye doğrulanamadı.');
 const s=JSON.parse(JSON.stringify(input));s.decor={...initialHouse().decor,...s.decor};const me=s.people[member],other=names.find(n=>n!==member);let message='';
 function endHug(){for(const n of names){let p=s.people[n];if(p.action==='hug')Object.assign(p,{room:'living',action:'stand',position:{...hugPositions[n]},at:now})}}
 const move=(who,room,action='stand')=>{if(action!=='hug'&&s.people[who].action==='hug')endHug();delete s.people[who].position;return Object.assign(s.people[who],{room,action,at:now})};
 function doAction(who,action){if(!actions[action])throw Error('Geçersiz hareket.');let p=s.people[who];move(who,roomFor(action)||p.room,action)}
 switch(a.type){
 case 'walk':{let {x,z,rot}=a;if(!passable(x,z,s.decor)||!Number.isFinite(rot))throw Error('Geçersiz yürüyüş konumu.');if(me.action==='hug')endHug();me.position={x,z,rot:Math.atan2(Math.sin(rot),Math.cos(rot))};me.room=roomAt(x,z);me.action='stand';me.at=now;return {state:s,message:''}}
 case 'move':if(!rooms[a.room])throw Error('Geçersiz oda.');move(member,a.room);message=rooms[a.room]+' konumuna geçti';break;
 case 'action':if(!actions[a.action]||['cook','serve','eat','movie','dress','hug'].includes(a.action))throw Error('Bu eylem kendi kontrolünden başlatılır.');doAction(member,a.action);message=actions[a.action][0];break;
 case 'avatarPack':{if(!a.models||Object.keys(a.models).length!==2)throw Error('İki karakter gerekli.');for(let n of names){let m=a.models[n];if(!m||Object.keys(m).length!==Object.keys(outfits[n]).length||!Object.keys(outfits[n]).every(k=>typeof m[k]==='string'&&/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.glb$/i.test(m[k])))throw Error('Karakter paketi eksik.');s.people[n].models={...m}}message='İki özel karakter ve tüm kombinleri kaydedildi';break}
 case 'avatarModel':{if(!outfits[member][a.outfit])throw Error('Geçersiz kombin.');if(a.path!==null&&(!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.glb$/i.test(a.path)))throw Error('Geçersiz model yolu.');me.models={...(me.models||{})};if(a.path)me.models[a.outfit]=a.path;else delete me.models[a.outfit];message='Özel karakter modeli güncellendi';break}
 case 'outfit':if(!outfits[member][a.outfit])throw Error('Geçersiz kombin.');move(member,'wardrobe','dress');me.outfit=a.outfit;message=outfits[member][a.outfit]+' giydi';break;
 case 'atmosphere':{const preset=Object.hasOwn(atmospheres,a.preset)?atmospheres[a.preset]:null;if(!preset)throw Error('Geçersiz atmosfer.');s.atmosphere=a.preset;s.decor.light=preset.light;message=preset.label+' atmosferi açıldı';break}
 case 'decor':if(!decorOptions[a.key]||!Number.isInteger(a.value)||a.value<0||a.value>=decorOptions[a.key].length)throw Error('Geçersiz dekor.');s.decor[a.key]=a.value;if(a.key==='light')delete s.atmosphere;message='Ev düzeni değişti';break;
 case 'recipe':if(!['Makarna','Kahvaltı','Pizza','Kahve','Tatlı'].includes(a.recipe))throw Error('Geçersiz tarif.');if(s.meal.phase==='cooking'||s.meal.phase==='ready')throw Error('Önce mevcut yemeği servis edin.');s.meal={recipe:a.recipe,phase:'empty',cooks:[],eaten:[],started:0};message=a.recipe+' seçildi';break;
 case 'cook':if(s.meal.phase==='ready'||s.meal.phase==='served')throw Error('Mevcut yemeği tamamlayın.');if(s.meal.phase==='empty'){s.meal.started=now;s.meal.cooks=[];s.meal.eaten=[]}s.meal.phase='cooking';if(!s.meal.cooks.includes(member))s.meal.cooks.push(member);doAction(member,'cook');message='Yemek hazırlıyor';break;
 case 'finish':if(s.meal.phase!=='cooking'||!s.meal.cooks.includes(member)||now-s.meal.started<12000)throw Error('Yemek henüz hazır değil.');s.meal.phase='ready';message=s.meal.recipe+' hazır';break;
 case 'serve':if(s.meal.phase!=='ready')throw Error('Önce yemek hazırlayın.');s.meal.phase='served';doAction(member,'serve');message='Masaya servis etti';break;
 case 'eat':if(s.meal.phase!=='served'||s.meal.eaten.includes(member))throw Error('Servis edilmiş yeni yemek yok.');doAction(member,'eat');s.meal.eaten.push(member);if(s.meal.eaten.length===2)s.meal.phase='empty';message='Yemek yiyor';break;
 case 'film':if(!['Yağmurlu şehir','Yıldızların altında','Deniz manzarası'].includes(a.film))throw Error('Geçersiz sahne.');s.film={title:a.film,started:now};doAction(member,'movie');message='TV sahnesi açıldı';break;
 case 'video':{let u;try{u=new URL(a.url)}catch{throw Error('Geçerli video bağlantısı gir.')}if(u.protocol!=='https:'||!(/\.(mp4|webm)$/i.test(u.pathname))||u.username||u.password)throw Error('HTTPS ile biten doğrudan MP4 veya WebM bağlantısı gerekli.');s.film={title:'Ortak video',url:u.href,started:now,offset:0,playing:false};doAction(member,'movie');message='Ortak video seçildi';break}
 case 'videoToggle':if(!s.film?.url)throw Error('Önce video seç.');if(s.film.playing){s.film.offset+=(now-s.film.started)/1000;s.film.playing=false}else{s.film.started=now;s.film.playing=true}message=s.film.playing?'Video oynatılıyor':'Video duraklatıldı';break;
 case 'filmOff':s.film=null;for(let n of names)if(s.people[n].action==='movie')doAction(n,'sit');message='TV kapandı';break;
 case 'endHug':if(me.action!=='hug')throw Error('Aktif sarılma yok.');endHug();message='Sarılma tamamlandı';break;
 case 'invite':if(!['sit','cook','movie','table','lie','sleep','coffee','hug'].includes(a.action))throw Error('Geçersiz davet.');if(a.action==='hug'&&names.some(n=>s.people[n].action==='hug'))throw Error('Zaten birlikte sarılıyorsunuz.');if(s.invite&&now-s.invite.at<120000)throw Error('Bekleyen bir davet var.');s.invite={from:member,to:other,action:a.action,at:now};message=other+' davet edildi';break;
 case 'accept':{let i=s.invite;if(!i||i.to!==member||now-i.at>120000)throw Error('Davet geçerli değil.');if(i.action==='cook'){if(s.meal.phase==='ready'||s.meal.phase==='served')throw Error('Önce mevcut yemeği tamamlayın.');if(s.meal.phase==='empty'){s.meal.started=now;s.meal.cooks=[];s.meal.eaten=[]}s.meal.phase='cooking';s.meal.cooks=[...names]}if(i.action==='movie'&&!s.film)s.film={title:'Yağmurlu şehir',started:now};for(let n of names)doAction(n,i.action);s.invite=null;message='Birlikte: '+actions[i.action][0];break}
 case 'decline':if(!s.invite||![s.invite.from,s.invite.to].includes(member))throw Error('Davet yok.');s.invite=null;message='Davet kapatıldı';break;
 default:throw Error('Geçersiz işlem.');
 }
 s.events=[{member,text:message,at:now},...s.events].slice(0,20);return {state:s,message}
}
