import { Queue } from "bullmq";
import IORedis from "ioredis";

const connection = new IORedis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

export const GENERATION_QUEUE_NAME = "daily-drip-generation";
export const NOTIFICATION_QUEUE_NAME = "daily-drip-notifications";

export const generationQueue = new Queue(GENERATION_QUEUE_NAME, { connection });
export const notificationQueue = new Queue(NOTIFICATION_QUEUE_NAME, { connection });

export { connection };