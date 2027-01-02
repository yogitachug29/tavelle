const CACHE_NAME = 'tavelle-v20';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/tavelle.png',
  './assets/tavelle.png?v=8',
  './assets/tavelle.png?v=9',
  './css/styles.css',
  './css/themes.css',
  './css/components.css',
  './css/responsive.css',
  './js/app.js',
  './js/config.js',
  './js/state.js',
  './js/utils/dates.js',
  './js/utils/helpers.js',
  './js/utils/validation.js',
  './js/database/db.js',
  './js/database/migrations.js',
  './js/database/backup.js',
  './js/components/navigation.js',
  './js/components/modals.js',
  './js/components/notifications.js',
  './js/components/shared.js',
  './js/components/imageCropper.js',
  './js/features/dashboard/dashboardView.js',
  './js/features/journal/journalView.js',
  './js/features/habits/habitStats.js',
  './js/features/habits/habitsView.js',
  './js/features/savings/savingsView.js',
  './js/features/memories/memoriesView.js',
  './js/features/calendar/calendarView.js',
  './js/features/monthly-recap/monthlyRecapView.js',
  './js/features/yearly-recap/yearlyRecapView.js',
  './js/features/goals/goalsView.js',
  './js/features/settings/settingsView.js',
  './js/features/todo/affirmationsService.js',
  './js/features/todo/todoView.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

self.addEventListener('push', (event) => {
  let data = {
    title: 'Tavelle · Diary Check-In',
    body: 'Take two quiet minutes for today’s chapter.',
    url: './'
  };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    if (event.data) data.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: './assets/tavelle.png?v=9',
      badge: './assets/tavelle.png?v=9',
      tag: 'tavelle-daily-reminder',
      renotify: true,
      data: { url: data.url || './' }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || './';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(targetUrl);
    })
  );
});