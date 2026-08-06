import { config } from '../config.js'
import { addOutboxMessage } from '../db.js'

let client = null
let ready = false

export function discordStatus() {
  return {
    configured: Boolean(config.discordToken && config.discordUserId),
    ready,
  }
}

export async function startDiscord() {
  if (!config.discordToken || !config.discordUserId) {
    console.log('[tony] Discord not configured — local outbox only')
    return null
  }

  try {
    const { Client, GatewayIntentBits, Partials } = await import('discord.js')
    client = new Client({
      intents: [GatewayIntentBits.DirectMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.Guilds],
      partials: [Partials.Channel],
    })

    client.once('ready', () => {
      ready = true
      console.log(`[tony] Discord online as ${client.user.tag}`)
    })

    client.on('messageCreate', async (msg) => {
      if (msg.author.bot) return
      if (msg.author.id !== config.discordUserId) return
      const text = (msg.content || '').trim()
      if (!text) return
      addOutboxMessage({
        channel: 'discord',
        direction: 'in',
        type: 'chat',
        body: text,
      })
      // Lightweight ack — full LLM chat comes later
      if (/^(status|tony status)$/i.test(text)) {
        await msg.reply('TONY online. Snapshot + engines running. Check the Command Center for the full board.')
      } else if (/remind/i.test(text)) {
        await msg.reply('Noted. I logged that — open Life HQ / Command Center to pin it as a task if needed.')
      } else {
        await msg.reply('Got it. I am watching your Life HQ context — Discord is the voice, the dashboard is the board.')
      }
    })

    await client.login(config.discordToken)
    return client
  } catch (err) {
    console.warn('[tony] Discord failed to start:', err.message)
    return null
  }
}

export async function sendDiscordDm(text, type = 'insight') {
  addOutboxMessage({ channel: ready ? 'discord' : 'local', direction: 'out', type, body: text })

  if (!client || !ready || !config.discordUserId) {
    console.log(`[tony:outbox/${type}]`, text.slice(0, 120))
    return { ok: true, delivered: false }
  }

  try {
    const user = await client.users.fetch(config.discordUserId)
    await user.send(text.slice(0, 1900))
    return { ok: true, delivered: true }
  } catch (err) {
    console.warn('[tony] DM failed:', err.message)
    return { ok: false, error: err.message }
  }
}
