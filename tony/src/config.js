import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '..', '.env') })

function clean(v) {
  return v == null ? '' : String(v).trim()
}

export const config = {
  port: Number(clean(process.env.PORT) || 8787),
  tickMs: Number(clean(process.env.TICK_MS) || 12 * 60 * 1000),
  discordToken: clean(process.env.DISCORD_TOKEN),
  discordUserId: clean(process.env.DISCORD_USER_ID),
  ollamaBaseUrl: clean(process.env.OLLAMA_BASE_URL) || 'http://127.0.0.1:11434',
  ollamaModel: clean(process.env.OLLAMA_MODEL),
  webzToken: clean(process.env.WEBZ_API_TOKEN),
  dataDir: path.join(__dirname, '..', 'data'),
  insightThreshold: 7,
  maxProactivePerDay: 3,
}
