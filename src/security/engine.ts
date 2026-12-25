import { AuditLogEvent, Guild, type GuildAuditLogsEntry } from "discord.js";
import { db } from "../db.js";
type Signal={key:string;action:AuditLogEvent;label:string};
const signals:Signal[]=[
 {key:"channel_delete",action:AuditLogEvent.ChannelDelete,label:"Channel deleted"},
 {key:"role_delete",action:AuditLogEvent.RoleDelete,label:"Role deleted"},
 {key:"guild_update",action:AuditLogEvent.GuildUpdate,label:"Server settings changed"},
 {key:"webhook_create",action:AuditLogEvent.WebhookCreate,label:"Webhook created"},
 {key:"bot_add",action:AuditLogEvent.BotAdd,label:"Bot added"}
];
const recent=new Map<string,number[]>();
export async function inspectAuditEvent(guild:Guild,entry:GuildAuditLogsEntry){
 const signal=signals.find(s=>s.action===entry.action); if(!signal)return;
 const config=await db.securityConfig.findUnique({where:{guildId:guild.id}});
 if(!config?.enabled)return;
 const trusted=entry.executorId?await db.trustedPrincipal.findFirst({where:{guildId:guild.id,principalId:entry.executorId}}):null;
 if(trusted || entry.executorId===guild.ownerId)return;
 const module=await db.protectionModule.findUnique({where:{guildId_key:{guildId:guild.id,key:signal.key}}});
 if(module && !module.enabled)return;
 const threshold=module?.threshold??3,windowMs=(module?.windowSeconds??15)*1000;
 const bucketKey=guild.id+":"+signal.key+":"+(entry.executorId??"unknown"),now=Date.now();
 const bucket=(recent.get(bucketKey)??[]).filter(t=>now-t<=windowMs);bucket.push(now);recent.set(bucketKey,bucket);
 const severity=bucket.length>=threshold?"HIGH":"MEDIUM";
 const incident=await db.securityIncident.create({data:{guildId:guild.id,actorId:entry.executorId??null,targetId:entry.targetId??null,action:signal.key,severity,reason:signal.label+" (audit log signal)",response:"ALERT_ONLY"}});
 if(config.logChannelId){const channel=await guild.channels.fetch(config.logChannelId).catch(()=>null);if(channel?.isTextBased()&&"send" in channel) await channel.send({content:"⚠️ **PADAKKALAM GUARD — Security signal**\n"+signal.label+"\nActor: "+(entry.executor?.tag??"Unknown")+"\nSeverity: "+severity+" · Incident: "+incident.id}).catch(()=>{});}
}
