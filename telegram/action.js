import { Markup } from "telegraf";
import nodeHtmlToImage from "node-html-to-image";
import { requireBotAuth } from "../middleware/tgAuth.js";
import { safeHandler, profileTemplate } from "./core.js";
import { mainMenu } from "./botUI.js";

export const registerActions = (bot) => {

    bot.action(
        "open_help",
        safeHandler(async (ctx) => {
            await ctx.answerCbQuery();
            await ctx.editMessageText(
                "📖 <b>Available Commands</b>\n\n" +
                "👤 /profile – View your profile card\n" +
                "🔔 /on_off – Toggle notifications\n" +
                "⚙️ /settings – Configure your account\n" +
                "❌ /disconnect – Unlink Telegram\n\n",
                {
                    parse_mode: "HTML",
                    ...Markup.inlineKeyboard([
                        [Markup.button.callback("⬅️ Back", "go_home")]
                    ])
                }
            );
        })
    );


    bot.action(
        "go_home",
        safeHandler(async (ctx) => {
            await ctx.answerCbQuery();
            await ctx.editMessageText("🏠 <b>Main Menu</b>", {
                parse_mode: "HTML",
                ...mainMenu,
            });
        })
    );

    bot.action("cancel_and_delete", safeHandler(async (ctx) => {
        await ctx.answerCbQuery();
        await ctx.deleteMessage();
    }));


    bot.action(
        "open_profile",
        requireBotAuth,
        safeHandler(async (ctx) => {
            const user = ctx.state.user;

            const locationString = [
                user.location?.city,
                user.location?.state,
                user.location?.country,
            ].filter(Boolean).join(', ') || "No location";

            await ctx.answerCbQuery();
            await ctx.editMessageText(
                `👤 <b>${user.fullName || "User Name"}</b>\n` +
                `📍 ${locationString}\n` +
                `🎨 Theme: ${user.theme || "System"}\n` +
                `🔥 Streak: ${user.streak || 0}`,
                {
                    parse_mode: "HTML",
                    ...Markup.inlineKeyboard([
                        [Markup.button.callback("🧾 Generate Profile Card", "generate_profile_card")],
                        [Markup.button.callback("⬅️ Back", "go_home")]
                    ])
                }
            );
        })
    );


    bot.action(
        "generate_profile_card",
        requireBotAuth,
        safeHandler(async (ctx) => {
            await ctx.answerCbQuery("Generating card...");

            const user = ctx.state.user;

            if (!profileTemplate) {
                console.error("Profile generation failed: Template not loaded.");
                await ctx.reply("⚠️ Profile generation is currently unavailable. Please contact support.");
                return;
            }

            const locationString = [
                user.location?.city,
                user.location?.state,
                user.location?.country,
            ].filter(Boolean).join(', ') || "Location not set";

            const image = await nodeHtmlToImage({
                html: profileTemplate,
                content: {
                    avatarUrl: user.picture || 'https://img.freepik.com/free-psd/3d-illustration-person-with-sunglasses_23-2149436188.jpg',
                    name: user.fullName || "User Name",
                    location: locationString,
                    theme: user.theme || "System",
                    streak: user.streak || 0
                },
                puppeteerArgs: { args: ["--no-sandbox", "--disable-setuid-sandbox"] },
            });

            await ctx.replyWithPhoto({ source: image });
        })
    );


    bot.action(
        "open_settings",
        requireBotAuth,
        safeHandler(async (ctx) => {
            const user = ctx.state.user;
            await ctx.answerCbQuery();
            await ctx.editMessageText(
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
                        [Markup.button.callback("⬅️ Back", "go_home")]
                    ])
                }
            );
        })
    );

    bot.action(
        "toggle_notifications",
        requireBotAuth,
        safeHandler(async (ctx) => {
            const user = ctx.state.user;
            user.settings.dailyTelegram = !user.settings.dailyTelegram;
            await user.save();

            await bot.telegram.editMessageText(
                ctx.chat.id,
                ctx.callbackQuery.message.message_id,
                undefined,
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
                        [Markup.button.callback("⬅️ Back", "go_home")]
                    ])
                }
            );

            await ctx.answerCbQuery("✅ Updated!");
        })
    );

    bot.action(
        "disconnect_confirm",
        requireBotAuth,
        safeHandler(async (ctx) => {
            await ctx.answerCbQuery();
            await ctx.editMessageText(
                "<b>Are you sure you want to disconnect?</b>",
                {
                    parse_mode: "HTML",
                    ...Markup.inlineKeyboard([
                        [Markup.button.callback("✅ Yes, Disconnect", "disconnect_now")],
                        [Markup.button.callback("❌ Cancel", "open_settings")]
                    ])
                }
            );
        })
    );

    bot.action(
        "disconnect_now",
        requireBotAuth,
        safeHandler(async (ctx) => {
            const user = ctx.state.user;
            user.telegramConnected = false;
            user.telegramChatId = null;
            user.settings.dailyTelegram = false;
            await user.save();

            await ctx.answerCbQuery("Disconnected.");
            await ctx.editMessageText("✅ Disconnected successfully. Type /start to reconnect.");
        })
    );
};