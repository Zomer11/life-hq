export const DEFAULT_CATEGORIES = [
  { id: 'food', name: 'Food & Drinks', color: '#c9b896', icon: 'UtensilsCrossed', isDefault: true },
  { id: 'entertainment', name: 'Entertainment', color: '#c9879a', icon: 'Gamepad2', isDefault: true },
  { id: 'shopping', name: 'Shopping', color: '#a88bc4', icon: 'ShoppingBag', isDefault: true },
  { id: 'transport', name: 'Transport', color: '#d4b85a', icon: 'Car', isDefault: true },
  { id: 'bills', name: 'Bills & Subscriptions', color: '#d4956a', icon: 'Receipt', isDefault: true },
  { id: 'education', name: 'Education', color: '#7cbf8a', icon: 'GraduationCap', isDefault: true },
  { id: 'income', name: 'Income', color: '#7cbf8a', icon: 'Wallet', isDefault: true },
  { id: 'other', name: 'Other', color: '#8888a0', icon: 'MoreHorizontal', isDefault: true },
]

export const DEFAULT_INCOME_JOBS = [
  { id: 'cleaning', name: 'Cleaning', rate: 24, hours: 0, timeFormat: 'standard' },
  // Grilled/Chips Basic payslip: $68.22 ÷ 4.50hrs = $15.16/hr (decimal = hundredths of an hour)
  { id: 'grilled', name: 'Grilled', rate: 15.16, hours: 0, timeFormat: 'hundredths' },
]

export const DEFAULT_PROFILE = {
  displayName: '',
  overallLevel: 1,
  wealthXp: 0,
  mindXp: 0,
  bodyXp: 0,
  disciplineXp: 0,
  screenCapMinutes: 180,
  bedtimeTarget: '22:30',
  onboardingComplete: false,
}

export const INITIAL_STATE = {
  transactions: [],
  categories: DEFAULT_CATEGORIES,
  goals: [],
  budgets: [],
  settings: {
    currency: 'AUD',
    incomeGoalAllocation: { goalId: null, percent: 0 },
    incomeJobs: DEFAULT_INCOME_JOBS,
  },
  profile: { ...DEFAULT_PROFILE },
  xpEvents: [],
  sleepSessions: [],
  timetableBlocks: [],
  exams: [],
  grades: [],
  studySessions: [],
  moodEntries: [],
  meals: [],
  gameSessions: [],
  screenLogs: [],
  workShifts: [],
  dailyTasks: [],
  achievements: [],
  ui: {
    xpToast: null,
    levelUpStat: null,
  },
}
