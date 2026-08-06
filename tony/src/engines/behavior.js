/** Rule-based behavior from Life HQ snapshot */

function hoursSince(iso) {
  if (!iso) return Infinity
  return (Date.now() - new Date(iso).getTime()) / 36e5
}

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

export function runBehavior(snap) {
  if (!snap) {
    return { state: 'focused', momentumScore: 0, reasons: ['No snapshot yet'] }
  }

  const today = todayStr()
  const sleep = (snap.sleepSessions || []).find((s) => s.wakeAt && s.durationHours)
  const tasks = (snap.dailyTasks || []).filter((t) => t.date === today)
  const open = tasks.filter((t) => !t.done)
  const done = tasks.filter((t) => t.done)
  const studyMin = (snap.studySessions || [])
    .filter((s) => s.startedAt?.startsWith(today) && s.durationMin)
    .reduce((a, s) => a + s.durationMin, 0)
  const screen = (snap.screenLogs || []).find((s) => s.date === today)
  const screenCap = snap.profile?.screenCapMinutes ?? 180
  const recentXp = (snap.xpEvents || []).filter((e) => hoursSince(e.createdAt) <= 48)
  const xpNet = recentXp.reduce((a, e) => a + (e.amount || 0), 0)

  let score = 0
  const reasons = []

  if (sleep?.durationHours != null) {
    if (sleep.durationHours < 5) {
      score -= 3
      reasons.push('Very short sleep')
    } else if (sleep.durationHours < 6.5) {
      score -= 1
      reasons.push('Low sleep')
    } else if (sleep.durationHours >= 7 && sleep.durationHours <= 9) {
      score += 1
      reasons.push('Solid sleep')
    }
  }

  if (open.length >= 4 && done.length === 0) {
    score -= 2
    reasons.push('Many open tasks, none done')
  } else if (done.length > 0) {
    score += 1
    reasons.push('Tasks moving')
  }

  if (studyMin >= 30) {
    score += 1
    reasons.push('Studied today')
  }

  if (screen?.minutes != null && screen.minutes > screenCap) {
    score -= 1
    reasons.push('Over screen cap')
  }

  if (xpNet > 20) score += 1
  if (xpNet < -15) score -= 1

  score = Math.max(-5, Math.min(5, score))

  let state = 'focused'
  if (sleep?.durationHours < 6 || (sleep?.bedAt && (() => {
    const h = new Date(sleep.bedAt).getHours()
    return h >= 1 && h <= 4
  })())) {
    state = 'tired'
  } else if (open.length >= 3 && studyMin < 15 && score <= 0) {
    state = 'procrastinating'
  }

  const energy = Math.round(50 + score * 8 + (sleep?.durationHours ? Math.min(20, sleep.durationHours * 2) : 0))
  const focus =
    state === 'tired' ? 'Low' : state === 'procrastinating' ? 'Scattered' : score >= 2 ? 'High' : 'Medium'

  return {
    state,
    momentumScore: score,
    energy: Math.max(5, Math.min(100, energy)),
    focus,
    reasons,
    today: { open: open.length, done: done.length, studyMin },
  }
}
