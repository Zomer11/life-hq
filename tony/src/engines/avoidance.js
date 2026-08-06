import { addMemory } from '../db.js'

/** Track delayed / avoided work from dailyTasks */

function daysBetween(a, b) {
  const ms = new Date(b).setHours(0, 0, 0, 0) - new Date(a).setHours(0, 0, 0, 0)
  return Math.floor(ms / 864e5)
}

export function runAvoidance(snap) {
  if (!snap) return []
  const today = new Date().toISOString().slice(0, 10)
  const byTitle = new Map()

  for (const t of snap.dailyTasks || []) {
    if (t.done) continue
    const key = (t.title || '').trim().toLowerCase()
    if (!key) continue
    const prev = byTitle.get(key) || { title: t.title, dates: new Set(), first: t.date }
    prev.dates.add(t.date)
    if (t.date < prev.first) prev.first = t.date
    byTitle.set(key, prev)
  }

  const avoiding = []
  for (const item of byTitle.values()) {
    const span = daysBetween(item.first, today)
    const repeats = item.dates.size
    if (span >= 3 || repeats >= 3) {
      const text = `Keeps delaying: "${item.title}" (${repeats} open days, since ${item.first})`
      addMemory({ kind: 'avoidance', text, importance: 8, source: 'avoidance-engine' })
      avoiding.push({
        title: item.title,
        days: Math.max(span, repeats),
        first: item.first,
        message: `You mentioned "${item.title}" was on the list but it has been open ~${Math.max(span, repeats)} days. Want to schedule 20 minutes now?`,
      })
    }
  }

  return avoiding.sort((a, b) => b.days - a.days)
}

export function buildTaskSuggestion(behavior, insights, avoiding) {
  if (avoiding[0]) {
    return {
      id: `avoid-${avoiding[0].title}`,
      title: `20 min on: ${avoiding[0].title}`,
      body: avoiding[0].message,
      type: 'task',
    }
  }
  if (behavior?.state === 'tired') {
    return {
      id: 'tired-wind-down',
      title: 'Protect sleep tonight',
      body: 'You look tired. Set a hard lights-out and cut screens 30 min before.',
      type: 'task',
    }
  }
  if (behavior?.state === 'procrastinating') {
    return {
      id: 'one-small-task',
      title: 'One 15-minute close',
      body: 'Pick the smallest open task and finish only that. Starting is the blocker.',
      type: 'task',
    }
  }
  const top = insights?.[0]
  if (top?.recommendation) {
    return {
      id: `from-${top.id}`,
      title: top.title,
      body: top.recommendation,
      type: 'task',
    }
  }
  return null
}
