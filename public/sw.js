/* Minimal PWA Service Worker for Dungeon Sweeper (Hito 8B)
 * - Never intercepts Socket.io, WebSockets, cross-origin requests, or non-GET calls.
 * - Uses network-first strategy so deployments and updates take effect immediately.
 */
const CACHE_NAME = 'dungeon-sweeper-v0.14.16';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Never interfere with cross-origin traffic, Socket.io, API/health endpoints, or dev HMR
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/socket.io') ||
    url.pathname.startsWith('/health') ||
    url.pathname.startsWith('/@vite') ||
    url.pathname.startsWith('/src/')
  ) {
    return;
  }

  // Network-first with static cache fallback for offline resilience
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          void caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => caches.match(request)),
  );
});
