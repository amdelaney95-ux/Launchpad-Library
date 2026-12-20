'use strict';
importScripts('./home.js');
const prefix='lp-shell-'+self.registration.scope;
const current=prefix+'373ec0e680742d7b';
const files=['index.html','style.css','gate.js','home.js','home-ui.js','reader.js','app.webmanifest','icon-192.png','icon-512.png','nunito.woff2','fredoka.woff2'];
const locationOf=file=>new URL(file,self.registration.scope).href;
self.addEventListener('periodicsync',event=>{
 if(event.tag!=='launchpad-home')return;
 event.waitUntil((async()=>{
   if((await self.clients.matchAll({type:'window'})).some(c=>c.visibilityState==='visible'))return;
   const key=await LaunchpadHome.get('reader');
   if(key)await LaunchpadHome.sync(key,null)
 })().catch(()=>{}))
});
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(current);
 await cache.addAll(files.map(file=>new Request(locationOf(file),{cache:'reload'})));
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==current)await caches.delete(key);
 await self.clients.claim()
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
 const dest=new URL(req.url);
 const file=dest.pathname.slice(new URL(self.registration.scope).pathname.length)||'index.html';
 if(!files.includes(file))return;
 event.respondWith((async()=>{
   const cache=await caches.open(current);
   return (await cache.match(locationOf(file)))||fetch(req)
 })())
});
