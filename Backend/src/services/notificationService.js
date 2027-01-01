const { firebaseApp, messaging } = require("../config/firebaseAdmin");
const User = require("../models/User");

/**
 * Send FCM Web Push Notification to a user across all their registered devices
 * @param {string} userId - MongoDB User ID
 * @param {object} payload - Notification payload { title, body, data, icon, url }
 */
const sendPushNotification = async (userId, { title, body, data = {}, icon = "/Logo.png", url = "/app/dashboard" }) => {
  try {
    if (!firebaseApp || !messaging) {
      console.warn("⚠️ Firebase Admin messaging not initialized. Skipping push notification.");
      return { success: false, reason: "FIREBASE_NOT_INITIALIZED" };
    }

    const user = await User.findById(userId);
    if (!user || !user.fcmTokens || user.fcmTokens.length === 0) {
      console.log(`ℹ️ User ${userId} has no registered FCM tokens.`);
      return { success: false, reason: "NO_TOKENS" };
    }

    const tokens = user.fcmTokens.map((t) => t.token).filter(Boolean);
    if (tokens.length === 0) {
      return { success: false, reason: "NO_VALID_TOKENS" };
    }

    const message = {
      tokens,
      notification: {
        title: title || "MIRA Reminder",
        body: body || "You have an upcoming reminder.",
      },
      webpush: {
        notification: {
          icon: icon || "/Logo.png",
          badge: "/Logo.png",
          vibrate: [200, 100, 200],
          requireInteraction: true,
        },
        fcmOptions: {
          link: url || "/app/dashboard",
        },
      },
      data: {
        ...data,
        url: url || "/app/dashboard",
        timestamp: Date.now().toString(),
      },
    };

    const response = await messaging.sendEachForMulticast(message);
    console.log(`🔔 FCM Notification sent: ${response.successCount} successful, ${response.failureCount} failed.`);

    // Clean up stale or unregistered tokens
    if (response.failureCount > 0) {
      const failedTokens = [];
      response.responses.forEach((resp, idx) => {
        if (!resp.success) {
          const error = resp.error;
          if (
            error?.code === "messaging/registration-token-not-registered" ||
            error?.code === "messaging/invalid-registration-token" ||
            error?.code === "messaging/invalid-argument"
          ) {
            failedTokens.push(tokens[idx]);
          }
        }
      });

      if (failedTokens.length > 0) {
        await User.findByIdAndUpdate(userId, {
          $pull: { fcmTokens: { token: { $in: failedTokens } } },
        });
        console.log(`🧹 Cleaned up ${failedTokens.length} expired FCM tokens for user ${userId}.`);
      }
    }

    return {
      success: response.successCount > 0,
      successCount: response.successCount,
      failureCount: response.failureCount,
    };
  } catch (error) {
    console.error("❌ Error sending push notification:", error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendPushNotification,
};
