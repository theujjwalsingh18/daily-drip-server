import { Telegraf } from "telegraf";
import fs from "fs";
import path from "path";
import dotenv from "dotenv"
import { fileURLToPath } from "url";
dotenv.config({ quiet: true });
try {
  setDefaultResultOrder("ipv4first");
} catch (e) { }

const __filename = fileURLToPath(import.meta.url);
export const __dirname = path.dirname(__filename);


export let profileTemplate = "";
try {
  const templatePath = path.join(__dirname, "template.html");
  profileTemplate = fs.readFileSync(templatePath, "utf-8");
} catch (e) {
  console.error(
    "FATAL ERROR: Could not read 'template.html'. Profile generation will fail.",
    e
  );
}

export const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
const session = {};
export const setSession = (id, data) => (session[id] = { ...data });
export const getSession = (id) => session[id];
export const clearSession = (id) => delete session[id];

export const safeHandler = (fn) => async (ctx) => {
  try {
    await fn(ctx);
  } catch (e) {
    console.error("Handler Error:", e.message, e);

    if (e.code === 403 || (e.response && e.response.error_code === 403)) {
      console.warn(`Bot blocked by user: ${ctx.chat?.id}`);
      return;
    }
    if (e.response && e.response.error_code === 400 && e.description.includes("message to edit not found")) {
      console.warn(`Message not found or expired: ${ctx.chat?.id}`);
      if (ctx.answerCbQuery) {
        try { await ctx.answerCbQuery("Error: This button has expired.", { show_alert: true }); } catch (e2) {}
      }
      return;
    }

    try {
      if (ctx.answerCbQuery) {
        await ctx.answerCbQuery("⚠️ An error occurred.", { show_alert: true });
      } else {
        await ctx.reply("⚠️ Something went wrong. Please try again.");
      }
    } catch (replyError) {
      console.error("Failed to send error reply:", replyError);
    }
  }
};