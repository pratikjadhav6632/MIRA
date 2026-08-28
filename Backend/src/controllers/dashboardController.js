const Space = require("../models/Space");
const Goal = require("../models/Goal");
const Decision = require("../models/Decision");

// @desc    Get dashboard overview
// @route   GET /api/dashboard/overview
// @access  Private
const getOverview = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Run queries in parallel for speed
    const [spacesCount, totalGoals, completedGoals, recentDecisions] = await Promise.all([
      Space.countDocuments({ userId }),
      Goal.countDocuments({ userId }),
      Goal.countDocuments({ userId, isCompleted: true }),
      Decision.find({ userId }).sort({ createdAt: -1 }).limit(5).populate("spaceId", "name")
    ]);

    // Also get active spaces with their goal counts
    const spaces = await Space.find({ userId }).limit(5);
    
    res.status(200).json({
      metrics: {
        totalSpaces: spacesCount,
        totalGoals,
        completedGoals,
        activeGoals: totalGoals - completedGoals
      },
      recentSpaces: spaces,
      recentDecisions
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOverview,
};
