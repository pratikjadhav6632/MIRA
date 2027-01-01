const express = require("express");
const router = express.Router();

// Import route modules
const authRoutes = require("./authRoutes");
const spaceRoutes = require("./spaceRoutes");
const goalRoutes = require("./goalRoutes");
const decisionRoutes = require("./decisionRoutes");
const dashboardRoutes = require("./dashboardRoutes");
const memoryRoutes = require("./memoryRoutes");
const chatRoutes = require("./chatRoutes");
const reflectionRoutes = require("./reflectionRoutes");
const documentRoutes = require("./documentRoutes");
const reminderRoutes = require("./reminderRoutes");
const calendarRoutes = require("./calendarRoutes");

// Basic health check route
router.get("/health", (req, res) => {
  res.status(200).json({ status: "success", message: "Server is healthy!" });
});

// Mount routes
router.use("/auth", authRoutes);
router.use("/spaces", spaceRoutes);
router.use("/goals", goalRoutes);
router.use("/decisions", decisionRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/memories", memoryRoutes);
router.use("/chat", chatRoutes);
router.use("/reflections", reflectionRoutes);
router.use("/documents", documentRoutes);
router.use("/reminders", reminderRoutes);
router.use("/calendar", calendarRoutes);

module.exports = router;
