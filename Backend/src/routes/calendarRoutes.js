const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const {
  getCalendarAuthUrl,
  oauthCallback,
  getCalendarStatus,
  getEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  disconnect,
} = require("../controllers/calendarController");

// Public OAuth callback (state contains userId)
router.get("/callback", oauthCallback);

// Protected routes
router.use(protect);

router.get("/auth-url", getCalendarAuthUrl);
router.get("/status", getCalendarStatus);
router.get("/events", getEvents);
router.post("/events", createEvent);
router.put("/events/:id", updateEvent);
router.delete("/events/:id", deleteEvent);
router.post("/disconnect", disconnect);

module.exports = router;
