import { Plus, Check, BookOpen, Wallet, Moon, Smile, Utensils, Gamepad2 } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { formatDayLabel, getDaySummary } from '../../utils/calendar'
import { formatCurrency, generateId } from '../../utils/helpers'
import { formatShiftDuration, getShiftPay } from '../../utils/workShifts'
import { todayStr } from '../../utils/rpg'

export default function DayDetailPanel({ dateStr, state, dispatch }) {
  const [taskTitle, setTaskTitle] = useState('')
  const summary = getDaySummary(state, dateStr)
  const isToday = dateStr === todayStr()

  function addTask(e) {
    e.preventDefault()
    if (!taskTitle.trim()) return
    dispatch({
      type: 'ADD_TASK',
      payload: {
        id: generateId(),
        date: dateStr,
        title: taskTitle.trim(),
        done: false,
        skipped: false,
        sortOrder: summary.tasks.length,
      },
    })
    setTaskTitle('')
  }

  return (
    <div className="card space-y-4">
      <div>
        <h2 className="font-semibold text-text-primary">{formatDayLabel(dateStr)}</h2>
        {isToday && <span className="text-xs text-accent">Today</span>}
      </div>

      {!summary.hasActivity && (
        <p className="text-sm text-text-muted">Nothing logged yet for this day.</p>
      )}

      {(summary.income > 0 || summary.predictedIncome > 0 || summary.expenses > 0 || summary.xpNet !== 0) && (
        <section>
          <h3 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2 flex items-center gap-1.5">
            <Wallet size={12} /> Money & XP
          </h3>
          <div className="text-sm space-y-1">
            {summary.income > 0 && <p className="text-income">+{formatCurrency(summary.income)} income</p>}
            {summary.predictedIncome > 0 && (
              <p className="text-text-muted">+{formatCurrency(summary.predictedIncome)} predicted</p>
            )}
            {summary.expenses > 0 && <p className="text-expense">-{formatCurrency(summary.expenses)} spent</p>}
            {summary.xpNet !== 0 && (
              <p className={summary.xpNet >= 0 ? 'text-accent' : 'text-neon-red'}>
                {summary.xpNet >= 0 ? '+' : ''}{summary.xpNet} XP
              </p>
            )}
          </div>
        </section>
      )}

      <section>
        <h3 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">Tasks</h3>
        <form onSubmit={addTask} className="flex gap-2 mb-2">
          <input
            className="neon-input flex-1 text-sm"
            placeholder="Add task for this day..."
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
          />
          <button type="submit" className="neon-btn neon-btn-primary px-3">
            <Plus size={16} />
          </button>
        </form>
        {summary.tasks.length === 0 ? (
          <p className="text-xs text-text-muted">No tasks</p>
        ) : (
          <ul className="space-y-1.5">
            {summary.tasks.map((t) => (
              <li key={t.id} className="flex items-center gap-2 text-sm">
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'TOGGLE_TASK', payload: t.id })}
                  className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                    t.done ? 'bg-income/20 border-income text-income' : 'border-dark-border'
                  }`}
                >
                  {t.done && <Check size={10} />}
                </button>
                <span className={t.done ? 'line-through text-text-muted' : 'text-text-primary'}>{t.title}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {summary.exams.length > 0 && (
        <section>
          <h3 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2 flex items-center gap-1.5">
            <BookOpen size={12} /> Exams
          </h3>
          {summary.exams.map((e) => (
            <p key={e.id} className="text-sm text-neon-red font-medium">{e.name || e.subject}</p>
          ))}
        </section>
      )}

      {summary.upcomingShifts?.length > 0 && (
        <section>
          <h3 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">Upcoming work</h3>
          {summary.upcomingShifts.map((s) => {
            const job = state.settings.incomeJobs.find((j) => j.id === s.jobId)
            return (
              <p key={s.id} className="text-sm text-warning">
                {formatShiftDuration(s.hours)} scheduled · ~{formatCurrency(getShiftPay(s, job))}
              </p>
            )
          })}
        </section>
      )}

      {summary.doneShifts?.length > 0 && (
        <section>
          <h3 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">Completed work</h3>
          {summary.doneShifts.map((s) => {
            const job = state.settings.incomeJobs.find((j) => j.id === s.jobId)
            return (
              <p key={s.id} className="text-sm text-income">
                {formatShiftDuration(s.hours)} · {formatCurrency(getShiftPay(s, job))}
              </p>
            )
          })}
        </section>
      )}

      {(summary.mood || summary.sleep || summary.studyMin > 0 || summary.meals.length > 0 || summary.gameMin > 0) && (
        <section>
          <h3 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">Life logs</h3>
          <div className="text-sm space-y-1 text-text-secondary">
            {summary.mood && (
              <p className="flex items-center gap-1.5"><Smile size={12} /> Mood {summary.mood.score}/5</p>
            )}
            {summary.sleep && (
              <p className="flex items-center gap-1.5"><Moon size={12} /> {summary.sleep.durationHours}h sleep</p>
            )}
            {summary.studyMin > 0 && (
              <p className="flex items-center gap-1.5"><BookOpen size={12} /> {summary.studyMin} min study</p>
            )}
            {summary.meals.length > 0 && (
              <p className="flex items-center gap-1.5"><Utensils size={12} /> {summary.meals.length} meal(s)</p>
            )}
            {summary.gameMin > 0 && (
              <p className="flex items-center gap-1.5"><Gamepad2 size={12} /> {summary.gameMin} min gaming</p>
            )}
            {summary.screen && (
              <p>{summary.screen.minutes} min screen time</p>
            )}
          </div>
        </section>
      )}

      {summary.grades.length > 0 && (
        <section>
          <h3 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">Grades</h3>
          {summary.grades.map((g) => (
            <p key={g.id} className="text-sm">{g.subject}: <span className="text-accent font-medium">{g.score}</span></p>
          ))}
        </section>
      )}
    </div>
  )
}
