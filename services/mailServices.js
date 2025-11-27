import axios from "axios";
import { Resend } from "resend";
import { getWeatherIconUrl } from "../utils/weatherHelpers.js";

const SENDER_EMAIL = "DailyDrip <no-reply@theujjwalsingh.codes>";

export function generateEmailHtml(user, outfitLog, weatherData) {
    console.log(`📧 Preparing email HTML for ${user.email}...`);
    const userName = user.fullName ?? "Friend";

    const { outfitImageUrl, suggestions } = outfitLog;

    const temp = Math.round(weatherData.current.temperature);
    const feelsLike = Math.round(weatherData.current.apparent_temperature || temp);
    const humidity = weatherData.current.humidity || 50;
    const conditionText = suggestions.weatherTip || "Check app for full forecast";
    const weatherIconUrl = getWeatherIconUrl(weatherData.current.weather_code);

    const dashboardUrl = "https://daily-drip.app/dashboard";
    const unsubscribeUrl = "https://daily-drip.app/settings/notifications";

    const outfitItems = suggestions.outfit || [];
    const accessoryItems = suggestions.dontForget || [];

    const clothesListHtml = outfitItems.map(item =>
        `<li style="margin-bottom:8px;">${item}</li>`
    ).join("");

    const accessoriesHtml = accessoryItems.map(item =>
        `<span style="background:#fff7ed; color:#c2410c; padding:6px 10px; border-radius:6px; font-size:13px; font-weight:bold; margin-right:6px; border:1px solid #ffedd5; display:inline-block; margin-bottom: 4px;">${item}</span>`
    ).join("");

    return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>DailyDrip – Today’s Forecast</title>
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>

<body style="margin:0; padding:0; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">

<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;">
  <tr>
    <td align="center">

      <table cellpadding="0" cellspacing="0" width="100%" style="max-width:560px; background:#ffffff; border-radius:28px; overflow:hidden; box-shadow:0 4px 30px rgba(0,0,0,0.08);">
        <tr>
          <td style="padding:40px 32px;">

            <h1 style="margin:0 0 10px 0; font-size:28px; font-weight:600; letter-spacing:-0.5px; color:#111111;">
              Good Morning, ${userName} ☀️
            </h1>

            <p style="margin:0 0 32px 0; font-size:16px; color:#555555; line-height:1.5;">
              Here’s your daily weather update and outfit curated just for you.
            </p>

            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f2f2f7; border-radius:20px; margin-bottom:32px;">
              <tr>
                <td align="center" style="padding:24px;">
                  <img src="${weatherIconUrl}" width="72" style="margin-bottom:12px;" alt="Weather Icon" />

                  <h2 style="margin:0; font-size:32px; font-weight:600; letter-spacing:-1px; color:#111111;">
                    ${temp}°C
                  </h2>

                  <p style="margin:10px 0 0 0; font-size:15px; color:#666666;">
                    ${conditionText} <br/>
                    <span style="font-size:13px; opacity:0.8">Feels like ${feelsLike}°C · Humidity ${humidity}%</span>
                  </p>
                </td>
              </tr>
            </table>

            <div style="border-radius:20px; overflow:hidden; margin-bottom:28px; border:1px solid #eee;">
               <img src="${outfitImageUrl}"
                 alt="Today's Outfit"
                 style="width:100%; display:block; object-fit:cover;" />
            </div>

            <h3 style="margin:0 0 12px; font-size:14px; color:#9ca3af; text-transform:uppercase; letter-spacing:1px; font-weight:bold;">
              👕 Today's Look
            </h3>

            <ul style="margin:0 0 28px; padding-left:20px; color:#374151; font-size:16px; line-height:1.6;">
              ${clothesListHtml}
            </ul>

            <div style="background:#fffbeb; border:1px solid #fef3c7; padding:20px; border-radius:12px; margin-bottom:32px;">
              <h3 style="margin:0 0 12px; font-size:12px; color:#b45309; text-transform:uppercase; letter-spacing:1px; font-weight:bold;">
                🎒 Don't Forget
              </h3>

              <div>
                ${accessoriesHtml}
              </div>
            </div>

            <div style="text-align:center;">
              <a href="${dashboardUrl}" style="
                display:inline-block;
                padding:12px 30px;
                background:#0071e3;
                color:#ffffff;
                text-decoration:none;
                border-radius:980px;
                font-size:15px;
                font-weight:600;
                letter-spacing:-0.2px;
              ">
                View Full Report →
              </a>
            </div>

          </td>
        </tr>

        <tr>
          <td style="background:#fafbfd; padding:20px 30px; text-align:center; border-top:1px solid #eee;">
            <p style="font-size:12px; color:#999; margin:0; line-height:1.5;">
              DailyDrip © ${new Date().getFullYear()}<br />
              You’re receiving this email because you subscribed to DailyDrip updates.<br />
              <a href="${unsubscribeUrl}" style="color:#3b8dff; text-decoration:none;">Unsubscribe</a>
            </p>
          </td>
        </tr>

      </table>

    </td>
  </tr>
</table>

</body>
</html>
  `;
}


async function executeSend(to, subject, html) {
    if (!html || typeof html !== 'string') {
        throw new Error("Generated HTML is invalid or empty");
    }

    try {
        const response = await axios.post(
            "https://api.smtp2go.com/v3/email/send",
            {
                api_key: process.env.SMTP2GO_API_KEY,
                to: [to],
                sender: SENDER_EMAIL,
                subject,
                html_body: html,
            },
            { headers: { "Content-Type": "application/json" } }
        );

        console.log(`   ✅ Email sent via SMTP2GO to: ${to}`);
        console.log(response.data);

        return response.data;

    } catch (err) {
        console.error(`   ❌ SMTP2GO Failed: ${err.response?.data?.data?.error || err.message}`);
        console.log("   ⚠️ Switching to Resend Fallback...");
        const resend = new Resend(process.env.RESEND_API_KEY);
        try {
            const data = await resend.emails.send({
                from: SENDER_EMAIL,
                to: [to],
                subject,
                html,
            });

            if (data.error) throw new Error(data.error.message);

            console.log(`   ✅ Email sent via Resend to: ${to}`);
            return data;

        } catch (fallbackErr) {
            console.error("   ❌ Resend Failed:", fallbackErr.message);
            return false;
        }
    }
}


export async function sendDailyEmail(user, outfitLog, weatherData) {
    if (!user.email) return false;

    try {
        const temp = Math.round(weatherData.current.temperature);
        const subject = `${temp}°C - Your Daily Drip is Ready`;
        const htmlContent = generateEmailHtml(user, outfitLog, weatherData);

        return await executeSend(user.email, subject, htmlContent);

    } catch (error) {
        console.error("❌ Error preparing/sending email:", error.message);
        return false;
    }
}