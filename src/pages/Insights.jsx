import { useMemo } from 'react'
import { useApp } from '../context/AppContext'
import { STAT_LABELS } from '../utils/rpg'
import { formatCurrency, getStartOfWeek } from '../utils/helpers'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'

export default function Insights() {
  const { state } = useApp()

  const weekStart = getStartOfWeek()

  const weekXp = useMemo(() => {
    const stats = ['wealth', 'mind', 'body', 'discipline']
    return stats.map((stat) => ({
      stat: STAT_LABELS[stat],
      gained: state.xpEvents
        .filter((e) => e.stat === stat && e.amount > 0 && new Date(e.createdAt) >= weekStart)
        .reduce((s, e) => s + e.amount, 0),
      lost: state.xpEvents
        .filter((e) => e.stat === stat && e.amount < 0 && new Date(e.createdAt) >= weekStart)
        .reduce((s, e) => s + Math.abs(e.amount), 0),
    }))
  }, [state.xpEvents, weekStart])

  const sleepMood = useMemo(() => {
    const sleeps = state.sleepSessions.filter((s) => s.wakeAt && s.durationHours).slice(0, 14)
    return sleeps.map((s) => {
      const date = s.wakeAt.split('T')[0]
      const mood = state.moodEntries.find((m) => m.date === date)
      return { date: date.slice(5), sleep: s.durationHours, mood: mood?.score || null }
    }).filter((d) => d.mood)
  }, [state.sleepSessions, state.moodEntries])

  const studyWeek = state.studySessions
    .filter((s) => s.durationMin && new Date(s.startedAt) >= weekStart)
    .reduce((sum, s) => sum + s.durationMin, 0)

  const workHours = state.workShifts
    .filter((w) => (w.status || 'done') === 'done' && new Date(w.date) >= weekStart)
    .reduce((s, w) => s + w.hours, 0)

  const weekIncome = state.transactions
    .filter((t) => t.type === 'income' && !t.predicted && new Date(t.date) >= weekStart)
    .reduce((s, t) => s + t.amount, 0)

  const avgSleep = state.sleepSessions
    .filter((s) => s.durationHours)
    .slice(0, 7)
    .reduce((s, x, _, arr) => s + x.durationHours / arr.length, 0)

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Insights</h1>
        <p className="text-sm text-text-muted mt-0.5">Cross-life analytics</p>
      </div>

      <div className="card bg-accent/5 border-accent/20">
        <h2 className="font-semibold text-text-primary mb-2">Weekly Life Report</h2>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <p className="text-text-secondary">Avg sleep: <span className="text-text-primary font-medium">{avgSleep ? avgSleep.toFixed(1) + 'h' : '—'}</span></p>
          <p className="text-text-secondary">Study: <span className="text-text-primary font-medium">{studyWeek} min</span></p>
          <p className="text-text-secondary">Work: <span className="text-text-primary font-medium">{workHours}h</span></p>
          <p className="text-text-secondary">Income: <span className="text-text-primary font-medium">{formatCurrency(weekIncome)}</span></p>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold text-text-primary mb-4">XP this week</h2>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={weekXp}>
            <XAxis dataKey="stat" tick={{ fill: '#9aa3b0', fontSize: 11 }} />
            <YAxis tick={{ fill: '#9aa3b0', fontSize: 11 }} />
            <Tooltip contentStyle={{ background: '#171a1f', border: '1px solid #2a3038', borderRadius: 8 }} />
            <Bar dataKey="gained" fill="#7cbf8a" name="Gained" radius={[4, 4, 0, 0]} />
            <Bar dataKey="lost" fill="#d46a7a" name="Lost" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {sleepMood.length > 1 && (
        <div className="card">
          <h2 className="font-semibold text-text-primary mb-4">Sleep vs mood</h2>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={sleepMood}>
              <XAxis dataKey="date" tick={{ fill: '#9aa3b0', fontSize: 11 }} />
              <YAxis yAxisId="left" tick={{ fill: '#9aa3b0', fontSize: 11 }} domain={[0, 12]} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: '#9aa3b0', fontSize: 11 }} domain={[1, 5]} />
              <Tooltip contentStyle={{ background: '#171a1f', border: '1px solid #2a3038', borderRadius: 8 }} />
              <Line yAxisId="left" type="monotone" dataKey="sleep" stroke="#8aaec4" strokeWidth={2} dot={false} />
              <Line yAxisId="right" type="monotone" dataKey="mood" stroke="#a88bc4" strokeWidth={2} dot />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
