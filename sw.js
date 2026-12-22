// A push carries no text: it only wakes this worker, which asks our own site for the count. Google, Apple and Mozilla never see a message.
addEventListener('activate',ev=>ev.waitUntil(clients.claim()));
addEventListener('push',ev=>ev.waitUntil((async()=>{
 const n=await fetch('/api/me').then(r=>r.json()).then(me=>me?.unread,()=>0);
 // Always shown, whatever the answer: Safari withdraws the permission after a silent push.
 await registration.showNotification('Rasta',{body:n>1?`Sizda ${n} ta yangi xabar bor.`:'Sizga yangi xabar keldi.',tag:'msg',renotify:true,icon:'/icon.png'});
})()));
addEventListener('notificationclick',ev=>{ev.notification.close();ev.waitUntil((async()=>{
 const [w]=await clients.matchAll({type:'window'});if(!w)return clients.openWindow('/#chats');
 await w.focus();await w.navigate('/#chats');
})())});
