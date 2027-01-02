// keeps a copy of the game on the device, so it plays with no connection.
// with a connection it always asks for the newest one first, and the copy is only used if that takes too long. the
// download carries on behind it, and the page is told when a newer one has landed
const STORE='outbreak-alley-1',PAGE='./',NET='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',
 FILES=[PAGE,'manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png'],WAIT=3000;
const fresh=u=>fetch(new Request(u,{cache:'no-cache'}));
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(STORE);
 await c.addAll(FILES.map(u=>new Request(u,{cache:'no-cache'})));
 // only two players online need this one, so the game is saved even if it will not come
 try{const r=await fetch(NET);if(r.ok)await c.put(NET,r)}catch(x){}
 await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('outbreak-alley-')&&k!==STORE)await caches.delete(k);await self.clients.claim()})()));
// a short name for one exact version of the page. it is written into the page as it is handed over, so the page knows
// which one it is
const nameOf=async x=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x)))].slice(0,8).map(v=>v.toString(16).padStart(2,'0')).join('');
const html=x=>new Response(x,{headers:{'Content-Type':'text/html; charset=utf-8'}}),
 hand=async x=>html(x.replace('<html ',`<html data-build="${await nameOf(x)}" `));
// the newest page, saved. half a download, or the sign-in page of some wifi, never replaces the game. one download at a time
let busy=null;
const newest=()=>busy||(busy=(async()=>{const r=await fresh(PAGE);if(!r.ok||r.redirected)throw r.status;const x=await r.text();
 if(!x.includes('<title>Outbreak Alley</title>')||!x.trimEnd().endsWith('</html>'))throw 'not the game';
 await (await caches.open(STORE)).put(PAGE,html(x));return x})().finally(()=>busy=null));
async function page(e){const had=await (await caches.open(STORE)).match(PAGE);
 if(!had)return fetch(e.request);const net=newest();e.waitUntil(net.catch(()=>{}));const old=await had.text();
 return hand(await Promise.race([net.catch(()=>old),new Promise(ok=>setTimeout(()=>ok(old),WAIT))]))}
// the page asks now and then, and every time it is opened again
self.addEventListener('message',e=>{if(e.data==='newest?'&&e.source)e.waitUntil(newest().then(nameOf).then(build=>e.source.postMessage({build})).catch(()=>{}))});
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;const u=new URL(q.url),home=new URL(PAGE,self.registration.scope);
 if(q.mode==='navigate'){if(u.origin===home.origin&&(u.pathname===home.pathname||u.pathname===home.pathname+'index.html'))e.respondWith(page(e));return}
 if(u.href===NET||u.origin===home.origin&&u.href.startsWith(home.href)&&FILES.includes(u.pathname.slice(home.pathname.length)))
  e.respondWith((async()=>{const c=await caches.open(STORE),had=await c.match(u.href);if(had)return had;const r=await fetch(q);if(r.ok)await c.put(u.href,r.clone());return r})())});
