export function normalizeShift(shift) {
  return {
    ...shift,
    status: shift.status || 'done',
    transactionId: shift.transactionId || null,
    note: shift.note || '',
    paid: shift.paid === true,
  }
}

export function hoursFromParts(hoursPart, minutesPart) {
  const h = Number(hoursPart) || 0
  const m = Number(minutesPart) || 0
  if (m < 0 || m > 59) return null
  const total = h + m / 60
  if (total <= 0) return null
  return Math.round(total * 10000) / 10000
}

/** Calculate shift length from clock-in / clock-out times (HH:MM). */
export function durationFromClockTimes(startTime, endTime) {
  if (!startTime || !endTime) return null

  const [sh, sm] = startTime.split(':').map(Number)
  const [eh, em] = endTime.split(':').map(Number)
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return null

  let startMins = sh * 60 + sm
  let endMins = eh * 60 + em

  // If end is earlier than start, assume shift crossed midnight
  if (endMins <= startMins) endMins += 24 * 60

  const totalMins = endMins - startMins
  if (totalMins <= 0) return null

  const hours = Math.floor(totalMins / 60)
  const minutes = totalMins % 60

  return {
    hours,
    minutes,
    totalHours: Math.round((totalMins / 60) * 10000) / 10000,
  }
}

/** Convert "09:00" / "21:34" → "9:00 AM" / "9:34 PM" */
export function formatTime12h(timeStr) {
  if (!timeStr) return ''
  const raw = String(timeStr).trim().slice(0, 5)
  const [hStr, mStr] = raw.split(':')
  let h = Number(hStr)
  const m = Number(mStr)
  if (Number.isNaN(h) || Number.isNaN(m)) return String(timeStr)
  const suffix = h >= 12 ? 'PM' : 'AM'
  h = h % 12
  if (h === 0) h = 12
  return `${h}:${String(m).padStart(2, '0')} ${suffix}`
}

/** Rewrite any HH:MM times in a note/string to 12-hour AM/PM. */
export function formatTimesInText(text) {
  if (!text) return text
  return String(text).replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g, (_, h, m) =>
    formatTime12h(`${String(h).padStart(2, '0')}:${m}`)
  )
}

export function formatClockRange(startTime, endTime) {
  if (!startTime || !endTime) return ''
  return `${formatTime12h(startTime)} → ${formatTime12h(endTime)}`
}

export function createTimeSegment(label = '') {
  return {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    startTime: '',
    endTime: '',
    label,
  }
}

/** Sum multiple work blocks — gaps between blocks are not counted (transport excluded). */
export function durationFromSegments(segments) {
  if (!segments?.length) return null

  const breakdown = []
  let totalMins = 0

  for (const seg of segments) {
    const result = durationFromClockTimes(seg.startTime, seg.endTime)
    if (!result) continue
    totalMins += result.hours * 60 + result.minutes
    breakdown.push({ ...seg, ...result })
  }

  if (totalMins <= 0) return null

  const hours = Math.floor(totalMins / 60)
  const minutes = totalMins % 60

  return {
    hours,
    minutes,
    totalHours: Math.round((totalMins / 60) * 10000) / 10000,
    segments: breakdown,
  }
}

export function formatSegmentsNote(segments) {
  return segments
    .filter((s) => s.startTime && s.endTime)
    .map((s, i) => {
      const label = s.label?.trim() || `Job ${i + 1}`
      return `${label} ${formatTime12h(s.startTime)}–${formatTime12h(s.endTime)}`
    })
    .join(' · ')
}

/** Grilled payroll: decimal is hundredths of an hour — 4.50 = 4h + 50/100 hr = 4h 30m */
export function isHundredthsJob(job) {
  return job?.timeFormat === 'hundredths' || job?.id === 'grilled'
}

export function standardToHundredthsValue(hours) {
  const h = Number(hours) || 0
  const whole = Math.floor(h)
  const hundredths = Math.round((h - whole) * 100)
  return whole + hundredths / 100
}

export function formatHundredthsHours(hours) {
  return standardToHundredthsValue(hours).toFixed(2)
}

export function hundredthsInputToStandard(input) {
  const str = String(input).trim().replace(',', '.')
  if (!str) return null
  const val = Number(str)
  if (!Number.isFinite(val) || val <= 0) return null
  const whole = Math.floor(val)
  const hundredths = Math.round((val - whole) * 100)
  if (hundredths > 99) return null
  return Math.round((whole + hundredths / 100) * 10000) / 10000
}

export function formatJobHours(hours, job) {
  if (isHundredthsJob(job)) {
    return `${formatHundredthsHours(hours)} (${formatShiftDuration(hours)})`
  }
  return formatShiftDuration(hours)
}

export function jobDurationLabel(hours, job) {
  if (isHundredthsJob(job)) return formatHundredthsHours(hours)
  return formatShiftDuration(hours)
}

export function formatShiftDuration(hours) {
  const total = Number(hours) || 0
  if (total <= 0) return '0m'

  const wholeHours = Math.floor(total + 0.00001)
  const mins = Math.round((total - wholeHours) * 60)

  if (wholeHours === 0) return `${mins}m`
  if (mins === 0) return `${wholeHours}h`
  return `${wholeHours}h ${mins}m`
}

export function calcShiftPay(job, hours) {
  const rate = Number(job?.rate) || 0
  const h = Number(hours) || 0
  return Math.round(rate * h * 100) / 100
}

/** Use actual pay if set, otherwise rate × hours */
export function getShiftPay(shift, job) {
  const actual = Number(shift.actualPay)
  if (Number.isFinite(actual) && actual > 0) return Math.round(actual * 100) / 100
  return calcShiftPay(job, shift.hours)
}

export function parseActualPayFromNote(note) {
  if (!note?.trim()) return null
  const match = note.trim().match(/^\$?(\d+(?:\.\d{1,2})?)$/)
  return match ? Number(match[1]) : null
}

export function reconcileWorkShifts(state) {
  const jobs = state.settings?.incomeJobs || []
  let transactions = [...state.transactions]
  const shiftTxIds = new Set(
    state.workShifts.map((s) => s.transactionId).filter(Boolean)
  )

  const workShifts = state.workShifts.map((shift) => {
    const normalized = normalizeShift(shift)
    const job = jobs.find((j) => j.id === normalized.jobId)
    const payAmount = getShiftPay(normalized, job)
    const paid = normalized.paid === true

    if (normalized.transactionId && job) {
      transactions = transactions.map((t) =>
        t.id === normalized.transactionId
          ? {
              ...t,
              amount: payAmount,
              predicted: !paid,
              note: `${job.name} shift — ${formatShiftDuration(normalized.hours)}`,
            }
          : t
      )
    }

    return { ...normalized, payAmount, paid }
  })

  // Any leftover shift-linked txs (by note) still unmarked as predicted
  transactions = transactions.map((t) => {
    if (t.type !== 'income') return t
    if (shiftTxIds.has(t.id)) return t
    if (t.predicted != null) return t
    if (/shift —/i.test(t.note || '')) return { ...t, predicted: true }
    return t
  })

  return { ...state, workShifts, transactions }
}

export function filterShifts(shifts, { jobId, status } = {}) {
  return shifts
    .map(normalizeShift)
    .filter((s) => (!jobId || jobId === 'all' ? true : s.jobId === jobId))
    .filter((s) => (!status ? true : s.status === status))
}

export function sortShifts(shifts, status) {
  const list = [...shifts]
  if (status === 'upcoming') {
    return list.sort((a, b) => a.date.localeCompare(b.date) || a.jobId.localeCompare(b.jobId))
  }
  return list.sort((a, b) => b.date.localeCompare(a.date) || a.jobId.localeCompare(b.jobId))
}

export function jobShiftStats(shifts, jobId, jobs = []) {
  const job = jobs.find((j) => j.id === jobId)
  const jobShifts = filterShifts(shifts, { jobId })
  const upcoming = jobShifts.filter((s) => s.status === 'upcoming')
  const done = jobShifts.filter((s) => s.status === 'done')
  return {
    upcomingCount: upcoming.length,
    upcomingHours: upcoming.reduce((sum, s) => sum + s.hours, 0),
    upcomingPay: upcoming.reduce((sum, s) => sum + getShiftPay(s, job), 0),
    doneCount: done.length,
    doneHours: done.reduce((sum, s) => sum + s.hours, 0),
    donePay: done.reduce((sum, s) => sum + getShiftPay(s, job), 0),
  }
}

export const JOB_COLORS = {
  cleaning: '#8aaec4',
  grilled: '#d4956a',
}
