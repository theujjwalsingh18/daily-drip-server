import { User } from "../models/User.js";
import { requireBotAuth } from "../middleware/tgAuth.js";
import { safeHandler, setSession, getSession, clearSession } from "./core.js";
import { mainMenu } from "./botUI.js";
import { Markup } from "telegraf";

export const registerCommands = (bot) => {
  
  bot.start(
    safeHandler(async (ctx) => {
      const chatId = ctx.chat.id.toString();
      const user = await User.findOne({ telegramChatId: chatId });

      if (user) {
        clearSession(chatId);
        return ctx.reply(`👋 Welcome back ${user.fullName || "friend"}!`, mainMenu);
      }

      setSession(chatId, { step: "EMAIL" });
      ctx.reply(
        "👋 Welcome!\nPlease enter your <b>registered email</b>.\n",
        { parse_mode: "HTML" }
      );
    })
  );

  bot.command(
    "cancel",
    safeHandler(async (ctx) => {
      const chatId = ctx.chat.id.toString();
      if (getSession(chatId)) {
        clearSession(chatId);
        await ctx.reply("✅ Action cancelled.");
      } else {
        await ctx.reply("Nothing to cancel.");
      }
    })
  );

  bot.command(
    "on_off",
    requireBotAuth,
    safeHandler(async (ctx) => {
      const user = ctx.state.user;
      user.settings.dailyTelegram = !user.settings.dailyTelegram;
      await user.save();

      const status = user.settings.dailyTelegram ? "ON" : "OFF";
      await ctx.reply(`✅ Telegram notifications are now <b>${status}</b>.`, {
        parse_mode: "HTML",
      });
    })
  );

  bot.command(
    "disconnect",
    requireBotAuth,
    safeHandler(async (ctx) => {
      await ctx.reply(
        "<b>Are you sure you want to disconnect?</b>\n\nThis will stop all notifications and unlink your chat from your account.",
        {
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [
              [Markup.button.callback("✅ Yes, Disconnect", "disconnect_now")],
              [Markup.button.callback("❌ Cancel", "cancel_and_delete")]
            ]
          }
        }
      );
    })
  );

  bot.command(
    "profile",
    requireBotAuth,
    safeHandler(async (ctx) => {
      const user = ctx.state.user;
      
      const locationString = [
        user.location?.city,
        user.location?.state,
        user.location?.country,
      ].filter(Boolean).join(', ') || "No location";

      await ctx.reply(
        `👤 <b>${user.fullName || "User Name"}</b>\n` +
        `📍 ${locationString}\n` +
        `🎨 Theme: ${user.theme || "System"}\n` +
        `🔥 Streak: ${user.streak || 0}`,
        {
          parse_mode: "HTML",
          ...Markup.inlineKeyboard([
            [Markup.button.callback("🧾 Generate Profile Card", "generate_profile_card")],
          ])
        }
      );
    })
  );

  bot.command(
    "settings",
    requireBotAuth,
    safeHandler(async (ctx) => {
      const user = ctx.state.user;
      await ctx.reply(
        "⚙️ <b>Settings</b>",
        {
          parse_mode: "HTML",
          ...Markup.inlineKeyboard([
            [
              Markup.button.callback(
                user.settings.dailyTelegram ? "🔴 Turn Notifications OFF" : "🟢 Turn Notifications ON",
                "toggle_notifications"
              )
            ],
            [Markup.button.callback("❌ Disconnect", "disconnect_confirm")],
          ])
        }
      );
    })
  );
};