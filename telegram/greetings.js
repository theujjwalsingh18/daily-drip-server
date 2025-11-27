import { safeHandler, getSession } from "./core.js";
import { User } from "../models/User.js";

const greetingPatterns = [/hi/i, /hello/i,/helo/i, /hey/i,/hui/i, /yo/i, /sup/i];

export const registerGreetingHandler = (bot) => {

    bot.hears(greetingPatterns, safeHandler(async (ctx) => {
        const state = getSession(ctx.chat.id.toString());
        if (state) {
            return ctx.reply("Please finish the login process first on DailyDrip");
        }

        const user = await User.findOne({ telegramChatId: ctx.chat.id.toString() });
        if (user) {
            return ctx.reply(`👋 Hey ${user?.fullName || 'there'}!`);
        }

        return ctx.reply("👋 Hello! Please type /start to connect your account.");
    }));

    bot.hears([/thank/i, /thanks/i, /thank you/i, /ty/i], safeHandler(async (ctx) => {
        return ctx.reply("You're welcome! 😊");
    }));

    bot.hears([/by/i, /bye/i, /tata/i, /goodbye/i], safeHandler(async (ctx) => {
        return ctx.reply("Talk to you later! 👋");
    }));
};