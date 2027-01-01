/* eslint-disable no-undef */
importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js");

const firebaseConfig = {
  apiKey: "AIzaSyCdpmmmO3-3IZpmRr-8dn6nKTkE2gJBAnQ",
  authDomain: "mira-f48ca.firebaseapp.com",
  projectId: "mira-f48ca",
  storageBucket: "mira-f48ca.firebasestorage.app",
  messagingSenderId: "311044864431",
  appId: "1:311044864431:web:8a5e130684866ebc4fd75a",
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log("[firebase-messaging-sw.js] Received background push message:", payload);

  const notificationTitle = payload.notification?.title || payload.data?.title || "MIRA Reminder";
  const notificationOptions = {
    body: payload.notification?.body || payload.data?.body || "You have an upcoming reminder from MIRA.",
    icon: "/Logo.png",
    badge: "/Logo.png",
    vibrate: [200, 100, 200],
    data: payload.data || {},
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const urlToOpen = event.notification.data?.url || "/app/dashboard";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if ("focus" in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
