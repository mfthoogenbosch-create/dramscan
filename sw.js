/* Stillwood service worker: de app werkt ook zonder verbinding.
   - App-bestanden en lijsten (html, js, css, json): eerst het netwerk, anders de bewaarde versie.
   - Foto's, iconen en lettertypes: eerst de bewaarde versie (ze veranderen niet).
   Bij een nieuwe versie van de app verandert CACHE, zodat oude bestanden opgeruimd worden. */
const CACHE='stillwood-0.33.0';
const SHELL=['./','index.html','css/app.css','css/fonts.css','js/data.js','js/scan-prompt.js','js/platform.js','js/live.js','js/barcode.js','js/app.js','products.json','distilleries.json','manifest.webmanifest','icons/icon-192.png','icons/icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>(k.startsWith('stillwood-')||k.startsWith('dramscan-'))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.pathname.includes('/api/'))return;
  const still=/\/(t|icons|fonts)\//.test(u.pathname)||/fonts\.(gstatic|googleapis)\.com$/.test(u.hostname);
  if(u.origin!==location.origin&&!still)return;
  e.respondWith(still
    ?caches.match(r).then(h=>h||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c))}return res}))
    :fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(h=>h||(r.mode==='navigate'?caches.match('index.html'):Response.error()))));
});
