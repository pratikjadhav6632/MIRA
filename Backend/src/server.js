require("dotenv").config();
const app = require("./app");
const connectDB = require("./config/db");
const { startReflectionJobs } = require("./jobs/reflectionJob");

// Connect to MongoDB
connectDB();

// Start reflection jobs
startReflectionJobs();

// Start Agenda Job Scheduler for exact-time reminders
const { startScheduler } = require("./services/jobScheduler");
startScheduler();

const http = require("http");
const { setupVoicePipeline } = require("./services/voicePipelineService");

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// Initialize WebSocket server for Voice Pipeline
setupVoicePipeline(server);

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
