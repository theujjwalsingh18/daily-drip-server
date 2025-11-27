import { OutfitHistory } from "../models/OutfitHistory.js";
import { User } from "../models/User.js";
import { generateDailyDripForUser } from "../services/cronServices.js";
import { updateUserStreak } from "../services/streakServices.js";

export const getTodayData = async (req, res) => {
  try {
    const userId = req.user._id;
    let user = await User.findById(userId);
    
    if (!user) return res.status(404).json({ error: "User not found" });

    await updateUserStreak(user);


    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    let todaysLook = await OutfitHistory.findOne({
      user: userId,
      date: { $gte: startOfDay }
    });

    if (!todaysLook) {
      console.log("⚠️ Data missing. Generating on-demand...");
      todaysLook = await generateDailyDripForUser(user, true);
    }

    const freshUser = await User.findById(userId);

    res.json({
      outfit: todaysLook,
      activity: freshUser.dailyActivities,
      streak: freshUser.streak
    });

  } catch (error) {
    console.error("Dashboard Controller Error:", error);
    res.status(500).json({ error: "Server Error" });
  }
};