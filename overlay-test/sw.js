const base=self.registration.scope;
const cacheName='my-overlay-install-v2-'+base;
const files=['./','index.html','manifest.webmanifest','192.png','512.png'].map(x=>new URL(x,base).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(url=>new Request(url,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(Promise.all([self.clients.claim(),caches.delete('my-overlay-install-v1-'+base)])));
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  if(r.url===base+'ready-check'){
    e.respondWith((async()=>{
      const c=await caches.open(cacheName);
      const complete=(await Promise.all(files.map(x=>c.match(x)))).every(Boolean);
      return new Response(complete?'overlay-ready-v1':'missing',{headers:{'Cache-Control':'no-store'}});
    })());
  }else if(files.includes(r.url)){
    e.respondWith(caches.open(cacheName).then(async c=>(await c.match(r))||fetch(r)));
  }
});
