import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from "discord.js";
import { getGuild, saveStore } from "./store.js";
export const commands = [
  new SlashCommandBuilder().setName("ping").setDescription("Check bot latency"),
  new SlashCommandBuilder().setName("security").setDescription("Configure server protection")
    .addSubcommand(s=>s.setName("status").setDescription("Show protection status"))
    .addSubcommand(s=>s.setName("enable").setDescription("Enable monitoring"))
    .addSubcommand(s=>s.setName("disable").setDescription("Disable monitoring"))
    .addSubcommand(s=>s.setName("setlog").setDescription("Set security alert channel").addChannelOption(o=>o.setName("channel").setDescription("Alert channel").addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement).setRequired(true)))
    .addSubcommand(s=>s.setName("logs").setDescription("Show recent incidents"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName("whitelist").setDescription("Manage trusted users")
    .addSubcommand(s=>s.setName("add").setDescription("Trust a user").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)))
    .addSubcommand(s=>s.setName("remove").setDescription("Remove a trusted user").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)))
    .addSubcommand(s=>s.setName("list").setDescription("List trusted users"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
].map(c=>c.toJSON());
export async function handleCommand(i) {
  if (!i.guild) return i.reply({content:"Use this command in a server.",ephemeral:true});
  if (i.commandName==="ping") return i.reply({content:"🏓 Pong · "+Math.round(i.client.ws.ping)+" ms",ephemeral:true});
  if (!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) return i.reply({content:"Manage Server permission required.",ephemeral:true});
  const g=getGuild(i.guild.id), sub=i.options.getSubcommand();
  if (i.commandName==="security") {
    if (sub==="enable") { g.enabled=true; await saveStore(); return i.reply({content:"🛡️ Monitoring enabled. Alerts only.",ephemeral:true}); }
    if (sub==="disable") { g.enabled=false; await saveStore(); return i.reply({content:"Monitoring disabled.",ephemeral:true}); }
    if (sub==="setlog") { const c=i.options.getChannel("channel",true); g.logChannelId=c.id; await saveStore(); return i.reply({content:"Alerts will be sent to <#"+c.id+">.",ephemeral:true}); }
    if (sub==="status") return i.reply({content:"Monitoring: **"+(g.enabled?"ON":"OFF")+"**\nAlert channel: "+(g.logChannelId?"<#"+g.logChannelId+">":"Not configured")+"\nTrusted users: "+g.trusted.length+"\nResponse: ALERT ONLY",ephemeral:true});
    const rows=g.incidents.slice(0,8);
    return i.reply({content:rows.length?rows.map(x=>"• "+x.action+" — "+x.severity+" — <t:"+Math.floor(x.at/1000)+":R>").join("\n"):"No incidents recorded.",ephemeral:true});
  }
  if (i.commandName==="whitelist") {
    const u=i.options.getUser("user");
    if (sub==="add"&&u) { if(!g.trusted.includes(u.id))g.trusted.push(u.id); await saveStore(); return i.reply({content:"Trusted "+u.tag+".",ephemeral:true}); }
    if (sub==="remove"&&u) { if(u.id===i.guild.ownerId)return i.reply({content:"Server owner is always trusted.",ephemeral:true}); g.trusted=g.trusted.filter(x=>x!==u.id); await saveStore(); return i.reply({content:"Removed "+u.tag+".",ephemeral:true}); }
    return i.reply({content:g.trusted.length?g.trusted.map(x=>"<@"+x+">").join("\n"):"No trusted users.",ephemeral:true});
  }
}
