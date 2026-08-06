import { createContext, useContext, useReducer, useEffect, useRef, useCallback, useState } from 'react'
import { INITIAL_STATE, DEFAULT_CATEGORIES } from '../data/defaults'
import { useAuth } from './AuthContext'
import { loadUserData, saveUserData, logXpEvent } from '../lib/sync'
import { pushSnapshot } from '../lib/tony'
import { isSupabaseConfigured } from '../lib/supabase'
import {
  applyXpToProfile,
  levelFromXp,
  STAT_LABELS,
  wealthXpFromPay,
  studyXpFromMinutes,
  bodyXpFromSleep,
  todayStr,
} from '../utils/rpg'
import { getBudgetUsage, generateId } from '../utils/helpers'
import { formatShiftDuration, reconcileWorkShifts, parseActualPayFromNote, getShiftPay, calcShiftPay } from '../utils/workShifts'
import {
  hasSeededCleaningJuly,
  markCleaningJulySeeded,
  buildCleaningShiftActions,
  repairCleaningJulyShifts,
} from '../data/seedCleaningJuly2026'

const STORAGE_KEY = 'money-tracker-data'

function mergeLoadedState(parsed) {
  const merged = {
    ...INITIAL_STATE,
    ...parsed,
    categories: parsed.categories?.length ? parsed.categories : INITIAL_STATE.categories,
    profile: { ...INITIAL_STATE.profile, ...parsed.profile },
    settings: {
      ...INITIAL_STATE.settings,
      ...parsed.settings,
      incomeGoalAllocation: {
        ...INITIAL_STATE.settings.incomeGoalAllocation,
        ...parsed.settings?.incomeGoalAllocation,
      },
      incomeJobs: (() => {
        const jobs = parsed.settings?.incomeJobs?.length
          ? parsed.settings.incomeJobs
          : INITIAL_STATE.settings.incomeJobs
        return jobs.map((j) => {
          const migrated = {
            ...j,
            timeFormat: j.timeFormat || (j.id === 'grilled' ? 'hundredths' : 'standard'),
          }
          // Migrate common wrong defaults → $15.16 (from payslip: 68.22 / 4.50)
          if (j.id === 'grilled' && (j.rate === 24 || j.rate === 15)) {
            migrated.rate = 15.16
          }
          return migrated
        })
      })(),
    },
    workShifts: (parsed.workShifts || []).map((s) => {
      let note = s.note || ''
      let actualPay = s.actualPay ?? null
      let date = s.date
      if (actualPay == null) {
        const fromNote = parseActualPayFromNote(note)
        if (fromNote != null) {
          actualPay = fromNote
          note = ''
        }
      }
      // Multi-job Cleaning day was Jul 12 — never Jul 13 (bad date picker / UTC slip)
      const isJul12Cleaning =
        s.jobId === 'cleaning' &&
        (date === '2026-07-13' || date?.startsWith('2026-07-13')) &&
        /09:00.*18:30/.test(note) &&
        /18:45.*21:25/.test(note)
      if (isJul12Cleaning) {
        date = '2026-07-12'
      }
      return {
        ...s,
        date,
        status: s.status || 'done',
        transactionId: s.transactionId || null,
        note,
        actualPay,
        paid: s.paid === true,
      }
    }),
    ui: { ...INITIAL_STATE.ui, ...parsed.ui },
  }

  // Fix linked income transactions that followed the wrong Jul 13 date
  merged.transactions = (merged.transactions || []).map((t) => {
    if (
      t.date === '2026-07-13' &&
      t.type === 'income' &&
      /Cleaning shift/i.test(t.note || '') &&
      /13h/.test(t.note || '')
    ) {
      return { ...t, date: '2026-07-12' }
    }
    const linked = merged.workShifts.find((s) => s.transactionId === t.id)
    if (linked && t.date === '2026-07-13' && linked.date === '2026-07-12') {
      return { ...t, date: '2026-07-12' }
    }
    // Shift pay not received yet → predicted (grey), not actual green money
    if (linked) {
      return { ...t, predicted: linked.paid !== true }
    }
    if (t.predicted == null && t.type === 'income' && /shift —/i.test(t.note || '')) {
      return { ...t, predicted: true }
    }
    return t
  })

  return reconcileWorkShifts(repairCleaningJulyShifts(merged))
}

function loadLocalState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) return mergeLoadedState(JSON.parse(stored))
  } catch { /* corrupted */ }
  return INITIAL_STATE
}

function applyGoalAllocation(goals, goalId, delta) {
  return goals.map((g) =>
    g.id === goalId ? { ...g, currentAmount: Math.max(0, g.currentAmount + delta) } : g
  )
}

function awardXp(state, stat, amount, reason) {
  const oldLevel = levelFromXp(state.profile[`${stat}Xp`] || 0)
  const profile = applyXpToProfile(state.profile, stat, amount)
  const newLevel = levelFromXp(profile[`${stat}Xp`] || 0)
  const event = {
    id: Date.now().toString(36),
    stat,
    amount,
    reason,
    createdAt: new Date().toISOString(),
  }
  return {
    ...state,
    profile,
    xpEvents: [event, ...state.xpEvents].slice(0, 200),
    ui: {
      xpToast: { stat, amount, reason },
      levelUpStat: newLevel > oldLevel ? stat : state.ui.levelUpStat,
    },
  }
}

function appReducer(state, action) {
  switch (action.type) {
    case 'LOAD_STATE':
      return mergeLoadedState(action.payload)

    case 'DISMISS_XP_TOAST':
      return { ...state, ui: { ...state.ui, xpToast: null } }

    case 'DISMISS_LEVEL_UP':
      return { ...state, ui: { ...state.ui, levelUpStat: null } }

    case 'AWARD_XP':
      return awardXp(state, action.payload.stat, action.payload.amount, action.payload.reason)

    case 'SET_PROFILE':
      return { ...state, profile: { ...state.profile, ...action.payload } }

    case 'UNLOCK_ACHIEVEMENT': {
      const key = action.payload
      if (state.achievements.some((a) => a.key === key)) return state
      return {
        ...state,
        achievements: [
          ...state.achievements,
          { id: Date.now().toString(36), key, unlockedAt: new Date().toISOString() },
        ],
      }
    }

    case 'ADD_TRANSACTION': {
      const tx = action.payload
      let next = { ...state, transactions: [tx, ...state.transactions] }
      const ga = tx.goalAllocation
      if (ga?.goalId && ga.amount > 0) {
        next = { ...next, goals: applyGoalAllocation(next.goals, ga.goalId, ga.amount) }
      }
      if (tx.type === 'income') {
        next = awardXp(next, 'wealth', wealthXpFromPay(tx.amount), 'Income logged')
      }
      return next
    }

    case 'EDIT_TRANSACTION': {
      const old = state.transactions.find((t) => t.id === action.payload.id)
      let goals = state.goals
      if (old?.goalAllocation?.goalId && old.goalAllocation.amount > 0) {
        goals = applyGoalAllocation(goals, old.goalAllocation.goalId, -old.goalAllocation.amount)
      }
      const nextTx = action.payload
      if (nextTx.goalAllocation?.goalId && nextTx.goalAllocation.amount > 0) {
        goals = applyGoalAllocation(goals, nextTx.goalAllocation.goalId, nextTx.goalAllocation.amount)
      }
      return {
        ...state,
        goals,
        transactions: state.transactions.map((t) => (t.id === nextTx.id ? nextTx : t)),
      }
    }

    case 'DELETE_TRANSACTION': {
      const tx = state.transactions.find((t) => t.id === action.payload)
      let goals = state.goals
      if (tx?.goalAllocation?.goalId && tx.goalAllocation.amount > 0) {
        goals = applyGoalAllocation(goals, tx.goalAllocation.goalId, -tx.goalAllocation.amount)
      }
      return {
        ...state,
        goals,
        transactions: state.transactions.filter((t) => t.id !== action.payload),
      }
    }

    case 'ADD_CATEGORY':
      return { ...state, categories: [...state.categories, action.payload] }

    case 'EDIT_CATEGORY':
      return {
        ...state,
        categories: state.categories.map((c) => (c.id === action.payload.id ? action.payload : c)),
      }

    case 'DELETE_CATEGORY':
      return { ...state, categories: state.categories.filter((c) => c.id !== action.payload) }

    case 'ADD_GOAL':
      return { ...state, goals: [...state.goals, action.payload] }

    case 'EDIT_GOAL':
      return {
        ...state,
        goals: state.goals.map((g) => (g.id === action.payload.id ? action.payload : g)),
      }

    case 'DELETE_GOAL': {
      const id = action.payload
      let settings = state.settings
      if (state.settings.incomeGoalAllocation?.goalId === id) {
        settings = {
          ...state.settings,
          incomeGoalAllocation: { ...state.settings.incomeGoalAllocation, goalId: null },
        }
      }
      return { ...state, settings, goals: state.goals.filter((g) => g.id !== id) }
    }

    case 'CONTRIBUTE_TO_GOAL': {
      let next = {
        ...state,
        goals: state.goals.map((g) =>
          g.id === action.payload.goalId
            ? { ...g, currentAmount: g.currentAmount + action.payload.amount }
            : g
        ),
      }
      return awardXp(next, 'wealth', 10, 'Savings goal contribution')
    }

    case 'ADD_BUDGET':
      return { ...state, budgets: [...state.budgets, action.payload] }

    case 'EDIT_BUDGET':
      return {
        ...state,
        budgets: state.budgets.map((b) => (b.id === action.payload.id ? action.payload : b)),
      }

    case 'DELETE_BUDGET':
      return { ...state, budgets: state.budgets.filter((b) => b.id !== action.payload) }

    case 'SET_SETTINGS': {
      const next = {
        ...state,
        settings: {
          ...state.settings,
          ...action.payload,
          incomeGoalAllocation: {
            ...state.settings.incomeGoalAllocation,
            ...(action.payload.incomeGoalAllocation || {}),
          },
          incomeJobs: action.payload.incomeJobs ?? state.settings.incomeJobs,
        },
      }
      return action.payload.incomeJobs ? reconcileWorkShifts(next) : next
    }

    case 'IMPORT_DATA':
      return mergeLoadedState(action.payload)

    case 'CLEAR_DATA':
      return { ...INITIAL_STATE, categories: DEFAULT_CATEGORIES }

    // Sleep
    case 'START_SLEEP': {
      const session = { id: action.payload.id, bedAt: action.payload.bedAt, wakeAt: null, durationHours: null }
      return { ...state, sleepSessions: [session, ...state.sleepSessions] }
    }

    case 'END_SLEEP': {
      const { id, wakeAt, durationHours } = action.payload
      let next = {
        ...state,
        sleepSessions: state.sleepSessions.map((s) =>
          s.id === id ? { ...s, wakeAt, durationHours } : s
        ),
      }
      const session = state.sleepSessions.find((s) => s.id === id)
      const xp = bodyXpFromSleep(durationHours, session?.bedAt)
      if (xp !== 0) {
        next = awardXp(next, 'body', xp, xp > 0 ? `${durationHours.toFixed(1)}h sleep` : 'Poor sleep')
      }
      return next
    }

    // Planner
    case 'ADD_TASK':
      return { ...state, dailyTasks: [...state.dailyTasks, action.payload] }

    case 'TOGGLE_TASK': {
      const task = state.dailyTasks.find((t) => t.id === action.payload)
      if (!task) return state
      const done = !task.done
      let next = {
        ...state,
        dailyTasks: state.dailyTasks.map((t) =>
          t.id === action.payload ? { ...t, done, skipped: false } : t
        ),
      }
      if (done) next = awardXp(next, 'discipline', 10, 'Task completed')
      return next
    }

    case 'SKIP_TASK':
      return {
        ...state,
        dailyTasks: state.dailyTasks.map((t) =>
          t.id === action.payload ? { ...t, skipped: true, done: false } : t
        ),
      }

    case 'DELETE_TASK':
      return { ...state, dailyTasks: state.dailyTasks.filter((t) => t.id !== action.payload) }

    case 'PENALIZE_UNDONE_TASKS': {
      const undone = state.dailyTasks.filter(
        (t) => t.date === action.payload && !t.done && !t.skipped
      )
      let next = state
      for (const _ of undone) {
        next = awardXp(next, 'discipline', -10, 'Task not completed')
      }
      return next
    }

    // Mood
    case 'ADD_MOOD': {
      let next = {
        ...state,
        moodEntries: [action.payload, ...state.moodEntries.filter((m) => m.date !== action.payload.date)],
      }
      return awardXp(next, 'mind', 5, 'Mood check-in')
    }

    // Meals
    case 'ADD_MEAL': {
      let next = { ...state, meals: [action.payload, ...state.meals] }
      if (action.payload.quality === 'decent') {
        next = awardXp(next, 'body', 5, 'Decent meal logged')
      }
      return next
    }

    case 'DELETE_MEAL':
      return { ...state, meals: state.meals.filter((m) => m.id !== action.payload) }

    // Gaming
    case 'ADD_GAME_SESSION':
      return { ...state, gameSessions: [action.payload, ...state.gameSessions] }

    case 'DELETE_GAME_SESSION':
      return { ...state, gameSessions: state.gameSessions.filter((g) => g.id !== action.payload) }

    // Screen
    case 'SET_SCREEN_LOG': {
      const log = action.payload
      const filtered = state.screenLogs.filter((s) => s.date !== log.date)
      let next = { ...state, screenLogs: [log, ...filtered] }
      const cap = state.profile.screenCapMinutes
      if (log.minutes <= cap) {
        next = awardXp(next, 'discipline', 15, 'Under screen cap')
      } else {
        next = awardXp(next, 'discipline', -15, 'Over screen cap')
      }
      return next
    }

    // Work shifts
    case 'ADD_PLANNED_SHIFT':
      return {
        ...state,
        workShifts: [{ ...action.payload, status: 'upcoming', transactionId: null }, ...state.workShifts],
      }

    case 'ADD_WORK_SHIFT': {
      const paid = action.payload.paid === true
      const shift = {
        ...action.payload,
        status: 'done',
        paid,
        transactionId: action.payload.transaction?.id || null,
      }
      let next = { ...state, workShifts: [shift, ...state.workShifts] }
      if (action.payload.transaction) {
        next = {
          ...next,
          transactions: [
            { ...action.payload.transaction, predicted: !paid },
            ...next.transactions,
          ],
        }
      }
      return awardXp(next, 'wealth', wealthXpFromPay(shift.payAmount), 'Work shift logged')
    }

    case 'COMPLETE_WORK_SHIFT': {
      const shift = state.workShifts.find((s) => s.id === action.payload.id)
      if (!shift || shift.status === 'done') return state

      const hours = action.payload.hours ?? shift.hours
      const job = state.settings.incomeJobs.find((j) => j.id === shift.jobId)
      const updatedShift = {
        ...shift,
        hours,
        actualPay: action.payload.actualPay ?? shift.actualPay ?? null,
        paid: false,
      }
      const payAmount = getShiftPay(updatedShift, job)
      const txId = generateId()

      const transaction = {
        id: txId,
        type: 'income',
        amount: payAmount,
        category: 'income',
        date: shift.date,
        note: `${job?.name || 'Work'} shift — ${formatShiftDuration(hours)}`,
        predicted: true,
      }

      let next = {
        ...state,
        workShifts: state.workShifts.map((s) =>
          s.id === shift.id
            ? { ...updatedShift, status: 'done', payAmount, transactionId: txId, paid: false }
            : s
        ),
        transactions: [transaction, ...state.transactions],
      }
      return awardXp(next, 'wealth', wealthXpFromPay(payAmount), 'Shift completed')
    }

    case 'MARK_SHIFT_PAID': {
      const shift = state.workShifts.find((s) => s.id === action.payload)
      if (!shift || shift.paid) return state
      return {
        ...state,
        workShifts: state.workShifts.map((s) =>
          s.id === shift.id ? { ...s, paid: true } : s
        ),
        transactions: state.transactions.map((t) =>
          t.id === shift.transactionId ? { ...t, predicted: false } : t
        ),
      }
    }

    case 'DELETE_WORK_SHIFT': {
      const shift = state.workShifts.find((s) => s.id === action.payload)
      if (!shift) return state
      let next = {
        ...state,
        workShifts: state.workShifts.filter((s) => s.id !== action.payload),
      }
      if (shift.transactionId) {
        next = {
          ...next,
          transactions: next.transactions.filter((t) => t.id !== shift.transactionId),
        }
      }
      return next
    }

    // School
    case 'ADD_TIMETABLE_BLOCK':
      return { ...state, timetableBlocks: [...state.timetableBlocks, action.payload] }

    case 'DELETE_TIMETABLE_BLOCK':
      return { ...state, timetableBlocks: state.timetableBlocks.filter((t) => t.id !== action.payload) }

    case 'ADD_EXAM':
      return { ...state, exams: [...state.exams, action.payload] }

    case 'DELETE_EXAM':
      return { ...state, exams: state.exams.filter((e) => e.id !== action.payload) }

    case 'ADD_GRADE': {
      let next = { ...state, grades: [action.payload, ...state.grades] }
      return awardXp(next, 'mind', 5, 'Grade logged')
    }

    case 'DELETE_GRADE':
      return { ...state, grades: state.grades.filter((g) => g.id !== action.payload) }

    case 'START_STUDY':
      return { ...state, studySessions: [action.payload, ...state.studySessions] }

    case 'END_STUDY': {
      const { id, endedAt, durationMin } = action.payload
      let next = {
        ...state,
        studySessions: state.studySessions.map((s) =>
          s.id === id ? { ...s, endedAt, durationMin } : s
        ),
      }
      const xp = studyXpFromMinutes(durationMin)
      if (xp > 0) next = awardXp(next, 'mind', xp, `${durationMin} min study`)
      return next
    }

  case 'CHECK_BUDGET_XP': {
      let next = state
      for (const budget of state.budgets) {
        const { spent, pct } = getBudgetUsage(state.transactions, budget)
        if (pct > 100) {
          next = awardXp(next, 'wealth', -20, `Over budget: ${budget.category}`)
        } else if (budget.period === 'weekly' && spent > 0 && pct <= 100) {
          next = awardXp(next, 'wealth', 15, 'Under weekly budget')
        }
      }
      return next
    }

    default:
      return state
  }
}

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const { user } = useAuth()
  const [state, dispatch] = useReducer(appReducer, null, loadLocalState)
  const [syncing, setSyncing] = useState(false)
  const [loaded, setLoaded] = useState(!isSupabaseConfigured)
  const saveTimer = useRef(null)
  const lastXp = useRef(null)
  const seededRef = useRef(false)

  useEffect(() => {
    if (!loaded || seededRef.current) return
    if (hasSeededCleaningJuly()) return
    seededRef.current = true
    const actions = buildCleaningShiftActions(state.settings.incomeJobs)
    for (const action of actions) {
      dispatch(action)
    }
    markCleaningJulySeeded()
  }, [loaded])

  // Fix misdated Jul 12 + remove duplicate Cleaning multi-job entries
  useEffect(() => {
    if (!loaded) return
    const jul12Multi = state.workShifts.filter(
      (s) =>
        s.jobId === 'cleaning' &&
        s.date === '2026-07-12' &&
        (/Job 1/i.test(s.note || '') || /09:00|9:00/.test(s.note || ''))
    )
    const hasJul13Bug = state.workShifts.some(
      (s) =>
        s.jobId === 'cleaning' &&
        s.date === '2026-07-13' &&
        (/09:00|9:00/.test(s.note || ''))
    )
    if (jul12Multi.length < 2 && !hasJul13Bug) return
    dispatch({ type: 'LOAD_STATE', payload: repairCleaningJulyShifts(state) })
  }, [loaded, state.workShifts])

  useEffect(() => {
    if (!user) {
      setLoaded(!isSupabaseConfigured)
      return
    }

    let cancelled = false
    setSyncing(true)
    loadUserData(user.id).then((remote) => {
      if (cancelled) return
      if (remote) {
        const hasRemoteData = (remote.transactions?.length || 0) > 0
        const local = loadLocalState()
        const hasLocalData = local.transactions.length > 0

        if (!hasRemoteData && hasLocalData) {
          dispatch({ type: 'LOAD_STATE', payload: local })
        } else {
          dispatch({ type: 'LOAD_STATE', payload: remote })
        }
      }
      setSyncing(false)
      setLoaded(true)
    })

    return () => { cancelled = true }
  }, [user?.id])

  useEffect(() => {
    if (!loaded) return

    if (user && isSupabaseConfigured) {
      clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        saveUserData(user.id, state)
        pushSnapshot(state)
      }, 800)
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        pushSnapshot(state)
      }, 800)
    }
  }, [state, user, loaded])

  useEffect(() => {
    const toast = state.ui.xpToast
    if (!toast || !user) return
    const key = `${toast.stat}-${toast.amount}-${toast.reason}`
    if (lastXp.current === key) return
    lastXp.current = key
    logXpEvent(user.id, toast)
    const t = setTimeout(() => dispatch({ type: 'DISMISS_XP_TOAST' }), 3500)
    return () => clearTimeout(t)
  }, [state.ui.xpToast, user])

  const importLocalData = useCallback(() => {
    const local = loadLocalState()
    dispatch({ type: 'IMPORT_DATA', payload: local })
  }, [])

  return (
    <AppContext.Provider value={{ state, dispatch, syncing, loaded, importLocalData }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}

export { todayStr, STAT_LABELS }
