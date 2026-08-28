const Goal = require("../models/Goal");

// @desc    Get all goals for a space (or all if spaceId not provided)
// @route   GET /api/goals
// @access  Private
const getGoals = async (req, res, next) => {
  try {
    const { spaceId } = req.query;
    const query = { userId: req.user._id };
    
    if (spaceId) {
      query.spaceId = spaceId;
    }

    const goals = await Goal.find(query).populate("spaceId", "name");
    res.status(200).json(goals);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a goal
// @route   POST /api/goals
// @access  Private
const createGoal = async (req, res, next) => {
  try {
    const { spaceId, title, description, milestones, deadline } = req.body;

    if (!spaceId || !title) {
      return res.status(400).json({ message: "Space ID and title are required" });
    }

    const goal = await Goal.create({
      userId: req.user._id,
      spaceId,
      title,
      description,
      milestones,
      deadline,
    });

    res.status(201).json(goal);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a goal
// @route   PUT /api/goals/:id
// @access  Private
const updateGoal = async (req, res, next) => {
  try {
    const goal = await Goal.findById(req.params.id);

    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }

    if (goal.userId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "User not authorized" });
    }

    const updatedGoal = await Goal.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.status(200).json(updatedGoal);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a goal
// @route   DELETE /api/goals/:id
// @access  Private
const deleteGoal = async (req, res, next) => {
  try {
    const goal = await Goal.findById(req.params.id);

    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }

    if (goal.userId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "User not authorized" });
    }

    await goal.remove();

    res.status(200).json({ id: req.params.id });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getGoals,
  createGoal,
  updateGoal,
  deleteGoal,
};
