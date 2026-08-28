const mongoose = require("mongoose");

const memorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    spaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Space", // Optional, can be a general memory
    },
    content: {
      type: String,
      required: [true, "Memory content is required"],
    },
    type: {
      type: String,
      enum: ["Note", "Decision", "Goal", "VoiceJournal", "DocumentChunk"],
      default: "Note",
    },
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
    },
    vectorId: {
      type: String,
      required: true,
      unique: true,
    },
    importanceScore: {
      type: Number,
      default: 5,
      min: 1,
      max: 10,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Memory", memorySchema);
