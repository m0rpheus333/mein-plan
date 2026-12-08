/* Mein Plan – macht die Seite offline nutzbar. Speichert nur die Dateien der Seite, nie deine Einträge. */
const CACHE='mein-plan-c186ee60c6';
const FILES=['./','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];

self.addEventListener('install',e=>{
  // cache:'reload' holt die Dateien frisch vom Server, nicht aus dem Browser-Zwischenspeicher
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys()
    .then(keys=>Promise.all(keys.filter(k=>k.startsWith('mein-plan-')&&k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});

/* Seite selbst: zuerst aus dem Netz (damit Neuerungen ankommen), nach 3 Sekunden, ohne Netz
   oder wenn der Server einen Fehler meldet (z. B. Seite gelöscht) aus dem Speicher */
function page(req){
  return new Promise(resolve=>{
    let done=false;
    const finish=r=>{if(!done&&r){done=true;resolve(r);}};
    const fromCache=()=>caches.match('./').then(r=>r||caches.match(req));
    const timer=setTimeout(()=>fromCache().then(finish),3000);
    fetch(req).then(res=>{
      if(!res||!res.ok){fromCache().then(r=>{clearTimeout(timer);finish(r||res);});return;}
      const copy=res.clone();caches.open(CACHE).then(c=>c.put('./',copy));
      clearTimeout(timer);finish(res);
    }).catch(()=>fromCache().then(r=>{clearTimeout(timer);finish(r||Response.error());}));
  });
}

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==location.origin)return;
  if(req.mode==='navigate'){e.respondWith(page(req));return;}
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(r=>r||fetch(req)));
});
