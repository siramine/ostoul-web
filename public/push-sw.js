/* Minimal Web Push service worker (IPC W8). Not a PWA offline shell (W9). */
self.addEventListener('push', (event) => {
  let data = { title: 'Ostoul', body: '' };
  try {
    if (event.data) {
      data = { ...data, ...event.data.json() };
    }
  } catch (_) {
    data.body = event.data ? event.data.text() : '';
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Ostoul', {
      body: data.body || '',
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/'));
});
