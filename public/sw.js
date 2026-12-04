// Energiskap Tjörn — service worker v1
// Monterad från mönstret i Familjeappen. Tre cache-lager: STATIC (hashade
// Next-filer), MEDIA (Supabase-storage), PAGE (stale-while-revalidate på
// navigationer).

const VERSION = "et-v1";
const STATIC = `${VERSION}-static`;
const MEDIA = `${VERSION}-media`;
const PAGE = `${VERSION}-page`;

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => !k.startsWith(VERSION))
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Static assets: cache-first (hashed filenames).
  if (url.pathname.startsWith("/_next/static/") || url.hostname.endsWith("gstatic.com")) {
    event.respondWith(cacheFirst(STATIC, req));
    return;
  }

  // Media from Supabase Storage.
  if (url.hostname.endsWith(".supabase.co") && url.pathname.includes("/storage/v1/")) {
    event.respondWith(cacheFirst(MEDIA, req, { trimTo: 300 }));
    return;
  }

  // Navigations: stale-while-revalidate.
  if (req.mode === "navigate") {
    event.respondWith(staleWhileRevalidate(PAGE, req));
    return;
  }
});

async function cacheFirst(cacheName, req, { trimTo } = {}) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  if (hit) return hit;
  try {
    const resp = await fetch(req);
    if (resp.ok) {
      cache.put(req, resp.clone());
      if (trimTo) trimCache(cache, trimTo);
    }
    return resp;
  } catch (e) {
    return hit || Response.error();
  }
}

async function staleWhileRevalidate(cacheName, req) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  const fetchPromise = fetch(req)
    .then((resp) => {
      // Never cache a redirected response for the original key (auth flips).
      if (resp.ok && !resp.redirected && resp.url === req.url) {
        cache.put(req, resp.clone());
      } else if (resp.redirected) {
        cache.delete(req);
      }
      return resp;
    })
    .catch(() => hit);
  return hit || fetchPromise;
}

async function trimCache(cache, max) {
  const keys = await cache.keys();
  if (keys.length <= max) return;
  for (let i = 0; i < keys.length - max; i++) {
    await cache.delete(keys[i]);
  }
}
