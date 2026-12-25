import { AuditLogEvent, Events } from "discord.js";
import { client } from "./client.js";
import { inspectAuditEvent } from "../security/engine.js";
const watched=[AuditLogEvent.ChannelDelete,AuditLogEvent.RoleDelete,AuditLogEvent.GuildUpdate,AuditLogEvent.WebhookCreate,AuditLogEvent.BotAdd];
client.on(Events.GuildAuditLogEntryCreate,async(entry,guild)=>{if(!watched.includes(entry.action))return;await inspectAuditEvent(guild,entry).catch(err=>console.error("audit inspection failed",err));});
client.on(Events.ClientReady,c=>console.log("PADAKKALAM GUARD online as "+c.user.tag));
