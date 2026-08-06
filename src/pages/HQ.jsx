import { Link } from 'react-router-dom'
import { Moon, Sun, Smile, BookOpen, Utensils, Wallet } from 'lucide-react'
import { useApp, todayStr } from '../context/AppContext'
import CharacterCard from '../components/rpg/CharacterCard'
import { formatCurrency, isThisWeek, getActualIncome, getPredictedIncome } from '../utils/helpers'

export default function HQ() {
  const { state } = useApp()
  const today = todayStr()
  const tasks = state.dailyTasks.filter((t) => t.date === today)
  const doneTasks = tasks.filter((t) => t.done).length

  const lastSleep = state.sleepSessions.find((s) => s.wakeAt && s.durationHours)
  const weekIncome = getActualIncome(state.transactions, (t) => isThisWeek(t.date))
  const weekPredicted = getPredictedIncome(state.transactions, (t) => isThisWeek(t.date))
  const moneyLabel = weekPredicted > 0
    ? `${formatCurrency(weekIncome, state.settings.currency)} · ~${formatCurrency(weekPredicted, state.settings.currency)} pred.`
    : formatCurrency(weekIncome, state.settings.currency)
  const todayStudy = state.studySessions
    .filter((s) => s.startedAt?.startsWith(today) && s.durationMin)
    .reduce((s, x) => s + x.durationMin, 0)
  const todayXp = state.xpEvents
    .filter((e) => e.createdAt?.startsWith(today))
    .reduce((s, e) => s + e.amount, 0)

  const quickActions = [
    { to: '/body', icon: Moon, label: 'Bed' },
    { to: '/body', icon: Sun, label: 'Wake' },
    { to: '/log', icon: Smile, label: 'Mood' },
    { to: '/school', icon: BookOpen, label: 'Study' },
    { to: '/log', icon: Utensils, label: 'Meal' },
  ]

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Life HQ</h1>
        <p className="text-sm text-text-muted mt-0.5">Your daily command center</p>
      </div>

      <CharacterCard profile={state.profile} />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Sleep', value: lastSleep ? `${lastSleep.durationHours.toFixed(1)}h` : '—' },
          { label: 'Money (week)', value: moneyLabel },
          { label: 'Study today', value: todayStudy ? `${todayStudy}m` : '—' },
          { label: 'Net XP today', value: todayXp >= 0 ? `+${todayXp}` : `${todayXp}` },
        ].map(({ label, value }) => (
          <div key={label} className="card py-3">
            <p className="text-[11px] text-text-muted">{label}</p>
            <p className="text-sm font-semibold text-text-primary mt-0.5">{value}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-text-primary">Today's Tasks</h2>
          <div className="flex gap-3 text-xs">
            <Link to="/calendar" className="text-accent hover:underline">Calendar</Link>
            <Link to="/today" className="text-text-muted hover:text-accent">
              {doneTasks}/{tasks.length} done
            </Link>
          </div>
        </div>
        {tasks.length === 0 ? (
          <p className="text-sm text-text-muted">No tasks yet. <Link to="/today" className="text-accent">Plan your day</Link></p>
        ) : (
          <ul className="space-y-2">
            {tasks.slice(0, 5).map((t) => (
              <li key={t.id} className="flex items-center gap-2 text-sm">
                <span className={t.done ? 'text-income' : 'text-text-muted'}>
                  {t.done ? '✓' : '○'}
                </span>
                <span className={t.done ? 'line-through text-text-muted' : 'text-text-primary'}>
                  {t.title}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {quickActions.map(({ to, icon: Icon, label }) => (
          <Link
            key={label}
            to={to}
            className="neon-btn neon-btn-ghost text-xs flex-col py-3 px-4 min-w-[72px]"
          >
            <Icon size={18} />
            {label}
          </Link>
        ))}
        <Link to="/wealth" className="neon-btn neon-btn-ghost text-xs flex-col py-3 px-4 min-w-[72px]">
          <Wallet size={18} />
          Wealth
        </Link>
      </div>
    </div>
  )
}
