import { AuditLogEvent, Events } from "discord.js";
import { client } from "./client.js";
import { inspectAuditEvent } from "../security/engine.js";

const watched = [
  AuditLogEvent.ChannelDelete,
  AuditLogEvent.RoleDelete,
  AuditLogEvent.MemberBanAdd,
  AuditLogEvent.MemberKick,
  AuditLogEvent.WebhookDelete,
  AuditLogEvent.WebhookCreate,
  AuditLogEvent.GuildUpdate,
  AuditLogEvent.BotAdd,
  AuditLogEvent.EmojiDelete,
  AuditLogEvent.StickerDelete,
  AuditLogEvent.MemberPrune
];

client.on(Events.GuildAuditLogEntryCreate, async (entry, guild) => {
  if (!watched.includes(entry.action)) return;
  await inspectAuditEvent(guild, entry).catch(error => console.error("audit inspection failed", error));
});

client.on(Events.ClientReady, c => console.log("PADAKKALAM GUARD online as " + c.user.tag));
