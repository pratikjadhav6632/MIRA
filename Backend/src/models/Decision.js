const mongoose = require("mongoose");

const decisionSchema = new mongoose.Schema(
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
      required: [true, "Please add a decision title"],
      trim: true,
    },
    decision: {
      type: String,
      required: [true, "Please state the decision made"],
    },
    reasoning: {
      type: String,
    },
    context: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Decision", decisionSchema);
