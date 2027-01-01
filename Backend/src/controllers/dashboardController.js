const Conversation = require("../models/Conversation");
const Memory = require("../models/Memory");
const Reminder = require("../models/Reminder");
const User = require("../models/User");
const calendarService = require("../services/calendarService");

// @desc    Get dashboard overview tailored for Chat & Voice Intelligence
// @route   GET /api/dashboard/overview
// @access  Private
const getOverview = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Parallel queries for speed
    const [totalConversations, totalMemories, allMemories, recentConversations, scheduledReminders, userDoc] = await Promise.all([
      Conversation.countDocuments({ userId }),
      Memory.countDocuments({ userId }),
      Memory.find({ userId }).sort({ createdAt: -1 }).limit(40).lean(),
      Conversation.find({ userId }).sort({ updatedAt: -1 }).limit(5).select("title messages updatedAt createdAt").lean(),
      Reminder.find({ userId, status: "pending" }).sort({ dueAt: 1 }).limit(10).lean(),
      User.findById(userId).select("googleCalendar").lean()
    ]);

    // Extract upcoming meetings & scheduled events from Google Calendar + reminders + memories
    const upcomingMeetings = [];

    // Fetch Google Calendar events if connected
    if (userDoc?.googleCalendar?.connected) {
      try {
        const gcalEvents = await calendarService.listUpcomingEvents(userId, { maxResults: 5 });
        for (const evt of gcalEvents) {
          upcomingMeetings.push({
            _id: `gcal-${evt.id}`,
            title: evt.title,
            description: evt.description,
            type: "Google Calendar",
            dueAt: evt.start,
            hangoutLink: evt.hangoutLink,
            importanceScore: 10,
            createdAt: evt.start,
            source: "google_calendar",
          });
        }
      } catch (calErr) {
        console.warn("Dashboard Google Calendar fetch skipped:", calErr.message);
      }
    }
    
    // Add real scheduled reminders
    for (const rem of scheduledReminders) {
      upcomingMeetings.push({
        _id: rem._id,
        title: rem.title,
        description: rem.description,
        type: "Scheduled Reminder",
        dueAt: rem.dueAt,
        importanceScore: rem.priority === "high" ? 10 : rem.priority === "medium" ? 6 : 3,
        createdAt: rem.createdAt,
      });
    }

    const meetingKeywords = ["meeting", "demo", "call", "schedule", "appointment", "sync", "discussion", "catchup", "interview"];
    const generalMemories = [];

    for (const mem of allMemories) {
      const lower = mem.content.toLowerCase();
      const isMeeting = meetingKeywords.some(kw => lower.includes(kw));

      if (isMeeting) {
        upcomingMeetings.push({
          _id: mem._id,
          title: mem.content,
          type: mem.type || "Schedule",
          dueAt: mem.createdAt,
          importanceScore: mem.importanceScore || 5,
          createdAt: mem.createdAt,
        });
      } else {
        generalMemories.push(mem);
      }
    }

    // Calculate simulated token usage & compute credits
    const estimatedTokensUsed = (totalConversations * 1450) + (totalMemories * 620) + 12400;
    const tokenLimit = 200000;
    const tokenPercentage = Math.min(Math.round((estimatedTokensUsed / tokenLimit) * 100), 100);

    res.status(200).json({
      metrics: {
        totalConversations,
        totalMemories,
        upcomingEventsCount: upcomingMeetings.length,
        tokensUsed: estimatedTokensUsed,
        tokenLimit,
        tokenPercentage,
        planName: "Pro Tier"
      },
      upcomingMeetings: upcomingMeetings.slice(0, 6),
      recentInsights: generalMemories.slice(0, 6),
      recentConversations: recentConversations.map(c => ({
        _id: c._id,
        title: c.title || "Untitled Conversation",
        messageCount: c.messages ? c.messages.length : 0,
        updatedAt: c.updatedAt || c.createdAt
      }))
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOverview,
};
