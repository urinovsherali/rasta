import {REG,SUB,WHY,check,num} from './shared.mjs';
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const P='#b0163f',D='#7c0c2b',A='#ffb36b',B='#2743c9',N='#16288a',W='#fffaf5',K='#2a0a14';
const p=(d,f,x='')=>`<path d="${d}" fill="${f}" ${x}/>`,c=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`,r=(x,y,w,h,f,o=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o}" fill="${f}"/>`;
const CATS={
 auto:['Avto',p('M6 60q0-18 15-20l12-15q4-5 10-5h20q7 0 11 5l11 15q10 2 10 14v10H6z',P)+p('M6 54h89v11H6z',D)+p('M31 40l9-11q2-3 5-3h7v14zM56 26h7q4 0 7 3l8 11H56z','#cfe0ff')+c(27,64,10,K)+c(27,64,4,W)+c(75,64,10,K)+c(75,64,4,W)+r(89,46,6,6,A,2)],
 home:['Uy-joy',r(66,12,9,18,K)+r(18,36,64,38,W)+r(60,36,22,38,'#efd0c0')+p('M8 38L50 8l42 30z',P)+p('M50 8l42 30H62z',D)+r(40,50,15,24,B,1)+c(51,63,1.6,W)+r(24,47,10,12,A)+r(66,47,10,12,A)],
 tech:['Elektronika',r(8,16,62,44,K,4)+r(12,20,54,36,B)+p('M12 56L44 20h22v36z','#4c68ea')+p('M2 62h74v6q0 6-6 6H8q-6 0-6-6z','#8b7580')+r(64,28,29,46,K,5)+r(67,33,23,34,A,1)+p('M67 67l23-26v26z',P)],
 house:['Roʻzgʻor',p('M74 34q20-3 17 14T70 62','none',`stroke="${N}" stroke-width="5"`)+p('M30 60Q12 54 9 28l8-1q3 14 16 16z',W)+p('M25 44q0-18 26-18t26 18q0 28-26 28T25 44z',W)+p('M62 28q15 4 15 16 0 28-26 28 16-10 11-44z','#e6cfc6')+p('M25 43q26 11 52 0v9q-26 11-51 0z',B)+p('M34 50l5-4 5 6-5 3zM58 52l5-6 5 4-5 5z',A)+p('M35 28q16-14 32 0z',N)+c(51,15,4.5,P)+r(38,70,26,4,N)],
 wear:['Kiyim',p('M34 10L10 23l9 19 10-4v36h42V38l10 4 9-19-24-13q-16 12-32 0z',B)+p('M56 18q6-2 10-8l24 13-9 19-10-4v36H56z',N)+p('M50 30l10 15-10 15-10-15z',A)+p('M50 37l5 8-5 8-5-8z',P)],
 kids:['Bolalar',r(18,66,64,8,K,4)+r(23,54,54,12,P,6)+r(29,42,42,12,W,6)+r(35,30,30,12,B,6)+r(40,18,20,12,P,6)+c(50,11,7,N)],
 pets:['Hayvonlar',r(38,56,6,18,K,2)+r(48,58,6,16,K,2)+r(64,56,6,18,K,2)+c(74,42,13,'#efd9cf')+c(38,40,14,W)+c(52,31,15,W)+c(66,36,14,W)+c(46,50,14,W)+c(62,51,14,'#f6e6dd')+p('M12 38q0-14 13-14t11 14q0 16-11 16T12 38z',K)+p('M32 27l11-3-7 10z',K)+c(20,37,2,W)],
 work:['Ish va xizmat',p('M35 36v-8q0-7 7-7h16q7 0 7 7v8','none',`stroke="${K}" stroke-width="6"`)+r(10,34,80,40,P,5)+r(10,54,80,20,D,5)+r(10,50,80,5,K)+r(42,45,16,15,A,2)],
 other:['Boshqa',p('M16 34l26-10 44 3-26 9z','#6d3413')+p('M16 34h44v40H16z','#d98645')+p('M60 36l26-9v36L60 74z','#a85c25')+p('M16 34L3 45h43l14-9z','#f2b27a')+p('M60 36l26-9 11 9-25 10z','#c97635')+r(24,58,14,8,W)]};
const draw=k=>`<svg viewBox="0 0 100 80" aria-hidden="true">${CATS[k][1]}</svg>`;
const group=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'\u00a0');
const price=n=>n===null?'Kelishiladi':n?group(n)+'\u00a0soʻm':'Bepul';
const phone=t=>t.replace(/(\d{3})(\d\d)(\d{3})(\d\d)(\d\d)/,'+$1 $2 $3 $4 $5');
const MON=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];
const when=ms=>{const d=new Date(ms),n=new Date(),day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()),ago=Math.round((day(n)-day(d))/864e5),h=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');return ago<1?'Bugun '+h:ago<2?'Kecha '+h:d.getDate()+'-'+MON[d.getMonth()]+(d.getFullYear()==n.getFullYear()?'':' '+d.getFullYear())};

let me=null,cat='',sub='',view='',homeY=0,list=null,seq=0,edit=null,shots=[],busy=false,next='',mode='login',ad=null,talk=null,pick=null;
const NEW={new:'Yangi',used:'Ishlatilgan'},F=['t','c','sc','r','nw','p','d','n'],S=['q','f-r','f-min','f-max','f-n','f-s'],VIEWS=['chats','chat','home','ad','saved','mine','sell','login','reports'];
const put=(el,h)=>{if(el._h===h)return;el._h=h;el.innerHTML=h};
const say=m=>{$('toast').textContent=m;clearTimeout(say.t);say.t=setTimeout(()=>$('toast').textContent='',4000)};
async function api(path,method='GET',data){
 let r;try{r=await fetch('/api/'+path,{method,body:data instanceof Blob?data:data&&JSON.stringify(data)})}catch{throw{message:'Internet aloqasi yoʻq. Tekshirib, qayta urinib koʻring.'}}
 const b=await r.json().catch(()=>({}));if(r.ok)return b;
 if(r.status==401&&me){me=null;toLogin(location.hash.slice(1))}
 throw{status:r.status,message:b.error||'Serverda xatolik. Birozdan keyin urinib koʻring.',fields:b.fields};
}
const badge=(n=me?.unread||0)=>{if(me)me.unread=n;$('unread').hidden=!n;$('unread').textContent=n;document.title=(n?`(${n}) `:'')+'Rasta e’lonlar'};
const toLogin=to=>{next=to||'home';location.hash='login'};
const note=(k,h,t,b='')=>`<div class="empty">${draw(k)}<strong>${h}</strong><p>${t}</p>${b}</div>`;
const SELL='<a class="cta" href="#sell">E’lon berish</a>',WAIT='<p role="status">Yuklanmoqda…</p>';
const oops=e=>note('other','Ochib boʻlmadi',esc(e.message),'<button class="plain" data-again="1">Qayta urinish</button>');
const faved=id=>!!me?.favs.includes(id);
const heart=a=>`<button class="heart" data-fav="${a.id}" aria-pressed="${faved(a.id)}" aria-label="Saqlash: ${esc(a.t)}"><svg viewBox="0 0 24 24"><path d="M12 20S3 14.500 3 8.500A4.800 4.800 0 0 1 12 6a4.800 4.800 0 0 1 9 2.500C21 14.500 12 20 12 20z"/></svg></button>`;
const src=id=>`/photo/${esc(id)}.jpg`;
const card=(a,extra)=>`<li data-id="${a.id}"><a href="#ad-${a.id}"><span class="pic">${a.ph[0]?`<img src="${src(a.ph[0])}" alt="" loading="lazy">`:draw(a.c)}</span><span class="txt"><span class="t">${esc(a.t)}</span><b>${price(a.p)}</b>${NEW[a.nw]?`<span class="tag">${NEW[a.nw]}</span>`:''}<small>${extra||a.r}<br>${when(a.at)}</small></span></a>${heart(a)}</li>`;

// Every load takes a number; an answer that is no longer the newest is dropped.
async function home(more){
 const f={q:$('q').value.trim(),c:cat,sc:sub,nw:$('f-n').value,r:$('f-r').value,min:$('f-min').value,max:$('f-max').value,s:$('f-s').value},on=f.q||f.c||f.r||f.nw||num(f.min)!==null||num(f.max)!==null,my=++seq;
 document.querySelectorAll('#cats button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c==cat));
 put($('subs'),cat?SUB[cat].map(x=>`<button data-sc="${x}">${x}</button>`).join(''):'');document.querySelectorAll('#subs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sc==sub));
 $('head').textContent=sub||(cat?CATS[cat][0]:on?'Topilgan e’lonlar':'Yangi e’lonlar');$('clear').hidden=!on;
 if(!list)put($('none'),WAIT);
 try{
  const x=await api('ads?'+new URLSearchParams({...f,skip:more?list.ads.length:0}));if(my!=seq)return;
  if(more){const had=new Set(list.ads.map(a=>a.id));x.ads=[...list.ads,...x.ads.filter(a=>!had.has(a.id))]}
  list=x;paint();
  put($('none'),x.ads.length?'':on?note('other','Bunday e’lon topilmadi','Boshqa soʻz yozib koʻring yoki filtrlarni tozalang.'):note('other','Rasta hozircha boʻsh','Birinchi e’lonni siz joylang: nomi, narxi, rasmi va telefon raqamingiz yetarli.',SELL));
 }catch(e){if(my!=seq)return;if(more)return say(e.message);list=null;$('grid')._h=$('grid').innerHTML=$('count').textContent='';$('more').hidden=true;put($('none'),oops(e))}
}
const paint=()=>{put($('grid'),list.ads.map(a=>card(a)).join(''));$('count').textContent=list.total?list.total+' ta e’lon':'';$('more').hidden=list.ads.length>=list.total};
const paintAd=()=>{const a=ad,crumb=(to,t)=>`<button data-to="${to}">${t}</button>`;put($('ad'),`<div class="crumbs" style="grid-column:1/-1">${[crumb('|','Barcha e’lonlar'),crumb(a.c+'|',CATS[a.c][0]),...(a.sc?[crumb(a.c+'|'+a.sc,a.sc)]:[])].join('<span aria-hidden="true">/</span>')}</div>
 <div><div class="panel"><div class="gal" id="gal" tabindex="0" aria-label="Rasmlar">${a.ph.map((i,n)=>`<img src="${src(i)}" alt="${esc(a.t)}, ${n+1}-rasm">`).join('')||`<span class="pic">${draw(a.c)}</span>`}</div>${a.ph.length>1?`<div class="row"><button class="plain" data-go="-1">Oldingi rasm</button><button class="plain" data-go="1">Keyingi rasm</button></div>`:''}</div>
 <div class="panel about"><h3>Tavsif</h3><p class="desc">${esc(a.d)}</p></div></div>
 <div><div class="panel"><small>${when(a.at)}</small><h2>${esc(a.t)}</h2><p class="price">${price(a.p)}</p>${NEW[a.nw]?`<span class="tag">${NEW[a.nw]}</span>`:''}
 <div class="row"><button class="plain" data-fav="${a.id}" aria-pressed="${faved(a.id)}">${faved(a.id)?'Saqlangandan olish':'Saqlash'}</button>${a.my?`<button class="plain" data-edit="1">Tahrirlash</button>`:''}${a.my||me?.mod?`<button class="plain del" data-del="1">Oʻchirish</button>`:''}${a.my||me?.mod?'':'<button class="plain" data-rep="1">Shikoyat qilish</button>'}</div></div>
 <div class="panel"><h3>Sotuvchi</h3><p class="who">${esc(a.n)}, ${a.r}</p><a class="tel" href="tel:+${a.tel}">${phone(a.tel)}</a><div class="row" style="margin:0">${a.my||a.off?'':'<button class="cta" data-msg="1">Sotuvchiga yozish</button>'}<button class="plain" data-copy="+${a.tel}">Raqamni nusxalash</button></div><p class="hint">Mahsulotni koʻrmasdan oldindan pul oʻtkazmang.</p></div>
 ${a.my?'<div class="panel bell" hidden></div>':''}${me?.mod&&!a.my?`<div class="panel mod"><h3>Admin</h3><p>${a.off?'Sotuvchi bloklangan, e’lonni faqat siz koʻryapsiz.':a.why?.length?'Shikoyatlar: '+a.why.map(w=>`${w.why} (${w.n})`).join(', '):'Shikoyat yoʻq.'}</p><div class="row">${a.why?.length?'<button class="plain" data-ok="1">Shikoyatlarni yopish</button>':''}${a.off?`<button class="plain" data-free="${a.user}">Blokdan chiqarish</button>`:`<button class="plain del" data-block="${a.user}">Sotuvchini bloklash</button>`}</div></div>`:''}</div>`);bell()};
async function one(){
 const id=location.hash.slice(4),my=++seq;if(ad?.id!=id)put($('ad'),WAIT);
 try{const a=await api('ads/'+encodeURIComponent(id));if(my!=seq)return;ad=a;paintAd()}
 catch(e){if(my==seq){ad=null;put($('ad'),e.status==404?note('other','Bu e’lon topilmadi','Sotuvchi uni oʻchirgan boʻlishi mumkin.'):oops(e))}}
}
async function reports(){
 const my=++seq;put($('g-reports'),'');put($('r-chats'),'');put($('blocked'),'');put($('n-reports'),WAIT);
 try{const x=await api('reports');if(my!=seq)return;me.reports=x.ads.length+x.chats.length;
  put($('r-chats'),x.chats.length?'<h2>Shikoyat qilingan suhbatlar</h2>'+x.chats.map(c=>`<div class="row"><a href="#chat-${c.id}">${esc(c.t)}</a><small>Shikoyat qilgan: ${esc(c.by)}</small></div>`).join(''):'');
  put($('g-reports'),x.ads.map(a=>card(a,a.k+' ta shikoyat')).join(''));put($('n-reports'),me.reports?'':note('work','Shikoyat yoʻq','Yangi shikoyat tushsa, e’lon shu yerda chiqadi.'));
  put($('blocked'),x.blocked.length?'<h2>Bloklangan foydalanuvchilar</h2>'+x.blocked.map(u=>`<div class="row"><span>${phone(u.phone)}, ${u.n} ta e’lon</span><button class="plain" data-free="${u.id}">Blokdan chiqarish</button></div>`).join(''):'')
 }catch(e){if(my==seq)put($('n-reports'),oops(e))}
}
async function shelf(k,empty){
 const my=++seq;put($('g-'+k),'');put($('n-'+k),WAIT);
 try{const x=await api(k);if(my!=seq)return;put($('g-'+k),x.ads.map(a=>card(a)).join(''));put($('n-'+k),x.ads.length?'':empty)}catch(e){if(my==seq)put($('n-'+k),oops(e))}
}
async function chats(){
 const my=++seq;
 try{const x=await api('chats');if(my!=seq)return;badge(x.chats.reduce((n,c)=>n+c.k,0));
  put($('g-chats'),x.chats.map(c=>`<li><a href="#chat-${c.id}"><b>${esc(c.who)}</b><small>${when(c.at)}</small><small class="sub">${esc(c.t)}</small><span>${c.my?'Siz: ':''}${esc(c.txt)||'Rasm'}</span>${c.k?`<i>${c.k}</i>`:''}</a></li>`).join(''));
  put($('n-chats'),x.chats.length?'':note('work','Hali xabar yoʻq','Yoqqan e’londa «Sotuvchiga yozish» tugmasini bosing. Sizga yozishsa, xabar ham shu yerda chiqadi.'))}
 catch(e){if(my==seq){put($('g-chats'),'');put($('n-chats'),oops(e))}}
}
// Asks only for messages newer than the last one shown and adds them below, so nothing on screen jumps.
async function chat(){
 const my=++seq,last=talk?.last||0;
 try{
  const x=await api(`chats/${encodeURIComponent(location.hash.slice(6))}?after=${last}`);if(my!=seq)return;
  talk={id:x.id,last:x.msgs.at(-1)?.id||last,heard:talk?.heard||x.msgs.some(m=>!m.my)};badge(x.unread);
  put($('c-top'),`<div class="row"><div><h2>${esc(x.who)}</h2>${x.ad?`<a href="#ad-${x.ad}">${esc(x.t)}</a>`:`<small>${esc(x.t)} (e’lon oʻchirilgan)</small>`}</div>${x.mine&&!x.shut&&talk.heard?'<button class="plain" data-crep="1">Shikoyat qilish</button>':''}</div>
   ${x.mine?'<p class="hint">Karta raqami yoki SMS kodni hech kimga yozmang, toʻlov havolalarini ochmang.</p>':''}
   ${x.sides?`<div class="rows"><p class="hint">Shikoyat qilgan: ${esc(x.by)}</p>${x.sides.map(u=>`<div class="row"><span>${esc(u.n)}, ${phone(u.phone)}</span>${u.off?`<button class="plain" data-free="${u.id}">Blokdan chiqarish</button>`:`<button class="plain del" data-block="${u.id}">Bloklash</button>`}</div>`).join('')}<div class="row"><button class="plain" data-cok="1">Shikoyatni yopish</button></div></div>`:''}`);
  $('c-form').hidden=x.shut||!x.mine;$('c-off').hidden=!x.shut;$('chat').hidden=false;put($('n-chat'),'');
  $('c-log').insertAdjacentHTML('beforeend',x.msgs.map(m=>`<li${m.my?' class="my"':''}>${x.mine?`<span class="sr">${m.my?'Siz':esc(m.n)}: </span>`:`<b>${esc(m.n)}</b>\n`}${m.ph?`<a href="${src(m.ph)}" target="_blank"><img src="${src(m.ph)}" alt="Rasm"></a>`:''}${esc(m.txt)}<small>${when(m.at)}</small></li>`).join(''));
  if(x.msgs.at(-1)?.my)$('c-box').scrollTop=0;
 }catch(e){if(my==seq&&!talk)put($('n-chat'),e.status==404?note('other','Bu suhbat topilmadi','Havola notoʻgʻri yoki suhbat sizniki emas.'):oops(e))}
}
const drop=()=>{pick=null;$('c-pick').innerHTML=''};
const canRing='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const ringer=async()=>canRing?(await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription():null;
// Ties this browser's subscription to whoever is signed in now.
const link=async()=>{const s=await ringer();if(s&&me)await api('push','PUT',{url:s.endpoint}).catch(()=>{})};
// Offered in three places: a seller has to turn it on before the first message comes.
async function bell(){
 const on=!!await ringer(),apple=/iPhone|iPad|Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;
 const h=!canRing?apple?'<p>iPhone’da bildirishnoma olish uchun: «Ulashish» tugmasi, «Bosh ekranga qoʻshish», soʻng Rastani oʻsha belgidan oching.</p>':''
  :Notification.permission=='denied'?'<p>Bildirishnoma brauzerda taqiqlangan. Uni sayt manzili yonidagi belgini bosib yoqing.</p>'
  :on?'':'<p>Sizga xabar yozishsa, sayt yopiq boʻlsa ham shu qurilmaga bildirishnoma keladi.</p><button class="plain" data-bell="1">Bildirishnomani yoqish</button>';
 document.querySelectorAll('.bell').forEach(x=>{put(x,h);x.hidden=!h});$('bell-off').hidden=!on;
}
async function setBell(on){
 try{
  if(!on){await api('push','DELETE');await (await ringer())?.unsubscribe();say('Bildirishnoma oʻchirildi.')}
  else if(await Notification.requestPermission()=='granted'){
   await navigator.serviceWorker.register('/sw.js');const reg=await navigator.serviceWorker.ready;await (await reg.pushManager.getSubscription())?.unsubscribe();
   const s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:(await api('push')).key});await api('push','PUT',{url:s.endpoint});say('Bildirishnoma yoqildi.')}
 }catch(e){if(on)await (await ringer().catch(()=>null))?.unsubscribe();say(e.status?e.message:'Bildirishnomani yoqib boʻlmadi. Internetni tekshirib, qayta urinib koʻring.')}
 bell();
}
function show(){
 if(view=='chats'||view=='mine')bell();
 if(view=='chats'){put($('g-chats'),'');put($('n-chats'),WAIT);chats()}
 if(view=='chat'){talk=null;$('chat').hidden=true;$('c-log').innerHTML=$('c-txt').value=$('c-e').textContent='';drop();put($('n-chat'),WAIT);chat()}
 if(view=='home')list?paint():home();
 if(view=='ad')one();
 if(view=='saved')shelf('saved',note('house','Hali hech narsa saqlanmagan','Yoqqan e’londagi yurakchani bosing, u shu yerda turadi.'));
 if(view=='reports')reports();
 if(view=='mine'){$('adm').hidden=!me.mod;$('adm').textContent=`Shikoyatlar (${me.reports})`;$('who').textContent=phone(me.phone);shelf('mine',note('work','Sizda hali e’lon yoʻq','Joylagan e’lonlaringiz shu yerda chiqadi, ularni tahrirlash va oʻchirish mumkin.',SELL))}
 if(view=='sell'){$('s-who').textContent=phone(me.phone);if(!edit)$('s-n').value||=me.n}
}
function route(){
 const h=location.hash.slice(1),v=h.startsWith('ad-')?'ad':h.startsWith('chat-')?'chat':VIEWS.includes(h)&&h!='ad'&&h!='chat'?h:'home';
 badge();
 if(['saved','mine','sell','reports','chats','chat'].includes(v)&&!me){next=h;return location.replace('#login')}
 if(v=='login'&&me)return location.replace('#home');
 if(view=='home'&&v!='home')homeY=scrollY;
 view=v;for(const x of VIEWS)$('v-'+x).hidden=x!=v;
 const tab=v=='login'?next:v=='reports'?'mine':v=='chat'?'chats':v;document.querySelectorAll('nav a').forEach(a=>a.hash=='#'+tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 show();scrollTo(0,v=='home'?homeY:0);
}

const thumbs=()=>{$('thumbs').innerHTML=shots.map((s,i)=>`<div><img src="${esc(s.url)}" alt="${i+1}-rasm"><button type="button" data-rm="${i}" aria-label="${i+1}-rasmni olib tashlash">×</button></div>`).join('')+(shots.length<6?'<label for="file" id="add">Rasm qoʻshish</label>':'')};
const errs=e=>{for(const k of F){$('e-'+k).textContent=e[k]||'';$('s-'+k).setAttribute('aria-invalid',!!e[k])}const bad=F.find(k=>e[k]);if(bad)$('s-'+bad).focus();return bad};
const titles=()=>{$('formhead').textContent=edit?'E’lonni tahrirlash':'Yangi e’lon';$('send').textContent=edit?'Oʻzgarishlarni saqlash':'E’lonni joylash'};
const opt=(v,t=v)=>`<option value="${v}">${t}</option>`;
const sections=()=>{$('s-sc').innerHTML=opt('',$('s-c').value?'Tanlang':'Avval turkumni tanlang')+(SUB[$('s-c').value]||[]).map(x=>opt(x)).join('')};
function fill(a){edit=a?.id??null;for(const k of F){$('s-'+k).value=a?k=='p'?a.p===null?'':group(a.p):a[k]:'';if(k=='c')sections()}shots=(a?.ph||[]).map(id=>({id,url:src(id)}));errs({});$('e-ph').textContent=$('e-all').textContent='';titles();thumbs()}
async function shrink(f){const b=await createImageBitmap(f),k=Math.min(1,1280/Math.max(b.width,b.height)),v=document.createElement('canvas');v.width=Math.round(b.width*k);v.height=Math.round(b.height*k);const x=v.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,v.width,v.height);x.drawImage(b,0,0,v.width,v.height);return new Promise((y,n)=>v.toBlob(o=>o?y(o):n(Error('blob')),'image/jpeg',.82))}

$('form').onsubmit=async ev=>{ev.preventDefault();if(busy)return;
 const v=Object.fromEntries(F.map(k=>[k,$('s-'+k).value]));if(errs(check(v)))return;
 busy=true;$('send').disabled=true;$('send').textContent='Saqlanmoqda…';$('e-all').textContent='';
 try{
  for(const s of shots)if(!s.id)s.id=(await api('photos','POST',s.blob)).id;
  const {id}=await api(edit?'ads/'+edit:'ads',edit?'PUT':'POST',{...v,ph:shots.map(s=>s.id)});
  me.n=v.n.trim();list=null;say(edit?'Oʻzgarishlar saqlandi.':'E’loningiz joylandi.');fill();location.hash='ad-'+id;
 }catch(x){if(x.fields)errs(x.fields);$('e-all').textContent=x.message}
 busy=false;$('send').disabled=false;titles();
};
$('file').onchange=async ev=>{const fs=[...ev.target.files];ev.target.value='';$('e-ph').textContent='';
 for(const f of fs){if(shots.length>=6){$('e-ph').textContent='Koʻpi bilan 6 ta rasm qoʻshiladi.';break}
  try{const blob=await shrink(f);shots.push({blob,url:URL.createObjectURL(blob)})}catch{$('e-ph').textContent='Bu faylni ochib boʻlmadi. JPG yoki PNG rasm tanlang.'}}
 thumbs()};
$('s-p').onblur=()=>{const v=$('s-p').value;if(/^[\d\s]+$/.test(v)&&num(v)!==null)$('s-p').value=group(num(v))};

const setMode=m=>{mode=m;const on=m!='login';
 $('loginhead').textContent={login:'Kirish',join:'Hisob ochish',reset:'Parolni tiklash'}[m];$('l-go').textContent={login:'Kirish',join:'Hisob ochish',reset:'Parolni saqlash'}[m];
 $('l-cbox').hidden=!on;$('l-fg').hidden=on;$('l-sw').textContent=on?'Kirishga qaytish':'Yangi hisob ochish';$('l-pl').textContent=m=='reset'?'Yangi parol':'Parol';$('l-p').autocomplete=on?'new-password':'current-password';$('e-l').textContent=''};
$('l-sw').onclick=()=>setMode(mode=='login'?'join':'login');
$('l-fg').onclick=()=>setMode('reset');
$('l-send').onclick=async()=>{const b=$('l-send');b.disabled=true;$('e-l').textContent='';
 try{await api('code','POST',{phone:$('l-tel').value});say('Kod SMS orqali yuborildi.');if([b,document.body].includes(document.activeElement))$('l-c').focus();
  let n=60;const tick=()=>{b.textContent=n?`Qayta olish (${n})`:'Kod olish';if(!n--){clearInterval(id);b.disabled=false}},id=setInterval(tick,1000);tick()}
 catch(e){$('e-l').textContent=e.message;b.disabled=false}};
$('login').onsubmit=async ev=>{ev.preventDefault();$('l-go').disabled=true;$('e-l').textContent='';
 try{me=await api(mode=='login'?'login':'register','POST',{phone:$('l-tel').value,password:$('l-p').value,code:$('l-c').value});$('l-p').value=$('l-c').value='';setMode('login');list=null;link();const to=next;next='';location.replace('#'+(to||'home'))}
 catch(e){$('e-l').textContent=e.message}
 $('l-go').disabled=false};
$('out').onclick=async()=>{try{await api('logout','POST');me=null;list=null;fill();location.hash='home'}catch(e){say(e.message)}};

const ask=(t,yes='Oʻchirish')=>new Promise(y=>{const d=$('ask');$('ask-t').textContent=t;$('ask-y').textContent=yes;d.returnValue='';$('ask-y').onclick=()=>d.close('y');$('ask-n').onclick=()=>d.close();d.onclose=()=>y(d.returnValue=='y');d.showModal();$('ask-n').focus()});
addEventListener('click',async ev=>{
 const b=ev.target.closest('button,a');if(!b)return;const s=b.dataset;
 if(b.hash=='#sell'&&edit)fill();
 if(b.hash=='#home'&&b.closest('header')){list=null;homeY=0;if(view=='home'){show();scrollTo(0,0)}}
 if(s.again){list=null;show()}
 if(s.c!==undefined){cat=cat==s.c?'':s.c;sub='';home()}
 if(s.sc!==undefined){sub=sub==s.sc?'':s.sc;home()}
 if(s.to!==undefined){[cat,sub]=s.to.split('|');for(const i of['q','f-r','f-min','f-max','f-n'])$(i).value='';list=null;homeY=0;location.hash='home'}
 if(s.rm){shots.splice(+s.rm,1);thumbs()}
 if(s.go)$('gal').scrollBy({left:s.go*$('gal').clientWidth,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
 if(s.copy)navigator.clipboard.writeText(s.copy).then(()=>say('Raqam nusxalandi.'),()=>say('Nusxalab boʻlmadi, raqamni qoʻlda belgilang.'));
 if(s.edit){fill(ad);location.hash='sell'}
 if(s.fav){
  if(!me)return toLogin(location.hash.slice(1));
  const on=!faved(s.fav);b.disabled=true;
  try{await api('favs/'+s.fav,on?'PUT':'DELETE');me.favs=on?[...me.favs,s.fav]:me.favs.filter(x=>x!=s.fav);b.setAttribute('aria-pressed',on);if(!b.classList.contains('heart'))b.textContent=on?'Saqlangandan olish':'Saqlash'}catch(e){say(e.message)}
  b.disabled=false}
 if(s.rep){if(!me)return toLogin(location.hash.slice(1));$('rep-f').reset();$('rep-e').textContent='';$('rep').showModal()}
 if(s.ok)try{await api('reports/'+ad.id,'DELETE');say('Shikoyatlar yopildi.');one()}catch(e){say(e.message)}
 if(s.chats)location.hash='chats';
 if(s.unpick&&!$('c-txt').readOnly)drop();
 if(s.bell!==undefined){b.disabled=true;await setBell(!!s.bell);b.disabled=false}
 if(s.msg){if(!me)return toLogin(location.hash.slice(1));b.disabled=true;try{location.hash='chat-'+(await api('chats','POST',{ad:ad.id})).id}catch(e){say(e.message)}b.disabled=false}
 if(s.crep&&await ask('Shikoyat qilinsinmi? Suhbat butunlay yopiladi, sayt ma’muri yozishma va rasmlarni koʻrib chiqadi.','Shikoyat qilish'))try{await api('chats/'+talk.id,'PUT');say('Shikoyatingiz yuborildi.');chat()}catch(e){say(e.message)}
 if(s.cok)try{await api('chats/'+talk.id,'DELETE');say('Shikoyat yopildi.');location.hash='reports'}catch(e){say(e.message)}
 if(s.block&&await ask('Foydalanuvchi bloklansinmi? U hisobiga kira olmaydi va barcha e’lonlari yashiriladi. Keyin blokdan chiqarish mumkin.','Bloklash'))try{await api('blocks/'+s.block,'PUT');list=null;say('Foydalanuvchi bloklandi.');if(view=='chat')location.hash='reports';else show()}catch(e){say(e.message)}
 if(s.free)try{await api('blocks/'+s.free,'DELETE');list=null;say('Foydalanuvchi blokdan chiqarildi.');show()}catch(e){say(e.message)}
 if(s.del){const a=ad;if(!await ask(`«${a.t}» e’loni butunlay oʻchirilsinmi?`))return;
  try{await api('ads/'+a.id,'DELETE');list=null;say('E’lon oʻchirildi.');location.hash=a.my?'mine':'home'}catch(e){say(e.message)}}
});
$('rep-l').innerHTML=WHY.map(w=>`<label><input type="radio" name="why" value="${w}">${w}</label>`).join('');
$('rep-l').onchange=()=>$('rep-e').textContent='';
$('rep-n').onclick=()=>$('rep').close();
$('rep-f').onsubmit=async ev=>{ev.preventDefault();const why=new FormData(ev.target).get('why');if(!why)return $('rep-e').textContent='Sababni tanlang.';
 $('rep-y').disabled=true;try{await api('reports/'+ad.id,'PUT',{why});$('rep').close();say('Shikoyatingiz yuborildi.')}catch(e){if(e.status==401)$('rep').close();$('rep-e').textContent=e.message}$('rep-y').disabled=false};
$('c-form').onsubmit=async ev=>{ev.preventDefault();const t=$('c-txt'),txt=t.value.trim(),to=talk,im=pick;if(!txt&&!im||t.readOnly)return;
 t.readOnly=$('c-send').disabled=$('c-file').disabled=true;$('c-e').textContent='';
 try{if(im)im.id||=(await api('photos','POST',im.blob)).id;await api('chats/'+to.id,'POST',{txt,ph:im?.id});if(view=='chat'&&talk?.id==to.id){t.value='';drop();await chat()}}catch(e){$('c-e').textContent=e.message}
 t.readOnly=$('c-send').disabled=$('c-file').disabled=false};
$('c-file').onchange=async ev=>{const f=ev.target.files[0],to=talk?.id;ev.target.value='';$('c-e').textContent='';if(!f)return;
 try{const blob=await shrink(f);if(talk?.id!=to)return;pick={blob};$('c-pick').innerHTML=`<div><img src="${URL.createObjectURL(blob)}" alt="Tanlangan rasm"><button type="button" data-unpick="1" aria-label="Rasmni olib tashlash">×</button></div>`}catch{$('c-e').textContent='Bu faylni ochib boʻlmadi. JPG yoki PNG rasm tanlang.'}};
$('c-txt').onkeydown=ev=>{if(ev.key=='Enter'&&!ev.shiftKey&&!ev.isComposing&&matchMedia('(pointer:fine)').matches){ev.preventDefault();$('c-form').requestSubmit()}};
// shortcut: asks again every 4 s in a conversation and every 30 s elsewhere, switch to server-sent events when that load shows.
let asking=false;
setInterval(async()=>{if(asking||!talk||view!='chat'||document.hidden)return;asking=true;await chat();asking=false},4e3);
setInterval(async()=>{if(!me||view=='chat'&&!document.hidden)return;const x=await api('me').catch(()=>null);if(!x||!me)return;badge(x.unread);if(view=='chats')chats()},3e4);
$('more').onclick=()=>home(true);
$('clear').onclick=()=>{cat=sub='';for(const i of['q','f-r','f-min','f-max','f-n'])$(i).value='';home()};
let typing;
for(const i of S)$(i).addEventListener('input',()=>{clearTimeout(typing);typing=setTimeout(()=>{if(view=='home')home();else{list=null;homeY=0;location.hash='home'}},250)});
$('find').onsubmit=ev=>{ev.preventDefault();clearTimeout(typing);if(view=='home'){home();$('head').scrollIntoView()}else{list=null;homeY=0;location.hash='home'}};
addEventListener('hashchange',route);

const regs=REG.map(x=>opt(x)).join('');
$('cats').innerHTML=Object.keys(CATS).map(k=>`<button data-c="${k}" aria-pressed="false">${draw(k)}${CATS[k][0]}</button>`).join('');
$('f-r').innerHTML=opt('','Hamma hudud')+regs;$('s-r').innerHTML=opt('','Tanlang')+regs;
$('s-c').onchange=sections;
$('s-c').innerHTML=opt('','Tanlang')+Object.keys(CATS).map(k=>opt(k,CATS[k][0])).join('');
fill();
me=await api('me').catch(()=>null);link();
route();
