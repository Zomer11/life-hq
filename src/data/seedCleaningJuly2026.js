import { generateId } from '../utils/helpers'
import { calcShiftPay, formatShiftDuration } from '../utils/workShifts'

const SEED_KEY = 'life-hq-seed-cleaning-july-2026'

/** Cleaning shifts from timesheet notes — July 2026 */
export const CLEANING_JULY_2026_SHIFTS = [
  {
    date: '2026-07-04',
    hours: 7,
    note: '10:00–17:00',
  },
  {
    date: '2026-07-05',
    hours: 7.5,
    note: '07:00–14:25',
  },
  {
    date: '2026-07-07',
    hours: 5,
    note: '08:30–13:25',
  },
  {
    date: '2026-07-10',
    hours: 5.5,
    note: '07:30–13:00',
  },
  {
    date: '2026-07-12',
    hours: 13,
    note: 'Job 1 9:00 AM–6:30 PM (9.5h) · Job 2 6:45 PM–9:25 PM (2.5h) · Job 3 9:34 PM–10:40 PM (1h) · no transport counted',
  },
]

/** One-time fix if that multi-job day landed on Jul 13 instead of Jul 12 */
export function fixMisdatedJul12Cleaning(state) {
  let changed = false
  const workShifts = state.workShifts.map((s) => {
    if (
      s.jobId === 'cleaning' &&
      s.date === '2026-07-13' &&
      (/09:00/.test(s.note || '') || /9:00 AM/i.test(s.note || '')) &&
      (/18:30/.test(s.note || '') || /6:30 PM/i.test(s.note || ''))
    ) {
      changed = true
      return { ...s, date: '2026-07-12' }
    }
    return s
  })
  if (!changed) return state

  const ids = new Set(
    workShifts
      .filter((s) => s.date === '2026-07-12' && s.jobId === 'cleaning')
      .map((s) => s.transactionId)
      .filter(Boolean)
  )
  const transactions = state.transactions.map((t) =>
    ids.has(t.id) || (t.date === '2026-07-13' && /Cleaning shift/i.test(t.note || ''))
      ? { ...t, date: '2026-07-12' }
      : t
  )
  return { ...state, workShifts, transactions }
}

function isJul12MultiJobCleaning(s) {
  if (s.jobId !== 'cleaning' || s.date !== '2026-07-12') return false
  const n = s.note || ''
  return (
    (/Job 1/i.test(n) || /09:00|9:00/.test(n)) &&
    (/18:30|6:30/.test(n)) &&
    (/18:45|6:45/.test(n) || /Job 2/i.test(n))
  )
}

/**
 * Seed created a flat 13h Jul 12 shift, then the clock version (13h16m) was also saved.
 * Keep one — prefer the entry closer to real clock time (~13.27h).
 */
export function dedupeJul12CleaningShifts(state) {
  const duplicates = state.workShifts.filter(isJul12MultiJobCleaning)
  if (duplicates.length < 2) return state

  const keep = [...duplicates].sort((a, b) => {
    const score = (s) => Math.abs((Number(s.hours) || 0) - 13.2667)
    return score(a) - score(b)
  })[0]

  const dropIds = new Set(duplicates.filter((s) => s.id !== keep.id).map((s) => s.id))
  const dropTxIds = new Set(
    duplicates.filter((s) => s.id !== keep.id).map((s) => s.transactionId).filter(Boolean)
  )

  return {
    ...state,
    workShifts: state.workShifts.filter((s) => !dropIds.has(s.id)),
    transactions: state.transactions.filter((t) => !dropTxIds.has(t.id)),
  }
}

export function repairCleaningJulyShifts(state) {
  return dedupeJul12CleaningShifts(fixMisdatedJul12Cleaning(state))
}

export function hasSeededCleaningJuly() {
  try {
    return localStorage.getItem(SEED_KEY) === '1'
  } catch {
    return false
  }
}

export function markCleaningJulySeeded() {
  try {
    localStorage.setItem(SEED_KEY, '1')
  } catch { /* ignore */ }
}

export function buildCleaningShiftActions(jobs) {
  const job = jobs.find((j) => j.id === 'cleaning') || { id: 'cleaning', name: 'Cleaning', rate: 20 }
  return CLEANING_JULY_2026_SHIFTS.map((entry) => {
    const payAmount = calcShiftPay(job, entry.hours)
    const txId = generateId()
    const shiftId = generateId()
    const durationLabel = formatShiftDuration(entry.hours)
    return {
      type: 'ADD_WORK_SHIFT',
      payload: {
        id: shiftId,
        jobId: job.id,
        date: entry.date,
        hours: entry.hours,
        payAmount,
        actualPay: null,
        note: entry.note,
        transaction: {
          id: txId,
          type: 'income',
          amount: payAmount,
          category: 'income',
          date: entry.date,
          note: `${job.name} shift — ${durationLabel}`,
        },
      },
    }
  })
}
