// Keeps Color Pipes working offline. Bump VERSION whenever you upload new files.
const VERSION = "color-pipes-v11";
const PREFIX = "color-pipes-v"; // all games share one site, so only clear this game's own old copies
const FILES = ["./", "index.html", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "puzzles.js", "levels.js"];

// Moving to www.kimzeegames.com: a copy installed from the old github.io address deletes its offline copy and
// steps aside, so the game loads from the web, where GitHub forwards it to the new address.
const MOVED = self.location.hostname.endsWith("github.io");

self.addEventListener("install", e => {
  if (MOVED) { e.waitUntil(self.skipWaiting()); return; }
  // cache: "reload" makes sure we save fresh copies from GitHub, not the iPad's short-term copies
  e.waitUntil(
    caches.open(VERSION)
      .then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  if (MOVED) {
    e.waitUntil(caches.keys().then(keys => Promise.all(keys.map(k => caches.delete(k))))
      .then(() => self.registration.unregister())
      .then(() => self.clients.matchAll({ type: "window" }))
      .then(windows => windows.forEach(w => w.navigate(w.url))));
    return;
  }
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION && k.startsWith(PREFIX)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Use the saved copy first (works offline), and refresh it in the background when online.
self.addEventListener("fetch", e => {
  if (MOVED) return;
  if (e.request.method !== "GET") return;
  // the test page always loads straight from the web, so new test levels show up on the first open
  if (/\/lab(-levels\.js|\.html)/.test(new URL(e.request.url).pathname)) {
    e.respondWith(fetch(e.request, { cache: "no-store" }).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(
    caches.open(VERSION).then(cache =>
      cache.match(e.request).then(cached => {
        const fresh = fetch(e.request, { cache: "no-cache" }).then(res => {
          if (res.ok) cache.put(e.request, res.clone());
          return res;
        }).catch(() => cached);
        return cached || fresh;
      })
    )
  );
});
