import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {createHash,createPrivateKey,generateKeyPairSync,randomBytes,randomInt,randomUUID,scrypt,sign,timingSafeEqual} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {readFile,rm,writeFile} from 'node:fs/promises';
import {promisify} from 'node:util';
import {WHY,check,fold,num,tel} from './shared.mjs';

const {PORT=3000,DATA='data',ADMIN_PHONE,ADMIN_PASSWORD,TRUST_PROXY,ESKIZ_EMAIL,ESKIZ_PASSWORD,ESKIZ_FROM='4546',ESKIZ_URL='https://notify.eskiz.uz/api',DOMAIN='localhost',PUSH_TEST}=process.env;
const DAY=864e5,PAGE=40;
mkdirSync(DATA+'/photos',{recursive:true});
const db=new DatabaseSync(DATA+'/rasta.db');
db.exec(`PRAGMA journal_mode=WAL;PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,phone TEXT UNIQUE NOT NULL,pass TEXT NOT NULL,mod INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,exp INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS ads(id TEXT PRIMARY KEY,user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,t TEXT NOT NULL,c TEXT NOT NULL,r TEXT NOT NULL,p INTEGER,d TEXT NOT NULL,n TEXT NOT NULL,tel TEXT NOT NULL,ph TEXT NOT NULL,at INTEGER NOT NULL,find TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY,user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,ad TEXT REFERENCES ads ON DELETE SET NULL,at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS favs(user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,ad TEXT NOT NULL REFERENCES ads ON DELETE CASCADE,PRIMARY KEY(user,ad)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS reports(ad TEXT NOT NULL REFERENCES ads ON DELETE CASCADE,user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,why TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(ad,user)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS blocked(user INTEGER PRIMARY KEY REFERENCES users ON DELETE CASCADE,at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS chats(id INTEGER PRIMARY KEY,ad TEXT REFERENCES ads ON DELETE SET NULL,t TEXT NOT NULL,n TEXT NOT NULL,buyer INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,seller INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,rep INTEGER,look INTEGER NOT NULL DEFAULT 0,UNIQUE(ad,buyer));
CREATE TABLE IF NOT EXISTS msgs(id INTEGER PRIMARY KEY,chat INTEGER NOT NULL REFERENCES chats ON DELETE CASCADE,user INTEGER NOT NULL,txt TEXT NOT NULL,at INTEGER NOT NULL,seen INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS subs(session TEXT PRIMARY KEY REFERENCES sessions ON DELETE CASCADE,url TEXT UNIQUE NOT NULL) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS chats_buyer ON chats(buyer);CREATE INDEX IF NOT EXISTS chats_seller ON chats(seller);CREATE INDEX IF NOT EXISTS msgs_chat ON msgs(chat,id);CREATE INDEX IF NOT EXISTS msgs_new ON msgs(chat) WHERE seen=0;
CREATE INDEX IF NOT EXISTS ads_at ON ads(at);CREATE INDEX IF NOT EXISTS ads_user ON ads(user);CREATE INDEX IF NOT EXISTS photos_ad ON photos(ad);CREATE INDEX IF NOT EXISTS favs_ad ON favs(ad);`);
// Columns that came after the first version, so an older database keeps working.
for(const [t,c,type] of [['ads','sc',"TEXT NOT NULL DEFAULT ''"],['ads','nw',"TEXT NOT NULL DEFAULT ''"],['msgs','ph','TEXT'],['photos','chat','INTEGER REFERENCES chats ON DELETE SET NULL']])if(!db.prepare(`PRAGMA table_info(${t})`).all().some(x=>x.name==c))db.exec(`ALTER TABLE ${t} ADD COLUMN ${c} ${type}`);
const one=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
const tx=f=>{db.exec('BEGIN IMMEDIATE');try{f();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}};

const fail=(code,error,fields)=>Object.assign(Error(error),{code,fields});
const sha=s=>createHash('sha256').update(s).digest('hex');
const kdf=promisify(scrypt);
const hash=async p=>{const salt=randomBytes(16);return salt.toString('hex')+':'+(await kdf(p,salt,64)).toString('hex')};
const same=async(p,h)=>{const [salt,key]=h.split(':').map(x=>Buffer.from(x,'hex'));return timingSafeEqual(await kdf(p,salt,64),key)};

// The admin comes from the environment: a phone number alone proves nothing without SMS.
if(ADMIN_PHONE||ADMIN_PASSWORD){
 const t=tel(ADMIN_PHONE||'');if(!t||(ADMIN_PASSWORD||'').length<12)throw Error('ADMIN_PHONE (+998…) va kamida 12 belgili ADMIN_PASSWORD kerak');
 const h=await hash(ADMIN_PASSWORD);
 tx(()=>{run('DELETE FROM sessions WHERE user IN (SELECT id FROM users WHERE phone=? AND mod=0)',t);run('UPDATE users SET mod=0 WHERE phone<>?',t);
  run('INSERT INTO users(phone,pass,mod) VALUES(?,?,1) ON CONFLICT(phone) DO UPDATE SET pass=excluded.pass,mod=1',t,h)});
}

// shortcut: counters live in this process, move them to the database if you ever run more than one.
const hits=new Map();
const limit=(key,max,ms,msg='Juda koʻp urinish. Birozdan keyin qayta urinib koʻring.')=>{const n=Date.now();let h=hits.get(key);if(!h||h.end<n)hits.set(key,h={n:0,end:n+ms});if(++h.n>max)throw fail(429,msg)};

if(ESKIZ_EMAIL&&!ESKIZ_PASSWORD)throw Error('ESKIZ_PASSWORD kerak');
if(!ESKIZ_EMAIL)console.log('SMS xizmati ulanmagan: tasdiqlash kodlari shu jurnalga yoziladi.');
let smsKey='';
const eskiz=(path,form)=>fetch(ESKIZ_URL+path,{method:'POST',headers:smsKey?{Authorization:'Bearer '+smsKey}:{},body:new URLSearchParams(form),signal:AbortSignal.timeout(1e4)});
async function sms(to,message){
 if(!ESKIZ_EMAIL)return console.log(`SMS ${to}: ${message}`);
 for(let i=0;i<2;i++){
  if(!smsKey){const r=await eskiz('/auth/login',{email:ESKIZ_EMAIL,password:ESKIZ_PASSWORD});smsKey=(await r.json().catch(()=>null))?.data?.token||'';if(!smsKey)throw Error('Eskiz login: '+r.status)}
  const r=await eskiz('/message/sms/send',{mobile_phone:to,message,from:ESKIZ_FROM});if(r.ok)return;
  if(r.status!=401)throw Error(`Eskiz: ${r.status} ${(await r.text()).slice(0,300)}`);
  smsKey='';
 }
 throw Error('Eskiz: 401');
}
const codes=new Map();
async function sendCode(t,ip){
 limit('sms1:'+t,1,6e4,'Kod yuborilgan. Yangisini bir daqiqadan keyin soʻrang.');limit('sms:'+ip,20,36e5);limit('sms:'+t,5,DAY,'Bu raqamga bugun koʻp kod yuborildi. Ertaga urinib koʻring.');
 // shortcut: 300 messages a day protects the SMS balance from abuse, raise it when real sign-ups get close.
 limit('sms',300,DAY,'SMS yuborish vaqtincha toʻxtatilgan. Keyinroq urinib koʻring.');
 const code=String(randomInt(1e6)).padStart(6,'0');codes.set(t,{code,end:Date.now()+6e5,left:5});
 // Eskiz delivers only texts it has approved: change this line and the approved template together.
 try{await sms(t,`Rasta saytida tasdiqlash kodi: ${code}. Uni hech kimga aytmang.`)}catch(e){console.error(e);codes.delete(t);throw fail(502,'SMS yuborilmadi. Birozdan keyin qayta urinib koʻring.')}
}
function useCode(t,code){
 const k=codes.get(t);if(!k||k.end<Date.now()||k.left--<=0)throw fail(422,'Kod eskirgan. Yangi kod oling.');
 if(k.code!==code)throw fail(422,'Kod notoʻgʻri.');codes.delete(t);
}

// The key that signs pushes is made on the first start and lives beside the database.
const pem=DATA+'/push.pem';if(!existsSync(pem))writeFileSync(pem,generateKeyPairSync('ec',{namedCurve:'P-256'}).privateKey.export({type:'pkcs8',format:'pem'}),{mode:0o600});
const pushKey=createPrivateKey(readFileSync(pem)),jwk=pushKey.export({format:'jwk'}),pushPub=Buffer.concat([Buffer.of(4),Buffer.from(jwk.x,'base64url'),Buffer.from(jwk.y,'base64url')]).toString('base64url');
// Only the browser makers' own hosts: an address sent by a visitor must not aim this server at anything else.
const PUSH=/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w-]+\.notify\.windows\.com|[\w-]+\.push\.apple\.com)$/;
function pushUrl(s){
 const u=s.length<1000&&URL.parse(s);if(u&&(u.origin===PUSH_TEST||u.protocol=='https:'&&!u.port&&PUSH.test(u.hostname)))return u.href;
 console.error('Push: notanish manzil',u&&u.host);throw fail(422,'Bu brauzerda bildirishnoma ishlamaydi. Chrome, Firefox yoki Edge’da urinib koʻring.');
}
async function ring(user){
 const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
 for(const {url} of all('SELECT url FROM subs JOIN sessions ON sessions.id=subs.session WHERE sessions.user=? AND exp>?',user,Date.now()))try{
  const t=b64({typ:'JWT',alg:'ES256'})+'.'+b64({aud:new URL(url).origin,exp:Math.floor(Date.now()/1e3)+43200,sub:'https://'+DOMAIN}),sig=sign('sha256',Buffer.from(t),{key:pushKey,dsaEncoding:'ieee-p1363'}).toString('base64url');
  const r=await fetch(url,{method:'POST',headers:{TTL:'86400',Urgency:'high',Topic:'msg',Authorization:`vapid t=${t}.${sig}, k=${pushPub}`},redirect:'error',signal:AbortSignal.timeout(1e4)}),why=await r.text();
  if(r.status==404||r.status==410)run('DELETE FROM subs WHERE url=?',url);else if(!r.ok)console.error('Push:',r.status,new URL(url).host,why.slice(0,200));
 }catch(e){console.error('Push:',e.message)}
}
// Rings if the message is still unread a few seconds later, and once per burst: the next ring waits five minutes or until they read.
const rang=new Map();
const ringLater=(to,chat,id)=>setTimeout(()=>{const k=to+':'+chat;if(rang.get(k)>Date.now()||!one('SELECT 1 FROM msgs WHERE id=? AND seen=0',id))return;rang.set(k,Date.now()+3e5);ring(to)},6e3);

// Photos dropped from an ad, or uploaded a day ago and never used.
async function sweep(){
 const n=Date.now();for(const [k,h] of hits)if(h.end<n)hits.delete(k);for(const [k,c] of codes)if(c.end<n)codes.delete(k);for(const [k,end] of rang)if(end<n)rang.delete(k);
 run('DELETE FROM sessions WHERE exp<?',n);
 for(const {id} of all('SELECT id FROM photos WHERE ad IS NULL AND chat IS NULL AND at<?',n-DAY)){await rm(`${DATA}/photos/${id}.jpg`,{force:true});run('DELETE FROM photos WHERE id=? AND ad IS NULL',id)}
}
await sweep();setInterval(()=>sweep().catch(console.error),36e5).unref();

async function body(req,max){const parts=[];let n=0;for await(const x of req){if((n+=x.length)>max)throw fail(413,'Yuborilgan ma’lumot juda katta.');parts.push(x)}return Buffer.concat(parts)}
async function json(req){try{const v=JSON.parse(await body(req,3e4));if(v&&typeof v=='object')return v}catch(e){if(e.code==413)throw e}throw fail(400,'Soʻrov notoʻgʻri.')}
const cookie=(v,age)=>({'Set-Cookie':`s=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`});
function login(user){const t=randomBytes(32).toString('hex');run('INSERT INTO sessions VALUES(?,?,?)',sha(t),user,Date.now()+90*DAY);return cookie(t,90*86400)}
const card=a=>({id:a.id,t:a.t,c:a.c,sc:a.sc,nw:a.nw,r:a.r,p:a.p,ph:JSON.parse(a.ph).slice(0,1),at:a.at});
const unread=u=>one('SELECT COUNT(*) n FROM chats JOIN msgs ON msgs.chat=chats.id WHERE (buyer=? OR seller=?) AND seen=0 AND msgs.user<>?',u,u,u).n;
const profile=u=>u&&{phone:u.phone,mod:!!u.mod,favs:all('SELECT ad FROM favs WHERE user=?',u.id).map(x=>x.ad),n:one('SELECT n FROM ads WHERE user=? ORDER BY at DESC LIMIT 1',u.id)?.n||'',reports:u.mod?one('SELECT (SELECT COUNT(DISTINCT ad) FROM reports)+(SELECT COUNT(*) FROM chats WHERE look=1) n').n:0,unread:unread(u.id)};

function search(q){
 const w=['user NOT IN (SELECT user FROM blocked)'],a=[],add=(s,...v)=>{w.push(s);a.push(...v)},g=k=>q.get(k)||'';
 for(const x of fold(g('q').slice(0,80)).split(/\s+/).filter(Boolean).slice(0,8))add("find LIKE ? ESCAPE '\\'",'%'+x.replace(/[\\%_]/g,'\\$&')+'%');
 for(const k of ['c','sc','nw','r'])if(g(k))add(k+'=?',g(k));
 if(num(g('min'))!==null)add('p>=?',num(g('min')));if(num(g('max'))!==null)add('p<=?',num(g('max')));
 const from='FROM ads WHERE '+w.join(' AND '),sort={low:'p IS NULL,p,',high:'p IS NULL,p DESC,'}[g('s')]||'';
 // shortcut: LIKE reads every ad, fine to tens of thousands, then switch to SQLite FTS5.
 return{total:one('SELECT COUNT(*) n '+from,...a).n,ads:all(`SELECT * ${from} ORDER BY ${sort}at DESC,id LIMIT ${PAGE} OFFSET ?`,...a,Math.min(num(g('skip'))||0,1e6)).map(card)};
}

async function save(req,me,id){
 const b=await json(req),v={};for(const [k,m] of Object.entries({t:70,c:20,sc:40,nw:4,r:40,p:15,d:2000,n:40}))v[k]=String(b[k]??'').slice(0,m);
 const e=check(v);if(Object.values(e).some(Boolean))throw fail(422,'Belgilangan joylarni toʻgʻrilang.',e);
 const ph=[...new Set(Array.isArray(b.ph)?b.ph.map(String):[])],ad=id||randomUUID();
 if(ph.length>6||ph.some(x=>!one('SELECT 1 FROM photos WHERE id=? AND user=? AND chat IS NULL AND (ad IS NULL OR ad=?)',x,me.id,ad)))throw fail(422,'Rasm topilmadi. Uni qayta qoʻshing.');
 if(!id)limit('ad:'+me.id,20,DAY);
 const t=v.t.trim(),d=v.d.trim(),row=[t,v.c,v.sc,v.nw,v.r,num(v.p),d,v.n.trim(),me.phone,JSON.stringify(ph),fold([t,d,v.sc].join(' '))];
 tx(()=>{
  if(id)run('UPDATE ads SET t=?,c=?,sc=?,nw=?,r=?,p=?,d=?,n=?,tel=?,ph=?,find=? WHERE id=?',...row,ad);
  else run('INSERT INTO ads(t,c,sc,nw,r,p,d,n,tel,ph,find,id,user,at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)',...row,ad,me.id,Date.now());
  run('UPDATE photos SET ad=NULL,at=0 WHERE ad=?',ad);for(const x of ph)run('UPDATE photos SET ad=? WHERE id=?',ad,x);
 });
 await sweep();return{id:ad};
}

// Buyers get a number, not a name of their choice, so nobody can write as "Rasta xavfsizlik xizmati".
const name=(c,u)=>u===c.buyer?'Xaridor '+c.id:c.n;
// A report ends all messages between the two people, whichever ad they met over.
const shut=(a,b)=>!!one('SELECT 1 FROM blocked WHERE user IN (?,?) UNION ALL SELECT 1 FROM chats WHERE rep IS NOT NULL AND ((buyer=? AND seller=?) OR (buyer=? AND seller=?))',a,b,a,b,b,a);
// The two people in it; the admin only while a report on it is open.
const inside=(c,me)=>c.buyer===me?.id||c.seller===me?.id,judges=(c,me)=>!!(c.look&&me?.mod);
async function chats(req,url,me,id){
 const m=req.method;
 if(!id&&m=='GET')return{chats:all('SELECT chats.*,m.txt,m.at,m.user last,(SELECT COUNT(*) FROM msgs WHERE chat=chats.id AND seen=0 AND user<>?) k FROM chats JOIN msgs m ON m.id=(SELECT MAX(id) FROM msgs WHERE chat=chats.id) WHERE buyer=? OR seller=? ORDER BY m.id DESC LIMIT 100',me.id,me.id,me.id).map(c=>({id:c.id,t:c.t,who:name(c,c.buyer===me.id?c.seller:c.buyer),txt:c.txt.slice(0,120),at:c.at,my:c.last===me.id,k:c.k}))};
 if(!id&&m=='POST'){
  const a=one('SELECT * FROM ads WHERE id=? AND user NOT IN (SELECT user FROM blocked)',String((await json(req)).ad??''));
  if(!a)throw fail(404,'Bu e’lon topilmadi.');if(a.user===me.id)throw fail(403,'Bu sizning e’loningiz.');
  const had=()=>one('SELECT id FROM chats WHERE ad=? AND buyer=?',a.id,me.id);
  if(!had()){limit('chat:'+me.id,30,DAY,'Bugun koʻp sotuvchiga yozdingiz. Ertaga davom eting.');run('INSERT INTO chats(ad,t,n,buyer,seller) VALUES(?,?,?,?,?)',a.id,a.t,a.n,me.id,a.user)}
  return had();
 }
 const c=one('SELECT * FROM chats WHERE id=?',num(id)),mine=c&&inside(c,me),judge=c&&judges(c,me);
 if(!mine&&!judge)throw fail(404,'Bu suhbat topilmadi.');
 if(m=='GET'){
  // shortcut: opens with the newest 200 messages, add paging when someone needs older ones.
  const msgs=all('SELECT * FROM (SELECT * FROM msgs WHERE chat=? AND id>? ORDER BY id DESC LIMIT 200) ORDER BY id',c.id,num(url.searchParams.get('after'))||0);
  if(mine&&msgs.length){run('UPDATE msgs SET seen=1 WHERE chat=? AND user<>? AND seen=0',c.id,me.id);rang.delete(me.id+':'+c.id)}
  const side=u=>({id:u,n:name(c,u),...one('SELECT phone,EXISTS(SELECT 1 FROM blocked WHERE user=users.id) off FROM users WHERE id=?',u)});
  return{id:c.id,t:c.t,ad:c.ad,mine,who:mine?name(c,c.buyer===me.id?c.seller:c.buyer):'Shikoyat qilingan suhbat',shut:shut(c.buyer,c.seller),unread:unread(me.id),msgs:msgs.map(x=>({id:x.id,my:x.user===me.id,n:name(c,x.user),txt:x.txt,ph:x.ph,at:x.at})),...(judge?{by:name(c,c.rep),sides:[side(c.buyer),side(c.seller)]}:{})};
 }
 if(m=='DELETE'&&judge){run('UPDATE chats SET look=0 WHERE id=?',c.id);return{}}
 if(!mine)throw fail(403,'Bu suhbat sizniki emas.');
 if(m=='PUT'){limit('rep:'+me.id,30,DAY);run('UPDATE chats SET rep=?,look=1 WHERE id=? AND rep IS NULL',me.id,c.id);return{}}
 if(m!='POST')throw fail(404,'Topilmadi.');
 const b=await json(req),txt=String(b.txt??'').trim(),ph=b.ph?String(b.ph):null;
 if(!txt&&!ph)throw fail(422,'Xabar yozing.');if(txt.length>1000)throw fail(422,'Xabar 1000 ta belgidan oshmasin.');
 if(shut(c.buyer,c.seller))throw fail(403,'Suhbat yopilgan, yangi xabar yozib boʻlmaydi.');
 if(ph&&!one('SELECT 1 FROM photos WHERE id=? AND user=? AND ad IS NULL AND chat IS NULL',ph,me.id))throw fail(422,'Rasm topilmadi. Uni qayta qoʻshing.');
 limit('msg:'+me.id,20,6e4,'Juda tez yozyapsiz. Bir daqiqa kuting.');limit('msgs:'+me.id,500,DAY,'Bugungi xabarlar chegarasi tugadi. Ertaga davom eting.');
 tx(()=>{const x=run('INSERT INTO msgs(chat,user,txt,ph,at) VALUES(?,?,?,?,?)',c.id,me.id,txt,ph,Date.now()).lastInsertRowid;if(ph)run('UPDATE photos SET chat=? WHERE id=?',c.id,ph);ringLater(c.buyer===me.id?c.seller:c.buyer,c.id,x)});
 return{};
}

async function api(req,url,me,ip){
 const [,,what,id]=url.pathname.split('/'),m=req.method,need=()=>{if(!me)throw fail(401,'Avval kiring.')},admin=()=>{need();if(!me.mod)throw fail(403,'Bu sahifa faqat admin uchun.')};
 if(m!='GET'&&req.headers.origin&&URL.parse(req.headers.origin)?.host!==req.headers.host)throw fail(403,'Soʻrov boshqa saytdan keldi.');
 if(what=='me'&&m=='GET')return[profile(me)||null];
 if(['code','register','login'].includes(what)&&m=='POST'){
  const b=await json(req),t=tel(String(b.phone??'')),p=String(b.password??'');
  if(!t)throw fail(422,'Raqamni toʻliq yozing: +998 90 123 45 67.');
  if(what=='code'){await sendCode(t,ip);return[{}]}
  if(p.length<8||p.length>200)throw fail(422,'Parol kamida 8 ta belgidan iborat boʻlsin.');
  limit(what+':'+ip,30,9e5);limit(what+':'+t,15,9e5);
  if(what=='register')useCode(t,String(b.code??'').trim());
  let u=one('SELECT * FROM users WHERE phone=?',t);
  if(what=='login'&&(!u||!await same(p,u.pass)))throw fail(401,'Telefon raqami yoki parol notoʻgʻri.');
  if(u&&one('SELECT 1 FROM blocked WHERE user=?',u.id))throw fail(403,'Hisobingiz bloklangan. Xato deb hisoblasangiz, sayt ma’muriga murojaat qiling.');
  if(what=='register'){
   // The code proves the number is theirs, so the same step opens an account or resets a forgotten password.
   if(u?.mod)throw fail(403,'Admin paroli serverdagi .env faylida oʻzgartiriladi.');
   const h=await hash(p);
   tx(()=>{run('INSERT INTO users(phone,pass) VALUES(?,?) ON CONFLICT(phone) DO UPDATE SET pass=excluded.pass',t,h);u=one('SELECT * FROM users WHERE phone=?',t);run('DELETE FROM sessions WHERE user=?',u.id)});
  }
  return[profile(u),login(u.id)];
 }
 if(what=='logout'&&m=='POST'){run('DELETE FROM sessions WHERE id=?',sha(token(req)));return[{},cookie('',0)]}
 if(what=='ads'&&!id&&m=='GET')return[search(url.searchParams)];
 if(what=='mine'&&m=='GET'){need();return[{ads:all('SELECT * FROM ads WHERE user=? ORDER BY at DESC',me.id).map(card)}]}
 if(what=='saved'&&m=='GET'){need();return[{ads:all('SELECT ads.* FROM ads JOIN favs ON favs.ad=ads.id WHERE favs.user=? AND ads.user NOT IN (SELECT user FROM blocked) ORDER BY at DESC',me.id).map(card)}]}
 if(what=='photos'&&m=='POST'){
  need();limit('ph:'+me.id,150,DAY);const b=await body(req,3e6),x=randomUUID();
  if(b.length<4||b.readUIntBE(0,3)!==0xffd8ff)throw fail(422,'Faqat JPG rasm qabul qilinadi.');
  await writeFile(`${DATA}/photos/${x}.jpg`,b);run('INSERT INTO photos(id,user,at) VALUES(?,?,?)',x,me.id,Date.now());return[{id:x}];
 }
 if(what=='push'){
  need();const s=sha(token(req));if(m=='GET')return[{key:pushPub}];
  // Tied to the session, so signing out or resetting the password also ends its notifications.
  if(m=='PUT'){run('INSERT OR REPLACE INTO subs VALUES(?,?)',s,pushUrl(String((await json(req)).url??'')));return[{}]}
  if(m=='DELETE'){run('DELETE FROM subs WHERE session=?',s);return[{}]}
 }
 if(what=='chats'){need();return[await chats(req,url,me,id)]}
 if(what=='ads'&&!id&&m=='POST'){need();return[await save(req,me)]}
 if(what=='reports'&&!id&&m=='GET'){admin();return[{ads:all('SELECT ads.*,COUNT(*) k FROM reports JOIN ads ON ads.id=reports.ad GROUP BY ads.id ORDER BY k DESC,MAX(reports.at) DESC LIMIT 100').map(a=>({...card(a),k:a.k})),chats:all('SELECT * FROM chats WHERE look=1 ORDER BY id DESC LIMIT 100').map(c=>({id:c.id,t:c.t,by:name(c,c.rep)})),blocked:all('SELECT id,phone,(SELECT COUNT(*) FROM ads WHERE ads.user=users.id) n FROM users JOIN blocked ON blocked.user=users.id ORDER BY blocked.at DESC')}]}
 if(what=='blocks'&&id&&(m=='PUT'||m=='DELETE')){
  admin();const u=one('SELECT * FROM users WHERE id=?',num(id));if(!u)throw fail(404,'Foydalanuvchi topilmadi.');if(u.mod)throw fail(403,'Adminni bloklab boʻlmaydi.');
  if(m=='DELETE')run('DELETE FROM blocked WHERE user=?',u.id);
  else tx(()=>{run('INSERT OR IGNORE INTO blocked VALUES(?,?)',u.id,Date.now());run('DELETE FROM reports WHERE ad IN (SELECT id FROM ads WHERE user=?)',u.id);run('UPDATE chats SET look=0 WHERE (buyer=? OR seller=?) AND rep<>?',u.id,u.id,u.id)});
  return[{}];
 }
 let ad=id&&one('SELECT ads.*,EXISTS(SELECT 1 FROM blocked WHERE blocked.user=ads.user) off FROM ads WHERE id=?',id);
 if(ad?.off&&!me?.mod)ad=null;
 if(['ads','favs','reports'].includes(what)&&id&&!ad)throw fail(404,'Bu e’lon topilmadi.');
 if(what=='ads'&&ad){
  const my=ad.user===me?.id;
  if(m=='GET')return[{...card(ad),ph:JSON.parse(ad.ph),d:ad.d,n:ad.n,tel:ad.tel,my,...(me?.mod?{user:ad.user,off:!!ad.off,why:all('SELECT why,COUNT(*) n FROM reports WHERE ad=? GROUP BY why ORDER BY n DESC',id)}:{})}];
  need();if(!my&&!(me.mod&&m=='DELETE'))throw fail(403,'Bu e’lon sizniki emas.');
  if(m=='PUT')return[await save(req,me,id)];
  if(m=='DELETE'){tx(()=>{run('UPDATE photos SET ad=NULL,at=0 WHERE ad=?',id);run('DELETE FROM ads WHERE id=?',id)});await sweep();return[{}]}
 }
 if(what=='favs'&&ad&&(m=='PUT'||m=='DELETE')){need();run(m=='PUT'?'INSERT OR IGNORE INTO favs VALUES(?,?)':'DELETE FROM favs WHERE user=? AND ad=?',me.id,id);return[{}]}
 if(what=='reports'&&ad&&m=='PUT'){
  need();if(ad.user===me.id)throw fail(403,'Oʻz e’loningizga shikoyat qilib boʻlmaydi.');
  const {why}=await json(req);if(!WHY.includes(why))throw fail(422,'Sababni tanlang.');limit('rep:'+me.id,30,DAY);
  run('INSERT INTO reports VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET why=excluded.why,at=excluded.at',id,me.id,why,Date.now());return[{}];
 }
 if(what=='reports'&&ad&&m=='DELETE'){admin();run('DELETE FROM reports WHERE ad=?',id);return[{}]}
 throw fail(404,'Topilmadi.');
}

const who=req=>one('SELECT users.* FROM sessions JOIN users ON users.id=sessions.user WHERE sessions.id=? AND exp>? AND users.id NOT IN (SELECT user FROM blocked)',sha(token(req)),Date.now());
const token=req=>/(?:^|;\s*)s=([0-9a-f]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1]||'';
const HTML='text/html; charset=utf-8',JS='text/javascript; charset=utf-8';
const FILES=Object.fromEntries([['/','index.html',HTML],['/app.mjs','app.mjs',JS],['/shared.mjs','shared.mjs',JS],['/sw.js','sw.js',JS],['/app.webmanifest','app.webmanifest','application/manifest+json'],['/icon.png','icon.png','image/png']].map(([u,f,t])=>{const b=readFileSync(new URL(f,import.meta.url));return[u,{b,t,tag:`"${sha(b).slice(0,16)}"`}]}));
const SAFE={'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"};

http.createServer(async(req,res)=>{
 const send=(code,b,h={})=>{res.writeHead(code,{...SAFE,...h});res.end(req.method=='HEAD'?undefined:b)};
 try{
  const url=URL.parse(req.url,'http://x'),f=url&&FILES[url.pathname];
  if(!url)throw fail(400,'Soʻrov notoʻgʻri.');
  if(f){const h={'Content-Type':f.t,'Cache-Control':'no-cache',ETag:f.tag};return req.headers['if-none-match']==f.tag?send(304,'',h):send(200,f.b,h)}
  const ph=/^\/photo\/([0-9a-f-]{36})\.jpg$/.exec(url.pathname);
  if(ph){
   const c=one('SELECT chats.* FROM photos JOIN chats ON chats.id=photos.chat WHERE photos.id=?',ph[1]),me=c&&who(req);if(c&&!inside(c,me)&&!judges(c,me))throw fail(404,'Topilmadi.');
   const b=await readFile(`${DATA}/photos/${ph[1]}.jpg`).catch(()=>null);if(!b)throw fail(404,'Topilmadi.');return send(200,b,{'Content-Type':'image/jpeg','Cache-Control':c?'private, max-age=3600':'public, max-age=31536000, immutable'});
  }
  if(!url.pathname.startsWith('/api/'))throw fail(404,'Topilmadi.');
  const ip=TRUST_PROXY&&req.headers['x-forwarded-for']?.split(',').pop().trim()||req.socket.remoteAddress;
  const [out,h]=await api(req,url,who(req),ip);
  send(200,JSON.stringify(out),{'Content-Type':'application/json','Cache-Control':'no-store',...h});
 }catch(e){
  const known=Number.isInteger(e.code);if(!known)console.error(e);
  if(!res.headersSent)send(known?e.code:500,JSON.stringify({error:known?e.message:'Serverda xatolik. Birozdan keyin urinib koʻring.',fields:e.fields}),{'Content-Type':'application/json',...(e.code==413?{Connection:'close'}:{})});
 }
}).listen(PORT,()=>console.log('Rasta: http://localhost:'+PORT));
