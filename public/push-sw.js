/* Deprecated: IPC W9 folds push into the Vite PWA service worker (sw.js).
   Kept as a no-op redirect helper for any lingering /push-sw.js registrations. */
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      try {
        await self.registration.unregister();
      } catch (_) {
        /* ignore */
      }
    })(),
  );
});
