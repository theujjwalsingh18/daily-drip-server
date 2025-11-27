import { setDefaultResultOrder } from "node:dns";
setDefaultResultOrder("ipv4first");
import { bot } from "./core.js";
import { registerActions } from "./action.js";
import { registerCommands } from "./commands.js";
import { registerTextHandler } from "./textHandler.js";
import { registerGreetingHandler } from "./greetings.js";


registerCommands(bot);
registerActions(bot);
registerGreetingHandler(bot);
registerTextHandler(bot);

export default bot;