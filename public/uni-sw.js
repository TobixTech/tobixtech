// Only cache standalone public assets. Never intercept sessions, exams or API responses.
const direct=self.location.origin==='https://app.unibix.com.ng'
const version='unibix-shell-domain-5'
const files=[...(direct?['/']:[]),'/uni','/uni-assets/home.js','/uni-assets/limit-prompt.js','/uni-assets/home.css','/uni-assets/app.webmanifest',...[180,192,512].map(n=>'/uni-assets/icon-'+n+'.png')]
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(files.map(path=>new Request(path,{credentials:'omit',cache:'reload',redirect:'error'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('unibix-shell-')&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||url.origin!==location.origin||url.search||!files.includes(url.pathname))return
 e.respondWith((async()=>{
 const cache=await caches.open(version)
 try{
   const res=await fetch(e.request)
   if(res.status>=500)return (await cache.match(url.pathname))||res
   if(res.ok&&!res.redirected&&!/private|no-store/i.test(res.headers.get('cache-control')||''))await cache.put(url.pathname,res.clone()).catch(()=>{})
   return res
 }catch{return (await cache.match(url.pathname))||Response.error()}
 })())
})
