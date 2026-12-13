/* Offline-Speicher der Golf-Scorekarte: App, Bibliotheken und angesehene Luftbilder */
const APP='app-v4',TILES='tiles-v1',MAX_TILES=5000;
const TILE_HOSTS=['server.arcgisonline.com','tile.openstreetmap.org'];
const LIB_HOSTS=['cdnjs.cloudflare.com','fonts.googleapis.com','fonts.gstatic.com'];

self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(APP).then(c=>c.addAll(['./','./index.html'])).catch(()=>{}));
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys())if(k.startsWith('app-')&&k!==APP)await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(TILE_HOSTS.includes(u.hostname)){e.respondWith(tile(req));return}
  if(LIB_HOSTS.includes(u.hostname)){e.respondWith(cacheFirst(req));return}
  if(u.origin===self.location.origin&&(req.mode==='navigate'||u.pathname.endsWith('.html')||u.pathname.endsWith('/'))){e.respondWith(networkFirst(req));return}
});

let puts=0;
async function tile(req){
  const c=await caches.open(TILES);
  const hit=await c.match(req.url);
  if(hit)return hit;
  try{
    const r=await fetch(req);
    if(r.ok||r.type==='opaque'){await c.put(req.url,r.clone());if(++puts%100===0)trim(c)}
    return r;
  }catch(err){return new Response('',{status:504,statusText:'offline'})}
}
async function trim(c){
  const keys=await c.keys();
  if(keys.length>MAX_TILES)for(const k of keys.slice(0,keys.length-MAX_TILES))await c.delete(k);
}
async function cacheFirst(req){
  const c=await caches.open(APP);
  const hit=await c.match(req);
  if(hit)return hit;
  try{const r=await fetch(req);if(r.ok||r.type==='opaque')await c.put(req,r.clone());return r}
  catch(err){return new Response('',{status:504,statusText:'offline'})}
}
async function networkFirst(req){
  const c=await caches.open(APP);
  try{
    const r=await fetch(req,{cache:'no-store'});
    if(r.ok){await c.put('./index.html',r.clone())}
    return r;
  }catch(err){
    return (await c.match('./index.html'))||(await c.match(req))||new Response('Offline',{status:503});
  }
}
