import { initializeApp } from "firebase/app";
import { getMessaging, getToken, onMessage, isSupported } from "firebase/messaging";
import axiosClient from "../api/axiosClient";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCdpmmmO3-3IZpmRr-8dn6nKTkE2gJBAnQ",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "mira-f48ca.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "mira-f48ca",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "mira-f48ca.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "311044864431",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:311044864431:web:8a5e130684866ebc4fd75a",
};

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY || "BNNF-35SrNZ_qr7iqVCSX7hrLSkpLgEQx4h7M77c49z6gv50hiPSR1uyfOzNh_bxEc3Y2BnIoWy1pxUE5YiLDo8";

let app = null;
let messaging = null;

try {
  app = initializeApp(firebaseConfig);
} catch (error) {
  console.error("Firebase initialization failed:", error);
}

/**
 * Request notification permissions and register FCM device token with backend
 */
export const requestNotificationPermissionAndGetToken = async () => {
  try {
    const supported = await isSupported();
    if (!supported) {
      console.warn("FCM Messaging is not supported in this browser environment.");
      return null;
    }

    if (!("Notification" in window)) {
      console.warn("This browser does not support desktop notifications.");
      return null;
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      console.log("Notification permission denied or dismissed.");
      return null;
    }

    if (!messaging && app) {
      messaging = getMessaging(app);
    }

    // Register service worker if not already registered
    let registration = null;
    if ("serviceWorker" in navigator) {
      registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
      await navigator.serviceWorker.ready;
      console.log("Service Worker registered & ready:", registration);
    }

    const tokenOptions = {
      vapidKey: VAPID_KEY,
    };
    if (registration) {
      tokenOptions.serviceWorkerRegistration = registration;
    }

    const currentToken = await getToken(messaging, tokenOptions);

    if (currentToken) {
      console.log("📱 FCM Device Token retrieved:", currentToken);
      // Sync token to MIRA backend
      await axiosClient.post("/reminders/fcm-token", {
        token: currentToken,
        device: "web",
      });
      return currentToken;
    } else {
      console.warn("No registration token available. Request permission to generate one.");
      return null;
    }
  } catch (error) {
    console.error("Error retrieving FCM Token:", error);
    return null;
  }
};

/**
 * Foreground message listener
 */
export const onForegroundMessage = (callback) => {
  if (!app) return () => {};
  try {
    if (!messaging) {
      messaging = getMessaging(app);
    }
    return onMessage(messaging, (payload) => {
      console.log("🔔 Foreground push notification received:", payload);
      if (callback) callback(payload);
    });
  } catch (error) {
    console.error("Failed to setup onForegroundMessage listener:", error);
    return () => {};
  }
};

export { app, messaging };
