import { SlashCommandBuilder, PermissionFlagsBits, ChannelType, type ChatInputCommandInteraction } from "discord.js";
import { db } from "../db.js";

export const commands = [
  new SlashCommandBuilder().setName("ping").setDescription("Check PADAKKALAM GUARD latency"),
  new SlashCommandBuilder()
    .setName("security").setDescription("Security settings and status")
    .addSubcommand(s => s.setName("status").setDescription("Show this server's protection status"))
    .addSubcommand(s => s.setName("enable").setDescription("Enable alert-based monitoring"))
    .addSubcommand(s => s.setName("disable").setDescription("Disable monitoring"))
    .addSubcommand(s => s.setName("logs").setDescription("Show recent incidents"))
    .addSubcommand(s => s.setName("setlog").setDescription("Set the security alert channel")
      .addChannelOption(o => o.setName("channel").setDescription("Channel for security alerts")
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement).setRequired(true)))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder()
    .setName("whitelist").setDescription("Manage trusted principals")
    .addSubcommand(s => s.setName("add").setDescription("Trust a user")
      .addUserOption(o => o.setName("user").setDescription("User to trust").setRequired(true)))
    .addSubcommand(s => s.setName("remove").setDescription("Remove a trusted user")
      .addUserOption(o => o.setName("user").setDescription("User to untrust").setRequired(true)))
    .addSubcommand(s => s.setName("list").setDescription("List trusted users"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
].map(c => c.toJSON());

export async function handleCommand(i: ChatInputCommandInteraction) {
  if (!i.guild) return i.reply({ content: "Use this command in a server.", ephemeral: true });
  if (i.commandName === "ping") return i.reply({ content: "🏓 Pong! " + Math.round(i.client.ws.ping) + "ms", ephemeral: true });
  if (!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))
    return i.reply({ content: "Manage Server permission is required.", ephemeral: true });

  const gid = i.guild.id;
  const sub = i.options.getSubcommand();

  if (i.commandName === "security") {
    if (sub === "setlog") {
      const channel = i.options.getChannel("channel", true);
      await db.guild.upsert({
        where: { id: gid },
        create: {
          id: gid, name: i.guild.name, ownerId: i.guild.ownerId,
          config: { create: { enabled: false, logChannelId: channel.id, config: {} } }
        },
        update: {
          name: i.guild.name, ownerId: i.guild.ownerId,
          config: {
            upsert: {
              create: { enabled: false, logChannelId: channel.id, config: {} },
              update: { logChannelId: channel.id }
            }
          }
        }
      });
      return i.reply({ content: "✅ Security alerts will be sent to <#" + channel.id + ">.", ephemeral: true });
    }

    if (sub === "enable" || sub === "disable") {
      const enabled = sub === "enable";
      await db.guild.upsert({
        where: { id: gid },
        create: { id: gid, name: i.guild.name, ownerId: i.guild.ownerId, config: { create: { enabled, config: {} } } },
        update: {
          name: i.guild.name, ownerId: i.guild.ownerId,
          config: { upsert: { create: { enabled, config: {} }, update: { enabled } } }
        }
      });
      return i.reply({ content: enabled ? "🛡️ Monitoring enabled. Alerts only; no automatic bans." : "Monitoring disabled.", ephemeral: true });
    }

    if (sub === "status") {
      const c = await db.securityConfig.findUnique({ where: { guildId: gid } });
      return i.reply({ content: "Monitoring: **" + (c?.enabled ? "ON" : "OFF") + "**\nAlert channel: " + (c?.logChannelId ? "<#" + c.logChannelId + ">" : "Not configured") + "\nResponse: ALERT ONLY", ephemeral: true });
    }

    const rows = await db.securityIncident.findMany({ where: { guildId: gid }, orderBy: { createdAt: "desc" }, take: 8 });
    return i.reply({ content: rows.length ? rows.map(x => "• " + x.action + " — " + x.severity + " — <t:" + Math.floor(x.createdAt.getTime() / 1000) + ":R>").join("\n") : "No incidents recorded.", ephemeral: true });
  }

  if (i.commandName === "whitelist") {
    const user = i.options.getUser("user");
    if (sub === "add" && user) {
      await db.trustedPrincipal.upsert({
        where: { guildId_principalId_kind: { guildId: gid, principalId: user.id, kind: "USER" } },
        create: { guildId: gid, principalId: user.id, kind: "USER", addedBy: i.user.id },
        update: { addedBy: i.user.id }
      });
      return i.reply({ content: "Trusted " + user.tag + ".", ephemeral: true });
    }
    if (sub === "remove" && user) {
      if (user.id === i.guild.ownerId) return i.reply({ content: "The server owner is always trusted.", ephemeral: true });
      await db.trustedPrincipal.deleteMany({ where: { guildId: gid, principalId: user.id, kind: "USER" } });
      return i.reply({ content: "Removed trust for " + user.tag + ".", ephemeral: true });
    }
    const list = await db.trustedPrincipal.findMany({ where: { guildId: gid, kind: "USER" }, take: 25 });
    return i.reply({ content: list.length ? list.map(x => "<@" + x.principalId + ">").join("\n") : "No trusted users.", ephemeral: true });
  }
}
