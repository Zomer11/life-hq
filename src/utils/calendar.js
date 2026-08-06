export function toDateStr(date) {
  const d = new Date(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseDateStr(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function formatDayLabel(dateStr) {
  return parseDateStr(dateStr).toLocaleDateString('en-AU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function buildMonthGrid(year, month) {
  const first = new Date(year, month, 1)
  const last = new Date(year, month + 1, 0)
  const today = toDateStr(new Date())

  // Monday-start week (en-AU)
  let startPad = first.getDay() - 1
  if (startPad < 0) startPad = 6

  const cells = []

  for (let i = startPad; i > 0; i--) {
    const d = new Date(year, month, 1 - i)
    cells.push({
      date: d,
      dateStr: toDateStr(d),
      isCurrentMonth: false,
      isToday: toDateStr(d) === today,
    })
  }

  for (let day = 1; day <= last.getDate(); day++) {
    const d = new Date(year, month, day)
    cells.push({
      date: d,
      dateStr: toDateStr(d),
      isCurrentMonth: true,
      isToday: toDateStr(d) === today,
    })
  }

  while (cells.length % 7 !== 0) {
    const d = new Date(year, month + 1, cells.length - last.getDate() - startPad + 1)
    cells.push({
      date: d,
      dateStr: toDateStr(d),
      isCurrentMonth: false,
      isToday: toDateStr(d) === today,
    })
  }

  return cells
}

export function getDaySummary(state, dateStr) {
  const tasks = state.dailyTasks.filter((t) => t.date === dateStr)
  const exams = state.exams.filter((e) => e.examDate === dateStr)
  const shifts = state.workShifts.filter((w) => w.date === dateStr)
  const upcomingShifts = shifts.filter((w) => (w.status || 'done') === 'upcoming')
  const doneShifts = shifts.filter((w) => (w.status || 'done') === 'done')
  const mood = state.moodEntries.find((m) => m.date === dateStr)
  const meals = state.meals.filter((m) => m.date === dateStr)
  const screen = state.screenLogs.find((s) => s.date === dateStr)
  const grades = state.grades.filter((g) => g.date === dateStr)

  const sleep = state.sleepSessions.find((s) => {
    if (!s.wakeAt) return false
    return s.wakeAt.split('T')[0] === dateStr
  })

  const studyMin = state.studySessions
    .filter((s) => s.startedAt?.startsWith(dateStr) && s.durationMin)
    .reduce((sum, s) => sum + s.durationMin, 0)

  const gameMin = state.gameSessions
    .filter((g) => g.startedAt?.startsWith(dateStr))
    .reduce((sum, g) => sum + (g.durationMin || 0), 0)

  const dayTx = state.transactions.filter((t) => t.date?.split('T')[0] === dateStr)
  const income = dayTx
    .filter((t) => t.type === 'income' && !t.predicted)
    .reduce((s, t) => s + t.amount, 0)
  const predictedIncome = dayTx
    .filter((t) => t.type === 'income' && t.predicted)
    .reduce((s, t) => s + t.amount, 0)
  const expenses = dayTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)

  const xpNet = state.xpEvents
    .filter((e) => e.createdAt?.startsWith(dateStr))
    .reduce((s, e) => s + e.amount, 0)

  const markers = []
  if (tasks.length) markers.push('tasks')
  if (exams.length) markers.push('exams')
  if (upcomingShifts.length) markers.push('upcoming')
  if (doneShifts.length) markers.push('work')
  if (mood) markers.push('mood')
  if (sleep) markers.push('sleep')
  if (studyMin > 0) markers.push('study')
  if (meals.length) markers.push('meals')
  if (income > 0 || predictedIncome > 0 || expenses > 0) markers.push('money')

  return {
    tasks,
    exams,
    shifts,
    upcomingShifts,
    doneShifts,
    mood,
    meals,
    screen,
    grades,
    sleep,
    studyMin,
    gameMin,
    income,
    predictedIncome,
    expenses,
    xpNet,
    markers,
    hasActivity: markers.length > 0,
  }
}

export const MARKER_COLORS = {
  tasks: '#d4b85a',
  exams: '#d46a7a',
  work: '#7cbf8a',
  upcoming: '#d4b85a',
  mood: '#a88bc4',
  sleep: '#8aaec4',
  study: '#a88bc4',
  meals: '#c9b896',
  money: '#7cbf8a',
}

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
