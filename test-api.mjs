// Run: node test-api.mjs. Starts the real server on a temporary database and attacks it over HTTP.
import assert from 'node:assert';
import {spawn} from 'node:child_process';
import {createPublicKey,verify} from 'node:crypto';
import http from 'node:http';
import {mkdtempSync,readdirSync,rmSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {tmpdir} from 'node:os';
import {SUB} from './shared.mjs';
const DATA=mkdtempSync(tmpdir()+'/rasta-'),PORT=3911,U='http://localhost:'+PORT;let srv;
// Stands in for Eskiz: same paths, form fields and Bearer token; the first token it gives is already expired.
const sent=[],rings=[];let logins=0,down=false;
const eskiz=http.createServer(async(q,r)=>{let b='';for await(const x of q)b+=x;const f=Object.fromEntries(new URLSearchParams(b)),out=(s,o)=>{r.writeHead(s,{'Content-Type':'application/json'});r.end(JSON.stringify(o))};
 // Stands in for a browser maker's push service; /push/gone is a phone that is no longer there.
 if(q.url.startsWith('/push/')){rings.push({url:q.url,h:q.headers,b});return out(q.url=='/push/gone'?410:201,{})}
 if(down)return out(500,{message:'down'});
 if(q.url=='/api/auth/login')return f.email=='a@b.uz'&&f.password=='kalit'?out(200,{message:'token_generated',data:{token:'t'+ ++logins}}):out(401,{message:'Invalid credentials'});
 if(q.url!='/api/message/sms/send'||!/^Bearer t([2-9])$/.test(q.headers.authorization))return out(401,{message:'Expired'});
 sent.push(f);out(200,{id:'x',status:'waiting'})}).listen(3913);
const start=()=>new Promise((ok,no)=>{srv=spawn(process.execPath,['server.mjs'],{cwd:import.meta.dirname,env:{...process.env,DATA,PORT,ADMIN_PHONE:'+998 90 555 00 00',ADMIN_PASSWORD:'juda-uzun-parol',ESKIZ_EMAIL:'a@b.uz',ESKIZ_PASSWORD:'kalit',ESKIZ_URL:'http://localhost:3913/api',DOMAIN:'rasta.example',PUSH_TEST:'http://localhost:3913'},stdio:['ignore','pipe','inherit']});srv.stdout.once('data',ok);srv.once('exit',c=>no(Error('server exit '+c)))});
const stop=()=>new Promise(ok=>{srv.removeAllListeners('exit');srv.once('exit',ok);srv.kill()});
const call=(ck,h={})=>async(path,method='GET',data)=>{const r=await fetch(U+path,{method,headers:{cookie:ck.v||'',...h},body:data instanceof Uint8Array?data:data&&JSON.stringify(data)}),c=r.headers.getSetCookie()[0];if(c){ck.raw=c;ck.v=c.split(';')[0]}return{s:r.status,h:r.headers,b:r.headers.get('content-type')?.includes('json')?await r.json():null}};
const ad=(o={})=>({t:'Bolalar velosipedi',c:'kids',sc:SUB[o.c||'kids'][0],nw:'',r:'Buxoro',p:'900 000',d:'Deyarli yangi, 5–7 yosh.',n:'Sotuvchi',ph:[],...o});
try{
 await start();
 const ck={},ann=call(ck),bob=call({}),admin=call({}),guest=call({});
 // Accounts
 assert.equal((await ann('/api/register','POST',{phone:'90 555 01 01',password:'qisqa'})).s,422);
 const code=async(phone)=>{const r=await guest('/api/code','POST',{phone});assert.equal(r.s,200,r.b.error);assert.deepEqual(r.b,{});const m=sent.at(-1);assert.equal(m.mobile_phone,'998'+phone.replace(/\D/g,''));assert.equal(m.from,'4546');return /\d{6}/.exec(m.message)[0]};
 const wrong=c=>String((+c+1)%1e6).padStart(6,'0');
 assert.equal((await ann('/api/register','POST',{phone:'90 555 01 01',password:'parol-ann-1',code:'123456'})).s,422,'no code was asked for');
 const c1=await code('90 555 01 01');assert.equal(logins,2);
 assert.equal((await guest('/api/code','POST',{phone:'905550101'})).s,429,'one code a minute');
 assert.equal((await ann('/api/register','POST',{phone:'90 555 01 01',password:'parol-ann-1',code:wrong(c1)})).s,422);
 assert.equal((await guest('/api/register','POST',{phone:'90 555 01 09',password:'parol-ann-1',code:c1})).s,422,'a code works only for its own number');
 assert.equal((await ann('/api/register','POST',{phone:'90 555 01 01',password:'parol-ann-1',code:c1})).b.phone,'998905550101');
 assert.match(ck.raw,/HttpOnly; Secure; SameSite=Lax/);
 assert.equal((await guest('/api/register','POST',{phone:'+998905550101',password:'boshqa-parol',code:c1})).s,422,'a code works once');
 const c7=await code('905550107');for(let i=0;i<5;i++)await guest('/api/register','POST',{phone:'905550107',password:'parol-xxx-1',code:wrong(c7)});assert.equal((await guest('/api/register','POST',{phone:'905550107',password:'parol-xxx-1',code:c7})).s,422,'five guesses use the code up');
 down=true;assert.equal((await guest('/api/code','POST',{phone:'905550108'})).s,502);down=false;
 assert.equal((await guest('/api/login','POST',{phone:'905550101',password:'notogri-parol'})).s,401);
 await bob('/api/register','POST',{phone:'905550103',password:'parol-bob-1',code:await code('905550103')});
 assert.equal((await admin('/api/login','POST',{phone:'905550000',password:'juda-uzun-parol'})).b.mod,true);
 assert.equal((await call({v:'s='+'0'.repeat(64)})('/api/mine')).s,401);
 // Photos: only JPEG, only your own
 const jpg=new Uint8Array([255,216,255,224,1]);
 assert.equal((await guest('/api/photos','POST',jpg)).s,401);
 assert.equal((await ann('/api/photos','POST',new TextEncoder().encode('<svg onload=alert(1)>'))).s,422);
 const ph=(await ann('/api/photos','POST',jpg)).b.id,ph2=(await ann('/api/photos','POST',jpg)).b.id;
 assert.equal((await bob('/api/ads','POST',ad({ph:[ph]}))).s,422);
 // Posting
 assert.equal((await guest('/api/ads','POST',ad())).s,401);
 const bad=await ann('/api/ads','POST',ad({r:'Rishton',t:'a'}));assert.equal(bad.s,422);assert.ok(bad.b.fields.r&&bad.b.fields.t&&!bad.b.fields.d);
 assert.equal((await call(ck,{origin:'https://yomon.example'})('/api/ads','POST',ad())).s,403);
 const id=(await ann('/api/ads','POST',ad({ph:[ph],tel:'905559999'}))).b.id;
 await ann('/api/ads','POST',ad({t:'Qoʻy, 100% hisori',c:'pets',p:''}));await bob('/api/ads','POST',ad({t:'Choynak',c:'house',p:'0',r:'Fargʻona'}));await bob('/api/ads','POST',ad({t:'Nexia 3',c:'auto',nw:'used',p:'95000000'}));
 assert.ok((await ann('/api/ads','POST',ad({sc:'Kvartiralar'}))).b.fields.sc,'a section of another category');assert.equal((await ann('/api/ads','POST',ad({c:'constructor'}))).s,422);assert.ok((await ann('/api/ads','POST',ad({nw:'eski'}))).b.fields.nw);
 // What strangers see
 const one=await guest('/api/ads/'+id);assert.equal(one.b.p,900000);assert.equal(one.b.tel,'998905550101','the number shown is the verified one');assert.equal(one.b.my,false);assert.ok(!('user' in one.b));
 const list=(await guest('/api/ads')).b;assert.equal(list.total,4);assert.ok(list.ads.every(a=>!('tel' in a)),'phones are not in the list');
 const q=async s=>(await guest('/api/ads?'+new URLSearchParams(s))).b.ads.map(a=>a.t);
 assert.deepEqual(await q({q:"qo'y"}),['Qoʻy, 100% hisori']);assert.deepEqual(await q({q:'100%'}),['Qoʻy, 100% hisori']);assert.deepEqual(await q({q:"' OR 1=1 --"}),[]);
 assert.deepEqual(await q({s:'low'}),['Choynak','Bolalar velosipedi','Nexia 3','Qoʻy, 100% hisori']);assert.deepEqual(await q({s:'high',min:'1'}),['Nexia 3','Bolalar velosipedi']);
 assert.deepEqual(await q({c:'auto',r:'Buxoro'}),['Nexia 3']);assert.deepEqual(await q({nw:'used'}),['Nexia 3']);assert.deepEqual(await q({sc:SUB.house[0]}),['Choynak']);assert.deepEqual(await q({sc:SUB.house[1]}),[]);assert.deepEqual(await q({s:'low',skip:3}),['Qoʻy, 100% hisori']);
 // Ownership
 assert.equal((await bob('/api/ads/'+id,'PUT',ad())).s,403);assert.equal((await bob('/api/ads/'+id,'DELETE')).s,403);assert.equal((await admin('/api/ads/'+id,'PUT',ad())).s,403);
 // Editing swaps the photo and removes the old file
 assert.equal((await ann('/api/ads/'+id,'PUT',ad({t:'Velosiped',ph:[ph2]}))).s,200);
 assert.equal((await guest(`/photo/${ph}.jpg`)).s,404);const pic=await guest(`/photo/${ph2}.jpg`);assert.equal(pic.h.get('content-type'),'image/jpeg');assert.equal(pic.h.get('x-content-type-options'),'nosniff');
 assert.equal((await guest('/photo/..%2f..%2frasta.db')).s,404);assert.equal((await guest('/server.mjs')).s,404);
 // Favourites, then a restart keeps everything and clears uploads nobody used
 await bob('/api/favs/'+id,'PUT');assert.equal((await bob('/api/saved')).b.ads[0].t,'Velosiped');
 const stray=(await ann('/api/photos','POST',jpg)).b.id;await stop();
 const db=new DatabaseSync(DATA+'/rasta.db');db.prepare('UPDATE photos SET at=1 WHERE id=?').run(stray);
 assert.ok(!JSON.stringify(db.prepare('SELECT * FROM users').all()).includes('parol-ann-1'));db.exec('ALTER TABLE ads DROP COLUMN nw');db.close();await start();assert.equal((await guest('/api/ads')).b.ads[0].nw,'','an older database gets the new column');
 assert.equal((await ann('/api/mine')).b.ads.length,2);assert.deepEqual(readdirSync(DATA+'/photos'),[ph2+'.jpg']);
 // A forgotten password: a new code sets a new one and ends the old sessions; the admin's is only in .env
 const before={...ck};assert.equal((await ann('/api/register','POST',{phone:'905550101',password:'yangi-parol-2',code:await code('905550101')})).s,200);
 assert.equal((await call(before)('/api/mine')).s,401);assert.equal((await ann('/api/mine')).b.ads.length,2);assert.equal((await guest('/api/login','POST',{phone:'905550101',password:'parol-ann-1'})).s,401);
 assert.equal((await guest('/api/register','POST',{phone:'905550000',password:'buzib-kirish',code:await code('905550000')})).s,403);assert.equal((await admin('/api/me')).b.mod,true);
 // Reports: signed-in strangers only, a known reason, one per person; only the admin reads them
 const rep=(who,why='Firibgarlik')=>who('/api/reports/'+id,'PUT',{why});
 assert.equal((await rep(guest)).s,401);assert.equal((await rep(ann)).s,403);assert.equal((await rep(bob,'<b>')).s,422);
 await rep(bob);await rep(bob,'Taqiqlangan mahsulot');assert.equal((await bob('/api/reports')).s,403);assert.equal((await bob('/api/reports/'+id,'DELETE')).s,403);
 const seen=(await admin('/api/ads/'+id)).b;assert.deepEqual(seen.why,[{why:'Taqiqlangan mahsulot',n:1}]);assert.ok(!('why' in (await bob('/api/ads/'+id)).b));assert.equal((await admin('/api/me')).b.reports,1);
 assert.equal((await admin('/api/reports')).b.ads[0].k,1);await admin('/api/reports/'+id,'DELETE');assert.equal((await admin('/api/reports')).b.ads.length,0);
 // Blocking hides the seller everywhere and ends their access; unblocking brings it all back
 await rep(bob);assert.equal((await bob('/api/blocks/'+seen.user,'PUT')).s,403);assert.equal((await admin('/api/blocks/1','PUT')).s,403,'the admin cannot be blocked');
 assert.equal((await admin('/api/blocks/'+seen.user,'PUT')).s,200);
 assert.equal((await ann('/api/mine')).s,401);assert.equal((await ann('/api/ads','POST',ad())).s,401);assert.equal((await guest('/api/login','POST',{phone:'905550101',password:'yangi-parol-2'})).s,403);
 assert.equal((await guest('/api/ads/'+id)).s,404);assert.equal((await guest('/api/ads')).b.total,2);assert.equal((await bob('/api/saved')).b.ads.length,0);assert.equal((await admin('/api/ads/'+id)).b.off,true);
 const q2=(await admin('/api/reports')).b;assert.equal(q2.ads.length,0);assert.deepEqual(q2.blocked,[{id:seen.user,phone:'998905550101',n:2}]);
 await admin('/api/blocks/'+seen.user,'DELETE');assert.equal((await ann('/api/mine')).b.ads.length,2);assert.equal((await guest('/api/ads')).b.total,4);assert.equal((await bob('/api/saved')).b.ads.length,1);
 // Chat: only the two people in it; the seller learns neither the buyer's phone nor account
 const chat=(who,m,c,txt)=>who('/api/chats'+(c?'/'+c:''),m,txt);
 assert.equal((await chat(guest,'POST',0,{ad:id})).s,401);assert.equal((await chat(ann,'POST',0,{ad:id})).s,403);assert.equal((await chat(bob,'POST',0,{ad:'yoq'})).s,404);
 const c=(await chat(bob,'POST',0,{ad:id})).b.id;assert.equal((await chat(bob,'POST',0,{ad:id})).b.id,c,'one conversation per ad and buyer');assert.deepEqual((await chat(ann,'GET')).b.chats,[],'nothing to show before the first message');
 assert.equal((await chat(bob,'POST',c,{txt:'  '})).s,422);assert.equal((await chat(bob,'POST',c,{txt:'a'.repeat(1001)})).s,422);
 assert.equal((await chat(bob,'POST',c,{txt:'Salom, <b>sotildimi</b>?'})).s,200);assert.equal((await ann('/api/me')).b.unread,1);assert.equal((await bob('/api/me')).b.unread,0);
 const box=(await chat(ann,'GET')).b.chats;assert.equal(box.length,1);assert.equal(box[0].who,'Xaridor '+c);assert.equal(box[0].k,1);assert.ok(!JSON.stringify(box).includes('998905550103')&&!('buyer' in box[0]));
 for(const [who,m,b] of [[admin,'GET'],[admin,'POST',{txt:'x'}],[admin,'PUT'],[admin,'DELETE']])assert.equal((await chat(who,m,c,b)).s,404,'the admin cannot open a conversation nobody reported');assert.equal((await chat(guest,'GET',c)).s,401);
 const got=(await chat(ann,'GET',c)).b;assert.equal(got.msgs[0].txt,'Salom, <b>sotildimi</b>?');assert.equal(got.msgs[0].my,false);assert.equal(got.unread,0);assert.ok(!('sides' in got)&&!JSON.stringify(got).includes('998905550103'));
 await chat(ann,'POST',c,{txt:'Yoʻq, bor'});assert.deepEqual((await bob(`/api/chats/${c}?after=${got.msgs[0].id}`)).b.msgs.map(x=>[x.txt,x.my,x.n]),[['Yoʻq, bor',false,'Sotuvchi']]);
 // Photos in chat: your own, once, and only the two people can open them
 const up=async who=>(await who('/api/photos','POST',jpg)).b.id,cp=await up(bob);
 assert.equal((await chat(ann,'POST',c,{ph:cp})).s,422,'someone else’s photo');assert.equal((await chat(bob,'POST',c,{ph:cp})).s,200);assert.equal((await chat(bob,'POST',c,{ph:cp})).s,422,'a photo is sent once');assert.equal((await bob('/api/ads','POST',ad({ph:[cp]}))).s,422,'a chat photo cannot become public in an ad');
 assert.equal((await chat(ann,'GET',c)).b.msgs.at(-1).ph,cp);const open=async w=>(await w(`/photo/${cp}.jpg`)).s;assert.deepEqual([await open(ann),await open(bob),await open(guest),await open(admin)],[200,200,404,404]);assert.match((await ann(`/photo/${cp}.jpg`)).h.get('cache-control'),/^private/);
 {const d=new DatabaseSync(DATA+'/rasta.db');d.prepare('UPDATE photos SET at=1 WHERE id=?').run(cp);d.close()}
 // Notifications: only to the browser makers, signed, without text; not for messages read at once, one per burst, none after signing out
 const push=(who,url)=>who('/api/push','PUT',{url});assert.equal((await push(guest,'http://localhost:3913/push/x')).s,401);
 for(const u of ['http://169.254.169.254/','http://fcm.googleapis.com/x','https://fcm.googleapis.com.evil.example/x','https://evil.example#fcm.googleapis.com','https://evil.example/@fcm.googleapis.com','https://fcm.googleapis.com:8443/x','https://a.b.push.apple.com.evil.example','file:///etc/passwd',''])assert.equal((await push(bob,u)).s,422,u);
 assert.equal((await push(bob,'https://fcm.googleapis.com/fcm/send/x')).s,200);assert.equal((await push(bob,'http://localhost:3913/push/bob')).s,200);await push(ann,'http://localhost:3913/push/ann');await push(admin,'http://localhost:3913/push/gone');
 const ck2={},ann2=call(ck2);await ann2('/api/login','POST',{phone:'905550101',password:'yangi-parol-2'});await push(ann2,'http://localhost:3913/push/old');await ann2('/api/logout','POST');
 const c3=(await chat(admin,'POST',0,{ad:id})).b.id;await chat(admin,'POST',c3,{txt:'men'});await chat(ann,'GET',c3);
 await chat(bob,'POST',c,{txt:'bir'});await chat(bob,'POST',c,{txt:'ikki'});await chat(ann,'POST',c,{txt:'uch'});await chat(bob,'GET',c);await chat(ann,'POST',c3,{txt:'sizga'});
 await new Promise(ok=>setTimeout(ok,7e3));assert.deepEqual(rings.map(x=>x.url).sort(),['/push/ann','/push/gone']);
 const {h,b:text}=rings.find(x=>x.url=='/push/ann'),[,t,k]=/^vapid t=(\S+), k=(\S+)$/.exec(h.authorization),[h1,p1,s1]=t.split('.'),pub=Buffer.from(k,'base64url'),part=x=>JSON.parse(Buffer.from(x,'base64url'));
 assert.equal(text,'','no message text leaves the site');assert.ok(+h.ttl>0);assert.equal(k,(await ann('/api/push')).b.key);
 assert.ok(verify('sha256',Buffer.from(h1+'.'+p1),{key:createPublicKey({key:{kty:'EC',crv:'P-256',x:pub.subarray(1,33).toString('base64url'),y:pub.subarray(33).toString('base64url')},format:'jwk'}),dsaEncoding:'ieee-p1363'},Buffer.from(s1,'base64url')));
 assert.equal(part(h1).alg,'ES256');assert.equal(part(p1).aud,'http://localhost:3913');assert.equal(part(p1).sub,'https://rasta.example');assert.ok(part(p1).exp-Date.now()/1e3<86400);
 {const d=new DatabaseSync(DATA+'/rasta.db');assert.deepEqual(d.prepare('SELECT url FROM subs ORDER BY url').all().map(x=>x.url.split('/').pop()),['ann','bob'],'the phone that is gone and the closed session are dropped');d.close()}
 await ann('/api/push','DELETE');await chat(ann,'GET',c);
 // A report closes it for both, on every ad they share, and lets the admin read it
 const other=(await ann('/api/mine')).b.ads.find(a=>a.id!=id).id,c2=(await chat(bob,'POST',0,{ad:other})).b.id;
 await chat(bob,'POST',c,{txt:'Havolaga karta kodini yozing'});assert.equal((await chat(ann,'PUT',c)).s,200);
 for(const [who,x] of [[bob,c],[ann,c],[bob,c2]])assert.equal((await chat(who,'POST',x,{txt:'yana'})).s,403);
 const queue=(await admin('/api/reports')).b.chats;assert.deepEqual(queue.map(x=>[x.id,x.by]),[[c,'Sotuvchi']]);assert.equal((await admin('/api/me')).b.reports,1);
 const read=(await chat(admin,'GET',c)).b;assert.equal(read.msgs.length,7);assert.equal(await open(admin),200,'the admin sees the photo while the report is open');assert.deepEqual(read.sides.map(x=>x.phone),['998905550103','998905550101']);assert.equal((await ann('/api/me')).b.unread,1,'the admin reading it does not mark it read');assert.equal((await chat(admin,'POST',c,{txt:'x'})).s,403);
 assert.equal((await chat(bob,'DELETE',c)).s,404);await admin('/api/blocks/'+read.sides[0].id,'PUT');assert.equal((await chat(bob,'GET',c)).s,401);assert.equal((await admin('/api/me')).b.reports,0);assert.equal((await chat(admin,'GET',c)).s,404);assert.equal(await open(admin),404);assert.equal(await open(bob),404,'a blocked person loses the photos too');await admin('/api/blocks/'+read.sides[0].id,'DELETE');
 // Moderation removes the ad, its photo and the favourites pointing at it
 assert.equal((await admin('/api/ads/'+id,'DELETE')).s,200);assert.equal((await bob('/api/saved')).b.ads.length,0);assert.deepEqual(readdirSync(DATA+'/photos'),[cp+'.jpg'],'clearing old photos leaves the ones in chats');const kept=(await chat(bob,'GET',c)).b;assert.equal(kept.ad,null,'the conversation outlives the ad');assert.equal(kept.msgs.length,7);
 let fast;for(let i=0;i<21;i++)fast=(await chat(admin,'POST',(await chat(admin,'POST',0,{ad:other})).b.id,{txt:'tez '+i})).s;assert.equal(fast,429);
 // Logging out ends the session on the server; repeated guesses are stopped
 const old={...ck};await ann('/api/logout','POST');assert.equal((await call(old)('/api/mine')).s,401);
 let last;for(let i=0;i<17;i++)last=(await guest('/api/login','POST',{phone:'905550103',password:'taxmin-'+i+'xx'})).s;assert.equal(last,429);
 console.log('api ok');
}finally{eskiz.close();srv.removeAllListeners('exit');srv.kill();rmSync(DATA,{recursive:true,force:true})}
