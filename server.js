import "dotenv/config"; 
import { setDefaultResultOrder } from "node:dns";
try {
  setDefaultResultOrder("ipv4first");
} catch (e) { }

import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/user.js";
import weatherRoutes from "./routes/weather.js";
import dashboardRoutes from "./routes/dashboard.js";
import historyRoutes from "./routes/history.js";
import telegramRoutes from "./routes/telegram.js";
import { bot } from "./telegram/core.js";
import { startCronJobs } from "./config/cron.js";
import { startGenerationWorker, startNotificationWorker } from "./services/workers.js";

const app = express();
const port = process.env.PORT || 5000;

app.use(express.json());
app.use(helmet());
app.use(cookieParser());

app.use(cors({
  origin: [
    "http://localhost:5173",
    process.env.FRONTEND_ORIGIN
  ],
  credentials: true
}));

const limiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: process.env.NODE_ENV === "development" ? 5000 : 200,
  message: "Too many requests, please try again later.",
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);


app.get("/health", (req, res) => res.json({ ok: true }));

app.use("/auth", authRoutes);

app.use("/user", userRoutes);

app.use("/dashboard", dashboardRoutes);

app.use("/telegram", telegramRoutes);

app.use("/history", historyRoutes);

app.use("/",weatherRoutes)


const startTelegramBot = async () => {
  if (process.env.NODE_ENV === "production") {
    const WEBHOOK_PATH = `/telegram/webhook`; 
    if (!process.env.SERVER_URL) {
      console.error("❌ SERVER_URL missing in .env. Cannot set Telegram Webhook.");
      return;
    }

    const FULL_URL = `${process.env.SERVER_URL}${WEBHOOK_PATH}`;
    app.use(bot.webhookCallback(WEBHOOK_PATH));

    try {
      console.log("🔗 Setting Telegram Webhook to:", FULL_URL);
      await bot.telegram.setWebhook(FULL_URL);
      console.log("✅ Telegram Webhook Active");
    } catch (err) {
      console.error("❌ Failed to set Webhook:", err.message);
    }
  } else {
    try {
      console.log("🔄 Starting Telegram in POLLING mode (Dev)...");
      await bot.telegram.deleteWebhook();
      bot.launch();
      console.log("✅ Telegram bot started (Polling)");
    } catch (err) {
      console.error("❌ Telegram Launch Error:", err.message);
    }
  }
};

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("✅ Connected to MongoDB");
    app.listen(port, () => console.log(`🚀 Server Listening on port ${port}`));

    startCronJobs();
    startGenerationWorker();
    startNotificationWorker();
    await startTelegramBot();
  })
  .catch(err => {
    console.error("❌ CRITICAL DB ERROR:", err);
    process.exit(1);
  });

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));