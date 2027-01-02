// keeps a copy of the game on the device, so it plays with no connection.
// with a connection it always asks for the newest one first, and the copy is only used if that takes too long
const STORE='outbreak-alley-1',PAGE='./',NET='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',
 FILES=[PAGE,'manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png'],WAIT=3000;
const fresh=u=>fetch(new Request(u,{cache:'no-cache'}));
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(STORE);
 await c.addAll(FILES.map(u=>new Request(u,{cache:'no-cache'})));
 // only two players online need this one, so the game is saved even if it will not come
 try{const r=await fetch(NET);if(r.ok)await c.put(NET,r)}catch(x){}
 await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('outbreak-alley-')&&k!==STORE)await caches.delete(k);await self.clients.claim()})()));
async function page(e){const c=await caches.open(STORE),had=await c.match(PAGE);
 const net=fresh(PAGE).then(async r=>{if(!r.ok)throw r.status;await c.put(PAGE,r.clone());return r});
 if(!had)return net;e.waitUntil(net.catch(()=>{}));
 return Promise.race([net.catch(()=>had),new Promise(ok=>setTimeout(()=>ok(had),WAIT))])}
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;const u=new URL(q.url),home=new URL(PAGE,self.registration.scope);
 if(q.mode==='navigate'){if(u.origin===home.origin&&(u.pathname===home.pathname||u.pathname===home.pathname+'index.html'))e.respondWith(page(e));return}
 if(u.href===NET||u.origin===home.origin&&u.href.startsWith(home.href)&&FILES.includes(u.pathname.slice(home.pathname.length)))
  e.respondWith((async()=>{const c=await caches.open(STORE),had=await c.match(u.href);if(had)return had;const r=await fetch(q);if(r.ok)await c.put(u.href,r.clone());return r})())});
