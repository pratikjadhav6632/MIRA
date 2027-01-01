const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const {
  createReminder,
  getReminders,
  updateReminder,
  deleteReminder,
  saveFcmToken,
  removeFcmToken,
  testPushNotification,
} = require("../controllers/reminderController");

router.use(protect);

router.route("/")
  .get(getReminders)
  .post(createReminder);

router.route("/:id")
  .put(updateReminder)
  .delete(deleteReminder);

router.post("/fcm-token", saveFcmToken);
router.delete("/fcm-token", removeFcmToken);
router.post("/test-push", testPushNotification);

module.exports = router;
