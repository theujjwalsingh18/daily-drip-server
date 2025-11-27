import { User } from "../models/User.js";
import { safeHandler, setSession, getSession, clearSession } from "./core.js";
import { mainMenu } from "./botUI.js";

export const registerTextHandler = (bot) => {

  bot.on(
    "text",
    safeHandler(async (ctx) => {
      const text = ctx.message.text.trim();
      const chatId = ctx.chat.id.toString();
      const state = getSession(chatId);

      if (!state) return ctx.reply("Please type /start to use DailyDrip Services .");

      if (state.step === "EMAIL") {
        const user = await User.findOne({ email: text.toLowerCase() });

        if (!user) return ctx.reply("❌ Email not found. Please sign up first on DailyDrip.");

        setSession(chatId, { step: "CODE", email: user.email });
        return ctx.reply(
          "✅ Email verified!\nEnter your <b>verification code</b> (from the website).\n\nType /cancel to stop.",
          { parse_mode: "HTML" }
        );
      }

      if (state.step === "CODE") {
        const user = await User.findOne({ email: state.email });

        if (!user) {
          clearSession(chatId);
          return ctx.reply("❌ Your user account was not found. Please /start again.");
        }
        if (!user.telegramVerifyCode) {
          clearSession(chatId);
          return ctx.reply("❌ Your verification code has expired. Please /start again.");
        }
        if (text !== user.telegramVerifyCode) {
          return ctx.reply("❌ Wrong code. Try again or type /cancel.");
        }
        user.telegramChatId = chatId;
        user.telegramConnected = true;
        user.settings.dailyTelegram = true;
        user.telegramVerifyCode = null;
        await user.save();

        clearSession(chatId);
        return ctx.reply(
          "✅ Connected successfully!",
          mainMenu
        );
      }
    })
  );
};