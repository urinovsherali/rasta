// Rules used by both the server and the browser, so a form error reads the same in both.
export const SUB={
 auto:['Yengil avtomobillar','Yuk mashinalari','Mototexnika','Ehtiyot qismlar','Boshqa transport'],
 home:['Kvartiralar','Hovlilar','Ijara','Yer uchastkalari','Tijorat binolari'],
 tech:['Telefonlar','Kompyuterlar','Televizorlar','Foto va audio','Maishiy texnika'],
 house:['Mebel','Idish-tovoq','Qurilish va ta’mir','Bogʻ va tomorqa','Gilam va pardalar'],
 wear:['Ayollar kiyimi','Erkaklar kiyimi','Poyabzal','Sumka va taqinchoqlar','Toʻy liboslari'],
 kids:['Bolalar kiyimi','Oʻyinchoqlar','Aravachalar','Bolalar mebeli','Maktab buyumlari'],
 pets:['Chorva mollari','Parrandalar','It va mushuklar','Akvarium','Yem va anjomlar'],
 work:['Ish oʻrinlari','Ish izlayapman','Ta’mirlash','Yuk tashish','Oʻqitish'],
 other:['Kitoblar','Sport anjomlari','Cholgʻu asboblari','Kolleksiya','Boshqa narsalar']};
export const CATS=Object.keys(SUB);
export const REG=['Toshkent shahri','Toshkent viloyati','Andijon','Buxoro','Fargʻona','Jizzax','Namangan','Navoiy','Qashqadaryo','Qoraqalpogʻiston','Samarqand','Sirdaryo','Surxondaryo','Xorazm'];
export const WHY=['Firibgarlik','Taqiqlangan mahsulot','Haqorat yoki nomaqbul rasm','Notoʻgʻri ma’lumot','Allaqachon sotilgan'];
export const num=s=>{const d=String(s).replace(/\D/g,'');return d?+d:null};
export const tel=s=>{const d=s.replace(/\D/g,''),t=d.length==9?'998'+d:d;return /^998\d{9}$/.test(t)?t:''};
export const fold=s=>s.toLowerCase().replace(/[ʻ\u02bc‘’'`]/g,'');
export const check=v=>({t:v.t.trim().length<3&&'Nomini kamida 3 ta harf bilan yozing.',c:!CATS.includes(v.c)&&'Turkumni tanlang.',sc:!(CATS.includes(v.c)&&SUB[v.c].includes(v.sc))&&'Boʻlimni tanlang.',nw:!['','new','used'].includes(v.nw)&&'Holatini tanlang.',r:!REG.includes(v.r)&&'Hududni tanlang.',p:!/^[\d\s]{0,15}$/.test(v.p)&&'Narxni faqat raqam bilan yozing.',d:v.d.trim().length<10&&'Kamida 10 ta belgi bilan tavsiflang.',n:!v.n.trim()&&'Ismingizni yozing.'});
