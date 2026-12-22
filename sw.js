const VERSION = 'lacasa-v2-20261222-1';
const FILES = [
  './','./index.html','./styles.css','./app.js','./db.js','./pdf.js','./manifest.webmanifest',
  './assets/logo-cabecera.png','./assets/logo-pdf.jpg','./assets/icon-192.png','./assets/icon-512.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==VERSION && k.startsWith('lacasa-')).map(k=>caches.delete(k)))),self.clients.claim()]));
});
self.addEventListener('fetch', event => {
  if(event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request,{ignoreSearch:true}).then(cached=>cached || fetch(event.request).then(resp => {
    if(resp.ok && resp.type==='basic') {const copy=resp.clone(); caches.open(VERSION).then(c=>c.put(event.request,copy)).catch(()=>{});}
    return resp;
  }).catch(()=> event.request.mode==='navigate' ? caches.match('./index.html') : Response.error())));
});
