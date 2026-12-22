// Run: node test-api.mjs. Starts the real server on a temporary database and attacks it over HTTP.
import assert from 'node:assert';
import {spawn} from 'node:child_process';
import {mkdtempSync,readdirSync,rmSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {tmpdir} from 'node:os';
const DATA=mkdtempSync(tmpdir()+'/rasta-'),PORT=3911,U='http://localhost:'+PORT;let srv;
const start=()=>new Promise((ok,no)=>{srv=spawn(process.execPath,['server.mjs'],{cwd:import.meta.dirname,env:{...process.env,DATA,PORT,ADMIN_PHONE:'+998 90 555 00 00',ADMIN_PASSWORD:'juda-uzun-parol'},stdio:['ignore','pipe','inherit']});srv.stdout.once('data',ok);srv.once('exit',c=>no(Error('server exit '+c)))});
const stop=()=>new Promise(ok=>{srv.removeAllListeners('exit');srv.once('exit',ok);srv.kill()});
const call=(ck,h={})=>async(path,method='GET',data)=>{const r=await fetch(U+path,{method,headers:{cookie:ck.v||'',...h},body:data instanceof Uint8Array?data:data&&JSON.stringify(data)}),c=r.headers.getSetCookie()[0];if(c){ck.raw=c;ck.v=c.split(';')[0]}return{s:r.status,h:r.headers,b:r.headers.get('content-type')?.includes('json')?await r.json():null}};
const ad=(o={})=>({t:'Bolalar velosipedi',c:'kids',r:'Buxoro',p:'900 000',d:'Deyarli yangi, 5–7 yosh.',n:'Sotuvchi',tel:'90 555 01 02',ph:[],...o});
try{
 await start();
 const ck={},ann=call(ck),bob=call({}),admin=call({}),guest=call({});
 // Accounts
 assert.equal((await ann('/api/register','POST',{phone:'90 555 01 01',password:'qisqa'})).s,422);
 assert.equal((await ann('/api/register','POST',{phone:'90 555 01 01',password:'parol-ann-1'})).b.phone,'998905550101');
 assert.match(ck.raw,/HttpOnly; Secure; SameSite=Lax/);
 assert.equal((await guest('/api/register','POST',{phone:'+998905550101',password:'boshqa-parol'})).s,409);
 assert.equal((await guest('/api/login','POST',{phone:'905550101',password:'notogri-parol'})).s,401);
 await bob('/api/register','POST',{phone:'905550103',password:'parol-bob-1'});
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
 const bad=await ann('/api/ads','POST',ad({r:'Rishton',tel:'12',t:'a'}));assert.equal(bad.s,422);assert.ok(bad.b.fields.r&&bad.b.fields.tel&&bad.b.fields.t&&!bad.b.fields.d);
 assert.equal((await call(ck,{origin:'https://yomon.example'})('/api/ads','POST',ad())).s,403);
 const id=(await ann('/api/ads','POST',ad({ph:[ph]}))).b.id;
 await ann('/api/ads','POST',ad({t:'Qoʻy, 100% hisori',c:'pets',p:''}));await bob('/api/ads','POST',ad({t:'Choynak',c:'house',p:'0',r:'Fargʻona'}));await bob('/api/ads','POST',ad({t:'Nexia 3',c:'auto',p:'95000000'}));
 // What strangers see
 const one=await guest('/api/ads/'+id);assert.equal(one.b.p,900000);assert.equal(one.b.my,false);assert.ok(!('user' in one.b));
 const list=(await guest('/api/ads')).b;assert.equal(list.total,4);assert.ok(list.ads.every(a=>!('tel' in a)),'phones are not in the list');
 const q=async s=>(await guest('/api/ads?'+new URLSearchParams(s))).b.ads.map(a=>a.t);
 assert.deepEqual(await q({q:"qo'y"}),['Qoʻy, 100% hisori']);assert.deepEqual(await q({q:'100%'}),['Qoʻy, 100% hisori']);assert.deepEqual(await q({q:"' OR 1=1 --"}),[]);
 assert.deepEqual(await q({s:'low'}),['Choynak','Bolalar velosipedi','Nexia 3','Qoʻy, 100% hisori']);assert.deepEqual(await q({s:'high',min:'1'}),['Nexia 3','Bolalar velosipedi']);
 assert.deepEqual(await q({c:'auto',r:'Buxoro'}),['Nexia 3']);assert.deepEqual(await q({s:'low',skip:3}),['Qoʻy, 100% hisori']);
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
 assert.ok(!JSON.stringify(db.prepare('SELECT * FROM users').all()).includes('parol-ann-1'));db.close();await start();
 assert.equal((await ann('/api/mine')).b.ads.length,2);assert.deepEqual(readdirSync(DATA+'/photos'),[ph2+'.jpg']);
 // Reports: signed-in strangers only, a known reason, one per person; only the admin reads them
 const rep=(who,why='Firibgarlik')=>who('/api/reports/'+id,'PUT',{why});
 assert.equal((await rep(guest)).s,401);assert.equal((await rep(ann)).s,403);assert.equal((await rep(bob,'<b>')).s,422);
 await rep(bob);await rep(bob,'Taqiqlangan mahsulot');assert.equal((await bob('/api/reports')).s,403);assert.equal((await bob('/api/reports/'+id,'DELETE')).s,403);
 const seen=(await admin('/api/ads/'+id)).b;assert.deepEqual(seen.why,[{why:'Taqiqlangan mahsulot',n:1}]);assert.ok(!('why' in (await bob('/api/ads/'+id)).b));assert.equal((await admin('/api/me')).b.reports,1);
 assert.equal((await admin('/api/reports')).b.ads[0].k,1);await admin('/api/reports/'+id,'DELETE');assert.equal((await admin('/api/reports')).b.ads.length,0);
 // Blocking hides the seller everywhere and ends their access; unblocking brings it all back
 await rep(bob);assert.equal((await bob('/api/blocks/'+seen.user,'PUT')).s,403);assert.equal((await admin('/api/blocks/1','PUT')).s,403,'the admin cannot be blocked');
 assert.equal((await admin('/api/blocks/'+seen.user,'PUT')).s,200);
 assert.equal((await ann('/api/mine')).s,401);assert.equal((await ann('/api/ads','POST',ad())).s,401);assert.equal((await guest('/api/login','POST',{phone:'905550101',password:'parol-ann-1'})).s,403);
 assert.equal((await guest('/api/ads/'+id)).s,404);assert.equal((await guest('/api/ads')).b.total,2);assert.equal((await bob('/api/saved')).b.ads.length,0);assert.equal((await admin('/api/ads/'+id)).b.off,true);
 const q2=(await admin('/api/reports')).b;assert.equal(q2.ads.length,0);assert.deepEqual(q2.blocked,[{id:seen.user,phone:'998905550101',n:2}]);
 await admin('/api/blocks/'+seen.user,'DELETE');assert.equal((await ann('/api/mine')).b.ads.length,2);assert.equal((await guest('/api/ads')).b.total,4);assert.equal((await bob('/api/saved')).b.ads.length,1);
 // Moderation removes the ad, its photo and the favourites pointing at it
 assert.equal((await admin('/api/ads/'+id,'DELETE')).s,200);assert.equal((await bob('/api/saved')).b.ads.length,0);assert.equal(readdirSync(DATA+'/photos').length,0);
 // Logging out ends the session on the server; repeated guesses are stopped
 const old={...ck};await ann('/api/logout','POST');assert.equal((await call(old)('/api/mine')).s,401);
 let last;for(let i=0;i<17;i++)last=(await guest('/api/login','POST',{phone:'905550103',password:'taxmin-'+i+'xx'})).s;assert.equal(last,429);
 console.log('api ok');
}finally{srv.removeAllListeners('exit');srv.kill();rmSync(DATA,{recursive:true,force:true})}
