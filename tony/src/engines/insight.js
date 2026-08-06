/** Pattern detectors — Life HQ data only */

function weekAgo() {
  const d = new Date()
  d.setDate(d.getDate() - 7)
  return d
}

function daysAgo(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d
}

function dateKey(iso) {
  return (iso || '').slice(0, 10)
}

export function runInsights(snap) {
  if (!snap) return []
  const out = []
  const since = weekAgo()

  const sleeps = (snap.sleepSessions || [])
    .filter((s) => s.durationHours && s.wakeAt)
    .slice(0, 14)

  const lateNights = sleeps.filter((s) => {
    if (!s.bedAt) return false
    const h = new Date(s.bedAt).getHours()
    return h >= 1 && h <= 4
  })
  if (lateNights.length >= 3) {
    out.push({
      id: 'late-sleep-streak',
      title: 'Late nights stacking up',
      body: `You hit bed between 1–4am on ${lateNights.length} of the last ${sleeps.length} logged nights. That usually tanks next-day focus.`,
      importanceScore: 8,
      domain: 'body',
      recommendation: 'Pick a hard lights-out tonight. Even one early night breaks the streak.',
    })
  }

  const shortSleep = sleeps.filter((s) => s.durationHours < 6).length
  if (shortSleep >= 3) {
    out.push({
      id: 'short-sleep-trend',
      title: 'Sleep debt building',
      body: `${shortSleep} recent nights under 6 hours. Energy and discipline XP usually follow.`,
      importanceScore: 7,
      domain: 'body',
      recommendation: 'Protect a 7h window tonight — treat it like a shift you cannot skip.',
    })
  }

  const xpWeek = (snap.xpEvents || []).filter((e) => new Date(e.createdAt) >= since)
  const discNet = xpWeek.filter((e) => e.stat === 'discipline').reduce((a, e) => a + e.amount, 0)
  if (discNet <= -20) {
    out.push({
      id: 'discipline-bleed',
      title: 'Discipline bleeding this week',
      body: `Net discipline XP this week: ${discNet}. Undone tasks / screen overages are eating the bar.`,
      importanceScore: 8,
      domain: 'discipline',
      recommendation: 'Close one open task in the next 20 minutes. Momentum > perfection.',
    })
  }

  const unpaid = (snap.workShifts || []).filter(
    (w) => (w.status || 'done') === 'done' && !w.paid
  )
  if (unpaid.length >= 3) {
    out.push({
      id: 'unpaid-shifts',
      title: 'Predicted pay piling up',
      body: `${unpaid.length} completed shifts still unpaid/predicted — not real money in the green total yet.`,
      importanceScore: 6,
      domain: 'wealth',
      recommendation: 'When payday hits, mark those shifts paid so Wealth stays honest.',
    })
  }

  const budgets = snap.budgets || []
  const txs = (snap.transactions || []).filter((t) => t.type === 'expense' && new Date(t.date) >= since)
  for (const b of budgets) {
    if (b.period !== 'weekly' && b.period !== 'monthly') continue
    const spent = txs
      .filter((t) => b.category === 'all' || t.category === b.category)
      .reduce((a, t) => a + t.amount, 0)
    const pct = b.amount > 0 ? spent / b.amount : 0
    if (pct >= 0.8) {
      out.push({
        id: `budget-${b.id}`,
        title: 'Budget pressure',
        body: `You're at ${Math.round(pct * 100)}% of a ${b.period} budget (${spent.toFixed(0)} / ${b.amount}).`,
        importanceScore: pct >= 1 ? 9 : 7,
        domain: 'wealth',
        recommendation: 'Slow discretionary spend until the period rolls over.',
      })
    }
  }

  const studyThis = (snap.studySessions || [])
    .filter((s) => s.durationMin && new Date(s.startedAt) >= since)
    .reduce((a, s) => a + s.durationMin, 0)
  const studyPrev = (snap.studySessions || [])
    .filter((s) => {
      const d = new Date(s.startedAt)
      return s.durationMin && d < since && d >= daysAgo(14)
    })
    .reduce((a, s) => a + s.durationMin, 0)
  if (studyPrev >= 60 && studyThis < studyPrev * 0.4) {
    out.push({
      id: 'study-collapse',
      title: 'Study minutes collapsed',
      body: `This week ${studyThis}m vs ~${studyPrev}m the week before. Mind XP will feel it.`,
      importanceScore: 7,
      domain: 'mind',
      recommendation: 'Block a 25-minute study sprint today — no phone, one subject.',
    })
  }

  // Night productivity heuristic from task completion hours if timestamps exist
  const completed = (snap.dailyTasks || []).filter((t) => t.done && t.completedAt)
  const nightDone = completed.filter((t) => {
    const h = new Date(t.completedAt).getHours()
    return h >= 19 && h <= 23
  }).length
  if (completed.length >= 5 && nightDone / completed.length >= 0.6) {
    out.push({
      id: 'night-productivity',
      title: 'You finish more at night',
      body: `${nightDone}/${completed.length} recent completions landed between 19:00–23:00.`,
      importanceScore: 6,
      domain: 'discipline',
      recommendation: 'Park hard tasks in a 19:00–21:00 block instead of fighting mornings.',
    })
  }

  // Mood after short sleep
  let badPairs = 0
  for (const s of sleeps.slice(0, 10)) {
    if (s.durationHours >= 6.5) continue
    const day = dateKey(s.wakeAt)
    const mood = (snap.moodEntries || []).find((m) => m.date === day)
    if (mood && mood.score <= 2) badPairs++
  }
  if (badPairs >= 2) {
    out.push({
      id: 'sleep-mood-link',
      title: 'Short sleep → low mood',
      body: `At least ${badPairs} times, short sleep lined up with a low mood check-in.`,
      importanceScore: 7,
      domain: 'body',
      recommendation: 'Treat sleep as mood infrastructure, not leftover time.',
    })
  }

  return out.sort((a, b) => b.importanceScore - a.importanceScore)
}
