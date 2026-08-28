const cron = require("node-cron");
const User = require("../models/User");
const Memory = require("../models/Memory");
const Reflection = require("../models/Reflection");
const openaiService = require("../services/openaiService");

const startReflectionJobs = () => {
  // Run every Sunday at midnight (0 0 * * 0)
  cron.schedule("0 0 * * 0", async () => {
    console.log("Running weekly reflection job for all users...");
    
    try {
      // 1. Fetch users who have memory enabled
      const users = await User.find({ memoryEnabled: true });
      
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      for (const user of users) {
        // 2. Fetch recent memories
        const recentMemories = await Memory.find({
          userId: user._id,
          createdAt: { $gte: sevenDaysAgo }
        }).sort({ createdAt: 1 });
        
        if (!recentMemories || recentMemories.length < 3) {
          // Skip if not enough data to form a meaningful reflection
          continue; 
        }

        // 3. Generate insight
        console.log(`Generating reflection for user: ${user.email}`);
        const insightsMarkdown = await openaiService.generateReflection(recentMemories, "Weekly");
        
        if (insightsMarkdown) {
          // 4. Save to DB
          await Reflection.create({
            userId: user._id,
            period: "Weekly",
            insights: insightsMarkdown
          });
        }
      }
      
      console.log("Weekly reflection job completed.");
    } catch (error) {
      console.error("Error in weekly reflection job:", error.message);
    }
  });
};

module.exports = { startReflectionJobs };
