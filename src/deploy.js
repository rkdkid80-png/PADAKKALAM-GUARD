import "dotenv/config";
import { REST, Routes } from "discord.js";
import { commands } from "./commands.js";
const token=process.env.DISCORD_TOKEN, id=process.env.DISCORD_CLIENT_ID;
if(!token||!id) throw new Error("Set DISCORD_TOKEN and DISCORD_CLIENT_ID.");
const rest=new REST({version:"10"}).setToken(token);
await rest.put(Routes.applicationCommands(id),{body:commands});
console.log("Registered "+commands.length+" global commands.");
