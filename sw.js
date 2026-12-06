// Minimal service worker so phones can install Foodsters to the home screen.
// Always uses the network, so orders and menu are never stale.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
