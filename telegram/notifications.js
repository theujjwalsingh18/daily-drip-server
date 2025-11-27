import { bot } from "./core.js";

export async function sendTelegramMessage(chatId, outfitLog, weatherData) {
    if (!chatId) return false;

    try {
        const { outfitImageUrl, suggestions } = outfitLog;
        const temp = Math.round(weatherData.current.temperature);
        const conditionText = suggestions.weatherTip || "Check app for details";
        const outfitList = (suggestions.outfit || []).map(item => `• ${item}`).join("\n");
        const accessoriesList = (suggestions.dontForget || []).join(", ");

        const caption = `
<b>Good Morning! ☀️</b>

🌡️ <b>${temp}°C</b> - ${conditionText}

👕 <b>Today's Look:</b>
${outfitList}

🎒 <b>Don't Forget:</b>
${accessoriesList}

<a href="https://daily-drip.app/dashboard">Open App</a>
    `;

        await bot.telegram.sendPhoto(
            chatId,
            outfitImageUrl,
            {
                caption: caption,
                parse_mode: "HTML",
            }
        );

        console.log(`🤝 Telegram sent to ${chatId}`);
        return true;

    } catch (error) {
        console.error(`❌ Telegram Error:`, error.message);
        return false;
    }
}