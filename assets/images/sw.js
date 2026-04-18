// public/sw.js
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : { title: 'Увага!', body: 'Оновилися дані термінів.' };
  
  const options = {
    body: data.body,
    icon: '/logo192.png',
    badge: '/logo192.png', // іконка в рядку стану
    vibrate: [200, 100, 200],
    data: {
      url: '/' // куди переходити при кліку
    }
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Відкриття додатку при кліку на пуш
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow(event.notification.data.url)
  );
});