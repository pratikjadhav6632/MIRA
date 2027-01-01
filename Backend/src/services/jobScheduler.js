const Reminder = require("../models/Reminder");
const { sendPushNotification } = require("./notificationService");

// Map of active in-memory exact-time timers: reminderId -> Timeout
const activeTimers = new Map();

/**
 * Execute a reminder job when its exact target timestamp is reached
 */
const executeReminderJob = async (reminderId) => {
  try {
    // Clear timer from memory map
    if (activeTimers.has(reminderId.toString())) {
      clearTimeout(activeTimers.get(reminderId.toString()));
      activeTimers.delete(reminderId.toString());
    }

    const reminder = await Reminder.findById(reminderId);
    if (!reminder) {
      console.log(`⚠️ Reminder ${reminderId} not found. Skipping execution.`);
      return;
    }

    if (reminder.status === "cancelled" || reminder.status === "completed") {
      console.log(`ℹ️ Reminder ${reminderId} is ${reminder.status}. Skipping.`);
      return;
    }

    console.log(`⏰ Executing scheduled reminder: "${reminder.title}" (Due: ${reminder.dueAt})`);

    // Dispatch FCM Web Push Notification
    await sendPushNotification(reminder.userId, {
      title: `⏰ Reminder: ${reminder.title}`,
      body: reminder.description || "You have a scheduled reminder right now.",
      data: {
        reminderId: reminder._id.toString(),
        dueAt: reminder.dueAt.toISOString(),
        type: "REMINDER",
      },
      url: "/app/dashboard",
    });

    // Mark as sent
    reminder.status = "sent";
    reminder.sentAt = new Date();
    await reminder.save();

    console.log(`✅ Reminder "${reminder.title}" executed & marked sent at ${reminder.sentAt}`);
  } catch (error) {
    console.error(`❌ Error executing reminder job for ${reminderId}:`, error);
  }
};

/**
 * Schedule an exact-time delayed execution for a reminder
 */
const scheduleReminderJob = async (reminder) => {
  const reminderId = reminder._id.toString();

  // Cancel any existing timer for this reminder
  if (activeTimers.has(reminderId)) {
    clearTimeout(activeTimers.get(reminderId));
    activeTimers.delete(reminderId);
  }

  const delayMs = new Date(reminder.dueAt).getTime() - Date.now();

  if (delayMs <= 0) {
    // Due right now
    await executeReminderJob(reminder._id);
    return;
  }

  // Maximum setTimeout delay in Node.js is 2147483647 ms (~24.8 days)
  if (delayMs < 2147483647) {
    const timer = setTimeout(() => {
      executeReminderJob(reminder._id);
    }, delayMs);

    activeTimers.set(reminderId, timer);
    console.log(`📅 Exact-time job armed for "${reminder.title}" in ${(delayMs / 1000).toFixed(1)}s (at ${new Date(reminder.dueAt).toLocaleTimeString()})`);
  }
};

/**
 * Cancel a scheduled reminder timer
 */
const cancelReminderJob = async (reminder) => {
  const reminderId = reminder._id.toString();
  if (activeTimers.has(reminderId)) {
    clearTimeout(activeTimers.get(reminderId));
    activeTimers.delete(reminderId);
    console.log(`🗑️ Cancelled timer for reminder ${reminderId}`);
  }
};

/**
 * Sweeper that checks MongoDB periodically for any pending reminders that are due
 * (Guarantees execution even across server reboots, restarts, or multi-day schedules)
 */
const sweepPendingReminders = async () => {
  try {
    const now = new Date();
    const overdueReminders = await Reminder.find({
      status: "pending",
      dueAt: { $lte: now },
    });

    for (const rem of overdueReminders) {
      await executeReminderJob(rem._id);
    }

    // Also arm timers for any upcoming reminders in the next 24 hours that don't have timers
    const upcoming = await Reminder.find({
      status: "pending",
      dueAt: { $gt: now, $lte: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    });

    for (const rem of upcoming) {
      if (!activeTimers.has(rem._id.toString())) {
        scheduleReminderJob(rem);
      }
    }
  } catch (error) {
    console.error("❌ Error in scheduler sweeper:", error);
  }
};

/**
 * Initialize and start the job scheduler engine
 */
const startScheduler = async () => {
  console.log("🚀 Initializing Exact-Time MongoDB Persistent Job Scheduler...");
  
  // Initial sweep and arming of pending jobs on startup
  await sweepPendingReminders();

  // Polling fallback every 15 seconds to ensure zero lost jobs
  setInterval(sweepPendingReminders, 15000);

  console.log("✅ Exact-Time Job Scheduler is running with 15s persistent sweep cycle.");
};

module.exports = {
  startScheduler,
  scheduleReminderJob,
  cancelReminderJob,
  executeReminderJob,
};
