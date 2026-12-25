import "dotenv/config";
import { z } from "zod";
const schema=z.object({NODE_ENV:z.string().default("development"),PORT:z.coerce.number().default(3000),DISCORD_TOKEN:z.string().min(1),DISCORD_CLIENT_ID:z.string().optional(),DISCORD_CLIENT_SECRET:z.string().optional(),DISCORD_REDIRECT_URI:z.string().optional(),SESSION_SECRET:z.string().min(32),DASHBOARD_BASE_URL:z.string().default("http://localhost:3000")});
export const env=schema.parse(process.env);
