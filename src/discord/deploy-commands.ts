import { REST, Routes } from "discord.js";
import { env } from "../config.js";
import { commands } from "./commands.js";
if(!process.env.DISCORD_CLIENT_ID)throw new Error("Set DISCORD_CLIENT_ID");
const rest=new REST({version:"10"}).setToken(env.DISCORD_TOKEN);
await rest.put(Routes.applicationCommands(process.env.DISCORD_CLIENT_ID),{body:commands});
console.log("Registered "+commands.length+" global commands.");
