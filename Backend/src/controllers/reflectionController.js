const Reflection = require("../models/Reflection");
const Memory = require("../models/Memory");
const openaiService = require("../services/openaiService");

// @desc    Get all reflections for user
// @route   GET /api/reflections
// @access  Private
const getReflections = async (req, res, next) => {
  try {
    const reflections = await Reflection.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10); // get last 10
      
    res.json(reflections);
  } catch (error) {
    next(error);
  }
};

// @desc    Manually generate a reflection
// @route   POST /api/reflections/generate
// @access  Private
const generateManualReflection = async (req, res, next) => {
  try {
    const userId = req.user._id;
    
    // 1. Fetch memories from the last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const recentMemories = await Memory.find({
      userId: userId,
      createdAt: { $gte: sevenDaysAgo }
    }).sort({ createdAt: 1 });
    
    if (!recentMemories || recentMemories.length === 0) {
      return res.status(400).json({ message: "Not enough data from the last 7 days to generate an insight." });
    }
    
    // 2. Generate insight using OpenAI
    const insightsMarkdown = await openaiService.generateReflection(recentMemories, "On-Demand");
    
    if (!insightsMarkdown) {
      return res.status(500).json({ message: "Failed to generate reflection." });
    }
    
    // 3. Save to DB
    const reflection = await Reflection.create({
      userId,
      period: "On-Demand",
      insights: insightsMarkdown
    });
    
    res.status(201).json(reflection);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getReflections,
  generateManualReflection
};
