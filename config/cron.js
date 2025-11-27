import cron from "node-cron";
import { User } from "../models/User.js";
import { OutfitHistory } from "../models/OutfitHistory.js";
import { generationQueue, notificationQueue } from "./queue.js";

export const startCronJobs = () => {
  console.log("⏰ Cron Scheduler Initialized (Timezone: Asia/Kolkata)");
  cron.schedule("0 6 * * *", async () => {
    console.log("It's [6:00 AM IST] Adding Generation Jobs to Queue...");
    
    try {
      const users = await User.find({ 
        "location.lat": { $ne: null },
        "location.lon": { $ne: null }
      }).select("_id location email gender settings");
      if (users.length === 0) {
        console.log("ℹ️ No eligible users found for generation.");
        return;
      }

      const jobs = users.map(user => ({
        name: "generate-drip",
        data: { user },
        opts: { 
          removeOnComplete: true,
          removeOnFail: { count: 1000 }
        }
      }));

      await generationQueue.addBulk(jobs);
      console.log(`🏁 Queued ${jobs.length} users for generation.`);

    } catch (err) {
      console.error("❌ CRON ERROR (Generation):", err.message);
    }
  }, {
    scheduled: true,
    timezone: "Asia/Kolkata"
  });


  cron.schedule("0 7 * * *", async () => {
    console.log("It's [7:00 AM IST] Adding Notification Jobs to Queue...");

    try {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const logs = await OutfitHistory.find({
        date: { $gte: startOfDay }
      }).populate("user");

      const jobs = logs.map(log => {
        if (!log.user) return null;
        if (!log.user.settings?.dailyEmail && !log.user.settings?.dailyTelegram) return null;

        return {
          name: "send-notification",
          data: {
            user: log.user,
            outfitLog: log,
            weatherData: { 
              current: { 
                temperature: log.weather.temp,
                weather_code: parseInt(log.weather.condition) || 0
              } 
            }
          },
          opts: { removeOnComplete: true }
        };
      }).filter(Boolean);

      if (jobs.length > 0) {
        await notificationQueue.addBulk(jobs);
        console.log(`🏁 Queued ${jobs.length} notifications.`);
      } else {
        console.log("ℹ️ No notifications to send today.");
      }

    } catch (err) {
      console.error("❌ CRON ERROR (Notifications):", err.message);
    }
  }, {
    scheduled: true,
    timezone: "Asia/Kolkata"
  });
};