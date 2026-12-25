import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { dirname } from "node:path";
const FILE = process.env.DATA_FILE || "./data/guard-data.json";
const blank = () => ({ guilds: {} });
let state = blank();
let saveQueue = Promise.resolve();
export async function loadStore() {
  try { state = JSON.parse(await readFile(FILE, "utf8")); }
  catch (e) { if (e.code !== "ENOENT") console.error("Store read failed:", e.message); state = blank(); }
}
export function getGuild(id) {
  return state.guilds[id] ??= { enabled: false, logChannelId: null, trusted: [], incidents: [] };
}
export function saveStore() {
  saveQueue = saveQueue.then(async () => {
    await mkdir(dirname(FILE), { recursive: true });
    const tmp = FILE + ".tmp";
    await writeFile(tmp, JSON.stringify(state), "utf8");
    await rename(tmp, FILE);
  }).catch(e => console.error("Store save failed:", e.message));
  return saveQueue;
}
export async function recordIncident(guildId, incident) {
  const g = getGuild(guildId);
  g.incidents.unshift(incident);
  g.incidents.length = Math.min(g.incidents.length, 30);
  await saveStore();
}
