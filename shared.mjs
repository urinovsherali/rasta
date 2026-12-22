// Rules used by both the server and the browser, so a form error reads the same in both.
export const CATS=['auto','home','tech','house','wear','kids','pets','work','other'];
export const REG=['Toshkent shahri','Toshkent viloyati','Andijon','Buxoro','Fargʻona','Jizzax','Namangan','Navoiy','Qashqadaryo','Qoraqalpogʻiston','Samarqand','Sirdaryo','Surxondaryo','Xorazm'];
export const WHY=['Firibgarlik','Taqiqlangan mahsulot','Haqorat yoki nomaqbul rasm','Notoʻgʻri ma’lumot','Allaqachon sotilgan'];
export const num=s=>{const d=String(s).replace(/\D/g,'');return d?+d:null};
export const tel=s=>{const d=s.replace(/\D/g,''),t=d.length==9?'998'+d:d;return /^998\d{9}$/.test(t)?t:''};
export const fold=s=>s.toLowerCase().replace(/[ʻ\u02bc‘’'`]/g,'');
export const check=v=>({t:v.t.trim().length<3&&'Nomini kamida 3 ta harf bilan yozing.',c:!CATS.includes(v.c)&&'Turkumni tanlang.',r:!REG.includes(v.r)&&'Hududni tanlang.',p:!/^[\d\s]{0,15}$/.test(v.p)&&'Narxni faqat raqam bilan yozing.',d:v.d.trim().length<10&&'Kamida 10 ta belgi bilan tavsiflang.',n:!v.n.trim()&&'Ismingizni yozing.',tel:!tel(v.tel)&&'Raqamni toʻliq yozing: +998 90 123 45 67.'});
