import { config } from './config.js'
import {
  getSession,
  setSession,
  wasInsightSent,
  markInsightSent,
  countProactiveToday,
  listMemories,
  addMemory,
} from './db.js'
import { loadSnapshot } from './bridge/snapshot.js'
import { runBehavior } from './engines/behavior.js'
import { runInsights } from './engines/insight.js'
import { runAvoidance, buildTaskSuggestion } from './engines/avoidance.js'
import { formatProactive, escalateTone } from './comms/format.js'
import { sendDiscordDm } from './comms/discord.js'
import { fetchWorldNews } from './news/webz.js'

export function computeBoard(snap = loadSnapshot()) {
  const behavior = runBehavior(snap)
  const insights = runInsights(snap)
  const avoiding = runAvoidance(snap)
  const task = buildTaskSuggestion(behavior, insights, avoiding)
  const memories = listMemories(20)
  return { asOf: snap?.asOf || null, behavior, insights, avoiding, task, memories }
}

export async function runTick({ force = false } = {}) {
  const snap = loadSnapshot()
  const board = computeBoard(snap)
  const sentToday = countProactiveToday()

  setSession('lastTick', {
    at: new Date().toISOString(),
    behavior: board.behavior,
    insightCount: board.insights.length,
    avoiding: board.avoiding.length,
  })

  // Seed preference memory once
  if (!getSession('seededPrefs')) {
    addMemory({
      kind: 'preference',
      text: 'Wants proactive AI companion + dashboards + world news',
      importance: 7,
      source: 'bootstrap',
    })
    addMemory({
      kind: 'goal',
      text: 'Build TONY — watches context, notices, suggests, helps execute',
      importance: 9,
      source: 'bootstrap',
    })
    setSession('seededPrefs', true)
  }

  if (!force && sentToday >= config.maxProactivePerDay) {
    return { ...board, sent: null, reason: 'daily-cap' }
  }

  const active = getSession('activeTask')
  if (active?.id) {
    const ticks = (active.ticksIgnored || 0) + 1
    const updated = { ...active, ticksIgnored: ticks }
    setSession('activeTask', updated)
    if (ticks >= 3 && ticks % 3 === 0) {
      const tone = Math.min(2, Math.floor(ticks / 3))
      const body = escalateTone(tone, `Still open: **${active.title}**\n${active.body}`)
      await sendDiscordDm(body, 'warning')
      return { ...board, sent: { type: 'warning', ...active }, reason: 'escalate' }
    }
  }

  const topInsight = board.insights.find((i) => i.importanceScore >= config.insightThreshold)
  if (topInsight) {
    const day = new Date().toISOString().slice(0, 10)
    const dedupe = `${topInsight.id}:${day}`
    if (!wasInsightSent(dedupe)) {
      const text = formatProactive({
        type: 'insight',
        title: topInsight.title,
        body: topInsight.body,
        recommendation: topInsight.recommendation,
      })
      await sendDiscordDm(text, 'insight')
      markInsightSent(dedupe)
      return { ...board, sent: topInsight, reason: 'insight' }
    }
  }

  if (!active && board.task) {
    setSession('activeTask', { ...board.task, ticksIgnored: 0, createdAt: new Date().toISOString() })
    const text = formatProactive({
      type: 'task',
      title: board.task.title,
      body: board.task.body,
    })
    await sendDiscordDm(text, 'task')
    return { ...board, sent: board.task, reason: 'task' }
  }

  // Soft news ping once per day if nothing else
  if (force || sentToday === 0) {
    const news = await fetchWorldNews({ q: 'topic:"financial and economic news" OR geopolitics OR "central bank" OR markets', size: 3 })
    if (news.ok && news.articles.length) {
      const lines = news.articles.slice(0, 3).map((a, i) => `${i + 1}. ${a.title}`).join('\n')
      const text = formatProactive({
        type: 'brief',
        title: 'World pulse',
        body: lines,
        recommendation: 'Open Command Center → News for impact bars.',
      })
      await sendDiscordDm(text, 'brief')
      return { ...board, sent: { type: 'brief' }, reason: 'news-brief', news }
    }
  }

  return { ...board, sent: null, reason: 'quiet' }
}

export async function chatWithTony(message) {
  const board = computeBoard()
  const lower = message.toLowerCase()

  if (lower.includes('status') || lower.includes('how am i')) {
    return {
      reply: `State: **${board.behavior.state}** · momentum ${board.behavior.momentumScore} · energy ${board.behavior.energy}% · focus ${board.behavior.focus}. Open tasks today: ${board.behavior.today?.open ?? 0}.`,
    }
  }
  if (lower.includes('avoid') || lower.includes('delay')) {
    if (!board.avoiding.length) return { reply: 'Nothing flagged as chronically delayed right now.' }
    return {
      reply: board.avoiding
        .slice(0, 3)
        .map((a) => `• ${a.title} (~${a.days}d)`)
        .join('\n'),
    }
  }
  if (lower.includes('insight') || lower.includes('notice')) {
    const top = board.insights[0]
    if (!top) return { reply: 'No high-signal patterns yet — keep logging sleep, tasks, and XP.' }
    return { reply: `${top.title}\n${top.body}\n→ ${top.recommendation}` }
  }

  // Optional Ollama polish
  if (config.ollamaModel) {
    try {
      const mem = board.memories
        .slice(0, 8)
        .map((m) => `- (${m.kind}) ${m.text}`)
        .join('\n')
      const prompt = `You are TONY, a calm precise slightly assertive life operator. User said: "${message}"\nContext: state=${board.behavior.state} momentum=${board.behavior.momentumScore}\nMemories:\n${mem}\nReply in 2-4 short sentences.`
      const res = await fetch(`${config.ollamaBaseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: config.ollamaModel, prompt, stream: false }),
      })
      if (res.ok) {
        const data = await res.json()
        if (data.response) return { reply: data.response.trim() }
      }
    } catch {
      /* fall through */
    }
  }

  return {
    reply:
      'Watching your Life HQ context. Try: "status", "what am I avoiding", or "insights". Discord is the voice; this board is the command center.',
  }
}
