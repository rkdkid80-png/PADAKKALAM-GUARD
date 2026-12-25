import { AuditLogEvent, PermissionFlagsBits } from "discord.js";
import { getGuild, recordIncident } from "./store.js";

const WATCH = new Map([
  [AuditLogEvent.ChannelDelete, ["Channel deleted", 3]],
  [AuditLogEvent.RoleDelete, ["Role deleted", 3]],
  [AuditLogEvent.MemberBanAdd, ["Member banned", 2]],
  [AuditLogEvent.MemberKick, ["Member kicked", 2]],
  [AuditLogEvent.WebhookDelete, ["Webhook deleted", 2]],
  [AuditLogEvent.WebhookCreate, ["Webhook created", 1]],
  [AuditLogEvent.GuildUpdate, ["Server settings changed", 2]],
  [AuditLogEvent.BotAdd, ["Bot added", 2]],
  [AuditLogEvent.EmojiDelete, ["Emoji deleted", 1]],
  [AuditLogEvent.StickerDelete, ["Sticker deleted", 1]],
  [AuditLogEvent.MemberPrune, ["Member prune executed", 3]]
]);
const windows = new Map();
const cooldowns = new Map();
const WINDOW_MS = 12000;
let eventCounter = 0;
export async function inspectAudit(entry, guild) {
  eventCounter++;
  if (eventCounter % 100 === 0) {
    const cutoff = Date.now() - WINDOW_MS;
    for (const [key, list] of windows) {
      const fresh = list.filter(item => item.at >= cutoff);
      if (fresh.length) windows.set(key, fresh);
      else windows.delete(key);
    }
    if (cooldowns.size > 1000) cooldowns.clear();
  }
  const signal = WATCH.get(entry.action);
  if (!signal) return;
  const [label, weight] = signal;
  const config = getGuild(guild.id);
  if (!config.enabled) return;
  const actorId = entry.executorId ?? null;
  if (!actorId || actorId === guild.ownerId || config.trusted.includes(actorId)) return;
  const key = guild.id + ":" + actorId;
  const now = Date.now();
  const events = (windows.get(key) ?? []).filter(x => now - x.at < WINDOW_MS);
  events.push({ at: now, weight, label });
  windows.set(key, events);
  const score = events.reduce((sum, x) => sum + x.weight, 0);
  const high = score >= 6 || events.filter(x => x.weight >= 2).length >= 3;
  const incident = {
    at: now, actorId, action: label, severity: high ? "HIGH" : "MEDIUM",
    score, count: events.length, targetId: entry.targetId ?? null
  };
  await recordIncident(guild.id, incident);
  if (!config.logChannelId) return;
  const alertKey = key;
  if (high && now - (cooldowns.get(alertKey) ?? 0) < 20000) return;
  if (high) cooldowns.set(alertKey, now);
  const channel = await guild.channels.fetch(config.logChannelId).catch(() => null);
  if (!channel?.isTextBased() || !("send" in channel)) return;
  const content = high
    ? "🚨 **POSSIBLE NUKE PATTERN DETECTED**\nSeveral sensitive actions were detected in a short period.\nActor: <@" + actorId + ">\nLatest action: " + label + "\nActivity score: " + score + "\n**Response: alert only. No automatic punishment or rollback.**"
    : "⚠️ **Security activity detected**\n" + label + "\nActor: <@" + actorId + ">\nMonitoring for unusual bursts.";
  await channel.send({ content }).catch(() => {});
  if (windows.size > 1500) {
    for (const [k, list] of windows) if (!list.some(x => now - x.at < WINDOW_MS)) windows.delete(k);
  }
  if (cooldowns.size > 1500) cooldowns.clear();
}
export const watchedActions = [...WATCH.keys()];
