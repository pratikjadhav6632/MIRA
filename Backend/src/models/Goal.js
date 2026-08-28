const mongoose = require("mongoose");

const goalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    spaceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "Space",
    },
    title: {
      type: String,
      required: [true, "Please add a goal title"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    milestones: [
      {
        title: { type: String, required: true },
        completed: { type: Boolean, default: false },
      },
    ],
    progress: {
      type: Number,
      default: 0, // 0 to 100 percentage
      min: 0,
      max: 100,
    },
    deadline: {
      type: Date,
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Goal", goalSchema);
