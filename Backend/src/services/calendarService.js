const { google } = require("googleapis");
const { createOAuth2Client } = require("../config/googleAuth");
const User = require("../models/User");
const Reminder = require("../models/Reminder");
const { scheduleReminderJob } = require("./jobScheduler");

/**
 * Get an authenticated Google Calendar API instance for a user
 * Automatically manages token refreshing and persistence
 */
const getAuthenticatedClient = async (userId) => {
  const user = await User.findById(userId);
  if (!user || !user.googleCalendar || !user.googleCalendar.connected) {
    throw new Error("Google Calendar is not connected for this user.");
  }

  const { accessToken, refreshToken, expiryDate } = user.googleCalendar;
  const oAuth2Client = createOAuth2Client();

  oAuth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
    expiry_date: expiryDate,
  });

  // Listen for automatic token refreshes and persist new tokens
  oAuth2Client.on("tokens", async (newTokens) => {
    try {
      const updateData = {
        "googleCalendar.accessToken": newTokens.access_token,
        "googleCalendar.updatedAt": new Date(),
      };
      if (newTokens.refresh_token) {
        updateData["googleCalendar.refreshToken"] = newTokens.refresh_token;
      }
      if (newTokens.expiry_date) {
        updateData["googleCalendar.expiryDate"] = newTokens.expiry_date;
      }

      await User.findByIdAndUpdate(userId, { $set: updateData });
      console.log(`🔄 Refreshed & updated Google Calendar tokens for user ${userId}`);
    } catch (err) {
      console.error("Error saving refreshed tokens:", err);
    }
  });

  return {
    calendar: google.calendar({ version: "v3", auth: oAuth2Client }),
    oauth2: google.oauth2({ version: "v2", auth: oAuth2Client }),
    oAuth2Client,
  };
};

/**
 * Handle OAuth2 callback from Google Consent screen
 */
const handleOAuthCallback = async (code, stateUserId) => {
  if (!code || !stateUserId) {
    throw new Error("Missing authorization code or state.");
  }

  const oAuth2Client = createOAuth2Client();
  const { tokens } = await oAuth2Client.getToken(code);
  oAuth2Client.setCredentials(tokens);

  // Fetch connected Google account email
  let calendarEmail = null;
  try {
    const oauth2 = google.oauth2({ version: "v2", auth: oAuth2Client });
    const userInfo = await oauth2.userinfo.get();
    calendarEmail = userInfo.data.email || null;
  } catch (err) {
    console.warn("Could not retrieve Google profile email:", err.message);
  }

  const user = await User.findById(stateUserId);
  if (!user) {
    throw new Error("User associated with state not found.");
  }

  user.googleCalendar = {
    connected: true,
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token || user.googleCalendar?.refreshToken,
    expiryDate: tokens.expiry_date,
    calendarEmail: calendarEmail || user.email,
    syncEnabled: true,
    updatedAt: new Date(),
  };

  await user.save();
  console.log(`✅ Google Calendar connected successfully for user ${user.email} (${calendarEmail})`);

  return user;
};

/**
 * List upcoming events from the user's primary Google Calendar
 */
const listUpcomingEvents = async (userId, { timeMin = new Date().toISOString(), maxResults = 15 } = {}) => {
  const { calendar } = await getAuthenticatedClient(userId);

  const response = await calendar.events.list({
    calendarId: "primary",
    timeMin: timeMin,
    maxResults: maxResults,
    singleEvents: true,
    orderBy: "startTime",
  });

  const rawEvents = response.data.items || [];

  return rawEvents.map((evt) => {
    const start = evt.start.dateTime || evt.start.date;
    const end = evt.end.dateTime || evt.end.date;

    return {
      id: evt.id,
      title: evt.summary || "Untitled Meeting",
      description: evt.description || "",
      start: start,
      end: end,
      location: evt.location || "",
      hangoutLink: evt.hangoutLink || null, // Google Meet link
      htmlLink: evt.htmlLink || null,
      status: evt.status || "confirmed",
      attendees: evt.attendees ? evt.attendees.map((a) => ({ email: a.email, responseStatus: a.responseStatus })) : [],
      creator: evt.creator ? evt.creator.email : null,
      source: "google_calendar",
    };
  });
};

/**
 * Create a new event on Google Calendar and automatically arm a MIRA reminder
 */
const createCalendarEvent = async (userId, { summary, description, startDateTime, endDateTime, attendees = [], location = "" }) => {
  const { calendar } = await getAuthenticatedClient(userId);

  const start = new Date(startDateTime);
  // Default end time to 30 minutes after start if not provided
  const end = endDateTime ? new Date(endDateTime) : new Date(start.getTime() + 30 * 60000);

  const eventPayload = {
    summary: summary || "Scheduled Meeting",
    description: description || "Scheduled via MIRA AI Assistant",
    start: {
      dateTime: start.toISOString(),
    },
    end: {
      dateTime: end.toISOString(),
    },
    location: location || "",
    conferenceData: {
      createRequest: {
        requestId: `mira-${Date.now()}`,
        conferenceSolutionKey: { type: "hangoutsMeet" },
      },
    },
  };

  if (attendees && Array.isArray(attendees) && attendees.length > 0) {
    const validAttendees = attendees
      .map((att) => (typeof att === "string" ? att.trim() : att?.email?.trim()))
      .filter((email) => email && /^\S+@\S+\.\S+$/.test(email))
      .map((email) => ({ email }));

    if (validAttendees.length > 0) {
      eventPayload.attendees = validAttendees;
    }
  }

  const response = await calendar.events.insert({
    calendarId: "primary",
    resource: eventPayload,
    conferenceDataVersion: 1, // Requests Google Meet link generation
    sendUpdates: "all",
  });

  const createdEvent = response.data;
  console.log(`📅 Google Calendar event created: "${summary}" (${createdEvent.htmlLink})`);

  // Also create an exact-time MIRA reminder for this meeting (scheduled 10 minutes prior)
  try {
    const reminderDueAt = new Date(start.getTime() - 10 * 60000); // 10 mins before
    const isFutureReminder = reminderDueAt.getTime() > Date.now();

    const reminder = await Reminder.create({
      userId,
      title: `Upcoming Meeting: ${summary}`,
      description: `Starts in 10 mins at ${start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}. ${createdEvent.hangoutLink ? `Join Meet: ${createdEvent.hangoutLink}` : ""}`,
      dueAt: isFutureReminder ? reminderDueAt : start,
      priority: "high",
      status: "pending",
      category: "meeting",
    });

    await scheduleReminderJob(reminder);
    console.log(`⏰ MIRA Reminder created & armed for calendar event: "${summary}"`);
  } catch (remErr) {
    console.warn("Could not create linked MIRA reminder for calendar event:", remErr.message);
  }

  return {
    id: createdEvent.id,
    title: createdEvent.summary,
    description: createdEvent.description,
    start: createdEvent.start.dateTime || createdEvent.start.date,
    end: createdEvent.end.dateTime || createdEvent.end.date,
    hangoutLink: createdEvent.hangoutLink || null,
    htmlLink: createdEvent.htmlLink,
    status: createdEvent.status,
  };
};

/**
 * Update an existing event on Google Calendar and update linked MIRA reminder
 */
const updateCalendarEvent = async (userId, eventId, { summary, description, startDateTime, endDateTime, attendees = [], location = "" }) => {
  const { calendar } = await getAuthenticatedClient(userId);

  // Fetch current event to preserve existing fields if not modified
  const existing = await calendar.events.get({
    calendarId: "primary",
    eventId: eventId,
  });

  const curData = existing.data;
  const start = startDateTime ? new Date(startDateTime) : new Date(curData.start?.dateTime || curData.start?.date);
  const end = endDateTime ? new Date(endDateTime) : new Date(curData.end?.dateTime || curData.end?.date || (start.getTime() + 30 * 60000));

  const eventPayload = {
    ...curData,
    summary: summary !== undefined ? summary : curData.summary,
    description: description !== undefined ? description : curData.description,
    location: location !== undefined ? location : curData.location,
    start: {
      dateTime: start.toISOString(),
    },
    end: {
      dateTime: end.toISOString(),
    },
  };

  if (attendees && Array.isArray(attendees)) {
    const validAttendees = attendees
      .map((att) => (typeof att === "string" ? att.trim() : att?.email?.trim()))
      .filter((email) => email && /^\S+@\S+\.\S+$/.test(email))
      .map((email) => ({ email }));

    eventPayload.attendees = validAttendees;
  }

  const response = await calendar.events.update({
    calendarId: "primary",
    eventId: eventId,
    resource: eventPayload,
    sendUpdates: "all",
  });

  const updatedEvent = response.data;
  console.log(`📝 Updated Google Calendar event: "${updatedEvent.summary}" (${eventId})`);

  return {
    id: updatedEvent.id,
    title: updatedEvent.summary,
    description: updatedEvent.description,
    start: updatedEvent.start.dateTime || updatedEvent.start.date,
    end: updatedEvent.end.dateTime || updatedEvent.end.date,
    location: updatedEvent.location || "",
    hangoutLink: updatedEvent.hangoutLink || null,
    htmlLink: updatedEvent.htmlLink,
    status: updatedEvent.status,
    attendees: updatedEvent.attendees ? updatedEvent.attendees.map((a) => ({ email: a.email, responseStatus: a.responseStatus })) : [],
  };
};

/**
 * Delete / Cancel an event from Google Calendar
 */
const deleteCalendarEvent = async (userId, eventId) => {
  const { calendar } = await getAuthenticatedClient(userId);

  await calendar.events.delete({
    calendarId: "primary",
    eventId: eventId,
    sendUpdates: "all",
  });

  console.log(`🗑️ Deleted Google Calendar event ${eventId} for user ${userId}`);
  return { success: true, eventId };
};

/**
 * Disconnect Google Calendar
 */
const disconnectCalendar = async (userId) => {
  const user = await User.findById(userId);
  if (user) {
    user.googleCalendar = {
      connected: false,
      accessToken: null,
      refreshToken: null,
      expiryDate: null,
      calendarEmail: null,
      syncEnabled: false,
      updatedAt: new Date(),
    };
    await user.save();
    console.log(`🔌 Disconnected Google Calendar for user ${user.email}`);
  }
  return { success: true };
};

module.exports = {
  getAuthenticatedClient,
  handleOAuthCallback,
  listUpcomingEvents,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
  disconnectCalendar,
};
