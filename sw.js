const CACHE='jee-pre-v6';
const CORE=['./','./index.html','./manifest.json','./data/questions.json'];
function shouldCacheRequest(request){if(request.method!=='GET')return false;try{return new URL(request.url).origin===self.location.origin}catch{return false}}
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(shouldCacheRequest(e.request))e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r.ok)caches.open(CACHE).then(c=>c.put(e.request,r.clone()));return r}))))});
