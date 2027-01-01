const Reminder = require("../models/Reminder");
const User = require("../models/User");
const { scheduleReminderJob, cancelReminderJob } = require("../services/jobScheduler");
const { sendPushNotification } = require("../services/notificationService");

/**
 * @desc    Create a new scheduled reminder
 * @route   POST /api/reminders
 * @access  Private
 */
const createReminder = async (req, res) => {
  try {
    const { title, description, dueAt, priority, category } = req.body;

    if (!title || !dueAt) {
      return res.status(400).json({ success: false, message: "Title and due date are required." });
    }

    const dueDate = new Date(dueAt);
    if (isNaN(dueDate.getTime())) {
      return res.status(400).json({ success: false, message: "Invalid due date format." });
    }

    const reminder = await Reminder.create({
      userId: req.user._id,
      title: title.trim(),
      description: description ? description.trim() : "",
      dueAt: dueDate,
      priority: priority || "medium",
      category: category || "General",
      status: "pending",
    });

    // Schedule exact delayed job if in the future
    if (dueDate.getTime() > Date.now()) {
      await scheduleReminderJob(reminder);
    } else {
      // Due immediately or in past, trigger notification directly
      reminder.status = "sent";
      reminder.sentAt = new Date();
      await reminder.save();

      sendPushNotification(req.user._id, {
        title: `⏰ Reminder: ${reminder.title}`,
        body: reminder.description || "Reminder due now.",
        data: { reminderId: reminder._id.toString(), type: "REMINDER" },
      });
    }

    return res.status(201).json({
      success: true,
      message: "Reminder created and scheduled successfully",
      data: reminder,
    });
  } catch (error) {
    console.error("❌ Error in createReminder:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get all reminders for current user
 * @route   GET /api/reminders
 * @access  Private
 */
const getReminders = async (req, res) => {
  try {
    const { status } = req.query;
    const query = { userId: req.user._id };

    if (status) {
      query.status = status;
    }

    const reminders = await Reminder.find(query).sort({ dueAt: 1 });

    return res.status(200).json({
      success: true,
      count: reminders.length,
      data: reminders,
    });
  } catch (error) {
    console.error("❌ Error in getReminders:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Update a reminder
 * @route   PUT /api/reminders/:id
 * @access  Private
 */
const updateReminder = async (req, res) => {
  try {
    const reminder = await Reminder.findOne({ _id: req.params.id, userId: req.user._id });

    if (!reminder) {
      return res.status(404).json({ success: false, message: "Reminder not found." });
    }

    const { title, description, dueAt, priority, status, category } = req.body;

    // Cancel old scheduled job first
    await cancelReminderJob(reminder);

    if (title) reminder.title = title.trim();
    if (description !== undefined) reminder.description = description.trim();
    if (priority) reminder.priority = priority;
    if (category) reminder.category = category;

    if (dueAt) {
      const newDueDate = new Date(dueAt);
      if (!isNaN(newDueDate.getTime())) {
        reminder.dueAt = newDueDate;
      }
    }

    if (status) {
      reminder.status = status;
    }

    await reminder.save();

    // Re-schedule if pending and in the future
    if (reminder.status === "pending" && reminder.dueAt.getTime() > Date.now()) {
      await scheduleReminderJob(reminder);
    }

    return res.status(200).json({
      success: true,
      message: "Reminder updated successfully",
      data: reminder,
    });
  } catch (error) {
    console.error("❌ Error in updateReminder:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Delete a reminder
 * @route   DELETE /api/reminders/:id
 * @access  Private
 */
const deleteReminder = async (req, res) => {
  try {
    const reminder = await Reminder.findOne({ _id: req.params.id, userId: req.user._id });

    if (!reminder) {
      return res.status(404).json({ success: false, message: "Reminder not found." });
    }

    // Cancel scheduled job from Agenda
    await cancelReminderJob(reminder);

    await reminder.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Reminder deleted successfully",
    });
  } catch (error) {
    console.error("❌ Error in deleteReminder:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Save/Register FCM Device Token for current user
 * @route   POST /api/reminders/fcm-token
 * @access  Private
 */
const saveFcmToken = async (req, res) => {
  try {
    const { token, device } = req.body;

    if (!token) {
      return res.status(400).json({ success: false, message: "FCM token is required." });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    if (!user.fcmTokens) {
      user.fcmTokens = [];
    }

    const existingIndex = user.fcmTokens.findIndex((t) => t.token === token);
    if (existingIndex > -1) {
      user.fcmTokens[existingIndex].updatedAt = new Date();
      user.fcmTokens[existingIndex].device = device || "web";
    } else {
      user.fcmTokens.push({
        token,
        device: device || "web",
        updatedAt: new Date(),
      });
    }

    await user.save();
    console.log(`📱 FCM Device Token registered for user ${user.email} (${device || "web"})`);

    return res.status(200).json({
      success: true,
      message: "FCM device token registered successfully.",
    });
  } catch (error) {
    console.error("❌ Error in saveFcmToken:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Remove FCM Device Token on logout
 * @route   DELETE /api/reminders/fcm-token
 * @access  Private
 */
const removeFcmToken = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ success: false, message: "Token is required." });
    }

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { fcmTokens: { token } },
    });

    return res.status(200).json({
      success: true,
      message: "FCM token removed successfully.",
    });
  } catch (error) {
    console.error("❌ Error in removeFcmToken:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Send immediate test push notification
 * @route   POST /api/reminders/test-push
 * @access  Private
 */
const testPushNotification = async (req, res) => {
  try {
    const result = await sendPushNotification(req.user._id, {
      title: "🔔 MIRA Push Notification Test",
      body: "Your FCM Push Notifications are working perfectly on this device!",
      data: { type: "TEST" },
      url: "/app/dashboard",
    });

    if (result.reason === "NO_TOKENS" || result.reason === "NO_VALID_TOKENS") {
      return res.status(200).json({
        success: false,
        message: "No device token registered. Click 'Enable' on the top banner or allow browser notifications.",
        details: result,
      });
    }

    return res.status(200).json({
      success: result.success,
      details: result,
      message: result.success ? "Notification dispatched successfully!" : "Could not deliver push to device.",
    });
  } catch (error) {
    console.error("❌ Error in testPushNotification:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createReminder,
  getReminders,
  updateReminder,
  deleteReminder,
  saveFcmToken,
  removeFcmToken,
  testPushNotification,
};
