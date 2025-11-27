import { User } from "../models/User.js";

export const requireBotAuth = async (ctx, next) => {
  try {
    const user = await User.findOne({ telegramChatId: ctx.chat.id.toString() });

    if (!user) {
      await ctx.reply(
        "⚠️ You must connect your account first.\nType /start to begin."
      );
      return; 
    }

    ctx.state.user = user;
    return next();
  } catch (e) {
    console.error("Auth Middleware Error:", e);
    await ctx.reply("⚠️ A database error occurred. Please try again later.");
  }
};