/* Gofrete: abre mesmo com internet fraca (usa a última versão guardada) e trata o toque nas notificações */
const CACHE='gofrete-v10';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','manifest.webmanifest','icon-192.png','icon-512.png','splash/g.png','splash/l0.png','splash/l1.png','splash/l2.png','splash/l3.png','splash/l4.png','splash/l5.png','splash/l6.png']).catch(()=>{})))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./'))))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs)if('focus' in c)return c.focus();return self.clients.openWindow('./')}))});
/* notificação enviada pelo servidor (chega mesmo com o app fechado) */
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={title:'Gofrete',body:e.data&&e.data.text()}}
  const fixa=/^acomp/.test(d.tag||'')&&!/entregue/i.test(d.title||'');
  e.waitUntil(self.registration.showNotification(d.title||'Gofrete',{body:d.body||'',tag:d.tag||undefined,icon:'icon-192.png?v=2',badge:'icon-192.png?v=2',renotify:!!d.tag,requireInteraction:fixa,silent:false}))});
