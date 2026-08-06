import http from 'node:http'
import { config } from './config.js'
import { listOutbox, getSession, setSession, addOutboxMessage } from './db.js'
import { saveSnapshot, loadSnapshot } from './bridge/snapshot.js'
import { computeBoard, runTick, chatWithTony } from './tick.js'
import { startDiscord, discordStatus, sendDiscordDm } from './comms/discord.js'
import { fetchWorldNews, countryBuckets } from './news/webz.js'

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
}

async function readJson(req) {
  const chunks = []
  for await (const c of req) chunks.push(c)
  if (!chunks.length) return {}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function send(res, status, data) {
  cors(res)
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(data))
}

async function ollamaHealth() {
  if (!config.ollamaModel) return { ok: false, configured: false }
  try {
    const res = await fetch(`${config.ollamaBaseUrl}/api/tags`)
    return { ok: res.ok, configured: true }
  } catch {
    return { ok: false, configured: true }
  }
}

const server = http.createServer(async (req, res) => {
  cors(res)
  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    return res.end()
  }

  const url = new URL(req.url || '/', `http://127.0.0.1:${config.port}`)
  const path = url.pathname

  try {
    if (req.method === 'GET' && path === '/health') {
      const disc = discordStatus()
      const ollama = await ollamaHealth()
      const snap = loadSnapshot()
      return send(res, 200, {
        ok: true,
        name: 'TONY',
        systems: {
          aiCore: { ok: true, label: ollama.ok ? 'Ollama+rules' : 'rules' },
          memory: { ok: true },
          newsFeed: { ok: Boolean(config.webzToken), label: config.webzToken ? 'Webz' : 'off' },
          calendar: { ok: Boolean(snap?.dailyTasks || snap?.workShifts) },
          server: { ok: true },
          discord: disc,
          ollama,
        },
        asOf: snap?.asOf || null,
        lastTick: getSession('lastTick'),
      })
    }

    if (req.method === 'POST' && path === '/snapshot') {
      const body = await readJson(req)
      const saved = saveSnapshot(body)
      return send(res, 200, { ok: true, asOf: saved.asOf })
    }

    if (req.method === 'GET' && path === '/board') {
      return send(res, 200, { ok: true, ...computeBoard() })
    }

    if (req.method === 'GET' && path === '/outbox') {
      const limit = Number(url.searchParams.get('limit') || 30)
      return send(res, 200, { ok: true, messages: listOutbox(limit) })
    }

    if (req.method === 'POST' && path === '/tick') {
      const body = await readJson(req).catch(() => ({}))
      const result = await runTick({ force: Boolean(body.force) })
      return send(res, 200, { ok: true, ...result })
    }

    if (req.method === 'POST' && path === '/chat') {
      const body = await readJson(req)
      const message = (body.message || '').trim()
      if (!message) return send(res, 400, { ok: false, error: 'message required' })
      addOutboxMessage({ channel: 'app', direction: 'in', type: 'chat', body: message })
      const { reply } = await chatWithTony(message)
      addOutboxMessage({ channel: 'app', direction: 'out', type: 'chat', body: reply })
      return send(res, 200, { ok: true, reply })
    }

    if (req.method === 'POST' && path === '/ack') {
      setSession('activeTask', null)
      return send(res, 200, { ok: true })
    }

    if (req.method === 'GET' && path === '/news') {
      const q = url.searchParams.get('q') || 'topic:"financial and economic news" OR geopolitics OR markets OR "oil prices"'
      const news = await fetchWorldNews({ q, size: 10 })
      if (!news.ok) return send(res, 502, news)
      return send(res, 200, {
        ok: true,
        articles: news.articles,
        countries: countryBuckets(news.articles),
        cached: news.cached,
      })
    }

    if (req.method === 'POST' && path === '/notify') {
      const body = await readJson(req)
      await sendDiscordDm(body.text || 'ping', body.type || 'insight')
      return send(res, 200, { ok: true })
    }

    return send(res, 404, { ok: false, error: 'not found' })
  } catch (err) {
    console.error('[tony]', err)
    return send(res, 500, { ok: false, error: err.message })
  }
})

await startDiscord()

server.listen(config.port, '127.0.0.1', () => {
  console.log(`[tony] Command companion on http://127.0.0.1:${config.port}`)
  console.log(`[tony] Tick every ${Math.round(config.tickMs / 60000)} min`)
})

setInterval(() => {
  runTick().catch((err) => console.warn('[tony] tick error', err.message))
}, config.tickMs)

// First tick shortly after boot
setTimeout(() => {
  runTick().catch(() => {})
}, 5000)
