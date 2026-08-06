import { supabase } from './supabase'

function txToRow(userId, t) {
  return {
    id: t.id,
    user_id: userId,
    type: t.type,
    amount: t.amount,
    category: t.category,
    date: t.date.split('T')[0],
    note: t.note || '',
    goal_allocation: t.goalAllocation || null,
    predicted: t.predicted === true,
  }
}

function txFromRow(r) {
  return {
    id: r.id,
    type: r.type,
    amount: Number(r.amount),
    category: r.category,
    date: r.date,
    note: r.note || '',
    goalAllocation: r.goal_allocation || null,
    predicted: r.predicted === true,
  }
}

export async function loadUserData(userId) {
  if (!supabase) return null

  const [
    profileRes,
    settingsRes,
    categoriesRes,
    transactionsRes,
    goalsRes,
    budgetsRes,
    xpRes,
    sleepRes,
    timetableRes,
    examsRes,
    gradesRes,
    studyRes,
    moodRes,
    mealsRes,
    gamesRes,
    screenRes,
    shiftsRes,
    tasksRes,
    achievementsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).single(),
    supabase.from('user_settings').select('*').eq('user_id', userId).single(),
    supabase.from('categories').select('*').eq('user_id', userId),
    supabase.from('transactions').select('*').eq('user_id', userId),
    supabase.from('goals').select('*').eq('user_id', userId),
    supabase.from('budgets').select('*').eq('user_id', userId),
    supabase.from('xp_events').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(200),
    supabase.from('sleep_sessions').select('*').eq('user_id', userId),
    supabase.from('timetable_blocks').select('*').eq('user_id', userId),
    supabase.from('exams').select('*').eq('user_id', userId),
    supabase.from('grades').select('*').eq('user_id', userId),
    supabase.from('study_sessions').select('*').eq('user_id', userId),
    supabase.from('mood_entries').select('*').eq('user_id', userId),
    supabase.from('meals').select('*').eq('user_id', userId),
    supabase.from('game_sessions').select('*').eq('user_id', userId),
    supabase.from('screen_logs').select('*').eq('user_id', userId),
    supabase.from('work_shifts').select('*').eq('user_id', userId),
    supabase.from('daily_tasks').select('*').eq('user_id', userId),
    supabase.from('achievements').select('*').eq('user_id', userId),
  ])

  const p = profileRes.data
  const s = settingsRes.data

  return {
    profile: p
      ? {
          displayName: p.display_name || '',
          overallLevel: p.overall_level || 1,
          wealthXp: p.wealth_xp || 0,
          mindXp: p.mind_xp || 0,
          bodyXp: p.body_xp || 0,
          disciplineXp: p.discipline_xp || 0,
          screenCapMinutes: p.screen_cap_minutes ?? 180,
          bedtimeTarget: p.bedtime_target?.slice(0, 5) || '22:30',
          onboardingComplete: p.onboarding_complete || false,
        }
      : undefined,
    settings: s
      ? {
          currency: s.currency || 'AUD',
          incomeGoalAllocation: s.income_goal_allocation || { goalId: null, percent: 0 },
          incomeJobs: s.income_jobs?.length ? s.income_jobs : undefined,
        }
      : undefined,
    categories: categoriesRes.data?.map((c) => ({
      id: c.id,
      name: c.name,
      color: c.color,
      icon: c.icon || 'Tag',
      isDefault: c.is_default,
    })),
    transactions: transactionsRes.data?.map(txFromRow),
    goals: goalsRes.data?.map((g) => ({
      id: g.id,
      name: g.name,
      targetAmount: Number(g.target_amount),
      currentAmount: Number(g.current_amount),
      deadline: g.deadline,
      createdAt: g.created_at,
    })),
    budgets: budgetsRes.data?.map((b) => ({
      id: b.id,
      category: b.category,
      amount: Number(b.amount),
      period: b.period,
    })),
    xpEvents: xpRes.data?.map((e) => ({
      id: e.id,
      stat: e.stat,
      amount: e.amount,
      reason: e.reason,
      createdAt: e.created_at,
    })),
    sleepSessions: sleepRes.data?.map((s) => ({
      id: s.id,
      bedAt: s.bed_at,
      wakeAt: s.wake_at,
      durationHours: s.duration_hours ? Number(s.duration_hours) : null,
    })),
    timetableBlocks: timetableRes.data?.map((t) => ({
      id: t.id,
      dayOfWeek: t.day_of_week,
      startTime: t.start_time?.slice(0, 5),
      endTime: t.end_time?.slice(0, 5),
      subject: t.subject,
      location: t.location || '',
    })),
    exams: examsRes.data?.map((e) => ({
      id: e.id,
      subject: e.subject,
      name: e.name,
      examDate: e.exam_date,
    })),
    grades: gradesRes.data?.map((g) => ({
      id: g.id,
      subject: g.subject,
      assessmentName: g.assessment_name,
      score: g.score,
      date: g.graded_date,
    })),
    studySessions: studyRes.data?.map((s) => ({
      id: s.id,
      subject: s.subject,
      startedAt: s.started_at,
      endedAt: s.ended_at,
      durationMin: s.duration_min,
    })),
    moodEntries: moodRes.data?.map((m) => ({
      id: m.id,
      date: m.entry_date,
      score: m.score,
      note: m.note || '',
    })),
    meals: mealsRes.data?.map((m) => ({
      id: m.id,
      date: m.meal_date,
      mealType: m.meal_type,
      quality: m.quality,
      note: m.note || '',
    })),
    gameSessions: gamesRes.data?.map((g) => ({
      id: g.id,
      gameName: g.game_name,
      startedAt: g.started_at,
      durationMin: g.duration_min,
      note: g.note || '',
    })),
    screenLogs: screenRes.data?.map((s) => ({
      id: s.id,
      date: s.log_date,
      minutes: s.minutes,
      note: s.note || '',
    })),
    workShifts: shiftsRes.data?.map((w) => ({
      id: w.id,
      jobId: w.job_id,
      date: w.shift_date,
      hours: Number(w.hours),
      payAmount: Number(w.pay_amount),
      status: w.status || 'done',
      transactionId: w.transaction_id || null,
      note: w.note || '',
      actualPay: w.actual_pay != null ? Number(w.actual_pay) : null,
      paid: w.paid === true,
    })),
    dailyTasks: tasksRes.data?.map((t) => ({
      id: t.id,
      date: t.task_date,
      title: t.title,
      done: t.done,
      skipped: t.skipped,
      sortOrder: t.sort_order,
    })),
    achievements: achievementsRes.data?.map((a) => ({
      id: a.id,
      key: a.achievement_key,
      unlockedAt: a.unlocked_at,
    })),
  }
}

export async function saveUserData(userId, state) {
  if (!supabase || !userId) return

  const profile = state.profile
  await supabase.from('profiles').upsert({
    id: userId,
    display_name: profile.displayName,
    overall_level: profile.overallLevel,
    wealth_xp: profile.wealthXp,
    mind_xp: profile.mindXp,
    body_xp: profile.bodyXp,
    discipline_xp: profile.disciplineXp,
    screen_cap_minutes: profile.screenCapMinutes,
    bedtime_target: profile.bedtimeTarget,
    onboarding_complete: profile.onboardingComplete,
  })

  await supabase.from('user_settings').upsert({
    user_id: userId,
    currency: state.settings.currency,
    income_goal_allocation: state.settings.incomeGoalAllocation,
    income_jobs: state.settings.incomeJobs,
  })

  const tables = [
    { table: 'categories', rows: state.categories.map((c) => ({
      id: c.id, user_id: userId, name: c.name, color: c.color, icon: c.icon, is_default: c.isDefault,
    }))},
    { table: 'transactions', rows: state.transactions.map((t) => txToRow(userId, t)) },
    { table: 'goals', rows: state.goals.map((g) => ({
      id: g.id, user_id: userId, name: g.name, target_amount: g.targetAmount,
      current_amount: g.currentAmount, deadline: g.deadline, created_at: g.createdAt,
    }))},
    { table: 'budgets', rows: state.budgets.map((b) => ({
      id: b.id, user_id: userId, category: b.category, amount: b.amount, period: b.period,
    }))},
    { table: 'sleep_sessions', rows: state.sleepSessions.map((s) => ({
      id: s.id, user_id: userId, bed_at: s.bedAt, wake_at: s.wakeAt, duration_hours: s.durationHours,
    }))},
    { table: 'timetable_blocks', rows: state.timetableBlocks.map((t) => ({
      id: t.id, user_id: userId, day_of_week: t.dayOfWeek, start_time: t.startTime,
      end_time: t.endTime, subject: t.subject, location: t.location,
    }))},
    { table: 'exams', rows: state.exams.map((e) => ({
      id: e.id, user_id: userId, subject: e.subject, name: e.name, exam_date: e.examDate,
    }))},
    { table: 'grades', rows: state.grades.map((g) => ({
      id: g.id, user_id: userId, subject: g.subject, assessment_name: g.assessmentName,
      score: g.score, graded_date: g.date,
    }))},
    { table: 'study_sessions', rows: state.studySessions.map((s) => ({
      id: s.id, user_id: userId, subject: s.subject, started_at: s.startedAt,
      ended_at: s.endedAt, duration_min: s.durationMin,
    }))},
    { table: 'mood_entries', rows: state.moodEntries.map((m) => ({
      id: m.id, user_id: userId, entry_date: m.date, score: m.score, note: m.note,
    }))},
    { table: 'meals', rows: state.meals.map((m) => ({
      id: m.id, user_id: userId, meal_date: m.date, meal_type: m.mealType,
      quality: m.quality, note: m.note,
    }))},
    { table: 'game_sessions', rows: state.gameSessions.map((g) => ({
      id: g.id, user_id: userId, game_name: g.gameName, started_at: g.startedAt,
      duration_min: g.durationMin, note: g.note,
    }))},
    { table: 'screen_logs', rows: state.screenLogs.map((s) => ({
      id: s.id, user_id: userId, log_date: s.date, minutes: s.minutes, note: s.note,
    }))},
    { table: 'work_shifts', rows: state.workShifts.map((w) => ({
      id: w.id, user_id: userId, job_id: w.jobId, shift_date: w.date,
      hours: w.hours, pay_amount: w.payAmount, status: w.status || 'done',
      transaction_id: w.transactionId || null, note: w.note || '',
      actual_pay: w.actualPay ?? null,
      paid: w.paid === true,
    }))},
    { table: 'daily_tasks', rows: state.dailyTasks.map((t) => ({
      id: t.id, user_id: userId, task_date: t.date, title: t.title,
      done: t.done, skipped: t.skipped, sort_order: t.sortOrder,
    }))},
    { table: 'achievements', rows: state.achievements.map((a) => ({
      id: a.id, user_id: userId, achievement_key: a.key, unlocked_at: a.unlockedAt,
    }))},
  ]

  for (const { table, rows } of tables) {
    await supabase.from(table).delete().eq('user_id', userId)
    if (rows.length) await supabase.from(table).insert(rows)
  }
}

export async function logXpEvent(userId, event) {
  if (!supabase) return
  await supabase.from('xp_events').insert({
    user_id: userId,
    stat: event.stat,
    amount: event.amount,
    reason: event.reason,
  })
}
