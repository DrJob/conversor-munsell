/* Conversor Munsell: funciona sin conexion y recibe lo compartido desde otras apps */
const CACHE='munsell-app-v1', SHARE='munsell-share';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==SHARE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
async function recibir(req){
  const inicio=new URL('./',self.registration.scope).href;
  try{
    const fd=await req.formData();
    const p={title:String(fd.get('title')||''),text:String(fd.get('text')||''),url:String(fd.get('url')||''),csv:[]};
    for(const f of fd.getAll('files')){
      if(!f||typeof f==='string') continue;
      if(/^image\//i.test(f.type||'')) continue;
      p.csv.push({name:f.name||'',text:await f.text()});
    }
    const c=await caches.open(SHARE);
    await c.put('./_shared',new Response(JSON.stringify(p),{headers:{'Content-Type':'application/json'}}));
  }catch(err){}
  return Response.redirect(inicio,303);
}
async function servir(req){
  const c=await caches.open(CACHE);
  const hit=await c.match(req,{ignoreSearch:true});
  const red=fetch(req).then(r=>{ if(r&&r.ok) c.put(req,r.clone()); return r; }).catch(()=>null);
  return hit || (await red) || new Response('Sin conexion',{status:503});
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(u.origin!==location.origin) return;
  if(e.request.method==='POST' && u.pathname.endsWith('/share')){ e.respondWith(recibir(e.request)); return; }
  if(e.request.method==='GET') e.respondWith(servir(e.request));
});
