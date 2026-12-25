# Security and deployment notes

## Discord permissions
Use the minimum permissions required by enabled features. Audit-log attribution requires View Audit Log. Channel lockdown requires Manage Channels and may not be able to override channel-specific integrations or Discord-managed permissions. The bot cannot manage roles above its highest role.

## Response policies
ALERT is the default and safest response. Configure escalating actions only after testing in a private server. The baseline engine does not automatically ban or strip permissions from an actor based on one audit event. Audit log entries can arrive late, be unavailable, or identify an integration rather than a human.

## OAuth
Use Discord OAuth2 identify + guilds scopes. Keep client secrets and session secrets server-side. Set secure cookies behind HTTPS. Restrict dashboard access to guild owners or members with Manage Guild; API routes independently verify access.

## Backups
Snapshots cover supported guild metadata, roles, channels, and permission overwrites. They do not include messages, attachments, member data, or bot tokens. Restore is intentionally additive and does not delete existing content.

## Incident response
Test NORMAL, STRICT, and EMERGENCY modes in a non-production guild. Keep the owner account secure with MFA and maintain a recovery path independent of this bot.
