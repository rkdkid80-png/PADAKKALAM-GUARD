# PADAKKALAM GUARD 👑

A gold-and-black Discord security bot and dashboard for community servers. This first implementation provides multi-signal anti-nuke burst detection, trusted users, incident history, Discord OAuth-protected overview access, and a responsive dashboard.

> **Important:** Discord audit events can be delayed or unavailable. Monitoring is best-effort, not a guarantee against attacks. This release records and alerts on suspicious signals; it does not automatically ban members or delete/restore server content.

## Stack
- Node.js 20+, TypeScript, discord.js v14, Express, Socket.IO
- Prisma ORM + SQLite by default
- React, Vite, Tailwind CSS, Framer Motion, Lucide

## Setup
1. Create a Discord application and bot in the [Discord Developer Portal](https://discord.com/developers/applications).
2. Enable the bot and copy its token. Keep the token private.
3. Add the OAuth2 redirect URL exactly as configured below.
4. Copy `.env.example` to `.env`, then fill in the required values.
5. Run `npm install`.
6. Run `npm run db:generate` and `npm run db:migrate`.
7. Run `npm run deploy:commands`.
8. Run `npm run dev`.

For production, use `npm run build && npm start` behind HTTPS.

## Environment
- `DISCORD_TOKEN`: bot token.
- `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET`: application OAuth credentials.
- `DISCORD_REDIRECT_URI`: for example `https://your-domain.example/auth/discord/callback`.
- `DASHBOARD_BASE_URL`: dashboard origin, for example `https://your-domain.example`.
- `SESSION_SECRET`: at least 32 random characters.
- `DATABASE_URL`: SQLite default is `file:./dev.db`.

The dashboard uses Discord OAuth2 `identify guilds` scopes. Its overview endpoint checks that the signed-in user owns the requested server or has Manage Server permission. Set `NODE_ENV=production` behind HTTPS so session cookies use the Secure flag. Never commit `.env`.

## Bot invite permissions
Use the `bot` and `applications.commands` scopes. For this alert-only baseline, start with View Channels and View Audit Log. Add permissions only when enabling a feature that needs them. Do not give Administrator just for convenience.

## Current slash commands
- `/ping`
- `/security status`
- `/security enable` and `/security disable`
- `/security logs`
- `/security setlog channel:#security-logs`
- `/whitelist add`, `/whitelist remove`, and `/whitelist list`

Security configuration commands require Manage Server permission. The server owner is always trusted.

## Current limitations
- The protection engine watches channel/role deletion, bans, kicks, webhook changes, server setting changes, bot additions, emoji/sticker deletion, and member prune audit events. It scores suspicious actions by actor over a rolling 15-second window and sends a HIGH-severity possible-nuke alert when the burst score is high. It records incidents and audit events. It does not automatically ban, kick, lock channels, or restore deleted content. Detection is best-effort: Discord audit logs may be delayed, missing, or attribute actions to integrations.
- Dashboard data is read-only in this release.
- Backups, lockdown controls, full configuration UI, and automated recovery are planned but are not implemented yet.
- Message history, deleted messages, and attachments are not backed up.
- Audit-log attribution can be missing or identify an integration rather than a human.

## Scripts
- `npm run dev` — development server and bot
- `npm run build` — compile backend and build dashboard
- `npm start` — production server
- `npm run db:generate` — generate Prisma client
- `npm run db:migrate` — create/apply development migration
- `npm run deploy:commands` — register global slash commands
- `npm run typecheck` — TypeScript check

Read [docs/SECURITY.md](docs/SECURITY.md) before inviting the bot to a production server.
