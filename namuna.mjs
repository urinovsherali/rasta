// Run: node namuna.mjs. The same site on its own database, filled with sample ads, only to look at. It is not copied to the server.
import {randomBytes,randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {SUB,fold} from './shared.mjs';
process.env.DATA='data/namuna';process.env.PORT||=3001;
await import('./server.mjs');
const T='Toshkent shahri',ADS=[ // category, section, title, price, region, condition
 ['auto',0,'Cobalt 2021, avtomat',142000000,T,'used'],['tech',0,'Samsung Galaxy A55, 256 GB',4300000,T,'new'],['home',2,'2 xonali kvartira ijaraga, Chilonzor',4500000,T,''],
 ['house',0,'Yumshoq mebel, burchak divan',3800000,'Samarqand','used'],['wear',4,'Kelinlik koʻylagi, 44 oʻlcham',2500000,T,'used'],['kids',2,'Bolalar aravachasi, 3 tasi 1 da',1600000,'Fargʻona','new'],
 ['pets',0,'Hisori qoʻy, 2 bosh',null,'Qashqadaryo',''],['work',0,'Sotuvchi kerak, kunlik toʻlov',150000,T,''],['other',1,'Uy uchun yugurish yoʻlakchasi',2900000,'Andijon','used'],
 ['auto',3,'Nexia 3 uchun qishki shinalar, 4 ta',1400000,'Namangan','used'],['tech',1,'Noutbuk Lenovo, Core i5, 16 GB',5200000,'Buxoro','used'],['home',1,'Hovli sotiladi, 6 sotix',620000000,'Toshkent viloyati',''],
 ['house',4,'Qoʻlda toʻqilgan gilam, 2×3 m',3100000,'Xorazm','new'],['wear',2,'Erkaklar poyabzali, 42 oʻlcham',280000,T,'new'],['kids',1,'Yogʻoch konstruktor, 120 dona',190000,'Jizzax','new'],
 ['pets',2,'Mushukcha yaxshi qoʻllarga',0,T,''],['work',4,'Ingliz tili oʻqituvchisi, uyga boradi',80000,'Samarqand',''],['other',0,'Maktab darsliklari, 7-sinf',0,'Navoiy','used'],
 ['tech',4,'Artel kir yuvish mashinasi, 7 kg',2700000,'Surxondaryo','new'],['auto',0,'Damas 2019, yaxshi holatda',78000000,'Sirdaryo','used']];
const db=new DatabaseSync('data/namuna/rasta.db'),TEL='998000000000'; // no operator uses 00, so nobody is called by mistake
if(!db.prepare('SELECT 1 FROM ads').get()){
 db.exec('BEGIN');
 const u=db.prepare('INSERT INTO users(phone,pass) VALUES(?,?)').run(TEL,randomBytes(16).toString('hex')+':'+randomBytes(64).toString('hex')).lastInsertRowid,add=db.prepare("INSERT INTO ads(id,user,t,c,sc,nw,r,p,d,n,tel,ph,at,find) VALUES(?,?,?,?,?,?,?,?,?,'Namuna',?,'[]',?,?)");
 ADS.forEach(([c,s,t,p,r,nw],i)=>{const d='Bu namuna e’lon: sayt toʻla holatda qanday koʻrinishini koʻrsatadi.';add.run(randomUUID(),u,t,c,SUB[c][s],nw,r,p,d,TEL,Date.now()-i*47*6e4,fold([t,d,SUB[c][s]].join(' ')))});
 db.exec('COMMIT');
}
db.close();
