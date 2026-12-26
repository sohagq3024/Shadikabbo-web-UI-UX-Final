// Installable online app only: authenticated profiles and assignments are never cached.
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : '' };
  }

  const title = typeof payload.title === 'string' ? payload.title : 'Shadikabbo Website';
  const options = {
    body: typeof payload.body === 'string' ? payload.body : 'You have a new account update.',
    icon: '/pwa-192.png',
    badge: '/pwa-192.png',
    data: { url: typeof payload.url === 'string' ? payload.url : '/' },
    tag: 'shadikabbo-account-update',
    renotify: false,
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const requestedUrl = event.notification.data && typeof event.notification.data.url === 'string'
    ? event.notification.data.url
    : '/';
  const target = new URL(requestedUrl, self.location.origin);
  const safeTarget = target.origin === self.location.origin ? target.href : self.location.origin + '/';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
    const existing = clients.find((client) => client.url.startsWith(self.location.origin) && 'focus' in client);
    if (existing) {
      if ('navigate' in existing) void existing.navigate(safeTarget);
      return existing.focus();
    }
    return self.clients.openWindow(safeTarget);
  }));
});

self.addEventListener('fetch', () => {
  // Intentionally use the network; do not persist private CRM/API responses.
});
