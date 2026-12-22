const CACHE = 'netflix2-react-__VERSION__'
const PRECACHE = __PRECACHE__
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    await cache.addAll(PRECACHE)
    const legacy = (await caches.keys()).some(key => /^netflix2-pwa-(shell|runtime)-/.test(key))
    if (legacy) await self.skipWaiting()
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    const legacy = keys.some(key => /^netflix2-pwa-(shell|runtime)-/.test(key))
    for (const key of keys) {
      if ((key.startsWith('netflix2-react-') && key !== CACHE) || /^netflix2-pwa-(shell|runtime)-/.test(key)) await caches.delete(key)
    }
    await self.clients.claim()
    if (legacy) {
      const clients = await self.clients.matchAll({ type: 'window' })
      await Promise.all(clients.map(client => client.navigate(client.url).catch(() => {})))
    }
  })())
})
self.addEventListener('message', event => {
  if (['ACTIVATE_UPDATE', 'NETFLIX2_SKIP_WAITING'].includes(event.data?.type)) self.skipWaiting()
})
self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE)
      return (await cache.match('/index.html')) || Response.error()
    }))
    return
  }
  if (PRECACHE.includes(url.pathname)) {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(url.pathname)) || fetch(request)))
  }
})
