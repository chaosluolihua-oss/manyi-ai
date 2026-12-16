'use strict';
const FAMILY='manyi-ai/shell/'+encodeURIComponent(self.registration.scope)+'/';
const CACHE=FAMILY+'0.3B.10-rc5';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon.svg',
  './manyi-ai-vision-worker.js','./manyi-ai-inpaint-worker.js?v=0.3B.8',
  './manyi-ai-text-mask.js?v=0.3B.8','./manyi-ai-white-erase-worker.js?v=0.3B.5'];
const allowed=new Set(SHELL.map(path=>new URL(path,self.location.href).href));
const cv=new URL('./vendor/opencv.js',self.location.href).href;
self.addEventListener('install',event=>{
  // Do not replace a running editor mid-session.
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>
    key!==CACHE && key.startsWith(FAMILY)
  ).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||(!allowed.has(request.url)&&request.url!==cv))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const hit=await cache.match(request);
    if(hit)return hit;
    const response=await fetch(request);
    if(request.url===cv&&response.ok&&!response.redirected&&
       /javascript/.test(response.headers.get('content-type')||'')){
      try{await cache.put(request,response.clone());}catch{}
    }
    return response;
  })());
});
