const { initializeApp, cert, getApps } = require("firebase-admin/app");
const { getMessaging } = require("firebase-admin/messaging");
const path = require("path");
const fs = require("fs");

let firebaseApp = null;
let messaging = null;

try {
  const serviceAccountPath = path.join(__dirname, "mira-f48ca-b51c648839ea.json");

  if (fs.existsSync(serviceAccountPath)) {
    const serviceAccount = require(serviceAccountPath);

    if (getApps().length === 0) {
      firebaseApp = initializeApp({
        credential: cert(serviceAccount),
      });
    } else {
      firebaseApp = getApps()[0];
    }

    messaging = getMessaging(firebaseApp);
    console.log("✅ Firebase Admin SDK initialized successfully (FCM ready)");
  } else {
    console.warn("⚠️ Firebase service account key not found at:", serviceAccountPath);
  }
} catch (error) {
  console.error("❌ Failed to initialize Firebase Admin SDK:", error.message);
}

module.exports = { firebaseApp, messaging, getMessaging };


