import "dotenv/config";
import { Client, GatewayIntentBits, Events } from "discord.js";
import { loadStore } from "./store.js";
import { inspectAudit, watchedActions } from "./security.js";
import { handleCommand } from "./commands.js";
if (!process.env.DISCORD_TOKEN) throw new Error("Missing DISCORD_TOKEN environment variable.");
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildModeration] });
await loadStore();
client.once(Events.ClientReady, c => console.log("PADAKKALAM GUARD LITE online as " + c.user.tag));
client.on(Events.GuildAuditLogEntryCreate, (entry, guild) => {
  if (watchedActions.includes(entry.action)) inspectAudit(entry, guild).catch(e=>console.error("Audit monitor error:",e.message));
});
client.on(Events.InteractionCreate, async i => {
  if (!i.isChatInputCommand()) return;
  try { await handleCommand(i); }
  catch (e) { console.error("Command error:",e); if(i.isRepliable()&&!i.replied) await i.reply({content:"Command failed. Check bot console.",ephemeral:true}).catch(()=>{}); }
});
process.on("SIGINT", async()=>{ await client.destroy(); process.exit(0); });
process.on("SIGTERM", async()=>{ await client.destroy(); process.exit(0); });
await client.login(process.env.DISCORD_TOKEN);
