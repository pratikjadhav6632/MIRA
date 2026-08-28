const mongoose = require("mongoose");

const reflectionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  period: {
    type: String,
    enum: ["Weekly", "Monthly", "On-Demand"],
    default: "On-Demand",
  },
  insights: {
    type: String, // Storing markdown formatted insights
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Reflection", reflectionSchema);
