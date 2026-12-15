const scope = self.registration.scope
const prefix = `tiny-earth:${scope}:`
const release = prefix + version
const urls = new Set(files.map(path=>new URL(path,scope).href))

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(release)
    await cache.addAll([...urls].map(url=>new Request(url,{cache:'no-cache'})))
    // The next navigation gets the complete release even with another tab open.
    await self.skipWaiting()
  })())
})

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const old = (await caches.keys()).filter(key=>key.startsWith(prefix) && key!==release)
    await Promise.all(old.map(key=>caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch',event=>{
  const request=event.request
  if (request.method!=='GET') return
  const url=new URL(request.url)
  if (request.mode==='navigate' && url.pathname===new URL(scope).pathname) {
    event.respondWith(caches.open(release).then(async cache=>
      await cache.match(new URL('index.html',scope)) ?? fetch(request)))
  } else if (urls.has(url.href)) {
    // Module and stylesheet requests can send different Origin headers from
    // the install fetch. These exact, immutable public URLs have no variants.
    event.respondWith(caches.open(release).then(async cache=>
      await cache.match(request,{ignoreVary:true}) ?? fetch(request)))
  }
})
