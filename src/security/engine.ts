import { AuditLogEvent, type Guild, type GuildAuditLogsEntry } from "discord.js";
import { db } from "../db.js";

type Signal = { key: string; action: AuditLogEvent; label: string; weight: number };
const signals: Signal[] = [
  { key: "channel_delete", action: AuditLogEvent.ChannelDelete, label: "Channel deleted", weight: 3 },
  { key: "role_delete", action: AuditLogEvent.RoleDelete, label: "Role deleted", weight: 3 },
  { key: "member_ban", action: AuditLogEvent.MemberBanAdd, label: "Member banned", weight: 2 },
  { key: "member_kick", action: AuditLogEvent.MemberKick, label: "Member kicked", weight: 2 },
  { key: "webhook_delete", action: AuditLogEvent.WebhookDelete, label: "Webhook deleted", weight: 2 },
  { key: "webhook_create", action: AuditLogEvent.WebhookCreate, label: "Webhook created", weight: 1 },
  { key: "guild_update", action: AuditLogEvent.GuildUpdate, label: "Server settings changed", weight: 2 },
  { key: "bot_add", action: AuditLogEvent.BotAdd, label: "Bot added", weight: 1 },
  { key: "emoji_delete", action: AuditLogEvent.EmojiDelete, label: "Emoji deleted", weight: 1 },
  { key: "sticker_delete", action: AuditLogEvent.StickerDelete, label: "Sticker deleted", weight: 1 },
  { key: "member_prune", action: AuditLogEvent.MemberPrune, label: "Member prune executed", weight: 2 }
];

type Activity = { at: number; weight: number; key: string };
const actorActivity = new Map<string, Activity[]>();
const lastHighAlert = new Map<string, number>();
const WINDOW_MS = 15_000;
const HIGH_ALERT_COOLDOWN_MS = 30_000;

function assessActivity(guildId: string, actorId: string | null, signal: Signal, now: number) {
  if (!actorId) return { count: 1, score: signal.weight, high: false };
  const key = guildId + ":" + actorId;
  const items = (actorActivity.get(key) ?? []).filter(item => now - item.at <= WINDOW_MS);
  items.push({ at: now, weight: signal.weight, key: signal.key });
  actorActivity.set(key, items);
  const score = items.reduce((sum, item) => sum + item.weight, 0);
  const high = score >= 6 || items.filter(item => item.weight >= 2).length >= 3;
  return { count: items.length, score, high };
}

export async function inspectAuditEvent(guild: Guild, entry: GuildAuditLogsEntry) {
  const signal = signals.find(item => item.action === entry.action);
  if (!signal) return;

  const config = await db.securityConfig.findUnique({ where: { guildId: guild.id } });
  if (!config?.enabled) return;

  const actorId = entry.executorId ?? null;
  if (actorId === guild.ownerId) return;
  if (actorId) {
    const trusted = await db.trustedPrincipal.findFirst({
      where: { guildId: guild.id, principalId: actorId }
    });
    if (trusted) return;
  }

  const module = await db.protectionModule.findUnique({
    where: { guildId_key: { guildId: guild.id, key: signal.key } }
  });
  if (module && !module.enabled) return;

  const now = Date.now();
  const activity = assessActivity(guild.id, actorId, signal, now);
  const configuredThreshold = module?.threshold ?? 3;
  const configuredWindow = (module?.windowSeconds ?? 15) * 1000;
  // Keep the actor-wide burst detector independent of per-module thresholds.
  const severity = activity.high || activity.count >= configuredThreshold ? "HIGH" : "MEDIUM";
  const reason = severity === "HIGH"
    ? "Possible nuke pattern: suspicious burst of destructive audit-log actions."
    : signal.label + " (audit-log signal; monitoring for a burst)";

  await db.auditEvent.create({
    data: {
      guildId: guild.id,
      actorId,
      action: signal.key,
      targetId: entry.targetId ?? null,
      metadata: { label: signal.label, weight: signal.weight, burstCount: activity.count, riskScore: activity.score }
    }
  });

  const incident = await db.securityIncident.create({
    data: {
      guildId: guild.id,
      actorId,
      targetId: entry.targetId ?? null,
      action: signal.key,
      severity,
      reason,
      response: "ALERT_ONLY"
    }
  });

  if (!config.logChannelId) return;
  if (severity === "HIGH" && actorId) {
    const alertKey = guild.id + ":" + actorId;
    const previous = lastHighAlert.get(alertKey) ?? 0;
    if (now - previous < HIGH_ALERT_COOLDOWN_MS) return;
    lastHighAlert.set(alertKey, now);
  }

  const channel = await guild.channels.fetch(config.logChannelId).catch(() => null);
  if (!channel?.isTextBased() || !("send" in channel)) return;

  const actor = entry.executor?.tag ?? (actorId ? "Unknown (" + actorId + ")" : "Unknown");
  const message = severity === "HIGH"
    ? "🚨 **PADAKKALAM GUARD — POSSIBLE NUKE DETECTED**\nSuspicious burst of server changes detected.\nLatest action: " + signal.label + "\nActor: " + actor + "\nActions in window: " + activity.count + " · Risk score: " + activity.score + "\n**Response: alert only — no automatic punishment or rollback.**\nIncident: " + incident.id
    : "⚠️ **PADAKKALAM GUARD — Security signal**\n" + signal.label + "\nActor: " + actor + "\nSeverity: MEDIUM · Incident: " + incident.id;
  await channel.send({ content: message }).catch(() => undefined);

  // Prevent this in-memory detector from growing without bound on long-running hosts.
  if (actorActivity.size > 5_000) {
    for (const [key, items] of actorActivity) {
      if (!items.some(item => now - item.at <= WINDOW_MS)) actorActivity.delete(key);
    }
  }
  if (lastHighAlert.size > 5_000) lastHighAlert.clear();
}
