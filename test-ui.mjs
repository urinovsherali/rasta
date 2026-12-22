// Run: node test-ui.mjs [screenshot folder]. Needs Playwright. Walks through the site in a real browser.
import assert from 'node:assert';
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {SUB} from './shared.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const DATA=mkdtempSync(tmpdir()+'/rasta-'),PORT=3912,shots=process.argv[2],U='http://localhost:'+PORT;
const srv=spawn(process.execPath,['server.mjs'],{cwd:import.meta.dirname,env:{...process.env,DATA,PORT,ADMIN_PHONE:'+998905550000',ADMIN_PASSWORD:'juda-uzun-parol'},stdio:['ignore','pipe','inherit']});
let b;
try{
 // No SMS provider here, so the codes arrive in the server log
 let log='';const until=async re=>{for(let i=0;i<100;i++){const m=re.exec(log);if(m)return m[1];await new Promise(ok=>setTimeout(ok,50))}throw Error('not in log: '+re)},smsTo=n=>until(new RegExp(`SMS ${n}: \\D*(\\d{6})`));
 srv.stdout.on('data',d=>log+=d);await until(/(Rasta: http)/);b=await chromium.launch();
 const errors=[],open=async()=>{const p=await (await b.newContext({viewport:{width:1100,height:900}})).newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>/Content Security/.test(m.text())&&errors.push(m.text()));return p};
 const p=await open(),snap=async n=>shots&&p.screenshot({path:`${shots}/${n}.png`}),seen=(s,o)=>p.locator(s,o).first().waitFor();
 const grid=want=>p.waitForFunction(w=>JSON.stringify([...document.querySelectorAll('#grid .t')].map(x=>x.textContent))==w,JSON.stringify(want));
 await p.goto(U);await seen('text=Rasta hozircha boʻsh');
 // Posting asks for an account first, then returns to the form
 await p.click('nav .cta');await seen('#v-login:not([hidden])');await snap('signin');await p.click('#l-sw');await p.fill('#l-tel','90 555 01 01');await p.click('#l-send');await p.fill('#l-c',await smsTo('998905550101'));await p.fill('#l-p','parol-ann-1');await snap('login');await p.click('#l-go');
 await seen('#form');assert.equal(await p.locator('#s-who').textContent(),'+998 90 555 01 01');
 await p.click('#send');assert.equal(await p.locator('#form .err:not(:empty)').count(),6);
 await p.fill('#s-t','Toʻy <b>koʻylagi</b>');await p.selectOption('#s-c','wear');await p.selectOption('#s-sc','Toʻy liboslari');await p.selectOption('#s-nw','used');await p.selectOption('#s-r','Samarqand');await p.fill('#s-p','1500000');await p.fill('#s-d','Bir marta kiyilgan, 46 oʻlcham.');await p.fill('#s-n','Sinov');
 const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=1600;c.height=1200;const x=c.getContext('2d');x.fillStyle='#2743c9';x.fillRect(0,0,1600,1200);x.fillStyle='#ffc796';x.fillRect(500,200,600,1000);return c.toDataURL().split(',')[1]});
 await p.setInputFiles('#file',[1,2].map(n=>({name:n+'.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})));await p.locator('#thumbs img').nth(1).waitFor();
 await p.click('#send');await seen('#ad .price');assert.equal(await p.locator('#ad h2 b').count(),0,'markup in a title stays text');
 await p.waitForFunction(()=>document.querySelector('#gal img').naturalWidth==1280);await snap('ad');
 // A second person: sees it, cannot change it, saves it after logging in
 const g=await open();
 await g.goto(U+'/'+new URL(p.url()).hash);await g.locator('#ad .tel').waitFor();assert.equal(await g.locator('#ad .tel').textContent(),'+998 90 555 01 01');assert.equal(await g.locator('[data-edit],[data-del]').count(),0);
 await g.click('#ad [data-fav]');await g.click('#l-sw');await g.fill('#l-tel','905550102');
 // A slow answer to "Kod olish" must not pull the cursor out of the password being typed
 await g.route('**/api/code',async r=>{const x=await r.fetch();await new Promise(ok=>setTimeout(ok,400));await r.fulfill({response:x})});
 await g.click('#l-send');await g.locator('#l-p').pressSequentially('parol-bob-1',{delay:70});assert.equal(await g.inputValue('#l-p'),'parol-bob-1');await g.fill('#l-c',await smsTo('998905550102'));await g.click('#l-go');
 await g.click('#ad [data-fav]');await g.locator('text=Saqlangandan olish').waitFor();await g.click('nav a[href="#saved"]');await g.locator('#g-saved .t').waitFor();
 // Report it, then the admin blocks and unblocks the seller
 await g.click('#g-saved a');await g.click('[data-rep]');await g.click('#rep-y');await g.locator('#rep-e:not(:empty)').waitFor();await g.getByLabel('Firibgarlik').check();assert.equal(await g.locator('#rep-e').textContent(),'');if(shots)await g.screenshot({path:shots+'/report.png'});await g.click('#rep-y');await g.locator('text=Shikoyatingiz yuborildi.').waitFor();assert.equal(await g.locator('.mod').count(),0);
 const m=await open();await m.goto(U+'/#reports');await m.fill('#l-tel','905550000');await m.fill('#l-p','juda-uzun-parol');await m.click('#l-go');await m.locator('text=1 ta shikoyat').waitFor();if(shots)await m.screenshot({path:shots+'/reports.png'});
 await m.click('#g-reports a');await m.locator('text=Shikoyatlar: Firibgarlik (1)').waitFor();assert.equal(await m.locator('[data-rep]').count(),0);if(shots)await m.screenshot({path:shots+'/mod.png'});await m.click('[data-block]');await m.click('#ask-n');await m.click('[data-block]');await m.click('#ask-y');await m.locator('#ad [data-free]').waitFor();
 await g.click('nav a[href="#home"]');await g.locator('text=Rasta hozircha boʻsh').waitFor();
 await m.click('nav a[href="#mine"]');await m.click('#adm');await m.locator('#blocked .row').waitFor();if(shots)await m.screenshot({path:shots+'/blocked.png'});await m.click('#blocked [data-free]');await m.locator('#blocked .row').waitFor({state:'detached'});
 const jar=(await g.context().cookies()).map(c=>c.name+'='+c.value).join();for(let i=0;i<19;i++)await fetch(U+'/api/ads',{method:'POST',headers:{cookie:jar},body:JSON.stringify({t:'Sinov buyumi '+i,c:['auto','home','tech','house','kids','pets','work','other'][i%8],sc:SUB[['auto','home','tech','house','kids','pets','work','other'][i%8]][i%5],nw:['new','used',''][i%3],r:'Jizzax',p:String(i*125000),d:'Sinov uchun tavsif matni.',n:'Sinov',tel:'905550102',ph:[]})});
 // Search and filters
 await p.click('nav a[href="#home"]');await seen('text=20 ta e’lon');assert.equal(await p.locator('#cats svg').evaluateAll(x=>new Set(x.map(e=>e.getBoundingClientRect().top)).size),1,'category drawings stand in one row');await snap('home');
 await p.fill('#q',"to'y");await grid(['Toʻy <b>koʻylagi</b>']);await p.click('#clear');await seen('text=20 ta e’lon');
 await p.click('[data-c=auto]');await grid(['Sinov buyumi 16','Sinov buyumi 8','Sinov buyumi 0']);await p.selectOption('#f-s','low');await grid(['Sinov buyumi 0','Sinov buyumi 8','Sinov buyumi 16']);
 await p.click(`[data-sc="${SUB.auto[3]}"]`);await grid(['Sinov buyumi 8']);await seen('#head',{hasText:SUB.auto[3]});assert.equal(await p.locator('#subs [aria-pressed=true]').evaluate(b=>getComputedStyle(b).backgroundColor),'rgb(163, 18, 58)','white text on the chosen section stays readable under the pointer');await snap('section');
 await p.click('#grid a');await seen('.crumbs');await p.click('[data-to="auto|"]');await grid(['Sinov buyumi 0','Sinov buyumi 8','Sinov buyumi 16']);await p.selectOption('#f-n','new');await grid(['Sinov buyumi 0']);
 await p.fill('#q','yoʻq narsa');await seen('text=Bunday e’lon topilmadi');await p.click('#clear');
 // Edit, cancel delete, delete, log out
 await p.click('nav a[href="#mine"]');await p.click('#g-mine a');await p.click('[data-edit]');assert.equal(await p.inputValue('#s-sc'),'Toʻy liboslari');assert.equal(await p.locator('#thumbs img').count(),2);
 await p.click('[data-rm="0"]');await p.fill('#s-p','');await p.click('#send');await seen('#ad .price',{hasText:'Kelishiladi'});assert.equal(await p.locator('#gal img').count(),1);
 await p.click('[data-del]');await p.click('#ask-n');await p.click('[data-del]');await p.click('#ask-y');await seen('text=Sizda hali e’lon yoʻq');
 await p.click('#out');await seen('#v-home:not([hidden])');await p.click('nav a[href="#mine"]');await seen('#v-login:not([hidden])');assert.equal(await p.locator('#loginhead').textContent(),'Kirish');await p.click('#l-fg');await seen('text=Yangi parol');await snap('reset');await p.click('#l-sw');
 // Nothing overflows on small screens
 for(const [n,w,dark] of [['phone',360],['pane-dark',720,1]]){await p.setViewportSize({width:w,height:800});await p.emulateMedia({colorScheme:dark?'dark':'light'});
  for(const h of ['home','login','ad']){if(h=='ad'){await p.evaluate(()=>{location.hash='home'});await p.click('#grid a')}else await p.evaluate(h=>{location.hash=h},h);await seen(`#v-${h}:not([hidden])`);await p.waitForTimeout(200);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${h} fits ${w}px`);if(h=='ad')assert.ok((await p.locator('#ad .price').boundingBox()).y<(await p.locator('#ad .about').boundingBox()).y,'price comes before the description');await snap(n+'-'+h)}}
 assert.deepEqual(errors,[]);console.log('ui ok');
}finally{await b?.close();srv.kill();rmSync(DATA,{recursive:true,force:true})}
