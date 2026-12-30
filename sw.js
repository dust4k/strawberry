const prefix = 'strawberry-shell-'
const version = prefix + '1'
const root = self.registration.scope
const shell = [
  './', './index.html', './manifest.webmanifest', './css/styles.css', './data/provinces.json',
  './assets/fonts/nunito.woff2', './assets/icons/berry.svg', './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192.png', './assets/icons/icon-512.png', './assets/icons/maskable-512.png',
  './js/app.js', './js/contacts.js', './js/backup.js', './js/database.js', './js/security.js',
  './js/icons.js', './js/views.js'
].map(path => new URL(path, root).href)

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll(shell.map(url => new Request(url, { cache: 'reload' })))))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== version).map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.search = ''
  if (!shell.includes(url.href)) return
  event.respondWith(caches.open(version).then(async cache =>
    (await cache.match(url.href)) || fetch(request)))
})
