const mongoose = require("mongoose");

const reminderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Reminder title is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    dueAt: {
      type: Date,
      required: [true, "Due date and time is required"],
      index: true,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["pending", "sent", "completed", "cancelled"],
      default: "pending",
      index: true,
    },
    agendaJobId: {
      type: String,
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    category: {
      type: String,
      default: "General",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for querying user pending reminders
reminderSchema.index({ userId: 1, status: 1, dueAt: 1 });

module.exports = mongoose.model("Reminder", reminderSchema);
