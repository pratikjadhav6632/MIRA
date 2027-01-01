const { getAuthUrl } = require("../config/googleAuth");
const {
  handleOAuthCallback,
  listUpcomingEvents,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
  disconnectCalendar,
} = require("../services/calendarService");
const User = require("../models/User");

/**
 * @desc    Get Google OAuth2 Authorization URL
 * @route   GET /api/calendar/auth-url
 * @access  Private
 */
const getCalendarAuthUrl = async (req, res, next) => {
  try {
    const authUrl = getAuthUrl(req.user._id);
    res.status(200).json({
      success: true,
      authUrl,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Handle Google OAuth2 Callback from Consent Screen
 * @route   GET /api/calendar/callback
 * @access  Public (State param contains userId)
 */
const oauthCallback = async (req, res, next) => {
  try {
    const { code, state, error } = req.query;

    if (error) {
      console.warn("Google OAuth callback error:", error);
      return res.redirect("http://localhost:5173/app/reminders?calendar_error=" + encodeURIComponent(error));
    }

    if (!code || !state) {
      return res.redirect("http://localhost:5173/app/reminders?calendar_error=missing_code");
    }

    await handleOAuthCallback(code, state);

    // Redirect user back to Reminders screen with success flag
    return res.redirect("http://localhost:5173/app/reminders?calendar=connected");
  } catch (error) {
    console.error("OAuth callback processing error:", error);
    return res.redirect("http://localhost:5173/app/reminders?calendar_error=" + encodeURIComponent(error.message));
  }
};

/**
 * @desc    Get Google Calendar Connection Status
 * @route   GET /api/calendar/status
 * @access  Private
 */
const getCalendarStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const gCal = user?.googleCalendar || {};

    res.status(200).json({
      success: true,
      connected: !!gCal.connected,
      calendarEmail: gCal.calendarEmail || null,
      syncEnabled: gCal.syncEnabled ?? false,
      updatedAt: gCal.updatedAt || null,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get list of upcoming events from connected Google Calendar
 * @route   GET /api/calendar/events
 * @access  Private
 */
const getEvents = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user?.googleCalendar?.connected) {
      return res.status(200).json({
        success: true,
        connected: false,
        events: [],
      });
    }

    const { timeMin, maxResults } = req.query;
    const events = await listUpcomingEvents(req.user._id, {
      timeMin: timeMin || new Date().toISOString(),
      maxResults: maxResults ? parseInt(maxResults, 10) : 20,
    });

    res.status(200).json({
      success: true,
      connected: true,
      events,
    });
  } catch (error) {
    console.error("Error retrieving calendar events:", error.message);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch Google Calendar events.",
    });
  }
};

/**
 * @desc    Create a new event in Google Calendar
 * @route   POST /api/calendar/events
 * @access  Private
 */
const createEvent = async (req, res, next) => {
  try {
    const { summary, description, startDateTime, endDateTime, attendees, location } = req.body;

    if (!summary || !startDateTime) {
      return res.status(400).json({
        success: false,
        message: "Event summary and startDateTime are required.",
      });
    }

    const event = await createCalendarEvent(req.user._id, {
      summary,
      description,
      startDateTime,
      endDateTime,
      attendees,
      location,
    });

    res.status(201).json({
      success: true,
      event,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an event in Google Calendar
 * @route   PUT /api/calendar/events/:id
 * @access  Private
 */
const updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { summary, description, startDateTime, endDateTime, attendees, location } = req.body;

    const event = await updateCalendarEvent(req.user._id, id, {
      summary,
      description,
      startDateTime,
      endDateTime,
      attendees,
      location,
    });

    res.status(200).json({
      success: true,
      event,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete an event from Google Calendar
 * @route   DELETE /api/calendar/events/:id
 * @access  Private
 */
const deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    await deleteCalendarEvent(req.user._id, id);

    res.status(200).json({
      success: true,
      message: "Event deleted from Google Calendar.",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Disconnect Google Calendar
 * @route   POST /api/calendar/disconnect
 * @access  Private
 */
const disconnect = async (req, res, next) => {
  try {
    await disconnectCalendar(req.user._id);
    res.status(200).json({
      success: true,
      message: "Google Calendar disconnected.",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCalendarAuthUrl,
  oauthCallback,
  getCalendarStatus,
  getEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  disconnect,
};
