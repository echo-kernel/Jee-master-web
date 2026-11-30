const CACHE='jee-pre-v8';
const CORE=['./','./index.html','./manifest.json','./data/questions.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 const freshBank=e.request.mode==='navigate'||url.pathname.endsWith('/')||url.pathname.endsWith('/data/jee-main-pyqs.json')||url.pathname.endsWith('/app-version.json')||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/sw.js');
 if(freshBank){e.respondWith(fetch(e.request,{cache:'no-store'}).catch(()=>caches.match(e.request)));return;}
 e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return r;})));
});
