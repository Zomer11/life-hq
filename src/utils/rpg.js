const STAT_KEYS = {
  wealth: 'wealthXp',
  mind: 'mindXp',
  body: 'bodyXp',
  discipline: 'disciplineXp',
}

export const STAT_LABELS = {
  wealth: 'Wealth',
  mind: 'Mind',
  body: 'Body',
  discipline: 'Discipline',
}

export function xpForLevel(level) {
  return 100 * level
}

export function levelFromXp(xp) {
  let level = 1
  let remaining = Math.max(0, xp)
  while (remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level)
    level++
  }
  return level
}

export function xpProgress(xp) {
  const level = levelFromXp(xp)
  let spent = 0
  for (let l = 1; l < level; l++) spent += xpForLevel(l)
  const current = xp - spent
  const needed = xpForLevel(level)
  return { level, current, needed, pct: needed > 0 ? (current / needed) * 100 : 0 }
}

export function overallLevel(profile) {
  const levels = ['wealth', 'mind', 'body', 'discipline'].map((s) =>
    levelFromXp(profile[STAT_KEYS[s]] || 0)
  )
  return Math.round(levels.reduce((a, b) => a + b, 0) / levels.length)
}

export function applyXpToProfile(profile, stat, amount) {
  const key = STAT_KEYS[stat]
  if (!key) return profile
  const next = { ...profile, [key]: Math.max(0, (profile[key] || 0) + amount) }
  next.overallLevel = overallLevel(next)
  return next
}

export function wealthXpFromPay(payAmount) {
  if (payAmount <= 0) return 10
  return Math.min(30, Math.max(10, Math.round(payAmount / 10)))
}

export function studyXpFromMinutes(minutes) {
  return Math.round((minutes / 30) * 20)
}

export function bodyXpFromSleep(hours, bedAt) {
  let xp = 0
  if (hours >= 7 && hours <= 9) xp += 25
  else if (hours < 5) xp -= 15

  if (bedAt) {
    const bed = new Date(bedAt)
    if (bed.getHours() >= 1 && bed.getHours() < 5) xp -= 15
  }
  return xp
}

export function todayStr(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
