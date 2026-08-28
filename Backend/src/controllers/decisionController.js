const Decision = require("../models/Decision");

// @desc    Get all decisions for a space
// @route   GET /api/decisions
// @access  Private
const getDecisions = async (req, res, next) => {
  try {
    const { spaceId } = req.query;
    const query = { userId: req.user._id };
    
    if (spaceId) {
      query.spaceId = spaceId;
    }

    const decisions = await Decision.find(query).populate("spaceId", "name");
    res.status(200).json(decisions);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a decision
// @route   POST /api/decisions
// @access  Private
const createDecision = async (req, res, next) => {
  try {
    const { spaceId, title, decision, reasoning, context } = req.body;

    if (!spaceId || !title || !decision) {
      return res.status(400).json({ message: "Space ID, title, and decision are required" });
    }

    const newDecision = await Decision.create({
      userId: req.user._id,
      spaceId,
      title,
      decision,
      reasoning,
      context,
    });

    res.status(201).json(newDecision);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a decision
// @route   PUT /api/decisions/:id
// @access  Private
const updateDecision = async (req, res, next) => {
  try {
    const decision = await Decision.findById(req.params.id);

    if (!decision) {
      return res.status(404).json({ message: "Decision not found" });
    }

    if (decision.userId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "User not authorized" });
    }

    const updatedDecision = await Decision.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.status(200).json(updatedDecision);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a decision
// @route   DELETE /api/decisions/:id
// @access  Private
const deleteDecision = async (req, res, next) => {
  try {
    const decision = await Decision.findById(req.params.id);

    if (!decision) {
      return res.status(404).json({ message: "Decision not found" });
    }

    if (decision.userId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "User not authorized" });
    }

    await decision.remove();

    res.status(200).json({ id: req.params.id });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDecisions,
  createDecision,
  updateDecision,
  deleteDecision,
};
