# PADAKKALAM GUARD 👑

Premium Discord server security: audit-log-aware anti-nuke detection, raid signals, trusted principals, incident history, configuration backups, emergency lockdown and a live dashboard.

> Security-first release note: Discord does not expose every action reliably or instantly. Detection is best-effort, audit-log attribution can be unavailable, and no automated response is guaranteed to stop an attack. The default response is alert + incident recording; destructive punishments are deliberately not enabled by default.

## Stack
- Node.js 20+, TypeScript, discord.js v14, Express, Socket.IO
- Prisma ORM with SQLite by default; PostgreSQL via DATABASE_URL
- React, Vite, Tailwind CSS, Recharts, Framer Motion

## Quick start
1. Copy .env.example to .env and fill in Discord application credentials.
2. Invite the bot with bot and applications.commands scopes. Grant View Audit Log, Manage Channels, Manage Roles, Ban Members, Kick Members, Manage Webhooks, and View Channels only when required by enabled modules.
3. npm install
4. npm run db:generate && npm run db:migrate
5. npm run dev

For production: npm run build && npm start.

## Safety model
- Owner identity is always protected and cannot be removed from trusted principals.
- An incident needs corroborating signals before automated escalation.
- Missing audit-log attribution never results in punishing an arbitrary member.
- Lockdown records the exact overwrite values it changes and restores only those values.
- Backup restore is additive/partial: it never deletes existing channels or roles.
- Discord message history is not backed up; Discord does not provide a general way to restore deleted messages.
- Configure the bot role below the server owner and above only the roles it must manage.

## Commands
/help, /ping, /security status|setup|enable|disable|lockdown|unlock|config|logs|test, /antinuke status|enable|disable, /whitelist add|remove|list|info, /backup create|list|preview|restore.

Commands that change security state are restricted to the guild owner or configured security managers. See docs/SECURITY.md.

## Dashboard
The web app uses Discord OAuth2. Set DASHBOARD_BASE_URL, DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, and a strong SESSION_SECRET. The callback URL is DASHBOARD_BASE_URL/auth/discord/callback. Dashboard sessions use secure, HTTP-only cookies in production. Never commit .env.

## Environment
See .env.example. SQLite is the default. For PostgreSQL, set a PostgreSQL DATABASE_URL and use the matching Prisma provider in prisma/schema.prisma before running migrations.

## Scripts
- npm run dev — API + bot + dashboard Vite development server
- npm run build — production frontend and backend build
- npm start — production server
- npm run db:generate — Prisma client
- npm run db:migrate — development migration
- npm run deploy:commands — register slash commands

## Current implementation scope
The project includes a functioning baseline for security event detection, persistence, commands, OAuth dashboard APIs, live incident updates, backup snapshots, and additive restore. Discord permissions and API limitations apply. Review settings in a test server before enabling automatic responses.
