import { Markup } from "telegraf";

export const mainMenu = Markup.inlineKeyboard([
  [Markup.button.callback("👤 Profile", "open_profile")],
  [Markup.button.callback("⚙️ Settings", "open_settings")],
  [Markup.button.callback("❓ Help", "open_help")]
]);