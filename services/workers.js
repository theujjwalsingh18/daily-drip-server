import { Worker } from "bullmq";
import { connection, GENERATION_QUEUE_NAME, NOTIFICATION_QUEUE_NAME } from "../config/queue.js";
import { generateDailyDripForUser } from "./cronServices.js";
import { sendDailyEmail } from "./mailServices.js";
import { sendTelegramMessage } from "../telegram/notifications.js";

export const startGenerationWorker = () => {
    console.log("🤖 Generation Worker Listening...");
    new Worker(
        GENERATION_QUEUE_NAME,
        async (job) => {
            const { user } = job.data;
            await generateDailyDripForUser(user, false);
        },
        {
            connection,
            concurrency: 3,
            limiter: {
                max: 10,
                duration: 1000,
            }
        }
    );
};


export const startNotificationWorker = () => {
    console.log("🕭 Notification Worker Listening...");
    new Worker(
        NOTIFICATION_QUEUE_NAME,
        async (job) => {
            const { user, outfitLog, weatherData } = job.data;
            if (user.settings?.dailyEmail) {
                try {
                    await sendDailyEmail(user, outfitLog, weatherData);
                } catch (err) {
                    console.error(`   ❌ Email failed for ${user.email}:`, err.message);
                }
            }


            if (user.settings?.dailyTelegram && user.telegramChatId) {
                try {
                    await sendTelegramMessage(user.telegramChatId, outfitLog, weatherData);
                } catch (err) {
                    console.error(`   ❌ Telegram failed for ${user.email}:`, err.message);
                }
            }
        },
        {
            connection,
            concurrency: 20
        }
    );
};