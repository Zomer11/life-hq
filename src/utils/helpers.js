export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

/** Parse YYYY-MM-DD as a local calendar date (avoids UTC off-by-one). */
export function parseLocalDate(dateStr) {
  if (!dateStr) return new Date(NaN)
  const raw = String(dateStr).split('T')[0]
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (match) {
    const y = Number(match[1])
    const m = Number(match[2]) - 1
    const d = Number(match[3])
    return new Date(y, m, d)
  }
  return new Date(dateStr)
}

export function toLocalDateStr(date = new Date()) {
  const d = date instanceof Date ? date : parseLocalDate(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function formatCurrency(amount, currency = 'AUD') {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount)
}

export function formatDate(dateStr) {
  return parseLocalDate(dateStr).toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateShort(dateStr) {
  return parseLocalDate(dateStr).toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
  })
}

export function getStartOfWeek(date = new Date()) {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  d.setDate(diff)
  d.setHours(0, 0, 0, 0)
  return d
}

export function getStartOfMonth(date = new Date()) {
  const d = new Date(date)
  d.setDate(1)
  d.setHours(0, 0, 0, 0)
  return d
}

export function isThisWeek(dateStr) {
  const weekStart = getStartOfWeek()
  const d = new Date(dateStr)
  return d >= weekStart
}

export function isThisMonth(dateStr) {
  const monthStart = getStartOfMonth()
  const d = new Date(dateStr)
  return d >= monthStart
}

export function getWeekNumber(date) {
  const d = new Date(date)
  const startOfYear = new Date(d.getFullYear(), 0, 1)
  const diff = d - startOfYear
  return Math.ceil((diff / 86400000 + startOfYear.getDay() + 1) / 7)
}

export function getWeeksData(transactions, numWeeks = 8) {
  const weeks = []
  const now = new Date()

  for (let i = numWeeks - 1; i >= 0; i--) {
    const weekStart = getStartOfWeek(new Date(now.getTime() - i * 7 * 86400000))
    const weekEnd = new Date(weekStart.getTime() + 7 * 86400000)

    const weekTx = transactions.filter((t) => {
      if (t.predicted) return false
      const d = parseLocalDate(t.date)
      return d >= weekStart && d < weekEnd
    })

    const income = weekTx
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0)
    const expenses = weekTx
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0)

    weeks.push({
      label: `W${getWeekNumber(weekStart)}`,
      income,
      expenses,
      net: income - expenses,
    })
  }
  return weeks
}

export function getCategoryTotals(transactions, categories) {
  const totals = {}
  transactions
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      totals[t.category] = (totals[t.category] || 0) + t.amount
    })

  return Object.entries(totals)
    .map(([catId, total]) => {
      const cat = categories.find((c) => c.id === catId) || {
        name: catId,
        color: '#8888a0',
      }
      return { id: catId, name: cat.name, color: cat.color, total }
    })
    .sort((a, b) => b.total - a.total)
}

export function calculateSavingsRate(transactions, numWeeks = 4) {
  const now = new Date()
  const cutoff = new Date(now.getTime() - numWeeks * 7 * 86400000)
  const recent = transactions.filter((t) => new Date(t.date) >= cutoff)

  const income = recent
    .filter((t) => t.type === 'income' && !t.predicted)
    .reduce((s, t) => s + t.amount, 0)
  const expenses = recent
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0)

  const weeklyNet = (income - expenses) / numWeeks
  return weeklyNet
}

export function predictGoalDate(remaining, weeklyRate) {
  if (weeklyRate <= 0) return null
  const weeksNeeded = Math.ceil(remaining / weeklyRate)
  const target = new Date()
  target.setDate(target.getDate() + weeksNeeded * 7)
  return target
}

export function getBudgetUsage(transactions, budget) {
  const now = new Date()
  let start

  if (budget.period === 'weekly') {
    start = getStartOfWeek(now)
  } else {
    start = getStartOfMonth(now)
  }

  const relevant = transactions.filter((t) => {
    if (t.type !== 'expense') return false
    if (new Date(t.date) < start) return false
    if (budget.category !== 'all' && t.category !== budget.category) return false
    return true
  })

  const spent = relevant.reduce((s, t) => s + t.amount, 0)
  const pct = budget.amount > 0 ? (spent / budget.amount) * 100 : 0

  return { spent, pct, remaining: Math.max(0, budget.amount - spent) }
}

export function getStreak(transactions) {
  if (transactions.length === 0) return 0

  const dates = [...new Set(transactions.map((t) => t.date.split('T')[0]))]
    .sort()
    .reverse()

  const today = new Date().toISOString().split('T')[0]
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]

  if (dates[0] !== today && dates[0] !== yesterday) return 0

  let streak = 1
  for (let i = 0; i < dates.length - 1; i++) {
    const curr = new Date(dates[i])
    const prev = new Date(dates[i + 1])
    const diff = (curr - prev) / 86400000
    if (diff === 1) streak++
    else break
  }
  return streak
}

export function getSpendingVelocity(transactions) {
  const weekStart = getStartOfWeek()
  const now = new Date()
  const daysPassed = Math.max(1, (now - weekStart) / 86400000)

  const weekExpenses = transactions
    .filter((t) => t.type === 'expense' && new Date(t.date) >= weekStart)
    .reduce((s, t) => s + t.amount, 0)

  return weekExpenses / daysPassed
}

export function getTotalBalance(transactions) {
  return transactions.reduce((bal, t) => {
    if (t.predicted) return bal
    return t.type === 'income' ? bal + t.amount : bal - t.amount
  }, 0)
}

/** Real money you've logged / been paid (excludes unpaid shift earnings). */
export function getActualIncome(transactions, filterFn = () => true) {
  return transactions
    .filter((t) => t.type === 'income' && !t.predicted && filterFn(t))
    .reduce((s, t) => s + t.amount, 0)
}

/** Shift pay not received yet — shown as predicted, not green balance. */
export function getPredictedIncome(transactions, filterFn = () => true) {
  return transactions
    .filter((t) => t.type === 'income' && t.predicted && filterFn(t))
    .reduce((s, t) => s + t.amount, 0)
}

export function computeWeeklyJobIncome(jobs) {
  if (!jobs?.length) return 0
  return jobs.reduce((sum, job) => {
    const rate = Number(job.rate) || 0
    const hours = Number(job.hours) || 0
    return sum + rate * hours
  }, 0)
}

/** Auto-allocation from income to a savings goal (see settings.incomeGoalAllocation). */
export function computeIncomeGoalAllocation(state, incomeAmount) {
  const { goalId, percent } = state.settings?.incomeGoalAllocation || {}
  if (!goalId || percent == null || percent <= 0 || !incomeAmount || incomeAmount <= 0) {
    return null
  }
  if (!state.goals?.some((g) => g.id === goalId)) return null
  const raw = (incomeAmount * percent) / 100
  const amount = Math.round(raw * 100) / 100
  if (amount <= 0) return null
  return { goalId, amount }
}
